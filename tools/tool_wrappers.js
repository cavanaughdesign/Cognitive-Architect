import { promises as fs } from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as path from 'path';
import * as os from 'os';
import { MCPClient } from 'mcp-use';
import { searchLibraries as searchLibrariesClient, fetchLibraryDocumentation as fetchLibraryDocumentationClient } from './context7-client.js';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { initializePrecogSystem } = require('../agents/precog-system.js');
const execAsync = promisify(exec);
// Global MCP client instance for managing external MCP servers
let globalMcpClient = null;
const mcpSessions = new Map();
let defaultMcpConfig = null;
let precogSystem = null;
// Load default MCP configuration from JSON file
async function loadDefaultMcpConfig() {
    try {
        const configPath = path.resolve(process.cwd(), 'cognitive_mcp.json');
        const configData = await fs.readFile(configPath, 'utf8');
        const config = JSON.parse(configData);
        // Substitute environment variables in the configuration
        const processedConfig = substituteEnvironmentVariables(config);
        console.error(`📡 Loaded default MCP configuration with ${Object.keys(processedConfig.mcpServers || {}).length} servers`);
        if (Object.keys(processedConfig.mcpServers || {}).length > 0) {
            console.error(`   Available servers: ${Object.keys(processedConfig.mcpServers || {}).join(', ')}`);
        }
        defaultMcpConfig = processedConfig;
        return processedConfig;
    }
    catch (error) {
        console.error(`⚠️ Could not load cognitive_mcp.json configuration: ${error.message}`);
        console.error('   Using empty MCP configuration. Servers can be added dynamically.');
        defaultMcpConfig = { mcpServers: {} };
        return { mcpServers: {} };
    }
}
// Helper function to substitute environment variables in configuration
function substituteEnvironmentVariables(obj) {
    if (typeof obj === 'string') {
        // Replace placeholders like YOUR_API_KEY_HERE with actual environment variables
        return obj.replace(/YOUR_([A-Z_]+)_HERE/g, (match, envVar) => {
            const envValue = process.env[envVar];
            if (envValue) {
                console.error(`🔑 Using ${envVar} from environment variables`);
                return envValue;
            }
            console.error(`⚠️ Environment variable ${envVar} not set, using placeholder`);
            return match; // Keep placeholder if env var not found
        });
    }
    else if (Array.isArray(obj)) {
        return obj.map(item => substituteEnvironmentVariables(item));
    }
    else if (obj && typeof obj === 'object') {
        const result = {};
        for (const [key, value] of Object.entries(obj)) {
            result[key] = substituteEnvironmentVariables(value);
        }
        return result;
    }
    return obj;
}

async function read_file(filePath) {
    try {
        // Resolve the path to prevent directory traversal
        const resolvedPath = path.resolve(filePath);
        // Basic security check - ensure path is within reasonable bounds
        if (resolvedPath.includes('..') || resolvedPath.startsWith('/etc') || resolvedPath.startsWith('/sys')) {
            throw new Error('Access to this path is restricted for security reasons');
        }
        const stats = await fs.stat(resolvedPath);
        if (!stats.isFile()) {
            throw new Error('Path does not point to a file');
        }
        // Limit file size to 10MB for safety
        if (stats.size > 10 * 1024 * 1024) {
            throw new Error('File too large (>10MB). Use streaming for large files.');
        }
        const content = await fs.readFile(resolvedPath, 'utf8');
        return {
            success: true,
            path: resolvedPath,
            content,
            size: stats.size,
            modified: stats.mtime.toISOString(),
            encoding: 'utf8'
        };
    }
    catch (error) {
        return {
            success: false,
            path: filePath,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}
async function write_to_file(filePath, content) {
    try {
        // Resolve the path
        const resolvedPath = path.resolve(filePath);
        // Basic security check
        if (resolvedPath.includes('..') || resolvedPath.startsWith('/etc') || resolvedPath.startsWith('/sys')) {
            throw new Error('Access to this path is restricted for security reasons');
        }
        // Ensure directory exists
        await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
        // Write the file
        await fs.writeFile(resolvedPath, content, 'utf8');
        // Get file stats
        const stats = await fs.stat(resolvedPath);
        return {
            success: true,
            path: resolvedPath,
            size: stats.size,
            created: stats.birthtime.toISOString(),
            modified: stats.mtime.toISOString(),
            contentLength: content.length
        };
    }
    catch (error) {
        return {
            success: false,
            path: filePath,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}
async function replace_in_file(filePath, diff) {
    try {
        // First read the file
        const fileResult = await read_file(filePath);
        if (!fileResult.success) {
            throw new Error(`Cannot read file: ${fileResult.error}`);
        }
        let content = fileResult.content;
        // Simple diff parsing - expects format like "old_text -> new_text"
        const diffLines = diff.split('\n').filter(line => line.trim());
        let replacements = 0;
        for (const line of diffLines) {
            if (line.includes(' -> ')) {
                const [oldText, newText] = line.split(' -> ').map(s => s.trim());
                if (oldText && newText !== undefined) {
                    const beforeReplace = content;
                    content = content.replace(oldText, newText);
                    if (content !== beforeReplace) {
                        replacements++;
                    }
                }
            }
            else if (line.startsWith('-') && diffLines.some(l => l.startsWith('+') && l.slice(1).trim() === line.slice(1).trim().replace(/.*/, ''))) {
                // Handle unified diff format (basic)
                const removeText = line.slice(1).trim();
                const addLine = diffLines.find(l => l.startsWith('+'));
                if (addLine) {
                    const addText = addLine.slice(1).trim();
                    content = content.replace(removeText, addText);
                    replacements++;
                }
            }
        }
        // Write back the modified content
        const writeResult = await write_to_file(filePath, content);
        return {
            success: true,
            path: filePath,
            replacements,
            diff,
            writeResult,
            timestamp: new Date().toISOString()
        };
    }
    catch (error) {
        return {
            success: false,
            path: filePath,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}
async function list_files(dirPath, recursive = false) {
    try {
        const resolvedPath = path.resolve(dirPath);
        // Security check
        if (resolvedPath.includes('..') || resolvedPath.startsWith('/etc') || resolvedPath.startsWith('/sys')) {
            throw new Error('Access to this path is restricted for security reasons');
        }
        const stats = await fs.stat(resolvedPath);
        if (!stats.isDirectory()) {
            throw new Error('Path does not point to a directory');
        }
        const files = [];
        async function scanDirectory(currentPath, depth = 0) {
            if (depth > 10)
                return; // Prevent infinite recursion
            const entries = await fs.readdir(currentPath);
            for (const entry of entries) {
                const fullPath = path.join(currentPath, entry);
                const relativePath = path.relative(resolvedPath, fullPath);
                try {
                    const entryStats = await fs.stat(fullPath);
                    const fileInfo = {
                        name: entry,
                        path: fullPath,
                        relativePath,
                        type: entryStats.isDirectory() ? 'directory' : 'file',
                        size: entryStats.size,
                        modified: entryStats.mtime.toISOString(),
                        created: entryStats.birthtime.toISOString()
                    };
                    files.push(fileInfo);
                    if (recursive && entryStats.isDirectory() && !entry.startsWith('.')) {
                        await scanDirectory(fullPath, depth + 1);
                    }
                }
                catch (err) {
                    // Skip files we can't access
                    continue;
                }
            }
        }
        await scanDirectory(resolvedPath);
        return {
            success: true,
            path: resolvedPath,
            files: files.sort((a, b) => a.name.localeCompare(b.name)),
            count: files.length,
            recursive,
            timestamp: new Date().toISOString()
        };
    }
    catch (error) {
        return {
            success: false,
            path: dirPath,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}
async function search_files(searchPath, regex, file_pattern) {
    try {
        const resolvedPath = path.resolve(searchPath);
        // Security check
        if (resolvedPath.includes('..') || resolvedPath.startsWith('/etc') || resolvedPath.startsWith('/sys')) {
            throw new Error('Access to this path is restricted for security reasons');
        }
        const searchRegex = new RegExp(regex, 'gi');
        const filePatternRegex = file_pattern ? new RegExp(file_pattern) : null;
        const matches = [];
        async function searchInDirectory(currentPath, depth = 0) {
            if (depth > 10)
                return; // Prevent infinite recursion
            try {
                const entries = await fs.readdir(currentPath);
                for (const entry of entries) {
                    const fullPath = path.join(currentPath, entry);
                    const relativePath = path.relative(resolvedPath, fullPath);
                    try {
                        const stats = await fs.stat(fullPath);
                        if (stats.isFile()) {
                            // Check file pattern if specified
                            if (filePatternRegex && !filePatternRegex.test(entry)) {
                                continue;
                            }
                            // Skip large files
                            if (stats.size > 5 * 1024 * 1024)
                                continue; // 5MB limit
                            try {
                                const content = await fs.readFile(fullPath, 'utf8');
                                const lines = content.split('\n');
                                lines.forEach((line, lineNumber) => {
                                    const match = searchRegex.exec(line);
                                    if (match) {
                                        matches.push({
                                            file: fullPath,
                                            relativePath,
                                            line: lineNumber + 1,
                                            content: line.trim(),
                                            match: match[0],
                                            index: match.index
                                        });
                                    }
                                });
                            }
                            catch (err) {
                                // Skip binary files or files we can't read
                                continue;
                            }
                        }
                        else if (stats.isDirectory() && !entry.startsWith('.')) {
                            await searchInDirectory(fullPath, depth + 1);
                        }
                    }
                    catch (err) {
                        // Skip files we can't access
                        continue;
                    }
                }
            }
            catch (err) {
                // Skip directories we can't access
                return;
            }
        }
        const stats = await fs.stat(resolvedPath);
        if (stats.isDirectory()) {
            await searchInDirectory(resolvedPath);
        }
        else {
            // Search in single file
            const content = await fs.readFile(resolvedPath, 'utf8');
            const lines = content.split('\n');
            lines.forEach((line, lineNumber) => {
                const match = searchRegex.exec(line);
                if (match) {
                    matches.push({
                        file: resolvedPath,
                        relativePath: path.basename(resolvedPath),
                        line: lineNumber + 1,
                        content: line.trim(),
                        match: match[0],
                        index: match.index
                    });
                }
            });
        }
        return {
            success: true,
            path: resolvedPath,
            regex,
            filePattern: file_pattern,
            matches: matches.slice(0, 100), // Limit results
            totalMatches: matches.length,
            timestamp: new Date().toISOString()
        };
    }
    catch (error) {
        return {
            success: false,
            path: searchPath,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}
async function browser_action(action, args) {
    try {
        const session = await getMcpSession("cognitive-browser-tool");
        if (!session) {
            throw new Error("Could not establish session with cognitive-browser-tool MCP server. Make sure it is running.");
        }
        const mcpArgs = { ...args, action: action };
        const result = await session.connector.callTool(action, mcpArgs);
        if (result.isError) {
            throw new Error(`cognitive-browser-tool Error: ${JSON.stringify(result.content)}`);
        }
        let output;
        if (result.content && Array.isArray(result.content) && result.content.length > 0 && result.content[0].text) {
            output = JSON.parse(result.content[0].text);
        } else {
            throw new Error(`cognitive-browser-tool returned unexpected result structure: ${JSON.stringify(result.content)}`);
        }
        return {
            success: true,
            ...output,
            timestamp: new Date().toISOString()
        };
    }
    catch (error) {
        return {
            success: false,
            action,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}
async function web_fetch(url) {
    try {
        // Basic URL validation
        const urlObj = new URL(url);
        if (!['http:', 'https:'].includes(urlObj.protocol)) {
            throw new Error('Only HTTP and HTTPS URLs are supported');
        }
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'User-Agent': 'Cognitive-Architect-MCP-Server/2.1.0',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
            },
            // Add timeout
            signal: AbortSignal.timeout(30000)
        });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const contentType = response.headers.get('content-type') || '';
        let content;
        if (contentType.includes('application/json')) {
            const json = await response.json();
            content = JSON.stringify(json, null, 2);
        }
        else {
            content = await response.text();
        }
        // Always return full content without truncation
        return {
            success: true,
            url,
            status: response.status,
            statusText: response.statusText,
            headers: Object.fromEntries(response.headers.entries()),
            contentType,
            content,
            contentLength: content.length,
            timestamp: new Date().toISOString()
        };
    }
    catch (error) {
        return {
            success: false,
            url,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}

/**
 * Executes a shell command and returns the result.
 */
async function execute_command(args, requires_approval) {
    const command = args.command;
    const cwd = args.cwd;
    const timeout = args.timeout ?? 30000;
    const env = args.env;
    
    try {
        const execOptions = {
            cwd: cwd ? path.resolve(cwd) : undefined,
            timeout,
            env: env ? { ...process.env, ...env } : process.env,
            maxBuffer: 1024 * 1024 * 10 // 10MB buffer
        };
        
        const { stdout, stderr } = await execAsync(command, execOptions);
        
        return {
            success: true,
            command,
            cwd: execOptions.cwd,
            stdout: stdout?.slice(0, 1024 * 1024) || "",
            stderr: stderr?.slice(0, 1024 * 1024) || "",
            timestamp: new Date().toISOString()
        };
    } catch (error) {
        return {
            success: false,
            command,
            cwd: cwd ? path.resolve(cwd) : undefined,
            error: error.message,
            stdout: error.stdout?.slice(0, 1024 * 1024) || "",
            stderr: error.stderr?.slice(0, 1024 * 1024) || "",
            exitCode: error.code,
            timestamp: new Date().toISOString()
        };
    }
}
// use_mcp_tool removed: all orchestration is now internal only
// access_mcp_resource removed: all orchestration is now internal only
async function list_code_definition_names(filePath) {
    try {
        const fileResult = await read_file(filePath);
        if (!fileResult.success) {
            throw new Error(`Cannot read file: ${fileResult.error}`);
        }
        const content = fileResult.content;
        const definitions = [];
        // Simple regex patterns for common code definitions
        const patterns = [
            // Functions
            { type: 'function', pattern: /(?:function|async function)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g },
            { type: 'arrow_function', pattern: /(?:const|let|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*(?:async\s*)?\(/g },
            // Classes
            { type: 'class', pattern: /class\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g },
            // Interfaces (TypeScript)
            { type: 'interface', pattern: /interface\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g },
            // Types (TypeScript)
            { type: 'type', pattern: /type\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g },
            // Enums
            { type: 'enum', pattern: /enum\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g },
            // Variables/Constants
            { type: 'variable', pattern: /(?:const|let|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g },
            // Methods in classes
            { type: 'method', pattern: /(?:public|private|protected|static)?\s*([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/g }
        ];
        const lines = content.split('\n');
        patterns.forEach(({ type, pattern }) => {
            let match;
            while ((match = pattern.exec(content)) !== null) {
                const name = match[1];
                // Find line number
                const beforeMatch = content.substring(0, match.index);
                const lineNumber = (beforeMatch.match(/\n/g) || []).length + 1;
                const line = lines[lineNumber - 1]?.trim() || '';
                definitions.push({
                    name,
                    type,
                    line: lineNumber,
                    context: line,
                    index: match.index
                });
            }
        });
        // Remove duplicates and sort
        const uniqueDefinitions = definitions
            .filter((def, index, arr) => arr.findIndex(d => d.name === def.name && d.type === def.type) === index)
            .sort((a, b) => a.line - b.line);
        return {
            success: true,
            path: filePath,
            definitions: uniqueDefinitions,
            count: uniqueDefinitions.length,
            timestamp: new Date().toISOString()
        };
    }
    catch (error) {
        return {
            success: false,
            path: filePath,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}
// Context7 integration functions
async function search_libraries(query, clientIp) {
    try {
        const result = await searchLibrariesClient(query, clientIp);
        return {
            success: true,
            query,
            clientIp,
            results: result.results,
            totalResults: result.results.length,
            error: result.error,
            timestamp: new Date().toISOString()
        };
    }
    catch (error) {
        return {
            success: false,
            query,
            clientIp,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}
async function fetch_library_documentation(libraryId, tokens, topic, clientIp) {
    try {
        const options = {};
        if (tokens)
            options.tokens = tokens;
        if (topic)
            options.topic = topic;
        const result = await fetchLibraryDocumentationClient(libraryId, options, clientIp);
        return {
            success: true,
            libraryId,
            options,
            clientIp,
            documentation: result,
            hasContent: !!result && result !== "No content available" && !result.includes("Error"),
            contentLength: result ? result.length : 0,
            timestamp: new Date().toISOString()
        };
    }
    catch (error) {
        return {
            success: false,
            libraryId,
            options: { tokens, topic },
            clientIp,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}
async function precog_search(query, topK) {
    if (!precogSystem) {
        const geminiApiKey = process.env.GEMINI_API_KEY;
        if (!geminiApiKey) {
            return {
                success: false,
                error: "GEMINI_API_KEY environment variable not set.",
                timestamp: new Date().toISOString()
            };
        }
        precogSystem = await initializePrecogSystem(geminiApiKey);
    }
    try {
        const results = await precogSystem.searchContext(query, topK);
        return {
            success: true,
            query,
            topK,
            results,
            timestamp: new Date().toISOString()
        };
    }
    catch (error) {
        return {
            success: false,
            query,
            topK,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}
// MCP utility functions
async function initializeMcpClient() {
    if (!globalMcpClient) {
        globalMcpClient = new MCPClient();
        await loadDefaultMcpConfig();
        if (defaultMcpConfig && defaultMcpConfig.mcpServers) {
            for (const serverName in defaultMcpConfig.mcpServers) {
                const serverConfig = defaultMcpConfig.mcpServers[serverName];
                await addMcpServer(serverName, serverConfig.command, serverConfig.args);
            }
        }
    }
}
async function addMcpServer(name, command, args) {
    if (!globalMcpClient) {
        await initializeMcpClient();
    }
    const session = await globalMcpClient.addServer({ name, command, args });
    mcpSessions.set(name, session);
    console.error(`🔗 Added MCP server: ${name}`);
    return { success: true, name, status: 'connected' };
}
async function removeMcpServer(name) {
    if (!globalMcpClient) {
        return { success: false, error: 'MCP client not initialized' };
    }
    await globalMcpClient.removeServer(name);
    mcpSessions.delete(name);
    console.error(`💔 Removed MCP server: ${name}`);
    return { success: true, name, status: 'disconnected' };
}
async function listMcpServers() {
    if (!globalMcpClient) {
        await initializeMcpClient();
    }
    const servers = globalMcpClient.listServers();
    return { success: true, servers: servers.map(s => s.name) };
}
async function getMcpSession(serverName) {
    if (!globalMcpClient) {
        await initializeMcpClient();
    }
    let session = mcpSessions.get(serverName);
    if (!session) {
        // Attempt to load from default config if not already added
        if (defaultMcpConfig && defaultMcpConfig.mcpServers && defaultMcpConfig.mcpServers[serverName]) {
            const config = defaultMcpConfig.mcpServers[serverName];
            await addMcpServer(serverName, config.command, config.args);
            session = mcpSessions.get(serverName);
        }
    }
    if (!session) {
        throw new Error(`MCP session for server '${serverName}' not found or initialized.`);
    }
    return session;
}
export { execute_command, read_file, write_to_file, replace_in_file, list_files, search_files, browser_action, web_fetch, list_code_definition_names, search_libraries, fetch_library_documentation, precog_search, start_thinking, addMcpServer, removeMcpServer, listMcpServers, initializeMcpClient, getMcpSession };
async function start_thinking(args) {
    const { problem_statement, initial_focus_areas, max_iterations = 3, output_detail_level = "summary", enable_precog = false } = args;
    let solution_summary = "";
    let cognitive_trace = [];
    let tools_used_internally = [];
    let final_confidence_score = 0;
    let processing_time_ms = 0;
    let next_action_suggestion = "";
    let clarification_request = "";
    let output_extras = {};
    const startTime = Date.now();
    try {
        // Step 1: Initial orchestration with cognitive_architect
        const session = await getMcpSession("cognitive-architect");
        if (!session) {
            throw new Error("Could not establish session with cognitive-architect MCP server");
        }
        const architectResult = await session.connector.callTool("cognitive_architect", {
            problem_statement: problem_statement,
            autonomous_mode: true,
            enable_real_tools: true,
            focus_areas: initial_focus_areas,
            max_cognitive_steps: Math.max(1, Math.floor(max_iterations / 2)) // Use half iterations for initial architect phase
        });
        if (architectResult.isError) {
            throw new Error(`Cognitive Architect Error: ${JSON.stringify(architectResult.content)}`);
        }
        let architectOutput;
        if (architectResult.content && Array.isArray(architectResult.content) && architectResult.content.length > 0 && architectResult.content[0].text) {
            architectOutput = JSON.parse(architectResult.content[0].text);
            solution_summary = architectOutput.solution_summary || "";
            cognitive_trace.push(...(architectOutput.cognitive_trace || []));
            tools_used_internally.push(...(architectOutput.tools_used_internally || []));
            final_confidence_score = architectOutput.final_confidence_score || 0;
            output_extras = { ...output_extras, ...(architectOutput.output_extras || {}) };
            next_action_suggestion = architectOutput.next_action_suggestion || "";
            clarification_request = architectOutput.clarification_request || "";
        }
        else {
            throw new Error(`Cognitive Architect returned unexpected result structure: ${JSON.stringify(architectResult.content)}`);
        }
        // TODO: Implement iterative refinement with cognitive_thinking and precog_search
        // For now, just return the initial architect result
        processing_time_ms = Date.now() - startTime;
        // Format output based on output_detail_level
        if (output_detail_level === "actionable_sequence") {
            let actionable_output = `## Actionable Plan for: ${problem_statement}\n\n`;
            actionable_output += `**Initial Solution Summary:**\n${solution_summary}\n\n`;
            actionable_output += `**Cognitive Trace (High-Level):**\n`;
            cognitive_trace.forEach((step) => {
                actionable_output += `- Step ${step.step}: ${step.action} - ${step.thought || step.decision || 'No specific thought/decision'}\n`;
                if (step.tool_called) {
                    actionable_output += `  - Tool Called: ${step.tool_called} with args ${JSON.stringify(step.tool_args || {}).substring(0, 50)}...\n`;
                    actionable_output += `  - Result Summary: ${step.tool_result_summary}\n`;
                }
            });
            if (output_extras.minority_report && Object.keys(output_extras.minority_report).length > 0) {
                actionable_output += `\n**Precog Minority Report:**\n${JSON.stringify(output_extras.minority_report, null, 2)}\n`;
            }
            actionable_output += `\n**Proposed Action Sequence:**\n`;
            // This part needs more sophisticated logic to generate actual actionable steps
            actionable_output += `- Analyze the cognitive trace for specific tool calls and their results.\n`;
            actionable_output += `- Based on the analysis, formulate concrete commands or modifications.\n`;
            actionable_output += `- Example Action: 'Review file X for configuration related to MCP server connection.'\n`;
            actionable_output += `- Example Command: \`read_file <path_to_config_file>\`\n`;
            solution_summary = actionable_output; // Overwrite summary with actionable sequence
        }
        else if (output_detail_level === "trace") {
            solution_summary = JSON.stringify({
                solution_summary,
                cognitive_trace,
                tools_used_internally,
                final_confidence_score,
                processing_time_ms,
                next_action_suggestion,
                clarification_request,
                output_extras
            }, null, 2);
        }
        return {
            success: true,
            solution_summary,
            cognitive_trace,
            tools_used_internally,
            final_confidence_score,
            processing_time_ms,
            next_action_suggestion,
            clarification_request,
            output_extras
        };
    }
    catch (error) {
        processing_time_ms = Date.now() - startTime;
        return {
            success: false,
            error: `Error in start_thinking tool: ${error.message}`,
            args,
            timestamp: new Date().toISOString(),
            processing_time_ms,
            cognitive_trace,
            tools_used_internally
        };
    }
}
//# sourceMappingURL=tool_wrappers.js.map

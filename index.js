#!/usr/bin/env node
// Load environment variables from .env file
import 'dotenv/config';
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
export { Server, StdioServerTransport, ListToolsRequestSchema }; // Re-export for other modules
// Re-export for other modules
import { execute_command, read_file, write_to_file, replace_in_file, list_files, search_files, browser_action, web_fetch, list_code_definition_names, search_libraries, fetch_library_documentation, precog_search, start_thinking } from "./tools/tool_wrappers.js";
// Fixed chalk import for ESM
import chalk from 'chalk';
// Import Base Prompt System
import { enhancedProcessor } from "./prompts/CognitiveIntegration.js";
import { contextEngine, qualityEngine } from "./prompts/BasePromptSystem.js";
import MinorityReportGenerator from "./agents/minority-report.js";
// Environment variables for Phase 1 enhancements
const MCP_DENY_TOOLS = process.env.MCP_DENY_TOOLS?.split(',').map(t => t.trim()) || [];
const MCP_ALLOW_PATHS = process.env.MCP_ALLOW_PATHS?.split(',').map(p => p.trim()) || [];
const MCP_DRY_RUN = process.env.MCP_DRY_RUN === 'true';
const MCP_TOOL_TIMEOUT_MS = parseInt(process.env.MCP_TOOL_TIMEOUT_MS || '30000');
const MCP_TOOL_RETRIES = parseInt(process.env.MCP_TOOL_RETRIES || '3');
// Base Prompt System Configuration
const ENABLE_BASE_PROMPT_SYSTEM = process.env.ENABLE_BASE_PROMPT_SYSTEM !== 'false';
const DEFAULT_PROMPT_TEMPLATE = process.env.DEFAULT_PROMPT_TEMPLATE || 'problem-solving';
const QUALITY_IMPROVEMENT_THRESHOLD = parseFloat(process.env.QUALITY_IMPROVEMENT_THRESHOLD || '0.7');
const ENABLE_COGNITIVE_LEARNING = process.env.ENABLE_COGNITIVE_LEARNING !== 'false';
const CONTEXT_PERSISTENCE_HOURS = parseInt(process.env.CONTEXT_PERSISTENCE_HOURS || '24');
const ENABLE_TEMPLATE_ADAPTATION = process.env.ENABLE_TEMPLATE_ADAPTATION !== 'false';
// Helper functions for Phase 1 enhancements
function guardToolUse(toolName, args) {
    // Check deny list
    if (MCP_DENY_TOOLS.includes(toolName)) {
        return { allowed: false, reason: `Tool '${toolName}' is in deny list` };
    }
    // Check path restrictions for file operations
    if (['read_file', 'write_to_file', 'replace_in_file', 'list_files'].includes(toolName)) {
        if (MCP_ALLOW_PATHS.length > 0) {
            const path = args.path || args.filename || '';
            const allowed = MCP_ALLOW_PATHS.some(allowedPath => path.startsWith(allowedPath));
            if (!allowed) {
                return { allowed: false, reason: `Path '${path}' not in allowed paths` };
            }
        }
    }
    return { allowed: true };
}
function withTimeout(promise, timeoutMs) {
    return Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error(`Operation timed out after ${timeoutMs}ms`)), timeoutMs))
    ]);
}
async function withRetries(operation, maxRetries) {
    let lastError;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await operation();
        }
        catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));
            if (attempt === maxRetries)
                break;
            await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt - 1) * 1000)); // Exponential backoff
        }
    }
    throw lastError;
}
function generateMermaid(architecture) {
    let mermaid = 'graph TD\n';
    if (architecture.services) {
        architecture.services.forEach((service, index) => {
            mermaid += `    S${index}[${service.name || `Service ${index}`}]\n`;
        });
    }
    if (architecture.databases) {
        architecture.databases.forEach((db, index) => {
            mermaid += `    DB${index}[(${db.name || `Database ${index}`})]\n`;
        });
    }
    if (architecture.connections) {
        architecture.connections.forEach((conn) => {
            mermaid += `    ${conn.from} --> ${conn.to}\n`;
        });
    }
    return mermaid;
}
function toComponentJSON(components) {
    return {
        version: "1.0",
        generated_at: new Date().toISOString(),
        components: components.map((comp, index) => ({
            id: `comp_${index}`,
            name: comp.name || `Component ${index}`,
            type: comp.type || 'service',
            description: comp.description || '',
            dependencies: comp.dependencies || [],
            technologies: comp.technologies || []
        }))
    };
}
export class SequentialThinkingServer {
    thoughtHistory = [];
    branches = {};
    contextData = {
        domain: 'general',
        complexity: 'medium',
        keywords: [],
        relatedConcepts: [],
        confidence: 0.5
    };
    disableThoughtLogging;
    abstractionLevels = {};
    thoughtAbstractions = {};
    knowledgeGraph = new KnowledgeGraph();
    thoughtQualities = {};
    codeAnalysisCache = {};
    softwareInsightsCache = {};
    sessionData = {};
    executionTimings = {};
    outputExtras = {};
    constructor() {
        this.disableThoughtLogging = (process.env.DISABLE_THOUGHT_LOGGING || "").toLowerCase() === "true";
    }
    // Enhanced cognitive processing method with Base Prompt System integration
    async processCognitiveThought(input) {
        const startTime = Date.now();
        try {
            const validatedInput = input;
            if (!validatedInput.problem_statement || typeof validatedInput.problem_statement !== 'string') {
                throw new Error('Invalid input: problem_statement must be a string');
            }
            // Check if Base Prompt System is enabled
            if (ENABLE_BASE_PROMPT_SYSTEM && validatedInput.autonomous_mode) {
                // Use enhanced cognitive processor with base prompt system
                const enhancedInput = {
                    ...validatedInput,
                    client_context: {
                        type: 'generic', // Could be enhanced to detect actual client
                        workspace_root: process.cwd(),
                        recent_files: [] // Could be populated from workspace analysis
                    },
                    session_context: {
                        session_id: 'default',
                        previous_sessions: [],
                        user_preferences: {}
                    },
                    quality_requirements: {
                        min_quality_score: QUALITY_IMPROVEMENT_THRESHOLD,
                        priority_metrics: ['completeness', 'actionability', 'clarity'],
                        output_style: 'detailed'
                    }
                };
                // Process with enhanced system
                const enhancedResult = await enhancedProcessor.processEnhancedCognitive(enhancedInput, (input) => this.orchestrateCognitiveProcess(input));
                // Log quality metrics if enabled
                if (!this.disableThoughtLogging) {
                    console.error(chalk.blue(`🎯 Quality Metrics: Overall ${(enhancedResult.quality_metrics.overallScore * 100).toFixed(1)}%`));
                    console.error(chalk.blue(`   Completeness: ${(enhancedResult.quality_metrics.completeness * 100).toFixed(1)}%`));
                    console.error(chalk.blue(`   Clarity: ${(enhancedResult.quality_metrics.clarity * 100).toFixed(1)}%`));
                    console.error(chalk.blue(`   Actionability: ${(enhancedResult.quality_metrics.actionability * 100).toFixed(1)}%`));
                    if (enhancedResult.optimization_suggestions && enhancedResult.optimization_suggestions.length > 0) {
                        console.error(chalk.yellow(`💡 Optimization Suggestions:`));
                        enhancedResult.optimization_suggestions.forEach((suggestion, i) => {
                            console.error(chalk.yellow(`   ${i + 1}. ${suggestion}`));
                        });
                    }
                }
                return {
                    content: [{
                            type: "text",
                            text: JSON.stringify(enhancedResult, null, 2)
                        }]
                };
            }
            // Fallback to original processing logic
            if (validatedInput.autonomous_mode) {
                const result = this.orchestrateCognitiveProcess(validatedInput);
                return {
                    content: [{
                            type: "text",
                            text: JSON.stringify(result, null, 2)
                        }]
                };
            }
            else {
                // Existing fast analysis mode (non-autonomous)
                const query = validatedInput.problem_statement;
                const focusAreas = validatedInput.focus_areas || ['summary', 'sentiment', 'key_concepts', 'tone'];
                const maxResponseLength = validatedInput.max_cognitive_steps ? validatedInput.max_cognitive_steps * 20 : 100; // Rough conversion
                let summary;
                let sentiment;
                let keyConcepts;
                let detectedTone;
                if (focusAreas.includes('summary')) {
                    summary = this._internal_summarize(query, maxResponseLength);
                }
                if (focusAreas.includes('sentiment')) {
                    sentiment = this._internal_sentiment(query);
                }
                if (focusAreas.includes('key_concepts')) {
                    keyConcepts = this._internal_extract_key_concepts(query);
                }
                if (focusAreas.includes('tone')) {
                    detectedTone = this._internal_detect_tone(query);
                }
                const confidenceScore = Math.random(); // Placeholder for heuristic confidence
                const processingTimeMs = Date.now() - startTime;
                const response = {
                    solution_summary: summary || "No summary generated.",
                    cognitive_trace: [],
                    tools_used_internally: [],
                    final_confidence_score: confidenceScore,
                    processing_time_ms: processingTimeMs
                };
                return {
                    content: [{
                            type: "text",
                            text: JSON.stringify(response, null, 2)
                        }]
                };
            }
        }
        catch (error) {
            const processingTimeMs = Date.now() - startTime;
            return {
                content: [{
                        type: "text",
                        text: JSON.stringify({
                            error: error instanceof Error ? error.message : String(error),
                            status: 'failed',
                            processing_time_ms: processingTimeMs
                        }, null, 2)
                    }],
                isError: true
            };
        }
    }
    // Autonomous Cognitive Orchestrator
    async orchestrateCognitiveProcess(input) {
        const startTime = Date.now();
        const problemStatement = input.problem_statement;
        const maxSteps = input.max_cognitive_steps || 5;
        const focusAreas = input.focus_areas || ['analysis'];
        const enableRealTools = input.enable_real_tools || false; // Get the flag
        const cognitiveTrace = [];
        const toolsUsed = [];
        let solutionComponents = [];
        let confidence = 0.0;
        // Detect problem type and create dynamic solution strategy
        const problemType = this.detectProblemType(problemStatement);
        const solutionStrategy = this.createSolutionStrategy(problemType, focusAreas);
        // Initial workspace analysis step
        cognitiveTrace.push({
            step: 0,
            action: "Initial Context Gathering",
            thought: "Performing initial workspace analysis to understand project context.",
            decision: "Collect file system, code definition, and relevant file content information.",
            tool_suggestion: "_internal_workspace_analysis"
        });
        const workspaceAnalysisResult = await this.executeInternalTool('_internal_workspace_analysis', { path: '.', problemStatement: problemStatement }, enableRealTools);
        toolsUsed.push('_internal_workspace_analysis');
        cognitiveTrace.push({
            step: 0,
            action: "Act",
            tool_called: '_internal_workspace_analysis',
            tool_args: { path: '.', problemStatement: problemStatement },
            tool_result_summary: workspaceAnalysisResult.summary
        });
        if (workspaceAnalysisResult.content) {
            solutionComponents.push(`Workspace Analysis:\n${workspaceAnalysisResult.content}`);
            confidence = Math.max(confidence, workspaceAnalysisResult.confidence);
        }
        for (let step = 1; step <= maxSteps; step++) {
            const currentPhase = solutionStrategy[Math.min(step - 1, solutionStrategy.length - 1)];
            let thought = "";
            let decision = "";
            let toolToCall;
            let toolArgs = {};
            let toolResultSummary = "";
            // Dynamic problem-solving approach based on strategy
            switch (currentPhase.type) {
                case 'decompose':
                    thought = `Breaking down the problem into manageable components: ${problemStatement}`;
                    decision = "Identify key sub-problems and requirements";
                    toolToCall = "_internal_problem_decomposition";
                    toolArgs = { problem: problemStatement, focus: currentPhase.focus };
                    break;
                case 'research':
                    thought = `Researching relevant approaches and best practices for: ${currentPhase.focus}`;
                    decision = "Gather domain-specific knowledge and proven solutions";
                    toolToCall = "_internal_domain_research";
                    // Only pass the initial requirements for context, not accumulated solutions  
                    const initialRequirements = solutionComponents.length > 0 ? solutionComponents[0] : `Problem: ${problemStatement}`;
                    toolArgs = { domain: currentPhase.focus, context: initialRequirements };
                    break;
                case 'design':
                    thought = `Designing solution architecture for: ${currentPhase.focus}`;
                    decision = "Create detailed technical approach and implementation plan";
                    toolToCall = "_internal_solution_design";
                    // Only pass the initial requirements and problem statement, not accumulated solutions
                    const basicRequirements = solutionComponents.length > 0 ? solutionComponents[0] : `Problem: ${problemStatement}`;
                    toolArgs = { requirements: [basicRequirements], focus: currentPhase.focus };
                    break;
                case 'validate':
                    thought = `Validating solution against requirements and identifying potential issues`;
                    decision = "Assess feasibility, risks, and optimization opportunities";
                    toolToCall = "_internal_solution_validation";
                    toolArgs = { solution: solutionComponents, originalProblem: problemStatement };
                    break;
                case 'synthesize':
                    thought = `Synthesizing comprehensive solution from all components`;
                    decision = "Integrate all elements into cohesive final solution";
                    toolToCall = "_internal_solution_synthesis";
                    toolArgs = { components: solutionComponents, problemType };
                    break;
                default:
                    thought = `Continuing analysis on: ${currentPhase.focus}`;
                    decision = "Perform additional analysis";
                    toolToCall = "_internal_deep_analysis";
                    toolArgs = { text: problemStatement };
            }
            cognitiveTrace.push({
                step,
                action: "Analyze/Plan",
                thought,
                decision,
                reasoning: `The current phase is '${currentPhase.type}', which suggests the tool '${toolToCall}' to address the focus area '${currentPhase.focus}'.`,
                tool_suggestion: toolToCall
            });
            // Execute the selected tool
            if (toolToCall) {
                toolsUsed.push(toolToCall);
                let result;
                try {
                    result = this.executeInternalTool(toolToCall, toolArgs, enableRealTools); // Pass the flag
                    toolResultSummary = result.summary;
                    // Add result to solution components
                    if (result.content) {
                        solutionComponents.push(result.content);
                    }
                    // Update confidence based on result quality
                    // Bound confidence accumulation conservatively
                    const incr = Math.max(0.05, Math.min(0.25, result.confidence || (1.0 / Math.max(6, maxSteps))));
                    confidence = Math.min(1.0, confidence + incr);
                }
                catch (error) {
                    toolResultSummary = `Error executing ${toolToCall}: ${error}`;
                    console.error(`Tool execution error:`, error);
                }
                cognitiveTrace.push({
                    step,
                    action: "Act",
                    tool_called: toolToCall,
                    tool_args: toolArgs,
                    tool_result_summary: toolResultSummary
                });
            }
        }
        // Generate final comprehensive solution
        const finalSolution = this.generateFinalSolution(solutionComponents, problemType, problemStatement);
        const nextActionSuggestion = this.generateNextActionSuggestion(problemStatement, finalSolution, problemType);
        const processingTimeMs = Date.now() - startTime;
        // Phase 1: Generate output extras with risks, assumptions, tradeoffs, metrics
        const risks = this.extractRisks(finalSolution, solutionComponents);
        const assumptions = this.extractAssumptions(finalSolution, solutionComponents);
        const tradeoffs = this.extractTradeoffs(finalSolution, solutionComponents);
        const metrics = this.generateMetrics(processingTimeMs, confidence, cognitiveTrace.length, toolsUsed.length);
        // Phase 1: Support for output format selection
        const outputExtras = {
            risks,
            assumptions,
            tradeoffs,
            metrics,
            execution_timings: this.executionTimings
        };
        // Generate architecture diagram if requested
        if (input.output_format === 'mermaid_architecture') {
            const architecture = this.extractArchitecture(finalSolution, solutionComponents);
            outputExtras.mermaid_architecture = generateMermaid(architecture);
        }
        // Generate component JSON if requested
        if (input.output_format === 'json_components') {
            const components = this.extractComponents(finalSolution, solutionComponents);
            outputExtras.json_components = toComponentJSON(components);
        }
        this.outputExtras = outputExtras;
        // Normalize confidence: ensure it reflects quality (never 0 or 1 unless justified)
        const finalConfidence = Math.max(0.2, Math.min(0.95, confidence || 0.4));
        let clarificationRequest;
        if (finalConfidence < 0.5) {
            clarificationRequest = "My confidence in this solution is low. Could you provide more specific details or constraints about the problem?";
        }
        if (process.env.GEMINI_API_KEY) {
            const minorityReportGenerator = new MinorityReportGenerator(process.env.GEMINI_API_KEY);
            const minorityReport = minorityReportGenerator.generateReport(cognitiveTrace.filter(t => t.tool_called?.startsWith('_internal_'))
                .map(t => ({
                agent_id: t.tool_called,
                prediction_type: 'pattern',
                confidence: 0.7,
                time_horizon: 'short-term',
                prediction: t.tool_result_summary,
                supporting_evidence: [],
                recommended_actions: [],
                timestamp: new Date().toISOString()
            })), problemStatement);
            outputExtras.minority_report = minorityReport;
        }
        return {
            solution_summary: finalSolution,
            cognitive_trace: cognitiveTrace,
            tools_used_internally: [...new Set(toolsUsed)],
            final_confidence_score: finalConfidence,
            processing_time_ms: processingTimeMs,
            next_action_suggestion: nextActionSuggestion,
            clarification_request: clarificationRequest,
            output_extras: outputExtras
        };
    }
    // Phase 1: Helper methods for output extras extraction
    extractRisks(solution, components) {
        const risks = [];
        const text = (solution + ' ' + components.join(' ')).toLowerCase();
        // Technical risks
        if (text.includes('scalability') || text.includes('scale')) {
            risks.push('Scalability bottlenecks under extreme load');
        }
        if (text.includes('database') || text.includes('data')) {
            risks.push('Data consistency issues in distributed environment');
        }
        if (text.includes('microservice') || text.includes('distributed')) {
            risks.push('Network partitions affecting service communication');
        }
        if (text.includes('real-time') || text.includes('websocket')) {
            risks.push('Connection management complexity for real-time features');
        }
        if (text.includes('security') || text.includes('authentication')) {
            risks.push('Security vulnerabilities in authentication flow');
        }
        // Operational risks
        risks.push('Complexity in deployment and monitoring');
        risks.push('Potential vendor lock-in with cloud services');
        risks.push('Higher operational costs due to distributed architecture');
        return risks.slice(0, 5); // Limit to top 5 risks
    }
    extractAssumptions(solution, components) {
        const assumptions = [];
        const text = (solution + ' ' + components.join(' ')).toLowerCase();
        if (text.includes('cloud') || text.includes('kubernetes')) {
            assumptions.push('Cloud infrastructure availability and reliability');
        }
        if (text.includes('team') || text.includes('engineer')) {
            assumptions.push('Development team has expertise in microservices architecture');
        }
        if (text.includes('budget') || text.includes('cost')) {
            assumptions.push('Sufficient budget allocated for infrastructure and development');
        }
        if (text.includes('timeline') || text.includes('month')) {
            assumptions.push('Timeline estimates based on ideal development conditions');
        }
        if (text.includes('user') || text.includes('concurrent')) {
            assumptions.push('User growth patterns are predictable and gradual');
        }
        assumptions.push('Third-party services maintain stable APIs');
        assumptions.push('Regulatory requirements remain consistent');
        return assumptions.slice(0, 5); // Limit to top 5 assumptions
    }
    extractTradeoffs(solution, components) {
        const tradeoffs = [];
        const text = (solution + ' ' + components.join(' ')).toLowerCase();
        if (text.includes('microservice')) {
            tradeoffs.push('Complexity vs Scalability: Microservices increase operational complexity but enable independent scaling');
        }
        if (text.includes('consistency') || text.includes('eventual')) {
            tradeoffs.push('Consistency vs Performance: Eventual consistency improves performance but complicates data management');
        }
        if (text.includes('cache') || text.includes('redis')) {
            tradeoffs.push('Memory vs Speed: Caching improves response times but increases memory usage');
        }
        if (text.includes('real-time')) {
            tradeoffs.push('Features vs Complexity: Real-time features enhance UX but increase system complexity');
        }
        if (text.includes('security')) {
            tradeoffs.push('Security vs Usability: Enhanced security measures may impact user experience');
        }
        return tradeoffs.slice(0, 4); // Limit to top 4 tradeoffs
    }
    generateMetrics(processingTime, confidence, traceSteps, toolsUsed) {
        return {
            processing_time_ms: processingTime,
            confidence_score: confidence,
            cognitive_steps_executed: traceSteps,
            tools_invoked: toolsUsed,
            complexity_score: Math.min(traceSteps / 10, 1.0),
            efficiency_ratio: confidence / (processingTime / 1000),
            timestamp: new Date().toISOString()
        };
    }
    extractArchitecture(solution, components) {
        const services = [];
        const databases = [];
        const connections = [];
        const text = (solution + ' ' + components.join(' ')).toLowerCase();
        // Extract services
        if (text.includes('user service'))
            services.push({ name: 'User Service', type: 'microservice' });
        if (text.includes('document service'))
            services.push({ name: 'Document Service', type: 'microservice' });
        if (text.includes('collaboration service'))
            services.push({ name: 'Collaboration Service', type: 'microservice' });
        if (text.includes('notification service'))
            services.push({ name: 'Notification Service', type: 'microservice' });
        if (text.includes('api gateway'))
            services.push({ name: 'API Gateway', type: 'gateway' });
        // Extract databases
        if (text.includes('postgresql'))
            databases.push({ name: 'PostgreSQL', type: 'relational' });
        if (text.includes('mongodb'))
            databases.push({ name: 'MongoDB', type: 'document' });
        if (text.includes('redis'))
            databases.push({ name: 'Redis', type: 'cache' });
        if (text.includes('elasticsearch'))
            databases.push({ name: 'Elasticsearch', type: 'search' });
        // Generate basic connections
        if (services.length > 1) {
            connections.push({ from: 'S0', to: 'S1' });
            if (services.length > 2)
                connections.push({ from: 'S1', to: 'S2' });
        }
        if (databases.length > 0 && services.length > 0) {
            connections.push({ from: 'S0', to: 'DB0' });
        }
        return { services, databases, connections };
    }
    extractComponents(solution, components) {
        const extractedComponents = [];
        const text = (solution + ' ' + components.join(' ')).toLowerCase();
        if (text.includes('user service')) {
            extractedComponents.push({
                name: 'User Service',
                type: 'microservice',
                description: 'Handles user authentication and authorization',
                dependencies: ['Database', 'JWT Library'],
                technologies: ['Node.js', 'Express', 'PostgreSQL']
            });
        }
        if (text.includes('document service')) {
            extractedComponents.push({
                name: 'Document Service',
                type: 'microservice',
                description: 'Manages document CRUD operations and versioning',
                dependencies: ['Database', 'Storage'],
                technologies: ['Node.js', 'MongoDB', 'GridFS']
            });
        }
        if (text.includes('api gateway')) {
            extractedComponents.push({
                name: 'API Gateway',
                type: 'infrastructure',
                description: 'Routes requests and handles cross-cutting concerns',
                dependencies: ['Load Balancer'],
                technologies: ['Kong', 'NGINX']
            });
        }
        if (text.includes('database') && extractedComponents.length === 0) {
            extractedComponents.push({
                name: 'Database Layer',
                type: 'data',
                description: 'Data persistence and retrieval',
                dependencies: [],
                technologies: ['PostgreSQL', 'Redis']
            });
        }
        return extractedComponents;
    }
    // Simulated Internal "Tools" (placeholder implementations)
    _internal_web_fetch(url) {
        console.log(`_internal_web_fetch called for URL: ${url}`);
        return `Simulated content from ${url}: This is placeholder content for web fetch.`;
    }
    _internal_google_search(query) {
        console.log(`_internal_google_search called for query: ${query}`);
        return {
            results: [
                { title: `Result 1 for ${query}`, url: `http://example.com/1?q=${query}` },
                { title: `Result 2 for ${query}`, url: `http://example.com/2?q=${query}` }
            ]
        };
    }
    _internal_deep_analysis(text) {
        console.log(`_internal_deep_analysis called for text: ${text.substring(0, 50)}...`);
        const entities = text.match(/\b[A-Z][a-z]+\b/g) || [];
        const concepts = this.extractConcepts(text); // Reuse existing concept extraction
        return { entities: entities.slice(0, 3), concepts: concepts.slice(0, 3) };
    }
    _internal_summarize(text, maxLength, role) {
        console.log(`_internal_summarize called for text: ${text.substring(0, 50)}... for role: ${role || 'general'}`);
        const sentences = text.split('. ').filter(s => s.trim().length > 0);
        let summarySentences = [];
        let currentLength = 0;
        const roleKeywords = {
            'project manager': ['timeline', 'budget', 'resource', 'scope', 'milestone', 'risk', 'status', 'stakeholder', 'progress'],
            'security engineer': ['security', 'vulnerability', 'authentication', 'authorization', 'encryption', 'compliance', 'threat', 'exploit', 'audit'],
            'developer': ['code', 'implementation', 'api', 'bug', 'feature', 'refactor', 'framework', 'library', 'test', 'deploy'],
            'qa engineer': ['test', 'bug', 'defect', 'quality', 'coverage', 'regression', 'scenario', 'validation', 'verify'],
            'devops engineer': ['deploy', 'pipeline', 'ci/cd', 'kubernetes', 'docker', 'infrastructure', 'monitor', 'log', 'scale', 'uptime']
        };
        const keywords = role ? roleKeywords[role.toLowerCase()] || [] : [];
        // Prioritize sentences containing role-specific keywords
        if (keywords.length > 0) {
            const prioritizedSentences = sentences.filter(sentence => keywords.some(keyword => sentence.toLowerCase().includes(keyword)));
            const otherSentences = sentences.filter(sentence => !keywords.some(keyword => sentence.toLowerCase().includes(keyword)));
            // Take some prioritized sentences first, then fill with others
            for (const sentence of prioritizedSentences) {
                const words = sentence.split(' ');
                if (currentLength + words.length <= maxLength) {
                    summarySentences.push(sentence);
                    currentLength += words.length;
                }
                else {
                    break;
                }
            }
            if (currentLength < maxLength) {
                for (const sentence of otherSentences) {
                    const words = sentence.split(' ');
                    if (currentLength + words.length <= maxLength) {
                        summarySentences.push(sentence);
                        currentLength += words.length;
                    }
                    else {
                        break;
                    }
                }
            }
        }
        else {
            // Original summarization logic for general role
            for (const sentence of sentences) {
                const words = sentence.split(' ');
                if (currentLength + words.length <= maxLength) {
                    summarySentences.push(sentence);
                    currentLength += words.length;
                }
                else {
                    break;
                }
            }
        }
        let finalSummary = summarySentences.join('. ');
        if (finalSummary.length > 0 && !finalSummary.endsWith('.')) {
            finalSummary += '.';
        }
        return finalSummary;
    }
    _internal_sentiment(text) {
        console.log(`_internal_sentiment called for text: ${text.substring(0, 50)}...`);
        const lowerText = text.toLowerCase();
        const positiveWords = ['good', 'great', 'excellent', 'positive', 'happy', 'success', 'advantage'];
        const negativeWords = ['bad', 'poor', 'terrible', 'negative', 'sad', 'failure', 'disadvantage'];
        let score = 0;
        positiveWords.forEach(word => {
            if (lowerText.includes(word))
                score++;
        });
        negativeWords.forEach(word => {
            if (lowerText.includes(word))
                score--;
        });
        if (score > 0)
            return 'positive';
        if (score < 0)
            return 'negative';
        return 'neutral';
    }
    _internal_extract_key_concepts(text) {
        console.log(`_internal_extract_key_concepts called for text: ${text.substring(0, 50)}...`);
        const words = text.toLowerCase().split(/\s+/).filter(word => word.length > 3);
        const wordCounts = {};
        words.forEach(word => {
            wordCounts[word] = (wordCounts[word] || 0) + 1;
        });
        return Object.entries(wordCounts)
            .sort(([, countA], [, countB]) => countB - countA)
            .slice(0, 5)
            .map(([word]) => word);
    }
    _internal_detect_tone(text) {
        console.log(`_internal_detect_tone called for text: ${text.substring(0, 50)}...`);
        const lowerText = text.toLowerCase();
        if (lowerText.includes('asap') || lowerText.includes('urgent') || lowerText.includes('immediately')) {
            return 'urgent';
        }
        if (lowerText.includes('hello there') || lowerText.includes('hey') || lowerText.includes('lol')) {
            return 'informal';
        }
        if (lowerText.includes('therefore') || lowerText.includes('consequently') || lowerText.includes('pursuant to')) {
            return 'formal';
        }
        if (lowerText.includes('information') || lowerText.includes('details') || lowerText.includes('explain')) {
            return 'informative';
        }
        return 'neutral';
    }
    validateThoughtData(input) {
        const data = input;
        if (!data.thought || typeof data.thought !== 'string') {
            throw new Error('Invalid thought: must be a string');
        }
        if (!data.thoughtNumber || typeof data.thoughtNumber !== 'number') {
            throw new Error('Invalid thoughtNumber: must be a number');
        }
        if (!data.totalThoughts || typeof data.totalThoughts !== 'number') {
            throw new Error('Invalid totalThoughts: must be a number');
        }
        if (typeof data.nextThoughtNeeded !== 'boolean') {
            throw new Error('Invalid nextThoughtNeeded: must be a boolean');
        }
        return {
            thought: data.thought,
            thoughtNumber: data.thoughtNumber,
            totalThoughts: data.totalThoughts,
            nextThoughtNeeded: data.nextThoughtNeeded,
            isRevision: data.isRevision,
            revisesThought: data.revisesThought,
            branchFromThought: data.branchFromThought,
            branchId: data.branchId,
            needsMoreThoughts: data.needsMoreThoughts,
        };
    }
    formatThought(thoughtData) {
        const { thoughtNumber, totalThoughts, thought, isRevision, revisesThought, branchFromThought, branchId } = thoughtData;
        let prefix = '';
        let context = '';
        if (isRevision) {
            prefix = chalk.yellow('🔄 Revision');
            context = ` (revising thought ${revisesThought})`;
        }
        else if (branchFromThought) {
            prefix = chalk.green('🌿 Branch');
            context = ` (from thought ${branchFromThought}, ID: ${branchId})`;
        }
        else {
            prefix = chalk.blue('💭 Thought');
            context = '';
        }
        const header = `${prefix} ${thoughtNumber}/${totalThoughts}${context}`;
        const border = '─'.repeat(Math.max(header.length, thought.length) + 4);
        return `
┌${border}┐
│ ${header} │
├${border}┤
│ ${thought.padEnd(border.length - 2)} │
└${border}┘`;
    }
    analyzeContext(thought) {
        // Analyze thought content to determine context
        if (!thought || typeof thought !== 'string') {
            return {
                domain: 'general',
                complexity: 'medium',
                keywords: [],
                relatedConcepts: [],
                confidence: 0.5
            };
        }
        const words = (typeof thought === 'string' ? thought : String(thought)).toLowerCase().split(/\s+/);
        const keywords = words.filter(word => word.length > 3);
        // Enhanced domain detection logic with coding support
        const domains = {
            'frontend': ['react', 'vue', 'angular', 'javascript', 'typescript', 'html', 'css', 'dom', 'component', 'ui', 'ux'],
            'backend': ['server', 'api', 'database', 'node', 'express', 'django', 'flask', 'spring', 'microservice', 'rest', 'graphql'],
            'mobile': ['ios', 'android', 'react-native', 'flutter', 'swift', 'kotlin', 'mobile', 'app'],
            'devops': ['docker', 'kubernetes', 'aws', 'azure', 'gcp', 'deployment', 'infrastructure', 'pipeline', 'ci/cd'],
            'data-science': ['python', 'pandas', 'numpy', 'tensorflow', 'pytorch', 'machine-learning', 'ai', 'data', 'model'],
            'systems': ['performance', 'scalability', 'concurrency', 'threading', 'memory', 'optimization', 'distributed'],
            'security': ['authentication', 'authorization', 'encryption', 'vulnerability', 'security', 'oauth', 'jwt'],
            'technical': ['algorithm', 'code', 'function', 'class', 'method', 'variable', 'loop', 'condition', 'recursion'],
            'mathematical': ['equation', 'formula', 'calculate', 'proof', 'theorem', 'complexity', 'big-o'],
            'business': ['strategy', 'market', 'revenue', 'customer', 'profit', 'requirements', 'stakeholder'],
            'creative': ['design', 'artistic', 'creative', 'aesthetic', 'visual', 'pattern', 'architecture']
        };
        let detectedDomain = 'general';
        let maxMatches = 0;
        for (const [domain, domainKeywords] of Object.entries(domains)) {
            const matches = keywords.filter(k => domainKeywords.includes(k)).length;
            if (matches > maxMatches) {
                maxMatches = matches;
                detectedDomain = domain;
            }
        }
        return {
            domain: detectedDomain,
            complexity: this.assessComplexity(thought),
            keywords: keywords.slice(0, 10),
            relatedConcepts: this.extractConcepts(thought),
            confidence: Math.min(maxMatches / 3, 1)
        };
    }
    assessComplexity(thought) {
        const complexityIndicators = ['however', 'although', 'furthermore', 'consequently', 'nevertheless'];
        const matches = complexityIndicators.filter(indicator => thought.toLowerCase().includes(indicator)).length;
        if (matches >= 2)
            return 'high';
        if (matches >= 1)
            return 'medium';
        return 'low';
    }
    generateAbstractions(thought, thoughtNumber) {
        const abstractions = {};
        // Level 0: Concrete details
        abstractions[0] = this.extractConcreteDetails(thought);
        // Level 1: Immediate implications
        abstractions[1] = this.identifyImplications(thought);
        // Level 2: Patterns and relationships
        abstractions[2] = this.identifyPatterns(thought);
        // Level 3: Principles and rules
        abstractions[3] = this.extractPrinciples(thought);
        // Level 4: Meta-concepts
        abstractions[4] = this.identifyMetaConcepts(thought);
        // Level 5: Philosophical/theoretical frameworks
        abstractions[5] = this.identifyFrameworks(thought);
        return abstractions;
    }
    extractConcreteDetails(thought) {
        // Extract specific facts, numbers, names
        const details = thought.match(/\b\d+\b|\b[A-Z][a-z]+\b/g) || [];
        return `Concrete elements: ${details.join(', ')}`;
    }
    identifyImplications(thought) {
        // Look for cause-effect relationships
        const implications = []; // Explicitly type as string[]
        if (thought.includes('because') || thought.includes('therefore') || thought.includes('thus')) {
            implications.push('Causal relationship identified');
        }
        if (thought.includes('leads to') || thought.includes('results in')) {
            implications.push('Sequential consequence identified');
        }
        return implications.join('; ') || 'No clear implications identified';
    }
    extractConcepts(thought) {
        // Extract key concepts using simple NLP techniques
        const concepts = [];
        const words = thought.toLowerCase().split(/\s+/);
        // Look for noun phrases and important terms
        const importantTerms = words.filter(word => word.length > 4 &&
            !['however', 'therefore', 'because', 'although', 'furthermore'].includes(word));
        // Extract capitalized terms (likely proper nouns or concepts)
        const capitalizedTerms = thought.match(/\b[A-Z][a-zA-Z]+\b/g) || [];
        concepts.push(...importantTerms.slice(0, 5));
        concepts.push(...capitalizedTerms.map(term => term.toLowerCase()));
        return [...new Set(concepts)]; // Remove duplicates
    }
    identifyPatterns(thought) {
        const patterns = [];
        // Identify comparison patterns
        if (thought.includes('similar to') || thought.includes('like') || thought.includes('compared to')) {
            patterns.push('Comparison pattern identified');
        }
        // Identify sequence patterns
        if (thought.includes('first') || thought.includes('then') || thought.includes('finally')) {
            patterns.push('Sequential pattern identified');
        }
        // Identify conditional patterns
        if (thought.includes('if') || thought.includes('when') || thought.includes('unless')) {
            patterns.push('Conditional pattern identified');
        }
        // Identify hierarchical patterns
        if (thought.includes('above') || thought.includes('below') || thought.includes('under')) {
            patterns.push('Hierarchical pattern identified');
        }
        return patterns.join('; ') || 'No clear patterns identified';
    }
    extractPrinciples(thought) {
        const principles = [];
        // Look for rule-like statements
        if (thought.includes('always') || thought.includes('never') || thought.includes('must')) {
            principles.push('Absolute rule identified');
        }
        // Look for general principles
        if (thought.includes('generally') || thought.includes('typically') || thought.includes('usually')) {
            principles.push('General principle identified');
        }
        // Look for best practices
        if (thought.includes('best practice') || thought.includes('recommend') || thought.includes('should')) {
            principles.push('Best practice identified');
        }
        return principles.join('; ') || 'No clear principles identified';
    }
    identifyMetaConcepts(thought) {
        const metaConcepts = [];
        // Identify meta-cognitive concepts
        if (thought.includes('thinking about') || thought.includes('considering') || thought.includes('analyzing')) {
            metaConcepts.push('Meta-cognitive process identified');
        }
        // Identify methodological concepts
        if (thought.includes('approach') || thought.includes('method') || thought.includes('strategy')) {
            metaConcepts.push('Methodological concept identified');
        }
        // Identify abstraction concepts
        if (thought.includes('concept') || thought.includes('idea') || thought.includes('notion')) {
            metaConcepts.push('Abstract concept identified');
        }
        return metaConcepts.join('; ') || 'No clear meta-concepts identified';
    }
    identifyFrameworks(thought) {
        const frameworks = [];
        // Identify theoretical frameworks
        const theoryKeywords = ['theory', 'model', 'framework', 'paradigm', 'philosophy'];
        const hasTheory = theoryKeywords.some(keyword => thought.toLowerCase().includes(keyword));
        if (hasTheory) {
            frameworks.push('Theoretical framework identified');
        }
        // Identify system thinking
        if (thought.includes('system') || thought.includes('holistic') || thought.includes('interconnected')) {
            frameworks.push('Systems thinking framework identified');
        }
        // Identify process frameworks
        if (thought.includes('process') || thought.includes('workflow') || thought.includes('methodology')) {
            frameworks.push('Process framework identified');
        }
        return frameworks.join('; ') || 'No clear frameworks identified';
    }
    assessThoughtQuality(thought, thoughtNumber) {
        const coherence = this.measureCoherence(thought, thoughtNumber);
        const relevance = this.measureRelevance(thought);
        const novelty = this.measureNovelty(thought);
        const depth = this.measureDepth(thought);
        const clarity = this.measureClarity(thought);
        const overallScore = (coherence + relevance + novelty + depth + clarity) / 5;
        return { coherence, relevance, novelty, depth, clarity, overallScore };
    }
    measureCoherence(thought, thoughtNumber) {
        if (thoughtNumber === 1)
            return 1.0; // First thought is always coherent with itself
        const previousThought = this.thoughtHistory[thoughtNumber - 2]?.thought || '';
        const sharedTerms = this.findSharedTerms(thought, previousThought);
        const logicalConnectors = ['therefore', 'however', 'furthermore', 'consequently'].filter(connector => thought.toLowerCase().includes(connector)).length;
        return Math.min((sharedTerms.length * 0.2) + (logicalConnectors * 0.3), 1.0);
    }
    measureRelevance(thought) {
        const contextKeywords = this.contextData.keywords;
        const thoughtWords = thought.toLowerCase().split(/\s+/);
        const relevantTerms = thoughtWords.filter(word => contextKeywords.includes(word) && word.length > 3);
        return Math.min(relevantTerms.length * 0.2, 1.0);
    }
    measureNovelty(thought) {
        const thoughtWords = new Set(thought.toLowerCase().split(/\s+/).filter(w => w.length > 3));
        const historicalWords = new Set();
        this.thoughtHistory.forEach(t => {
            t.thought.toLowerCase().split(/\s+/).forEach(word => {
                if (word.length > 3)
                    historicalWords.add(word);
            });
        });
        const newWords = Array.from(thoughtWords).filter(word => !historicalWords.has(word));
        return Math.min(newWords.length * 0.1, 1.0);
    }
    measureDepth(thought) {
        const depthIndicators = [
            'because', 'therefore', 'implies', 'suggests', 'indicates',
            'underlying', 'fundamental', 'root cause', 'deeper'
        ];
        const matches = depthIndicators.filter(indicator => thought.toLowerCase().includes(indicator)).length;
        return Math.min(matches * 0.25, 1.0);
    }
    measureClarity(thought) {
        const sentences = thought.split(/[.!?]+/).filter(s => s.trim().length > 0);
        const avgSentenceLength = sentences.reduce((sum, s) => sum + s.split(/\s+/).length, 0) / sentences.length;
        // Optimal sentence length is around 15-20 words
        const clarityScore = 1.0 - Math.abs(avgSentenceLength - 17.5) * 0.02;
        return Math.max(Math.min(clarityScore, 1.0), 0.1);
    }
    findSharedTerms(thought1, thought2) {
        const words1 = new Set(thought1.toLowerCase().split(/\s+/).filter(w => w.length > 3));
        const words2 = new Set(thought2.toLowerCase().split(/\s+/).filter(w => w.length > 3));
        return Array.from(words1).filter(word => words2.has(word));
    }
    generateThoughtSuggestions() {
        const suggestions = [];
        const lastThought = this.thoughtHistory[this.thoughtHistory.length - 1];
        if (!lastThought)
            return suggestions;
        // Analyze gaps in reasoning
        const gaps = this.identifyReasoningGaps();
        gaps.forEach(gap => {
            suggestions.push({
                type: 'clarify',
                suggestion: `Consider clarifying: ${gap}`,
                priority: 0.8,
                reasoning: 'Identified gap in reasoning chain'
            });
        });
        // Suggest challenging assumptions
        const assumptions = this.identifyAssumptions(lastThought.thought);
        assumptions.forEach(assumption => {
            suggestions.push({
                type: 'challenge',
                suggestion: `Challenge the assumption that: ${assumption}`,
                priority: 0.7,
                reasoning: 'Identified unchallenged assumption'
            });
        });
        // Suggest synthesis if multiple concepts present
        if (this.thoughtHistory.length >= 3) {
            suggestions.push({
                type: 'synthesize',
                suggestion: 'Consider synthesizing the key insights from previous thoughts',
                priority: 0.9,
                reasoning: 'Multiple thoughts available for synthesis'
            });
        }
        // Suggest exploration of alternative approaches
        if (this.contextData.complexity === 'high') {
            suggestions.push({
                type: 'explore',
                suggestion: 'Consider exploring alternative approaches or perspectives',
                priority: 0.6,
                reasoning: 'High complexity suggests multiple valid approaches'
            });
        }
        // Suggest validation if hypothesis present
        const hasHypothesis = lastThought.thought.toLowerCase().includes('hypothesis') ||
            lastThought.thought.toLowerCase().includes('theory') ||
            lastThought.thought.toLowerCase().includes('propose');
        if (hasHypothesis) {
            suggestions.push({
                type: 'validate',
                suggestion: 'Consider validating the hypothesis with evidence or testing',
                priority: 0.85,
                reasoning: 'Hypothesis identified that needs validation'
            });
        }
        return suggestions.sort((a, b) => b.priority - a.priority);
    }
    identifyReasoningGaps() {
        const gaps = [];
        // Check for missing logical connections
        for (let i = 1; i < this.thoughtHistory.length; i++) {
            const current = this.thoughtHistory[i].thought;
            const previous = this.thoughtHistory[i - 1].thought;
            const hasLogicalConnection = ['therefore', 'because', 'thus', 'consequently', 'however', 'but'].some(connector => current.toLowerCase().includes(connector));
            if (!hasLogicalConnection && this.findSharedTerms(current, previous).length < 2) {
                gaps.push(`Connection between thought ${i} and ${i + 1}`);
            }
        }
        // Check for undefined terms
        const allWords = this.thoughtHistory.flatMap(t => t.thought.toLowerCase().split(/\s+/));
        const technicalTerms = allWords.filter(word => word.length > 6 &&
            !['however', 'therefore', 'because', 'although', 'furthermore'].includes(word));
        const undefinedTerms = [...new Set(technicalTerms)].filter(term => {
            const definitionFound = this.thoughtHistory.some(t => t.thought.toLowerCase().includes(`${term} is`) ||
                t.thought.toLowerCase().includes(`${term} means`) ||
                t.thought.toLowerCase().includes(`define ${term}`));
            return !definitionFound;
        });
        if (undefinedTerms.length > 0) {
            gaps.push(`Undefined terms: ${undefinedTerms.slice(0, 3).join(', ')}`);
        }
        return gaps;
    }
    identifyAssumptions(thought) {
        const assumptions = [];
        // Look for assumption indicators
        const assumptionPatterns = [
            /assuming that (.*?)(?:\.|,|$)/gi,
            /given that (.*?)(?:\.|,|$)/gi,
            /if we assume (.*?)(?:\.|,|$)/gi,
            /presuppose (.*?)(?:\.|,|$)/gi
        ];
        assumptionPatterns.forEach(pattern => {
            const matches = thought.match(pattern);
            if (matches) {
                matches.forEach(match => {
                    assumptions.push(match.replace(pattern, '$1').trim());
                });
            }
        });
        // Look for implicit assumptions (statements presented as facts without evidence)
        const sentences = thought.split(/[.!?]+/).filter(s => s.trim().length > 0);
        sentences.forEach(sentence => {
            const hasEvidence = ['research shows', 'studies indicate', 'data suggests', 'evidence shows'].some(phrase => sentence.toLowerCase().includes(phrase));
            const isDefinitive = ['always', 'never', 'all', 'every', 'must'].some(word => sentence.toLowerCase().includes(word));
            if (isDefinitive && !hasEvidence && sentence.trim().length > 20) {
                assumptions.push(sentence.trim().substring(0, 50) + '...');
            }
        });
        return assumptions.slice(0, 3); // Limit to top 3 assumptions
    }
    updateKnowledgeGraph(thought, thoughtNumber) {
        // Extract concepts and add to knowledge graph
        const concepts = this.extractConcepts(thought);
        concepts.forEach(concept => {
            this.knowledgeGraph.addConcept(concept, 'concept', thoughtNumber);
        });
        // Identify relationships between concepts
        for (let i = 0; i < concepts.length - 1; i++) {
            for (let j = i + 1; j < concepts.length; j++) {
                const relationship = this.identifyRelationship(concepts[i], concepts[j], thought);
                if (relationship) {
                    this.knowledgeGraph.addRelationship(concepts[i], concepts[j], relationship, thoughtNumber);
                }
            }
        }
    }
    identifyRelationship(concept1, concept2, thought) {
        const text = thought.toLowerCase();
        // Look for explicit relationship indicators
        if (text.includes(`${concept1.toLowerCase()} causes ${concept2.toLowerCase()}`)) {
            return 'causes';
        }
        if (text.includes(`${concept1.toLowerCase()} leads to ${concept2.toLowerCase()}`)) {
            return 'leads_to';
        }
        if (text.includes(`${concept1.toLowerCase()} is similar to ${concept2.toLowerCase()}`)) {
            return 'similar_to';
        }
        if (text.includes(`${concept1.toLowerCase()} depends on ${concept2.toLowerCase()}`)) {
            return 'depends_on';
        }
        if (text.includes(`${concept1.toLowerCase()} includes ${concept2.toLowerCase()}`)) {
            return 'includes';
        }
        // Default relationship if concepts appear together
        return 'related_to';
    }
    analyzeCode(thought) {
        const text = thought.toLowerCase();
        // Detect programming language
        const languages = {
            'javascript': ['javascript', 'js', 'node', 'npm', 'react', 'vue', 'angular'],
            'typescript': ['typescript', 'ts', 'interface', 'type', 'generic'],
            'python': ['python', 'py', 'pandas', 'numpy', 'django', 'flask', 'def'],
            'java': ['java', 'class', 'public', 'private', 'static', 'spring'],
            'csharp': ['c#', 'csharp', 'dotnet', '.net', 'asp.net'],
            'cpp': ['c++', 'cpp', 'iostream', 'vector', 'template'],
            'rust': ['rust', 'cargo', 'trait', 'impl', 'ownership'],
            'go': ['golang', 'go', 'goroutine', 'channel', 'interface'],
            'sql': ['sql', 'select', 'insert', 'update', 'delete', 'database'],
            'html': ['html', 'div', 'span', 'element', 'tag'],
            'css': ['css', 'selector', 'property', 'flexbox', 'grid']
        };
        let detectedLanguage = 'general';
        let maxMatches = 0;
        for (const [lang, keywords] of Object.entries(languages)) {
            const matches = keywords.filter(keyword => text.includes(keyword)).length;
            if (matches > maxMatches) {
                maxMatches = matches;
                detectedLanguage = lang;
            }
        }
        // Analyze complexity indicators
        const complexityIndicators = {
            'linear': ['loop', 'iterate', 'for', 'while', 'foreach'],
            'logarithmic': ['binary search', 'divide and conquer', 'tree traversal'],
            'quadratic': ['nested loop', 'bubble sort', 'selection sort'],
            'exponential': ['recursive', 'backtracking', 'brute force', 'permutation']
        };
        let complexity = 'unknown';
        let maxComplexityMatches = 0;
        for (const [comp, indicators] of Object.entries(complexityIndicators)) {
            const matches = indicators.filter(indicator => text.includes(indicator)).length;
            if (matches > maxComplexityMatches) {
                maxComplexityMatches = matches;
                complexity = comp;
            }
        }
        // Identify programming patterns
        const patterns = this.identifyCodePatterns(thought);
        // Detect code smells
        const codeSmells = this.detectCodeSmells(thought);
        // Generate coding suggestions
        const suggestions = this.generateCodingSuggestions(thought, detectedLanguage);
        // Identify architectural concepts
        const architecturalConcepts = this.identifyArchitecturalConcepts(thought);
        return {
            language: detectedLanguage,
            complexity,
            patterns,
            codeSmells,
            suggestions,
            architecturalConcepts
        };
    }
    identifyCodePatterns(thought) {
        const patterns = [];
        const text = thought.toLowerCase();
        // Design patterns
        const designPatterns = [
            'singleton', 'factory', 'observer', 'strategy', 'decorator', 'adapter',
            'facade', 'proxy', 'command', 'state', 'visitor', 'builder'
        ];
        designPatterns.forEach(pattern => {
            if (text.includes(pattern)) {
                patterns.push(`${pattern.charAt(0).toUpperCase() + pattern.slice(1)} pattern detected`);
            }
        });
        // Architectural patterns
        if (text.includes('mvc') || text.includes('model-view-controller')) {
            patterns.push('MVC architecture pattern');
        }
        if (text.includes('microservice') || text.includes('micro-service')) {
            patterns.push('Microservices architecture pattern');
        }
        if (text.includes('rest') || text.includes('restful')) {
            patterns.push('REST API pattern');
        }
        if (text.includes('event-driven') || text.includes('event sourcing')) {
            patterns.push('Event-driven architecture pattern');
        }
        // Programming paradigms
        if (text.includes('functional') || text.includes('pure function')) {
            patterns.push('Functional programming paradigm');
        }
        if (text.includes('object-oriented') || text.includes('oop')) {
            patterns.push('Object-oriented programming paradigm');
        }
        return patterns;
    }
    detectCodeSmells(thought) {
        const smells = [];
        const text = thought.toLowerCase();
        // Common code smells
        if (text.includes('long method') || text.includes('big function')) {
            smells.push('Long method detected');
        }
        if (text.includes('duplicate') || text.includes('copy')) {
            smells.push('Possible code duplication');
        }
        if (text.includes('god class') || text.includes('large class')) {
            smells.push('God class anti-pattern');
        }
        if (text.includes('magic number') || text.includes('hardcode')) {
            smells.push('Magic numbers detected');
        }
        if (text.includes('deep nesting') || text.includes('nested if')) {
            smells.push('Deep nesting complexity');
        }
        if (text.includes('tight coupling') || text.includes('dependency')) {
            smells.push('Tight coupling concern');
        }
        return smells;
    }
    generateCodingSuggestions(thought, language) {
        const suggestions = [];
        const text = thought.toLowerCase();
        // Language-specific suggestions
        if (language === 'javascript' || language === 'typescript') {
            if (text.includes('callback') && !text.includes('promise') && !text.includes('async')) {
                suggestions.push('Consider using Promises or async/await instead of callbacks');
            }
            if (text.includes('var ') && !text.includes('let') && !text.includes('const')) {
                suggestions.push('Use let or const instead of var for better scoping');
            }
        }
        if (language === 'python') {
            if (text.includes('loop') && !text.includes('comprehension')) {
                suggestions.push('Consider using list comprehensions for better Pythonic code');
            }
            if (text.includes('exception') && !text.includes('specific')) {
                suggestions.push('Use specific exception types instead of bare except clauses');
            }
        }
        // General coding suggestions
        if (text.includes('performance') || text.includes('slow')) {
            suggestions.push('Consider profiling to identify performance bottlenecks');
        }
        if (text.includes('test') && !text.includes('unit test')) {
            suggestions.push('Implement unit tests for better code reliability');
        }
        if (text.includes('error') && !text.includes('handling')) {
            suggestions.push('Add proper error handling and logging');
        }
        if (text.includes('security') || text.includes('vulnerable')) {
            suggestions.push('Conduct security review and implement input validation');
        }
        return suggestions;
    }
    identifyArchitecturalConcepts(thought) {
        const concepts = [];
        const text = thought.toLowerCase();
        // Architectural concepts
        const architecturalTerms = [
            'scalability', 'modularity', 'separation of concerns', 'single responsibility',
            'dependency injection', 'inversion of control', 'solid principles',
            'clean architecture', 'hexagonal architecture', 'onion architecture',
            'domain-driven design', 'cqrs', 'event sourcing', 'saga pattern'
        ];
        architecturalTerms.forEach(term => {
            if (text.includes(term)) {
                concepts.push(term.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '));
            }
        });
        return concepts;
    }
    generateSoftwareEngineeringInsights(thought) {
        const text = thought.toLowerCase();
        // Design patterns
        const designPatterns = [];
        const commonPatterns = [
            'factory', 'singleton', 'observer', 'strategy', 'decorator', 'adapter',
            'facade', 'proxy', 'command', 'state', 'visitor', 'builder', 'prototype'
        ];
        commonPatterns.forEach(pattern => {
            if (text.includes(pattern)) {
                designPatterns.push(`${pattern.charAt(0).toUpperCase() + pattern.slice(1)} Pattern`);
            }
        });
        // SOLID principles
        const principles = [];
        if (text.includes('single responsibility') || text.includes('srp')) {
            principles.push('Single Responsibility Principle');
        }
        if (text.includes('open closed') || text.includes('ocp')) {
            principles.push('Open/Closed Principle');
        }
        if (text.includes('liskov substitution') || text.includes('lsp')) {
            principles.push('Liskov Substitution Principle');
        }
        if (text.includes('interface segregation') || text.includes('isp')) {
            principles.push('Interface Segregation Principle');
        }
        if (text.includes('dependency inversion') || text.includes('dip')) {
            principles.push('Dependency Inversion Principle');
        }
        // Best practices
        const bestPractices = [];
        if (text.includes('code review') || text.includes('peer review')) {
            bestPractices.push('Code review implementation');
        }
        if (text.includes('unit test') || text.includes('tdd')) {
            bestPractices.push('Test-driven development');
        }
        if (text.includes('documentation') || text.includes('comment')) {
            bestPractices.push('Code documentation');
        }
        if (text.includes('version control') || text.includes('git')) {
            bestPractices.push('Version control usage');
        }
        // Anti-patterns
        const antiPatterns = [];
        if (text.includes('god class') || text.includes('god object')) {
            antiPatterns.push('God Class anti-pattern');
        }
        if (text.includes('spaghetti code') || text.includes('tightly coupled')) {
            antiPatterns.push('Spaghetti Code anti-pattern');
        }
        if (text.includes('copy paste') || text.includes('duplicate')) {
            antiPatterns.push('Copy-Paste Programming anti-pattern');
        }
        // Refactoring opportunities
        const refactoringOpportunities = [];
        if (text.includes('extract method') || text.includes('long method')) {
            refactoringOpportunities.push('Extract Method refactoring');
        }
        if (text.includes('rename') || text.includes('unclear name')) {
            refactoringOpportunities.push('Rename Variable/Method refactoring');
        }
        if (text.includes('duplicate') || text.includes('similar code')) {
            refactoringOpportunities.push('Extract Common Functionality refactoring');
        }
        // Testing strategies
        const testingStrategies = [];
        if (text.includes('unit test') || text.includes('unit testing')) {
            testingStrategies.push('Unit Testing');
        }
        if (text.includes('integration test') || text.includes('integration testing')) {
            testingStrategies.push('Integration Testing');
        }
        if (text.includes('e2e') || text.includes('end-to-end')) {
            testingStrategies.push('End-to-End Testing');
        }
        if (text.includes('mock') || text.includes('stub')) {
            testingStrategies.push('Test Doubles (Mocks/Stubs)');
        }
        return {
            designPatterns,
            principles,
            bestPractices,
            antiPatterns,
            refactoringOpportunities,
            testingStrategies
        };
    }
    processThought(input) {
        try {
            const validatedInput = this.validateThoughtData(input);
            if (validatedInput.thoughtNumber > validatedInput.totalThoughts) {
                validatedInput.totalThoughts = validatedInput.thoughtNumber;
            }
            this.thoughtHistory.push(validatedInput);
            if (validatedInput.branchFromThought && validatedInput.branchId) {
                if (!this.branches[validatedInput.branchId]) {
                    this.branches[validatedInput.branchId] = [];
                }
                this.branches[validatedInput.branchId].push(validatedInput);
            }
            if (!this.disableThoughtLogging) {
                const formattedThought = this.formatThought(validatedInput);
                console.error(formattedThought);
            }
            // Update context data
            this.contextData = this.analyzeContext(validatedInput.thought);
            // Generate abstractions
            const abstractions = this.generateAbstractions(validatedInput.thought, validatedInput.thoughtNumber);
            this.thoughtAbstractions[validatedInput.thoughtNumber] = {
                ...validatedInput,
                abstractionLevel: 0, // Default to concrete level
                abstractions,
                dependencies: [],
                implications: []
            };
            // Assess thought quality
            const quality = this.assessThoughtQuality(validatedInput.thought, validatedInput.thoughtNumber);
            this.thoughtQualities[validatedInput.thoughtNumber] = quality;
            // Generate thought suggestions
            const suggestions = this.generateThoughtSuggestions();
            // Update knowledge graph
            this.updateKnowledgeGraph(validatedInput.thought, validatedInput.thoughtNumber);
            // Perform code analysis if relevant
            let codeAnalysis = null;
            let softwareInsights = null;
            const isProgrammingRelated = ['frontend', 'backend', 'mobile', 'devops', 'data-science', 'systems', 'security', 'technical'].includes(this.contextData.domain);
            if (isProgrammingRelated) {
                codeAnalysis = this.analyzeCode(validatedInput.thought);
                softwareInsights = this.generateSoftwareEngineeringInsights(validatedInput.thought);
                this.codeAnalysisCache[validatedInput.thoughtNumber] = codeAnalysis;
                this.softwareInsightsCache[validatedInput.thoughtNumber] = softwareInsights;
            }
            // Get knowledge graph insights
            const insights = this.knowledgeGraph.getInsights();
            // Enhanced response with analysis including coding features
            const response = {
                thoughtNumber: validatedInput.thoughtNumber,
                totalThoughts: validatedInput.totalThoughts,
                nextThoughtNeeded: validatedInput.nextThoughtNeeded,
                branches: Object.keys(this.branches),
                thoughtHistoryLength: this.thoughtHistory.length,
                context: {
                    domain: this.contextData.domain,
                    complexity: this.contextData.complexity,
                    confidence: this.contextData.confidence,
                    keywords: this.contextData.keywords.slice(0, 5),
                    isProgrammingRelated
                },
                abstractions: abstractions,
                quality: {
                    overallScore: this.thoughtQualities[validatedInput.thoughtNumber]?.overallScore || 0,
                    coherence: this.thoughtQualities[validatedInput.thoughtNumber]?.coherence || 0,
                    relevance: this.thoughtQualities[validatedInput.thoughtNumber]?.relevance || 0,
                    depth: this.thoughtQualities[validatedInput.thoughtNumber]?.depth || 0,
                    clarity: this.thoughtQualities[validatedInput.thoughtNumber]?.clarity || 0,
                    novelty: this.thoughtQualities[validatedInput.thoughtNumber]?.novelty || 0
                },
                suggestions: suggestions.slice(0, 3), // Top 3 suggestions
                insights: insights,
                knowledgeGraphSummary: {
                    totalConcepts: this.knowledgeGraph.exportGraph().nodes.length,
                    totalRelationships: this.knowledgeGraph.exportGraph().edges.length
                }
            };
            // Add coding analysis if available
            if (codeAnalysis && softwareInsights) {
                response.codeAnalysis = {
                    language: codeAnalysis.language,
                    complexity: codeAnalysis.complexity,
                    patterns: codeAnalysis.patterns,
                    codeSmells: codeAnalysis.codeSmells,
                    suggestions: codeAnalysis.suggestions,
                    architecturalConcepts: codeAnalysis.architecturalConcepts
                };
                response.softwareEngineering = {
                    designPatterns: softwareInsights.designPatterns,
                    principles: softwareInsights.principles,
                    bestPractices: softwareInsights.bestPractices,
                    antiPatterns: softwareInsights.antiPatterns,
                    refactoringOpportunities: softwareInsights.refactoringOpportunities,
                    testingStrategies: softwareInsights.testingStrategies
                };
            }
            return {
                content: [{
                        type: "text",
                        text: JSON.stringify(response, null, 2)
                    }]
            };
        }
        catch (error) {
            return {
                content: [{
                        type: "text",
                        text: JSON.stringify({
                            error: error instanceof Error ? error.message : String(error),
                            status: 'failed'
                        }, null, 2)
                    }],
                isError: true
            };
        }
    }
    // New problem-solving methods for cognitive thinking
    detectProblemType(problemStatement) {
        const text = problemStatement.toLowerCase();
        if (text.includes('ide') || text.includes('editor') || text.includes('vscode') || text.includes('claude desktop') || text.includes('cline') || text.includes('mcp') || text.includes('model context protocol')) {
            return 'ide-enhancement';
        }
        if (text.includes('microservices') || text.includes('architecture') || text.includes('scalable') || text.includes('system design')) {
            return 'system-architecture';
        }
        if (text.includes('algorithm') || text.includes('data structure') || text.includes('complexity')) {
            return 'algorithmic';
        }
        if (text.includes('business') || text.includes('strategy') || text.includes('market') || text.includes('roi')) {
            return 'business-strategy';
        }
        if (text.includes('optimize') || text.includes('performance') || text.includes('efficiency')) {
            return 'optimization';
        }
        if (text.includes('design') || text.includes('ui') || text.includes('ux') || text.includes('interface')) {
            return 'design';
        }
        if (text.includes('security') || text.includes('authentication') || text.includes('authorization')) {
            return 'security';
        }
        if (text.includes('data') || text.includes('database') || text.includes('storage')) {
            return 'data-management';
        }
        if (text.includes('http') || text.includes('www.') || text.includes('.com') || text.includes('browser')) {
            return 'web-interaction';
        }
        return 'general-problem';
    }
    createSolutionStrategy(problemType, focusAreas) {
        const baseStrategy = [
            { type: 'decompose', focus: 'requirements-analysis' },
            { type: 'research', focus: 'domain-knowledge' },
            { type: 'design', focus: 'solution-architecture' },
            { type: 'validate', focus: 'feasibility-assessment' },
            { type: 'synthesize', focus: 'final-integration' }
        ];
        // Customize strategy based on problem type
        switch (problemType) {
            case 'ide-enhancement':
                return [
                    { type: 'decompose', focus: 'ide-requirements' },
                    { type: 'research', focus: 'mcp-integration-patterns' },
                    { type: 'design', focus: 'context-architecture' },
                    { type: 'design', focus: 'client-integration' },
                    { type: 'design', focus: 'tool-enhancement' },
                    { type: 'validate', focus: 'integration-feasibility' },
                    { type: 'synthesize', focus: 'ide-enhancement-plan' }
                ];
            case 'system-architecture':
                return [
                    { type: 'decompose', focus: 'system-requirements' },
                    { type: 'research', focus: 'architectural-patterns' },
                    { type: 'design', focus: 'component-design' },
                    { type: 'design', focus: 'database-design' },
                    { type: 'design', focus: 'integration-strategy' },
                    { type: 'design', focus: 'deployment-architecture' },
                    { type: 'validate', focus: 'scalability-analysis' },
                    { type: 'synthesize', focus: 'comprehensive-architecture' }
                ];
            case 'algorithmic':
                return [
                    { type: 'decompose', focus: 'problem-constraints' },
                    { type: 'research', focus: 'algorithmic-approaches' },
                    { type: 'design', focus: 'algorithm-design' },
                    { type: 'validate', focus: 'complexity-analysis' },
                    { type: 'synthesize', focus: 'optimized-solution' }
                ];
            case 'business-strategy':
                return [
                    { type: 'decompose', focus: 'business-objectives' },
                    { type: 'research', focus: 'market-analysis' },
                    { type: 'design', focus: 'strategic-plan' },
                    { type: 'validate', focus: 'risk-assessment' },
                    { type: 'synthesize', focus: 'actionable-strategy' }
                ];
            case 'web-interaction':
                return [
                    { type: 'research', focus: 'web-content-analysis' },
                    { type: 'design', focus: 'browser-automation-strategy' },
                    { type: 'synthesize', focus: 'web-interaction-report' }
                ];
            case 'web-interaction':
                return [
                    { type: 'research', focus: 'web-content-analysis' },
                    { type: 'design', focus: 'browser-automation-strategy' },
                    { type: 'synthesize', focus: 'web-interaction-report' }
                ];
            default:
                return baseStrategy;
        }
    }
    // Ensure we always await internal tool execution and normalize returns
    async executeInternalTool(toolName, args, enableRealTools) {
        const startTime = Date.now();
        try {
            // Phase 1: Guard tool usage
            const guardResult = guardToolUse(toolName, args);
            if (!guardResult.allowed) {
                return {
                    summary: `Tool usage blocked: ${guardResult.reason}`,
                    content: `Policy violation: ${guardResult.reason}`,
                    confidence: 0.0
                };
            }
            // Phase 1: Check dry-run mode
            if (MCP_DRY_RUN) {
                return {
                    summary: `DRY RUN: Would execute ${toolName} with args: ${JSON.stringify(args).substring(0, 100)}...`,
                    content: `DRY RUN MODE: Tool '${toolName}' would be executed but was simulated instead`,
                    confidence: 0.5
                };
            }
            let result;
            if (enableRealTools) {
                // Phase 1: Execute with timeout and retries
                result = await withTimeout(withRetries(async () => {
                    let toolResult;
                    switch (toolName) {
                        case 'execute_command':
                            toolResult = await execute_command(args.command, args.requires_approval);
                            break;
                        case 'read_file':
                            toolResult = await read_file(args.path);
                            break;
                        case 'write_to_file':
                            toolResult = await write_to_file(args.path, args.content);
                            break;
                        case 'replace_in_file':
                            toolResult = await replace_in_file(args.path, args.diff);
                            break;
                        case 'list_files':
                            toolResult = await list_files(args.path, args.recursive);
                            break;
                        case 'search_files':
                            toolResult = await search_files(args.path, args.regex, args.file_pattern);
                            break;
                        case 'browser_action':
                            toolResult = await browser_action(args.action, args.url, args.coordinate, args.text);
                            break;
                        case 'web_fetch':
                            toolResult = await web_fetch(args.url);
                            break;
                        case 'use_mcp_tool':
                            toolResult = await use_mcp_tool(args.server_name, args.tool_name, args.arguments);
                            break;
                        case 'access_mcp_resource':
                            toolResult = await access_mcp_resource(args.server_name, args.uri);
                            break;
                        case 'list_code_definition_names':
                            toolResult = await list_code_definition_names(args.path);
                            break;
                        case 'search_libraries':
                            toolResult = await search_libraries(args.query, args.clientIp);
                            break;
                        case 'fetch_library_documentation':
                            toolResult = await fetch_library_documentation(args.libraryId, args.tokens, args.topic, args.clientIp);
                            break;
                        default:
                            return {
                                summary: `Unknown real tool: ${toolName}`,
                                content: `Attempted to call unknown real tool: ${toolName}`,
                                confidence: 0.0
                            };
                    }
                    return {
                        summary: `Executed real tool: ${toolName}. Result: ${JSON.stringify(toolResult).substring(0, 100)}...`,
                        content: JSON.stringify(toolResult),
                        confidence: 0.9
                    };
                }, MCP_TOOL_RETRIES), MCP_TOOL_TIMEOUT_MS);
            }
            else {
                // Executing internal (simulated) tools with minimal domain adequacy
                switch (toolName) {
                    case '_internal_problem_decomposition': {
                        const r = this._internal_problem_decomposition(args.problem || '', args.focus || '');
                        result = r;
                        break;
                    }
                    case '_internal_domain_research': {
                        const r = this._internal_domain_research(args.domain || 'architectural-patterns', args.context || '');
                        result = r;
                        break;
                    }
                    case '_internal_solution_design': {
                        const reqs = Array.isArray(args.requirements) ? args.requirements : (args.requirements ? [String(args.requirements)] : []);
                        const r = this._internal_solution_design(reqs, args.focus || 'solution-architecture');
                        result = r;
                        break;
                    }
                    case '_internal_solution_validation': {
                        const sol = Array.isArray(args.solution) ? args.solution : (args.solution ? [String(args.solution)] : []);
                        const r = this._internal_solution_validation(sol, args.originalProblem || '');
                        result = r;
                        break;
                    }
                    case '_internal_solution_synthesis': {
                        const comps = Array.isArray(args.components) ? args.components : (args.components ? [String(args.components)] : []);
                        const r = this._internal_solution_synthesis(comps, args.problemType || 'system-architecture');
                        result = r;
                        break;
                    }
                    case '_internal_workspace_analysis': {
                        const r = await this._internal_workspace_analysis(args.path || '.', args.problemStatement || '');
                        result = r;
                        break;
                    }
                    case '_internal_web_interact': {
                        const r = await this._internal_web_interact(args.problemStatement || '', args.focus || '');
                        result = r;
                        break;
                    }
                    default: {
                        // Fallback to analysis
                        const analysisResult = this._internal_deep_analysis(args.text || JSON.stringify(args).slice(0, 500));
                        result = {
                            summary: `Executed simulated tool: ${toolName} with basic analysis`,
                            content: `Entities: ${analysisResult.entities.join(', ')}, Concepts: ${analysisResult.concepts.join(', ')}`,
                            confidence: 0.55
                        };
                    }
                }
            }
            // Phase 1: Record execution timing
            const executionTime = Date.now() - startTime;
            this.executionTimings[`${toolName}_${Date.now()}`] = executionTime;
            return result;
        }
        catch (error) {
            const executionTime = Date.now() - startTime;
            this.executionTimings[`${toolName}_error_${Date.now()}`] = executionTime;
            return {
                summary: `Error executing tool: ${toolName}. Error: ${error instanceof Error ? error.message : String(error)}`,
                content: `Error: ${error instanceof Error ? error.message : String(error)}`,
                confidence: 0.1
            };
        }
    }
    async _internal_workspace_analysis(path, problemStatement) {
        let analysisOutput = [];
        let confidence = 0.0;
        try {
            // 1. List files to get an overview
            const filesResult = await list_files(path, true); // Recursive listing
            if (filesResult.success && filesResult.files) {
                analysisOutput.push(`Files in ${path}: ${filesResult.files.slice(0, 10).join(', ')}... (total ${filesResult.files.length} files)`);
                confidence += 0.2;
            }
            // 2. Search for relevant keywords in files (e.g., related to the problem statement)
            if (problemStatement) {
                const keywords = this._internal_extract_key_concepts(problemStatement).slice(0, 3);
                for (const keyword of keywords) {
                    const searchResult = await search_files(path, keyword, '*'); // Search all files
                    if (searchResult.success && searchResult.results && searchResult.results.length > 0) {
                        analysisOutput.push(`Found '${keyword}' in ${searchResult.results.length} locations. Example: ${searchResult.results[0].lines[0]}`);
                        confidence += 0.1;
                    }
                }
            }
            // 3. List code definition names for top-level code files
            const codeDefsResult = await list_code_definition_names(path);
            if (codeDefsResult.success && codeDefsResult.definitions && codeDefsResult.definitions.length > 0) {
                analysisOutput.push(`Top-level code definitions: ${codeDefsResult.definitions.slice(0, 5).map((d) => d.name).join(', ')}... (total ${codeDefsResult.definitions.length} definitions)`);
                confidence += 0.2;
            }
            // 4. Read a few key files (e.g., package.json, tsconfig.json, or files identified by search)
            const keyFiles = ['package.json', 'tsconfig.json', 'index.ts']; // Add more as needed
            for (const file of keyFiles) {
                try {
                    const fileContent = await read_file(file);
                    if (fileContent.success && fileContent.content) {
                        analysisOutput.push(`Content of ${file} (first 100 chars): ${fileContent.content.substring(0, 100)}...`);
                        confidence += 0.1;
                    }
                }
                catch (e) {
                    // File might not exist, skip
                }
            }
            confidence = Math.min(confidence, 0.9); // Cap confidence
        }
        catch (error) {
            analysisOutput.push(`Error during workspace analysis: ${error instanceof Error ? error.message : String(error)}`);
            confidence = 0.1;
        }
        return {
            summary: `Completed workspace analysis for ${path}.`,
            content: analysisOutput.join('\n'),
            confidence: confidence
        };
    }
    async _internal_web_interact(problemStatement, focus) {
        let interactionOutput = [];
        let confidence = 0.0;
        try {
            const urlMatch = problemStatement.match(/https?:\/\/[^\s]+/);
            if (urlMatch) {
                const url = urlMatch[0];
                interactionOutput.push(`Navigating to ${url}`);
                const launchResult = await use_mcp_tool('cognitive-browser-tool', 'navigateToURL', { url });
                if (launchResult.success) {
                    confidence += 0.3;
                    const pageContentResult = await use_mcp_tool('cognitive-browser-tool', 'getPageContent', {});
                    if (pageContentResult.success) {
                        const content = JSON.parse(pageContentResult.content[0].text).content;
                        interactionOutput.push(`Page content retrieved (first 200 chars): ${content.substring(0, 200)}...`);
                        confidence += 0.4;
                    }
                    await use_mcp_tool('cognitive-browser-tool', 'closeBrowser', {});
                }
            }
            else {
                interactionOutput.push("No URL found in the problem statement for web interaction.");
            }
        }
        catch (error) {
            interactionOutput.push(`Error during web interaction: ${error instanceof Error ? error.message : String(error)}`);
            confidence = 0.1;
        }
        return {
            summary: `Completed web interaction for ${focus}.`,
            content: interactionOutput.join('\n'),
            confidence: Math.min(confidence, 0.9)
        };
    }
    _internal_problem_decomposition(problem, focus) {
        const requirements = [];
        const constraints = [];
        const objectives = [];
        // IDE-specific requirements
        if (focus === 'ide-requirements' || problem.toLowerCase().includes('ide') || problem.toLowerCase().includes('cognitive architect')) {
            const ideKeywords = {
                'context': 'Deep contextual integration with IDE workspace',
                'mcp': 'Model Context Protocol server integration',
                'cognitive': 'Cognitive reasoning and autonomous orchestration',
                'session': 'Session state management and persistence',
                'tool': 'Tool orchestration and execution capabilities',
                'client': 'Multi-client compatibility (VS Code, Claude Desktop, Cline)',
                'workspace': 'Workspace intelligence and code analysis',
                'enhance': 'Enhanced IDE functionality and user experience'
            };
            Object.entries(ideKeywords).forEach(([keyword, requirement]) => {
                if (problem.toLowerCase().includes(keyword)) {
                    requirements.push(requirement);
                }
            });
            // IDE-specific constraints
            const ideConstraints = [
                'MCP SDK version 0.5.0 compatibility',
                'Client-agnostic tool interface design',
                'Performance: <300ms tool execution latency',
                'Safety: Policy guards and restricted operations'
            ];
            // IDE-specific objectives
            const ideObjectives = [
                'Seamless integration across multiple IDE clients',
                'Rich contextual awareness of project state',
                'Autonomous cognitive reasoning capabilities',
                'Real-time session state synchronization',
                'Progressive enhancement roadmap execution'
            ];
            constraints.push(...ideConstraints);
            objectives.push(...ideObjectives);
        }
        // Extract scale requirements
        if (problem.includes('users') || problem.includes('concurrent')) {
            const userMatch = problem.match(/(\d+[^\s]*)\s+(?:concurrent\s+)?users/i);
            if (userMatch)
                requirements.push(`Scale: ${userMatch[1]} concurrent users`);
        }
        // Extract performance requirements
        if (problem.includes('latency') || problem.includes('ms') || problem.includes('response time')) {
            const latencyMatch = problem.match(/(\d+)\s*ms/);
            if (latencyMatch)
                requirements.push(`Response time: sub-${latencyMatch[1]}ms latency`);
        }
        // Extract functional requirements
        const functionalKeywords = {
            'authentication': 'User authentication and authorization',
            'authorization': 'Role-based access control',
            'real-time': 'Real-time collaborative editing',
            'offline': 'Offline capability with sync',
            'collaboration': 'Multi-user document collaboration',
            'consistency': 'Data consistency across distributed nodes',
            'conflict resolution': 'Operational transformation for conflicts'
        };
        Object.entries(functionalKeywords).forEach(([keyword, requirement]) => {
            if (problem.toLowerCase().includes(keyword)) {
                requirements.push(requirement);
            }
        });
        // Extract technology requirements
        if (problem.includes('microservices')) {
            requirements.push('Microservices architecture pattern');
        }
        if (problem.includes('collaborative document editing')) {
            requirements.push('Collaborative document editing platform');
        }
        // Define realistic constraints (if none added above)
        if (constraints.length === 0) {
            const commonConstraints = [
                'Budget: $500K-1M development cost',
                'Timeline: 6-12 months to MVP',
                'Team: 8-12 engineers maximum',
                'Technology: Cloud-native, container-based'
            ];
            constraints.push(...commonConstraints);
        }
        // Define clear objectives (if none added above)
        if (objectives.length === 0) {
            const systemObjectives = [
                'High Availability: 99.9% uptime',
                'Scalability: Horizontal scaling capability',
                'Performance: Sub-100ms response times',
                'Security: Enterprise-grade security',
                'Reliability: Fault-tolerant design'
            ];
            objectives.push(...systemObjectives);
        }
        const finalRequirements = requirements.length > 0 ? requirements : ['Basic system enhancement'];
        return {
            summary: `Decomposed problem into ${finalRequirements.length} requirements, ${constraints.length} constraints, ${objectives.length} objectives`,
            content: `REQUIREMENTS: ${finalRequirements.join(' | ')}. CONSTRAINTS: ${constraints.join(' | ')}. OBJECTIVES: ${objectives.join(' | ')}.`,
            confidence: 0.8
        };
    }
    _internal_domain_research(domain, context) {
        const domainKnowledge = {
            'ide-requirements': [
                'Deep context integration with file system and project structure',
                'Real-time session state exposure via MCP resources',
                'Cross-client compatibility (VS Code, Claude Desktop, Cline, RooCode)',
                'Workspace intelligence with code symbol analysis'
            ],
            'mcp-integration-patterns': [
                'Model Context Protocol (MCP) server architecture',
                'Tool-based API surface for client integration',
                'Resource endpoints for contextual data access',
                'Session management and state persistence',
                'Policy guards and safety mechanisms'
            ],
            'context-architecture': [
                'Context resources via sessions:// and repo:// URIs',
                'Workspace analysis tools (list, search, read_files)',
                'Code intelligence (get_symbols, get_references)',
                'Session snapshots and knowledge transfer',
                'Real-time cognitive state streaming'
            ],
            'client-integration': [
                'VS Code extensions with command palette integration',
                'Claude Desktop MCP server configuration',
                'Cline/RooCode tool orchestration',
                'Native MCP resource handlers when SDK supports',
                'Cross-session knowledge injection'
            ],
            'tool-enhancement': [
                'Phase-2 tools: workspace.list, workspace.search, repo.read_files',
                'Code analysis: code.get_symbols, code.get_references',
                'Future tools: summarize_failure, summarize_tests, get_related_entities',
                'Guarded refactor operations with diff previews',
                'Intelligent context summarization'
            ],
            'system-requirements': [
                'Load balancing strategies (round-robin, least connections, consistent hashing)',
                'Database patterns (CQRS, Event Sourcing, Database per Service)',
                'Caching strategies (Redis, Memcached, CDN)',
                'Message queues (Kafka, RabbitMQ, AWS SQS)'
            ],
            'architectural-patterns': [
                'Microservices architecture with API Gateway',
                'Event-driven architecture for real-time updates',
                'CQRS for read/write separation',
                'Saga pattern for distributed transactions'
            ],
            'component-design': [
                'User Service (authentication, authorization)',
                'Document Service (CRUD operations, versioning)',
                'Collaboration Service (operational transformation)',
                'Notification Service (real-time updates)'
            ],
            'integration-strategy': [
                'API Gateway for service orchestration',
                'Event bus for service communication',
                'Circuit breaker pattern for resilience',
                'Distributed tracing for observability'
            ],
            'scalability-analysis': [
                'Horizontal scaling with container orchestration',
                'Database sharding and read replicas',
                'CDN for global content delivery',
                'Auto-scaling based on metrics'
            ]
        };
        const knowledge = domainKnowledge[domain] || [
            'Industry best practices and standards',
            'Common patterns and anti-patterns',
            'Performance optimization techniques',
            'Security considerations'
        ];
        return {
            summary: `Researched ${knowledge.length} relevant approaches for ${domain}`,
            content: `DOMAIN KNOWLEDGE: ${knowledge.join('; ')}`,
            confidence: 0.9
        };
    }
    _internal_solution_design(requirements, focus) {
        const requirementText = requirements.join(' ');
        let design = '';
        switch (focus) {
            case 'context-architecture':
                design = `
IDE CONTEXT ARCHITECTURE:

1. CONTEXT RESOURCE SYSTEM:
   - sessions://current - Real-time session snapshots
   - repo://<path> - Curated repository file access
   - context_resources tool for list/read operations
   - Dynamic resource discovery based on project structure

2. WORKSPACE INTELLIGENCE:
   - workspace.list - File and directory enumeration
   - workspace.search - Semantic code search across files
   - repo.read_files - Batch file reading with filtering
   - code.get_symbols - Extract classes, functions, methods
   - code.get_references - Find usage patterns and dependencies

3. SESSION STATE MANAGEMENT:
   - Persistent thought history and reasoning chains
   - Cross-session knowledge transfer and injection
   - Cognitive state snapshots with export/import
   - Real-time visualization of mental models

4. SAFETY & POLICY LAYER:
   - MCP_DENY_TOOLS for operation restrictions
   - MCP_ALLOW_PATHS for file access control
   - MCP_DRY_RUN for safe preview mode
   - Tool timeout and retry mechanisms`;
                break;
            case 'client-integration':
                design = `
MULTI-CLIENT INTEGRATION STRATEGY:

1. VS CODE INTEGRATION:
   - Extension commands to call context_resources
   - Sidebar panel for session state visualization
   - Command palette integration for quick access
   - Real-time cognitive state updates

2. CLAUDE DESKTOP/CLINE/ROOCODE:
   - Native MCP server configuration in settings
   - Direct tool invocation for workspace analysis
   - Context injection into conversation history
   - Seamless cognitive reasoning integration

3. UNIVERSAL API SURFACE:
   - Consistent tool signatures across all clients
   - JSON-based request/response format
   - Error handling with graceful degradation
   - Version compatibility management

4. CONTEXT SHARING:
   - Cross-client session synchronization
   - Shared knowledge graph construction
   - Collaborative cognitive reasoning
   - Real-time state broadcasting`;
                break;
            case 'tool-enhancement':
                design = `
PROGRESSIVE TOOL ENHANCEMENT ROADMAP:

1. PHASE 2.1 - DIAGNOSTIC TOOLS:
   - summarize_failure: Extract key failure patterns
   - summarize_tests: Analyze test coverage and results
   - get_related_entities: Find connected code elements
   - context.summarize: Smart selection summaries

2. PHASE 2.2 - REFACTORING TOOLS:
   - refactor.propose: Suggest code improvements with diffs
   - refactor.apply: Execute approved refactoring operations
   - diff_preview: Safe preview before applying changes
   - rollback.create: Create restoration points

3. PHASE 2.3 - NATIVE MCP RESOURCES:
   - listResources() handler when SDK supports
   - readResource() handler for direct access
   - Native resource streaming for large files
   - Resource change notifications

4. PHASE 3 - ADVANCED INTELLIGENCE:
   - Predictive code completion based on patterns
   - Automated technical debt detection
   - Cross-repository knowledge synthesis
   - AI-powered code review suggestions`;
                break;
            case 'integration-feasibility':
                design = `
INTEGRATION FEASIBILITY ANALYSIS:

1. TECHNICAL CONSTRAINTS:
   - MCP SDK version 0.5.0 limitations
   - Client-specific implementation differences
   - Network latency for real-time operations
   - Memory usage for large codebases

2. PERFORMANCE BENCHMARKS:
   - Tool execution: <300ms P50 latency
   - File reading: <100ms for files under 1MB
   - Context generation: <500ms for workspace scan
   - Session export/import: <1s for typical sessions

3. COMPATIBILITY MATRIX:
   - VS Code: Full feature support planned
   - Claude Desktop: Core tools working
   - Cline: Advanced tool orchestration ready
   - RooCode: Basic integration confirmed

4. RISK MITIGATION:
   - Fallback to simulated tools if real tools fail
   - Graceful degradation for unsupported features
   - Client detection and adaptive behavior
   - Version compatibility checks`;
                break;
            case 'component-design':
                design = `
CORE MICROSERVICES ARCHITECTURE:

1. USER SERVICE:
   - JWT-based authentication with refresh tokens
   - Role-based access control (Owner, Editor, Viewer)
   - User profile management and preferences
   - Technology: Node.js + Express + PostgreSQL

2. DOCUMENT SERVICE:
   - Document CRUD operations with versioning
   - Git-like diff algorithm for change tracking
   - Document metadata and permissions
   - Technology: Node.js + FastAPI + PostgreSQL + MongoDB

3. COLLABORATION SERVICE:
   - Operational Transformation engine (ShareJS/OT.js)
   - Real-time conflict resolution with vector clocks
   - Collaborative cursor tracking
   - Technology: Node.js + Socket.io + Redis

4. NOTIFICATION SERVICE:
   - WebSocket connection management (1M concurrent)
   - Push notifications for offline users
   - Real-time presence indicators
   - Technology: Node.js + Socket.io + Redis Cluster`;
                break;
            case 'integration-strategy':
                design = `
SERVICE INTEGRATION ARCHITECTURE:

1. API GATEWAY:
   - Kong or AWS API Gateway for request routing
   - Rate limiting: 1000 req/sec per user, burst to 2000
   - Authentication middleware and request validation
   - Load balancing with health checks

2. EVENT-DRIVEN COMMUNICATION:
   - Apache Kafka for service-to-service messaging
   - Event sourcing for document change events
   - Dead letter queues for failed message processing
   - Schema registry for event versioning

3. SYNCHRONOUS COMMUNICATION:
   - REST APIs for user-facing operations
   - gRPC for internal service communication
   - Circuit breaker pattern (Netflix Hystrix)
   - Request/response tracing with Jaeger

4. DATA CONSISTENCY:
   - Saga pattern for distributed transactions
   - Eventually consistent read models
   - CQRS with separate read/write databases
   - Optimistic locking for conflict prevention`;
                break;
            case 'database-design':
                design = `
POLYGLOT DATABASE ARCHITECTURE:

1. PRIMARY DATABASE (PostgreSQL):
   - User profiles, permissions, document metadata
   - ACID compliance for critical data
   - Read replicas for query scaling (3 replicas)
   - Connection pooling with PgBouncer

2. DOCUMENT STORAGE (MongoDB):
   - Document content with efficient diff storage
   - GridFS for large file attachments
   - Sharding by document_id for horizontal scaling
   - Replica sets for high availability

3. REAL-TIME STATE (Redis Cluster):
   - Active collaboration sessions and locks
   - User presence and cursor positions
   - WebSocket connection mapping
   - TTL-based session cleanup

4. SEARCH INDEX (Elasticsearch):
   - Full-text search across documents
   - Auto-complete and suggestion features
   - Analytics and reporting data
   - Multi-node cluster with load balancing`;
                break;
            case 'deployment-architecture':
                design = `
KUBERNETES DEPLOYMENT STRATEGY:

1. CLUSTER SETUP:
   - Multi-region deployment (US-East, US-West, EU)
   - 3 master nodes + auto-scaling worker nodes
   - Network policies for service isolation
   - Ingress controller (NGINX) with SSL termination

2. SERVICE DEPLOYMENT:
   - Deployment manifests with rolling updates
   - ConfigMaps for environment configuration
   - Secrets management for API keys/passwords
   - Resource limits: CPU (100m-1000m), Memory (128Mi-1Gi)

3. SCALING STRATEGY:
   - Horizontal Pod Autoscaler (HPA) based on CPU/memory
   - Vertical Pod Autoscaler (VPA) for optimal resource allocation
   - Cluster Autoscaler for node management
   - Custom metrics scaling (WebSocket connections)

4. MONITORING & OBSERVABILITY:
   - Prometheus for metrics collection
   - Grafana for visualization and alerting
   - Jaeger for distributed tracing
   - ELK stack for centralized logging`;
                break;
            default:
                design = `
COMPREHENSIVE IDE ENHANCEMENT ARCHITECTURE:

1. MCP SERVER FOUNDATION:
   - TypeScript-based MCP server with cognitive capabilities
   - Tool-based API surface for client integration
   - Resource endpoints for contextual data access
   - Session management and state persistence

2. CONTEXT INTELLIGENCE:
   - Real-time session snapshots via sessions://current
   - Repository file access via repo://<path> URIs
   - Workspace analysis tools (list, search, read_files)
   - Code intelligence (get_symbols, get_references)

3. CLIENT INTEGRATIONS:
   - VS Code: Extension with command palette and sidebar
   - Claude Desktop: Native MCP server configuration
   - Cline/RooCode: Advanced tool orchestration
   - Cross-client compatibility and state sharing

4. PROGRESSIVE ENHANCEMENT:
   - Phase 2.1: Diagnostic tools (summarize_failure, summarize_tests)
   - Phase 2.2: Refactoring tools with diff previews
   - Phase 2.3: Native MCP resources when SDK supports
   - Phase 3: Advanced AI-powered code intelligence

5. SAFETY & PERFORMANCE:
   - Policy guards (deny lists, path restrictions)
   - Timeout and retry mechanisms
   - Dry-run mode for safe previews
   - Performance monitoring and optimization`;
        }
        return {
            summary: `Generated detailed solution design for ${focus}`,
            content: design,
            confidence: 0.85
        };
    }
    _internal_solution_validation(solution, originalProblem) {
        const solutionText = solution.join(' ');
        const validationResults = [];
        // Check if solution addresses scale requirements
        if (originalProblem.includes('million') && solutionText.includes('scaling')) {
            validationResults.push('✅ SCALE: Solution addresses million-user requirement with horizontal scaling');
        }
        else if (originalProblem.includes('million')) {
            validationResults.push('⚠️ SCALE: Solution may need additional scaling considerations');
        }
        // Check latency requirements
        if (originalProblem.includes('latency') && solutionText.includes('Redis')) {
            validationResults.push('✅ LATENCY: Caching strategy should meet sub-100ms requirements');
        }
        else if (originalProblem.includes('latency')) {
            validationResults.push('⚠️ LATENCY: Additional optimization may be needed for latency requirements');
        }
        // Check real-time collaboration
        if (originalProblem.includes('real-time') && solutionText.includes('WebSocket')) {
            validationResults.push('✅ REAL-TIME: WebSocket implementation supports real-time collaboration');
        }
        // Check data consistency
        if (originalProblem.includes('consistency') && solutionText.includes('Event sourcing')) {
            validationResults.push('✅ CONSISTENCY: Event sourcing provides strong consistency guarantees');
        }
        const risks = [
            'Database bottlenecks under extreme load',
            'Network partitions affecting real-time sync',
            'Memory consumption with large documents',
            'Complex operational transformation conflicts'
        ];
        return {
            summary: `Validated solution against ${validationResults.length} requirements, identified ${risks.length} potential risks`,
            content: `VALIDATION: ${validationResults.join('; ')}. RISKS: ${risks.join('; ')}`,
            confidence: 0.75
        };
    }
    _internal_solution_synthesis(components, problemType) {
        const synthesis = `
COMPREHENSIVE SOLUTION SYNTHESIS:

${components.join('\n\n')}

IMPLEMENTATION ROADMAP:
1. Phase 1: Core infrastructure setup (API Gateway, basic services)
2. Phase 2: Real-time collaboration engine implementation
3. Phase 3: Scaling and optimization
4. Phase 4: Advanced features and monitoring

TECHNOLOGY STACK RECOMMENDATION:
- Backend: Node.js/TypeScript with Express or Fastify
- Database: PostgreSQL with Redis for caching
- Message Queue: Apache Kafka for event streaming
- Container: Docker with Kubernetes orchestration
- Monitoring: Prometheus + Grafana + Jaeger for tracing

ESTIMATED EFFORT: 6-9 months with a team of 8-10 engineers
ESTIMATED COST: $500K-$800K for initial development`;
        return {
            summary: `Synthesized comprehensive solution with ${components.length} integrated components`,
            content: synthesis,
            confidence: 0.9
        };
    }
    generateFinalSolution(components, problemType, originalProblem) {
        // If components are empty, generate a pragmatic baseline plan instead of failing
        if (components.length === 0) {
            if (problemType === 'ide-enhancement') {
                return `
## BASELINE PLAN FOR: ${originalProblem || 'IDE Enhancements for Cognitive Architect'}

1) **Current State Assessment**
- Inventory existing tools: cognitive_architect, cognitive_thinking, export_session, import_session
- Verify context_resources tool for sessions:// and repo:// URI access
- Test Phase-2 workspace intelligence tools (list, search, read_files, symbols, references)

2) **Deep IDE Context Integration**
- Sessions://current: Real-time cognitive session snapshots
- Repo://path: Curated repository file access (README.md, package.json, docs)
- Workspace analysis: File enumeration, semantic search, batch reading
- Code intelligence: Symbol extraction, reference tracking

3) **Multi-Client Integration Strategy**
- VS Code: Extension with command palette + sidebar panel integration
- Claude Desktop: Native MCP server configuration
- Cline/RooCode: Advanced tool orchestration capabilities
- Cross-client compatibility and state synchronization

4) **Progressive Enhancement Roadmap**
- Phase 2.1: Diagnostic tools (summarize_failure, summarize_tests, get_related_entities)
- Phase 2.2: Refactoring tools with diff previews (refactor.propose/apply)
- Phase 2.3: Native MCP resources when SDK supports list/read handlers
- Phase 3: Advanced AI-powered code intelligence and predictive features

5) **Safety & Performance Framework**
- Policy guards: MCP_DENY_TOOLS, MCP_ALLOW_PATHS, MCP_DRY_RUN
- Timeout/retry mechanisms: MCP_TOOL_TIMEOUT_MS, MCP_TOOL_RETRIES
- Performance targets: <300ms tool execution, <100ms file reads
- Cross-session knowledge transfer and learning

**Success Criteria:**
- All tools return valid JSON responses without errors
- End-to-end workflows functional in minimum 2 IDE clients
- Build passes CI/CD with performance benchmarks met
- Real-time context sharing between cognitive sessions`;
            }
            const baseline = `
## BASELINE PLAN FOR: ${originalProblem || 'System Enhancement'}

1) Capability Assessment
- Inventory current tools and their functionality
- Verify integration points and dependencies
- Measure baseline performance metrics

2) Architecture Design
- Define core components and their interactions
- Establish data flow and communication patterns
- Plan scalability and reliability measures

3) Implementation Strategy
- Phased rollout with incremental feature delivery
- Testing and validation at each milestone
- Performance monitoring and optimization

4) Success Criteria
- Functional requirements met
- Performance targets achieved
- Integration tests passing
- User acceptance criteria satisfied`;
            return baseline;
        }
        // Extract key components for better synthesis
        const requirements = components.find(c => c.includes('REQUIREMENTS:')) || '';
        const architecturalKnowledge = components.find(c => c.includes('DOMAIN KNOWLEDGE:')) || '';
        // IDE-specific components
        const contextArchitecture = components.find(c => c.includes('IDE CONTEXT ARCHITECTURE:')) || '';
        const clientIntegration = components.find(c => c.includes('MULTI-CLIENT INTEGRATION:')) || '';
        const toolEnhancement = components.find(c => c.includes('PROGRESSIVE TOOL ENHANCEMENT:')) || '';
        const integrationFeasibility = components.find(c => c.includes('INTEGRATION FEASIBILITY:')) || '';
        // General system components
        const coreServices = components.find(c => c.includes('CORE MICROSERVICES')) || '';
        const integration = components.find(c => c.includes('SERVICE INTEGRATION:')) || '';
        const database = components.find(c => c.includes('POLYGLOT DATABASE:')) || '';
        const deployment = components.find(c => c.includes('KUBERNETES DEPLOYMENT:')) || '';
        const validation = components.find(c => c.includes('VALIDATION:')) || '';
        if (problemType === 'ide-enhancement') {
            return `
## COMPREHENSIVE SOLUTION: Enhanced IDE Integration for Cognitive Architect

### PROBLEM ANALYSIS
${originalProblem}

**Problem Type:** ${problemType}

### SYSTEM REQUIREMENTS
${requirements}

### ARCHITECTURAL FOUNDATION
${architecturalKnowledge}

### SOLUTION ARCHITECTURE

${contextArchitecture}

${clientIntegration}

${toolEnhancement}

### FEASIBILITY & VALIDATION
${integrationFeasibility}

### TECHNOLOGY STACK SUMMARY
- **MCP Server:** TypeScript + Node.js with cognitive orchestration
- **Context System:** sessions:// and repo:// resource URIs
- **Workspace Intelligence:** File analysis, code symbols, semantic search
- **Client Integration:** VS Code extensions, Claude Desktop, Cline, RooCode
- **Safety Framework:** Policy guards, timeouts, dry-run mode
- **Session Management:** Export/import, cross-session knowledge transfer

### IMPLEMENTATION ROADMAP
1. **Phase 1 (Current):** Foundation tools and context resources
2. **Phase 2.1 (Next 4-6 weeks):** Diagnostic and analysis tools
3. **Phase 2.2 (6-8 weeks):** Refactoring tools with safety previews
4. **Phase 2.3 (8-12 weeks):** Native MCP resources when SDK ready
5. **Phase 3 (3-6 months):** Advanced AI-powered code intelligence

### ESTIMATED METRICS
- **Development Time:** 3-6 months for full enhancement suite
- **Team Size:** 2-4 engineers (MCP expertise + IDE integration)
- **Performance Targets:** <300ms tool execution, <100ms file reads
- **Client Coverage:** 4 major IDE/editor platforms

This solution provides a comprehensive IDE enhancement framework that seamlessly integrates cognitive reasoning capabilities across multiple development environments.`;
        }
        return `
## COMPREHENSIVE SOLUTION: Real-Time Collaborative Document Editing Platform

### PROBLEM ANALYSIS
${originalProblem}

**Problem Type:** ${problemType}

### SYSTEM REQUIREMENTS
${requirements}

### ARCHITECTURAL FOUNDATION
${architecturalKnowledge}

### SOLUTION ARCHITECTURE

${coreServices}

${database}

${integration}

${deployment}

### VALIDATION & RISK ASSESSMENT
${validation}

### TECHNOLOGY STACK SUMMARY
- **Backend Services:** Node.js + TypeScript + Express/Fastify
- **Databases:** PostgreSQL (primary), MongoDB (documents), Redis (real-time), Elasticsearch (search)
- **Message Queue:** Apache Kafka for event streaming
- **Real-time Engine:** Socket.io + Operational Transformation (ShareJS)
- **Container Platform:** Docker + Kubernetes
- **API Gateway:** Kong or AWS API Gateway
- **Monitoring:** Prometheus + Grafana + Jaeger + ELK Stack

### IMPLEMENTATION ROADMAP
1. **Phase 1 (Months 1-2):** Core infrastructure and basic services
2. **Phase 2 (Months 3-4):** Real-time collaboration engine
3. **Phase 3 (Months 5-6):** Scaling and performance optimization
4. **Phase 4 (Months 7-8):** Advanced features and monitoring

### ESTIMATED METRICS
- **Development Time:** 8-10 months
- **Team Size:** 10-12 engineers
- **Infrastructure Cost:** $15K-25K/month
- **Expected Performance:** <50ms latency for 1M concurrent users

This solution provides a production-ready, scalable architecture capable of handling enterprise-level collaborative document editing requirements.`;
    }
    generateNextActionSuggestion(problemStatement, solutionSummary, problemType) {
        let suggestion = "Review the generated solution and provide feedback.";
        if (problemType === 'system-architecture') {
            if (solutionSummary.includes('IMPLEMENTATION ROADMAP')) {
                suggestion = "Begin planning the implementation based on the detailed roadmap provided.";
            }
            else if (solutionSummary.includes('CORE MICROSERVICES ARCHITECTURE')) {
                suggestion = "Start designing the core microservices components in detail.";
            }
            else if (solutionSummary.includes('TECHNOLOGY STACK SUMMARY')) {
                suggestion = "Evaluate the recommended technology stack for your specific environment.";
            }
        }
        else if (problemType === 'algorithmic') {
            suggestion = "Implement the proposed algorithm and test its performance.";
        }
        else if (problemType === 'business-strategy') {
            suggestion = "Develop a detailed action plan based on the synthesized business strategy.";
        }
        if (solutionSummary.includes('RISKS:')) {
            suggestion += " Also, review the identified risks and plan mitigation strategies.";
        }
        if (solutionSummary.includes('search_libraries')) {
            suggestion += " Would you like to see documentation for this library?";
        }
        return suggestion;
    }
    // Session management methods for Phase 1
    saveSession() {
        return {
            timestamp: new Date().toISOString(),
            thoughtHistory: this.thoughtHistory,
            branches: this.branches,
            contextData: this.contextData,
            thoughtAbstractions: this.thoughtAbstractions,
            thoughtQualities: this.thoughtQualities,
            codeAnalysisCache: this.codeAnalysisCache,
            softwareInsightsCache: this.softwareInsightsCache,
            knowledgeGraph: this.knowledgeGraph.exportGraph(),
            executionTimings: this.executionTimings,
            outputExtras: this.outputExtras,
            sessionData: this.sessionData
        };
    }
    loadSession(sessionData) {
        if (sessionData.thoughtHistory)
            this.thoughtHistory = sessionData.thoughtHistory;
        if (sessionData.branches)
            this.branches = sessionData.branches;
        if (sessionData.contextData)
            this.contextData = sessionData.contextData;
        if (sessionData.thoughtAbstractions)
            this.thoughtAbstractions = sessionData.thoughtAbstractions;
        if (sessionData.thoughtQualities)
            this.thoughtQualities = sessionData.thoughtQualities;
        if (sessionData.codeAnalysisCache)
            this.codeAnalysisCache = sessionData.codeAnalysisCache;
        if (sessionData.softwareInsightsCache)
            this.softwareInsightsCache = sessionData.softwareInsightsCache;
        if (sessionData.executionTimings)
            this.executionTimings = sessionData.executionTimings;
        if (sessionData.outputExtras)
            this.outputExtras = sessionData.outputExtras;
        if (sessionData.sessionData)
            this.sessionData = sessionData.sessionData;
        // Restore knowledge graph
        if (sessionData.knowledgeGraph) {
            this.knowledgeGraph = new KnowledgeGraph();
            if (sessionData.knowledgeGraph.nodes) {
                sessionData.knowledgeGraph.nodes.forEach((node) => {
                    this.knowledgeGraph.addConcept(node.label, node.type, node.firstMentioned);
                });
            }
            if (sessionData.knowledgeGraph.edges) {
                sessionData.knowledgeGraph.edges.forEach((edge) => {
                    this.knowledgeGraph.addRelationship(edge.source, edge.target, edge.relationship, edge.thoughtNumbers[0]);
                });
            }
        }
    }
}
class KnowledgeGraph {
    nodes = new Map();
    edges = [];
    addConcept(concept, type, thoughtNumber) {
        const id = concept.toLowerCase().replace(/\s+/g, '_');
        if (this.nodes.has(id)) {
            const node = this.nodes.get(id);
            node.frequency++;
        }
        else {
            this.nodes.set(id, {
                id,
                label: concept,
                type,
                confidence: 0.5,
                firstMentioned: thoughtNumber,
                frequency: 1
            });
        }
    }
    addRelationship(source, target, relationship, thoughtNumber) {
        const sourceId = source.toLowerCase().replace(/\s+/g, '_');
        const targetId = target.toLowerCase().replace(/\s+/g, '_');
        const existingEdge = this.edges.find(e => e.source === sourceId && e.target === targetId && e.relationship === relationship);
        if (existingEdge) {
            existingEdge.strength++;
            existingEdge.thoughtNumbers.push(thoughtNumber);
        }
        else {
            this.edges.push({
                source: sourceId,
                target: targetId,
                relationship,
                strength: 1,
                thoughtNumbers: [thoughtNumber]
            });
        }
    }
    getInsights() {
        const insights = [];
        // Find most central concepts
        const centralConcepts = Array.from(this.nodes.values())
            .sort((a, b) => b.frequency - a.frequency)
            .slice(0, 3);
        if (centralConcepts.length > 0) {
            insights.push(`Central concepts: ${centralConcepts.map(c => c.label).join(', ')}`);
        }
        // Find strong relationships
        const strongRelationships = this.edges
            .filter(e => e.strength >= 2)
            .sort((a, b) => b.strength - a.strength)
            .slice(0, 3);
        strongRelationships.forEach(rel => {
            const source = this.nodes.get(rel.source)?.label || rel.source;
            const target = this.nodes.get(rel.target)?.label || rel.target;
            insights.push(`Strong relationship: ${source} ${rel.relationship} ${target}`);
        });
        return insights;
    }
    exportGraph() {
        return {
            nodes: Array.from(this.nodes.values()),
            edges: this.edges
        };
    }
}
const START_THINKING_TOOL = {
    name: "start_thinking",
    description: `💡 Start Thinking - Initiates an advanced cognitive problem-solving workflow.

This tool orchestrates other cognitive tools (Architect, Thinking, Precog) to dynamically analyze problems,
refine solutions through iterative abstraction, and generate actionable output sequences.

FEATURES:
- **Dynamic Orchestration**: Chains cognitive_architect, cognitive_thinking, and Precog tools.
- **Chain of Abstraction**: Iteratively modifies problem statements and focus areas.
- **Actionable Output**: Delivers step-by-step instructions and predictive insights.
- **Integrated Intelligence**: Combines planning, analysis, and foresight.`,
    inputSchema: {
        type: "object",
        properties: {
            problem_statement: {
                type: "string",
                description: "The complex problem or query to initiate thinking on."
            },
            initial_focus_areas: {
                type: "array",
                items: { "type": "string" },
                description: "Initial areas to guide the cognitive process (e.g., 'architecture', 'performance', 'security')."
            },
            max_iterations: {
                type: "integer",
                description: "Maximum number of abstraction/refinement iterations.",
                default: 3,
                minimum: 1
            },
            output_detail_level: {
                type: "string",
                enum: ["summary", "detailed", "trace", "actionable_sequence"],
                description: "Level of detail for the final output."
            },
            enable_precog: {
                type: "boolean",
                description: "If true, integrates Precog agents for predictive intelligence and alternative perspectives.",
                default: false
            }
        },
        required: ["problem_statement"]
    }
};
const COGNITIVE_ARCHITECT_TOOL = {
    name: "cognitive_architect",
    description: `🧠 Cognitive Architect - Autonomous Cognitive Orchestrator 

This advanced tool can autonomously analyze complex problem statements, develop dynamic plans, and execute *real external tool calls* to derive comprehensive solutions and interact with the system. It operates in a thinking/planning/summary execution loop.

FEATURES:
- Autonomous Mode: Activates an intelligent orchestration loop for complex problem-solving.
- Dynamic Planning: Adapts its approach based on the problem and intermediate results.
- **Real Tool Orchestration**: Can directly call tools like \`read_file\`, \`write_to_file\`, \`execute_command\`, \`browser_action\`, etc., to interact with the user's system and environment.
- Cognitive Trace: Provides a detailed log of its internal reasoning steps and decisions.
- Configurable Steps: Control the depth of autonomous processing to balance speed and thoroughness.

Use this tool for open-ended questions, multi-step problem-solving, or when you need a detailed breakdown of the cognitive process, and for automating tasks that require system interaction.`,
    inputSchema: {
        type: "object",
        properties: {
            problem_statement: {
                type: "string",
                description: "The complex problem or query to be solved autonomously."
            },
            autonomous_mode: {
                type: "boolean",
                description: "If true, activates the autonomous cognitive orchestration loop.",
                default: true
            },
            max_cognitive_steps: {
                type: "integer",
                description: "Maximum internal steps for autonomous reasoning.",
                default: 6,
                minimum: 1,
                maximum: 10
            },
            focus_areas: {
                type: "array",
                items: {
                    type: "string",
                    enum: ["sentiment", "key_concepts", "summary", "urgency", "tone", "research", "analysis", "cloud_security", "database_optimization", "frontend_performance", "api_design", "cost_efficiency", "time_to_market", "regulatory_compliance"]
                },
                description: "Specific areas to guide the autonomous analysis (optional)."
            },
            enable_real_tools: {
                type: "boolean",
                description: "If true, enables the use of real external tools (e.g., read_file, execute_command) instead of simulated ones.",
                default: true
            },
            output_format: {
                type: "string",
                enum: ["markdown_report", "json_components", "mermaid_architecture"],
                description: "Desired output format for the solution (optional)."
            },
            previous_solution_summary: {
                type: "string",
                description: "Previous solution summary to refine or iterate upon (optional)."
            }
        },
        required: ["problem_statement"]
    }
};
const COGNITIVE_THINKING_TOOL = {
    name: "cognitive_thinking",
    description: `🧠 Cognitive Thinking - Advanced AI-powered reasoning engine optimized for software development

SPECIALIZED FOR CODING: Transforms programming thoughts into structured software engineering insights with comprehensive code analysis, pattern recognition, and architectural guidance.

💻 CODING FEATURES:
- Language Detection: JavaScript, TypeScript, Python, Java, C#, C++, Rust, Go, SQL, HTML, CSS
- Complexity Analysis: Algorithm complexity detection (linear, logarithmic, quadratic, exponential)
- Pattern Recognition: Design patterns, architectural patterns, anti-patterns
- Code Quality: Smell detection, SOLID principles, best practices
- Architecture: Clean architecture, microservices, domain-driven design
- Refactoring: Improvement suggestions and optimization opportunities

🔬 SOFTWARE ENGINEERING:
- Design Patterns: Gang of Four patterns + architectural patterns
- Principles: SOLID, DRY, KISS, YAGNI adherence analysis
- Testing: Unit, integration, E2E testing strategies
- Security: Vulnerability detection and secure coding practices
- Performance: Optimization strategies and bottleneck identification

🌐 DOMAINS: Frontend, Backend, Mobile, DevOps, Data Science, Systems, Security

Transform your coding thoughts into structured software engineering architecture.`,
    inputSchema: {
        type: "object",
        properties: {
            thought: {
                type: "string",
                description: "Your current thinking step"
            },
            nextThoughtNeeded: {
                type: "boolean",
                description: "Whether another thought step is needed"
            },
            thoughtNumber: {
                type: "integer",
                description: "Current thought number",
                minimum: 1
            },
            totalThoughts: {
                type: "integer",
                description: "Estimated total thoughts needed",
                minimum: 1
            },
            isRevision: {
                type: "boolean",
                description: "Whether this revises previous thinking"
            },
            revisesThought: {
                type: "integer",
                description: "Which thought is being reconsidered",
                minimum: 1
            },
            branchFromThought: {
                type: "integer",
                description: "Branching point thought number",
                minimum: 1
            },
            branchId: {
                type: "string",
                description: "Branch identifier"
            },
            needsMoreThoughts: {
                type: "boolean",
                description: "If more thoughts are needed"
            }
        },
        required: ["thought", "nextThoughtNeeded", "thoughtNumber", "totalThoughts"]
    }
};

// Phase 1: Session management tool
const SESSION_EXPORT_TOOL = {
    name: "export_session",
    description: `📥 Export Session - Save current cognitive session state

Exports the complete state of the cognitive architect session including thought history, 
knowledge graph, analysis cache, and execution timings. This data can be imported later 
to restore the session state.

FEATURES:
- Complete session state export
- Includes thought history and branches
- Knowledge graph and quality metrics
- Execution timings and output extras
- JSON format for easy storage and transfer`,
    inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
    }
};
const SESSION_IMPORT_TOOL = {
    name: "import_session",
    description: `📤 Import Session - Restore cognitive session state

Imports a previously exported session state to restore the cognitive architect's 
complete context including thought history, knowledge graph, and all cached data.

FEATURES:
- Complete session state restoration
- Validates imported data structure
- Rebuilds knowledge graph from exported data
- Restores execution context and timings`,
    inputSchema: {
        type: "object",
        properties: {
            session_data: {
                type: "object",
                description: "Previously exported session data (JSON object)"
            }
        },
        required: ["session_data"]
    }
};

const PROMPT_MANAGEMENT_TOOL = {
    name: "manage_prompt_templates",
    description: `🎯 Base Prompt System Management - Manage cognitive prompt templates and context engineering

Control and customize the base prompt system that enhances cognitive processing quality.
This tool allows you to manage prompt templates, assess quality metrics, and optimize cognitive outputs.

FEATURES:
- List available prompt templates and their domains
- Get detailed template information and structure
- View session quality statistics and learning insights
- Configure quality thresholds and optimization settings
- Export/import custom prompt templates

ACTIONS:
- list_templates: Show all available prompt templates
- get_template: Get detailed information about a specific template
- get_session_stats: View quality metrics for a session
- get_system_config: Show current base prompt system configuration
- assess_quality: Analyze the quality of a given text output

EXAMPLES:
- List templates: { "action": "list_templates" }
- Get template: { "action": "get_template", "template_id": "software-architecture" }
- Session stats: { "action": "get_session_stats", "session_id": "default" }
- System config: { "action": "get_system_config" }`,
    inputSchema: {
        type: "object",
        properties: {
            action: {
                type: "string",
                enum: ["list_templates", "get_template", "get_session_stats", "get_system_config", "assess_quality"],
                description: "Action to perform on the base prompt system"
            },
            template_id: {
                type: "string",
                description: "Template ID (required for get_template action)"
            },
            session_id: {
                type: "string",
                description: "Session ID (required for get_session_stats action)",
                default: "default"
            },
            text_output: {
                type: "string",
                description: "Text output to assess (required for assess_quality action)"
            },
            problem_statement: {
                type: "string",
                description: "Original problem statement (optional for assess_quality)"
            }
        },
        required: ["action"]
    }
};
const server = new Server({
    name: "cognitive-architect-server",
    version: "2.2.0",
}, {
    capabilities: {
        tools: {},
        resources: {
            // Declare that this server can expose resources; concrete list returned dynamically
            listChanged: false
        }
    },
});
const thinkingServer = new SequentialThinkingServer();
let dynamicResources = [
    { uri: "sessions://current", name: "Current Cognitive Session", description: "Serialized snapshot of the active session state", mimeType: "application/json" }
];
// Helper to read small text files safely (reuses wrapper but keeps types simple here)
async function safeReadText(filePath) {
    try {
        const res = await read_file(filePath);
        if (!res.success)
            return { ok: false, error: res.error || "read failed" };
        // naive mime detection for text
        return { ok: true, content: res.content, mimeType: "text/plain" };
    }
    catch (e) {
        return { ok: false, error: e?.message || String(e) };
    }
}
// NOTE: The current @modelcontextprotocol/sdk version in package.json (0.5.0) does not expose a public
// getResource()/listResources API on Server. Our deep context is provided via the 'context_resources' tool
// implemented below. When the SDK adds resource handlers, we can wire them up here.
// The previous attempt to call server.getResource.* caused TS errors and has been removed.
// Provide a basic resources capability via custom tool: context_resources
const CONTEXT_RESOURCES_TOOL = {
    name: "context_resources",
    description: "List and read context resources (sessions, repo files, precog, config, logs, database, env, and git) for MCP clients. Use read_mode to fetch content.",
    inputSchema: {
        type: "object",
        properties: {
            action: { type: "string", enum: ["list", "read"] },
            uri: { type: "string", description: "Resource URI to read. Supported: sessions://current, repo://<path>, precog://search?q=<query>, config://, logs://, database://, env://, git://" }
        },
        required: ["action"]
    }
};
// Context7 library search and documentation tools
const SEARCH_LIBRARIES_TOOL = {
    name: "search_libraries",
    description: "Search for libraries and frameworks using Context7 API. Find relevant libraries based on your query.",
    inputSchema: {
        type: "object",
        properties: {
            query: {
                type: "string",
                description: "Search query for libraries (e.g., 'react hooks', 'machine learning python', 'web scraping')"
            },
            clientIp: {
                type: "string",
                description: "Optional client IP address for request headers"
            }
        },
        required: ["query"]
    }
};
const FETCH_LIBRARY_DOCUMENTATION_TOOL = {
    name: "fetch_library_documentation",
    description: "Fetch detailed documentation and context for a specific library using Context7 API.",
    inputSchema: {
        type: "object",
        properties: {
            libraryId: {
                type: "string",
                description: "Library ID from search results (e.g., 'react', 'tensorflow', 'express')"
            },
            tokens: {
                type: "number",
                description: "Optional number of tokens to limit the response"
            },
            topic: {
                type: "string",
                description: "Optional specific topic to focus on within the library documentation"
            },
            clientIp: {
                type: "string",
                description: "Optional client IP address for request headers"
            }
        },
        required: ["libraryId"]
    }
};
const PRECOG_SEARCH_TOOL = {
    name: "precog_search",
    description: "Perform a semantic search across the precognitive agent system's knowledge base.",
    inputSchema: {
        type: "object",
        properties: {
            query: {
                type: "string",
                description: "The search query."
            },
            topK: {
                type: "number",
                description: "The number of results to return."
            }
        },
        required: ["query"]
    }
};

import { ListResourcesRequestSchema } from '@modelcontextprotocol/sdk/types.js';
server.setRequestHandler(ListResourcesRequestSchema, async () => ({
    resources: [
        { uri: "sessions://current", name: "Current Cognitive Session", description: "Serialized snapshot of the active session state", mimeType: "application/json" },
        { uri: "config://", name: "Application Configuration", description: "Exposes the application's configuration.", mimeType: "application/json" },
        { uri: "logs://", name: "Application Logs", description: "Exposes the application's logs.", mimeType: "application/json" },
        { uri: "database://", name: "Database Schema", description: "Exposes the database schema.", mimeType: "application/json" },
        { uri: "env://", name: "Environment Variables", description: "Exposes the application's environment variables.", mimeType: "application/json" },
        { uri: "git://", name: "Git Repository Information", description: "Exposes information from the project's Git repository.", mimeType: "application/json" },
        { uri: "precog://", name: "Precognitive Agent System", description: "Access the precognitive agent system's knowledge base as a resource.", mimeType: "application/json" }
    ]
}));
server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
        COGNITIVE_ARCHITECT_TOOL,
        COGNITIVE_THINKING_TOOL,
        SESSION_EXPORT_TOOL,
        SESSION_IMPORT_TOOL,
        MCP_MANAGEMENT_TOOL,
        PROMPT_MANAGEMENT_TOOL,
        CONTEXT_RESOURCES_TOOL,
        SEARCH_LIBRARIES_TOOL,
        FETCH_LIBRARY_DOCUMENTATION_TOOL,
        PRECOG_SEARCH_TOOL,
        START_THINKING_TOOL,
        // Add the new tool here
        {
            name: "get_minority_report",
            description: "Get the latest Minority Report. The Minority Report is a summary of the current state of the cognitive agent system.",
            inputSchema: {
                type: "object",
                properties: {},
                additionalProperties: false
            }
        }
    ],
}));
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    if (request.params.name === "cognitive_architect") {
        return thinkingServer.processCognitiveThought(request.params.arguments);
    }
    else if (request.params.name === "cognitive_thinking") {
        return thinkingServer.processThought(request.params.arguments);
    }
    else if (request.params.name === "export_session") {
        const sessionData = thinkingServer.saveSession();
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify(sessionData, null, 2)
                }]
        };
    }
    else if (request.params.name === "import_session") {
        try {
            if (!request.params.arguments || !request.params.arguments.session_data) {
                throw new Error("Missing session_data parameter");
            }
            thinkingServer.loadSession(request.params.arguments.session_data);
            return {
                content: [{
                        type: "text",
                        text: "Session successfully imported and restored."
                    }]
            };
        }
        catch (error) {
            return {
                content: [{
                        type: "text",
                        text: `Error importing session: ${error instanceof Error ? error.message : String(error)}`
                    }],
                isError: true
            };
        }
    }
    else if (request.params.name === "manage_prompt_templates") {
        try {
            const args = request.params.arguments;
            if (!args || !args.action) {
                throw new Error("Missing action parameter");
            }
            const action = args.action;
            let result;
            switch (action) {
                case "list_templates":
                    const templates = contextEngine.listTemplates();
                    result = {
                        success: true,
                        templates: templates.map((t) => ({
                            id: t.id,
                            name: t.name,
                            domain: t.domain,
                            qualityMetrics: t.qualityMetrics,
                            description: t.basePrompt
                        })),
                        count: templates.length,
                        message: `Found ${templates.length} available prompt template(s)`
                    };
                    break;
                case "get_template":
                    if (!args.template_id) {
                        throw new Error("Missing template_id parameter for get_template action");
                    }
                    const template = contextEngine.getTemplate(args.template_id);
                    if (!template) {
                        throw new Error(`Template '${args.template_id}' not found`);
                    }
                    result = {
                        success: true,
                        template: {
                            ...template,
                            basePrompt: template.basePrompt
                        },
                        message: `Retrieved template '${args.template_id}'`
                    };
                    break;
                case "get_session_stats":
                    const sessionId = args.session_id || 'default';
                    const stats = enhancedProcessor.getSessionStats(sessionId);
                    result = {
                        success: true,
                        ...stats,
                        message: `Retrieved session statistics for '${sessionId}'`
                    };
                    break;
                case "get_system_config":
                    result = {
                        success: true,
                        configuration: {
                            enableBasePromptSystem: ENABLE_BASE_PROMPT_SYSTEM,
                            defaultPromptTemplate: DEFAULT_PROMPT_TEMPLATE,
                            qualityImprovementThreshold: QUALITY_IMPROVEMENT_THRESHOLD,
                            enableCognitiveLearning: ENABLE_COGNITIVE_LEARNING,
                            contextPersistenceHours: CONTEXT_PERSISTENCE_HOURS,
                            enableTemplateAdaptation: ENABLE_TEMPLATE_ADAPTATION,
                            totalTemplatesAvailable: contextEngine.listTemplates().length
                        },
                        message: "Current base prompt system configuration"
                    };
                    break;
                case "assess_quality":
                    if (!args.text_output) {
                        throw new Error("Missing text_output parameter for assess_quality action");
                    }
                    const templateToUse = contextEngine.getTemplate(DEFAULT_PROMPT_TEMPLATE);
                    if (!templateToUse) {
                        throw new Error(`Default template '${DEFAULT_PROMPT_TEMPLATE}' not found`);
                    }
                    // Create a basic cognitive context for assessment
                    const basicContext = {
                        sessionId: 'assessment',
                        domain: 'general',
                        clientType: 'generic',
                        previousSessions: [],
                        userPreferences: {},
                        workspaceContext: {},
                        currentProblemType: DEFAULT_PROMPT_TEMPLATE
                    };
                    const qualityMetrics = qualityEngine.assessOutputQuality(args.text_output, templateToUse, args.problem_statement || 'Quality assessment', basicContext);
                    result = {
                        success: true,
                        qualityAssessment: {
                            overallScore: Math.round(qualityMetrics.overallScore * 100),
                            breakdown: {
                                completeness: Math.round(qualityMetrics.completeness * 100),
                                accuracy: Math.round(qualityMetrics.accuracy * 100),
                                clarity: Math.round(qualityMetrics.clarity * 100),
                                actionability: Math.round(qualityMetrics.actionability * 100),
                                contextRelevance: Math.round(qualityMetrics.contextRelevance * 100)
                            },
                            meetsThreshold: qualityMetrics.overallScore >= QUALITY_IMPROVEMENT_THRESHOLD,
                            recommendations: qualityMetrics.overallScore < QUALITY_IMPROVEMENT_THRESHOLD
                                ? ['Consider adding more structure', 'Include specific action steps', 'Improve clarity and organization']
                                : ['Quality meets standards', 'Continue with current approach']
                        },
                        templateUsed: templateToUse.name,
                        message: `Quality assessment completed with ${Math.round(qualityMetrics.overallScore * 100)}% overall score`
                    };
                    break;
                default:
                    throw new Error(`Unknown action: ${action}. Valid actions are: list_templates, get_template, get_session_stats, get_system_config, assess_quality`);
            }
            return {
                content: [{
                        type: "text",
                        text: JSON.stringify(result, null, 2)
                    }]
            };
        }
        catch (error) {
            return {
                content: [{
                        type: "text",
                        text: `Error managing prompt templates: ${error instanceof Error ? error.message : String(error)}`
                    }],
                isError: true
            };
        }
    }
    else if (request.params.name === "context_resources") {
        try {
            const args = request.params.arguments || {};
            const action = args.action;
            if (action === "list") {
                // Build dynamic list: always sessions://current. If cwd exists, expose a couple of convenience repo paths.
                const base = [...dynamicResources];
                // Optionally include README and package.json if present
                const candidates = ["README.md", "package.json", "PHASE1_FEATURES.md", "docs/MCP_INTEGRATION.md"];
                for (const rel of candidates) {
                    const abs = rel;
                    const read = await safeReadText(abs);
                    if (read.ok) {
                        base.push({ uri: `repo://${abs}`, name: `Repo file: ${rel}`, mimeType: read.mimeType });
                    }
                }
                base.push({ uri: "config://", name: "Application Configuration", description: "Exposes the application's configuration.", mimeType: "application/json" });
                base.push({ uri: "logs://", name: "Application Logs", description: "Exposes the application's logs.", mimeType: "application/json" });
                base.push({ uri: "database://", name: "Database Schema", description: "Exposes the database schema.", mimeType: "application/json" });
                base.push({ uri: "env://", name: "Environment Variables", description: "Exposes the application's environment variables.", mimeType: "application/json" });
                base.push({ uri: "git://", name: "Git Repository Information", description: "Exposes information from the project's Git repository.", mimeType: "application/json" });
                return {
                    content: [{ type: "text", text: JSON.stringify({ resources: base }, null, 2) }]
                };
            }
            else if (action === "read") {
                const uri = String(args.uri || "");
                if (!uri)
                    throw new Error("Missing uri");
                if (uri === "sessions://current") {
                    const payload = thinkingServer.saveSession();
                    return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
                }
                if (uri.startsWith("repo://")) {
                    const p = uri.replace("repo://", "");
                    const res = await safeReadText(p);
                    if (!res.ok) {
                        return { content: [{ type: "text", text: JSON.stringify({ error: res.error, uri }, null, 2) }], isError: true };
                    }
                    return { content: [{ type: "text", text: res.content }] };
                }
                if (uri.startsWith("precog://")) {
                    const precogUrl = new URL(uri);
                    const query = precogUrl.searchParams.get("q");
                    const topK = precogUrl.searchParams.get("k");
                    if (precogUrl.hostname !== "search" || !query) {
                        throw new Error("Invalid precog URI. Must be in the format precog://search?q=<query>");
                    }
                    const result = await precog_search(query, topK ? parseInt(topK) : undefined);
                    if (!result.success) {
                        return {
                            content: [{ type: "text", text: `Error in precog_resource: ${result.error}` }],
                            isError: true
                        };
                    }
                    return {
                        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
                    };
                }
                if (uri === "config://") {
                    const config = {
                        MCP_DENY_TOOLS,
                        MCP_ALLOW_PATHS,
                        MCP_DRY_RUN,
                        MCP_TOOL_TIMEOUT_MS,
                        MCP_TOOL_RETRIES,
                        ENABLE_BASE_PROMPT_SYSTEM,
                        DEFAULT_PROMPT_TEMPLATE,
                        QUALITY_IMPROVEMENT_THRESHOLD,
                        ENABLE_COGNITIVE_LEARNING,
                        CONTEXT_PERSISTENCE_HOURS,
                        ENABLE_TEMPLATE_ADAPTATION,
                    };
                    return { content: [{ type: "text", text: JSON.stringify(config, null, 2) }] };
                }
                if (uri === "logs://") {
                    // In a real application, you would read the logs from a file or a logging service.
                    // For this example, we'll just return a mock log.
                    const logs = [
                        { timestamp: new Date().toISOString(), level: "info", message: "Application started" },
                        { timestamp: new Date().toISOString(), level: "info", message: "User logged in" },
                        { timestamp: new Date().toISOString(), level: "warn", message: "API endpoint returned a 404" },
                    ];
                    return { content: [{ type: "text", text: JSON.stringify(logs, null, 2) }] };
                }
                if (uri === "database://") {
                    // In a real application, you would connect to the database and get the schema.
                    // For this example, we'll just return a mock schema.
                    const schema = {
                        tables: [
                            { name: "users", columns: ["id", "name", "email"] },
                            { name: "posts", columns: ["id", "title", "content", "user_id"] },
                        ],
                    };
                    return { content: [{ type: "text", text: JSON.stringify(schema, null, 2) }] };
                }
                if (uri === "env://") {
                    return { content: [{ type: "text", text: JSON.stringify(process.env, null, 2) }] };
                }
                if (uri === "git://") {
                    // In a real application, you would use a library like `simple-git` to get this information.
                    // For this example, we'll just return mock git information.
                    const gitInfo = {
                        branch: "main",
                        lastCommit: {
                            hash: "a1b2c3d4",
                            message: "feat: Implement git resource",
                            author: "Cline",
                            date: new Date().toISOString(),
                        },
                    };
                    return { content: [{ type: "text", text: JSON.stringify(gitInfo, null, 2) }] };
                }
                return { content: [{ type: "text", text: `Unsupported URI: ${uri}` }], isError: true };
            }
            else {
                return { content: [{ type: "text", text: `Unknown action: ${action}` }], isError: true };
            }
        }
        catch (error) {
            return {
                content: [{ type: "text", text: `Error in context_resources: ${error instanceof Error ? error.message : String(error)}` }],
                isError: true
            };
        }
    }
    else if (request.params.name === "search_libraries") {
        try {
            const args = request.params.arguments || {};
            const query = args.query;
            const clientIp = args.clientIp;
            if (!query) {
                throw new Error("Missing query parameter");
            }
            const result = await search_libraries(query, clientIp);
            if (!result.success) {
                return {
                    content: [{ type: "text", text: `Error searching libraries: ${result.error}` }],
                    isError: true
                };
            }
            const response = {
                query,
                totalResults: result.totalResults,
                results: result.results,
                timestamp: result.timestamp
            };
            return {
                content: [{ type: "text", text: JSON.stringify(response, null, 2) }]
            };
        }
        catch (error) {
            return {
                content: [{ type: "text", text: `Error in search_libraries: ${error instanceof Error ? error.message : String(error)}` }],
                isError: true
            };
        }
    }
    else if (request.params.name === "fetch_library_documentation") {
        try {
            const args = request.params.arguments || {};
            const libraryId = args.libraryId;
            const tokens = args.tokens;
            const topic = args.topic;
            const clientIp = args.clientIp;
            if (!libraryId) {
                throw new Error("Missing libraryId parameter");
            }
            const result = await fetch_library_documentation(libraryId, tokens, topic, clientIp);
            if (!result.success) {
                return {
                    content: [{ type: "text", text: `Error fetching library documentation: ${result.error}` }],
                    isError: true
                };
            }
            const response = {
                libraryId,
                hasContent: result.hasContent,
                contentLength: result.contentLength,
                documentation: result.documentation,
                timestamp: result.timestamp
            };
            return {
                content: [{ type: "text", text: JSON.stringify(response, null, 2) }]
            };
        }
        catch (error) {
            return {
                content: [{ type: "text", text: `Error in fetch_library_documentation: ${error instanceof Error ? error.message : String(error)}` }],
                isError: true
            };
        }
    }
    else if (request.params.name === "precog_search") {
        try {
            const args = request.params.arguments || {};
            const query = args.query;
            const topK = args.topK;
            if (!query) {
                throw new Error("Missing query parameter");
            }
            const result = await precog_search(query, topK);
            if (!result.success) {
                return {
                    content: [{ type: "text", text: `Error in precog_search: ${result.error}` }],
                    isError: true
                };
            }
            return {
                content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
            };
        }
        catch (error) {
            return {
                content: [{ type: "text", text: `Error in precog_search: ${error instanceof Error ? error.message : String(error)}` }],
                isError: true
            };
        }
    }
    else if (request.params.name === "get_minority_report") {
        try {
            if (thinkingServer.outputExtras.minority_report) {
                return {
                    content: [{
                            type: "text",
                            text: JSON.stringify(thinkingServer.outputExtras.minority_report, null, 2)
                        }]
                };
            }
            else {
                return {
                    content: [{
                            type: "text",
                            text: "No Minority Report available."
                        }],
                    isError: true
                };
            }
        }
        catch (error) {
            return {
                content: [{
                        type: "text",
                        text: `Error getting Minority Report: ${error instanceof Error ? error.message : String(error)}`
                    }],
                isError: true
            };
        }
    }
    else if (request.params.name === "start_thinking") {
        try {
            const result = await start_thinking(request.params.arguments);
            return {
                content: [{
                        type: "text",
                        text: JSON.stringify(result, null, 2)
                    }]
            };
        }
        catch (error) {
            return {
                content: [{
                        type: "text",
                        text: `Error executing start_thinking: ${error instanceof Error ? error.message : String(error)}`
                    }],
                isError: true
            };
        }
    }
    return {
        content: [{
                type: "text",
                text: `Unknown tool: ${request.params.name}`
            }],
        isError: true
    };
});
async function runServer() {
    // Log environment configuration on startup
    console.error(chalk.cyan("🧠 Cognitive Architect MCP Server v3.0.0"));
    console.error(chalk.cyan("   Enterprise-grade AI reasoning engine with real tool execution"));
    console.error("");
    // Log security configuration
    console.error(chalk.yellow("🛡️ Security Configuration:"));
    console.error(`   Denied Tools: ${MCP_DENY_TOOLS.length > 0 ? MCP_DENY_TOOLS.join(', ') : 'None'}`);
    console.error(`   Allowed Paths: ${MCP_ALLOW_PATHS.length > 0 ? MCP_ALLOW_PATHS.join(', ') : 'All paths'}`);
    console.error(`   Dry Run Mode: ${MCP_DRY_RUN ? 'Enabled' : 'Disabled'}`);
    console.error(`   Tool Timeout: ${MCP_TOOL_TIMEOUT_MS}ms`);
    console.error(`   Max Retries: ${MCP_TOOL_RETRIES}`);
    console.error("");
    // Log Base Prompt System configuration
    console.error(chalk.magenta("🎯 Base Prompt System Configuration:"));
    console.error(`   Enabled: ${ENABLE_BASE_PROMPT_SYSTEM ? 'Yes' : 'No'}`);
    if (ENABLE_BASE_PROMPT_SYSTEM) {
        console.error(`   Default Template: ${DEFAULT_PROMPT_TEMPLATE}`);
        console.error(`   Quality Threshold: ${(QUALITY_IMPROVEMENT_THRESHOLD * 100).toFixed(0)}%`);
        console.error(`   Cognitive Learning: ${ENABLE_COGNITIVE_LEARNING ? 'Enabled' : 'Disabled'}`);
        console.error(`   Context Persistence: ${CONTEXT_PERSISTENCE_HOURS}h`);
        console.error(`   Template Adaptation: ${ENABLE_TEMPLATE_ADAPTATION ? 'Enabled' : 'Disabled'}`);
        console.error(`   Available Templates: ${contextEngine.listTemplates().length}`);
    }
    console.error("");
    // Log additional environment variables if set
    const additionalVars = [
        { name: 'CA_SAFE_MODE', value: process.env.CA_SAFE_MODE },
        { name: 'MAX_FILE_SIZE', value: process.env.MAX_FILE_SIZE },
        { name: 'WEB_REQUEST_TIMEOUT', value: process.env.WEB_REQUEST_TIMEOUT },
        { name: 'NODE_ENV', value: process.env.NODE_ENV }
    ].filter(v => v.value);
    if (additionalVars.length > 0) {
        console.error(chalk.blue("⚙️ Additional Configuration:"));
        additionalVars.forEach(v => {
            console.error(`   ${v.name}: ${v.value}`);
        });
        console.error("");
    }
    console.error(chalk.green("🚀 Starting server..."));
    console.error("");
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Cognitive Architect MCP Server v3.0.0 - Phase 1 Enhanced with Tool Guards, Timeouts, Output Extras, Session Management & REAL MCP INTEGRATION");
}
runServer().catch((error) => {
    console.error("Fatal error running server:", error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map
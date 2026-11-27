/**
 * Comprehensive Error Diagnostic Test
 * Purpose: Trace the 'Cannot read properties of undefined (reading toLowerCase)' error
 * that has been occurring in the cognitive_thinking tool for 2 days
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = path.dirname(__dirname);

class ErrorDiagnosticTester {
    constructor() {
        this.client = null;
        this.transport = null;
        this.serverProcess = null;
        this.testResults = [];
        this.errorLog = [];
    }

    log(message, type = 'INFO') {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] [${type}] ${message}`;
        console.log(logEntry);
        this.testResults.push(logEntry);
    }

    logError(error, context = '') {
        const errorEntry = {
            timestamp: new Date().toISOString(),
            context,
            error: {
                message: error.message,
                stack: error.stack,
                name: error.name
            }
        };
        this.errorLog.push(errorEntry);
        this.log(`ERROR in ${context}: ${error.message}`, 'ERROR');
    }

    async startServer() {
        this.log('Starting MCP server for diagnostic testing...');
        
        try {
            // Start the server process
            this.serverProcess = spawn('node', ['dist/index.js'], {
                cwd: projectRoot,
                stdio: ['pipe', 'pipe', 'pipe']
            });

            // Monitor server output
            this.serverProcess.stdout.on('data', (data) => {
                this.log(`Server stdout: ${data.toString().trim()}`, 'SERVER');
            });

            this.serverProcess.stderr.on('data', (data) => {
                this.log(`Server stderr: ${data.toString().trim()}`, 'SERVER_ERROR');
            });

            this.serverProcess.on('error', (error) => {
                this.logError(error, 'Server Process');
            });

            // Wait for server to start
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            this.log('Server started successfully');
            return true;
        } catch (error) {
            this.logError(error, 'Server Startup');
            return false;
        }
    }

    async connectClient() {
        this.log('Connecting MCP client...');
        
        try {
            this.transport = new StdioClientTransport({
                command: 'node',
                args: ['dist/index.js'],
                cwd: projectRoot
            });

            this.client = new Client({
                name: 'diagnostic-test-client',
                version: '1.0.0'
            }, {
                capabilities: {
                    tools: {}
                }
            });

            await this.client.connect(this.transport);
            this.log('Client connected successfully');
            return true;
        } catch (error) {
            this.logError(error, 'Client Connection');
            return false;
        }
    }

    async testToolAvailability() {
        this.log('Testing tool availability...');
        
        try {
            const tools = await this.client.listTools();
            this.log(`Found ${tools.tools.length} tools`);
            
            const cognitiveTools = tools.tools.filter(tool => 
                tool.name.includes('cognitive') || 
                tool.name.includes('thinking') || 
                tool.name.includes('architect')
            );
            
            this.log(`Cognitive tools found: ${cognitiveTools.map(t => t.name).join(', ')}`);
            
            return cognitiveTools;
        } catch (error) {
            this.logError(error, 'Tool Availability Test');
            return [];
        }
    }

    async testCognitiveThinkingWithVariousInputs() {
        this.log('Testing cognitive_thinking with various input combinations...');
        
        const testCases = [
            // Test case 1: Minimal valid input
            {
                name: 'minimal_valid',
                args: {
                    thought: 'Test thought',
                    nextThoughtNeeded: false,
                    thoughtNumber: 1,
                    totalThoughts: 1
                }
            },
            // Test case 2: Complete valid input
            {
                name: 'complete_valid',
                args: {
                    thought: 'Complete test thought',
                    nextThoughtNeeded: true,
                    thoughtNumber: 1,
                    totalThoughts: 3,
                    isRevision: false,
                    needsMoreThoughts: true
                }
            },
            // Test case 3: Empty thought (potential issue)
            {
                name: 'empty_thought',
                args: {
                    thought: '',
                    nextThoughtNeeded: false,
                    thoughtNumber: 1,
                    totalThoughts: 1
                }
            },
            // Test case 4: Null/undefined values (likely culprit)
            {
                name: 'null_values',
                args: {
                    thought: null,
                    nextThoughtNeeded: false,
                    thoughtNumber: 1,
                    totalThoughts: 1
                }
            },
            // Test case 5: Missing optional parameters
            {
                name: 'missing_optional',
                args: {
                    thought: 'Test with missing optional params',
                    nextThoughtNeeded: false,
                    thoughtNumber: 1,
                    totalThoughts: 1
                    // Intentionally missing optional parameters
                }
            },
            // Test case 6: Invalid data types
            {
                name: 'invalid_types',
                args: {
                    thought: 123, // Should be string
                    nextThoughtNeeded: 'false', // Should be boolean
                    thoughtNumber: '1', // Should be number
                    totalThoughts: 1
                }
            },
            // Test case 7: Undefined thought (most likely culprit)
            {
                name: 'undefined_thought',
                args: {
                    thought: undefined,
                    nextThoughtNeeded: false,
                    thoughtNumber: 1,
                    totalThoughts: 1
                }
            }
        ];

        for (const testCase of testCases) {
            this.log(`Testing cognitive_thinking with case: ${testCase.name}`);
            
            try {
                const result = await this.client.callTool({
                    name: 'cognitive_thinking',
                    arguments: testCase.args
                });
                
                this.log(`✓ Test case '${testCase.name}' passed`);
                this.log(`Result: ${JSON.stringify(result, null, 2)}`);
            } catch (error) {
                this.logError(error, `cognitive_thinking test case: ${testCase.name}`);
                
                // Detailed error analysis
                if (error.message && error.message.includes('toLowerCase')) {
                    this.log(`🎯 FOUND THE ERROR! Test case '${testCase.name}' triggered the toLowerCase error`, 'CRITICAL');
                    this.log(`Error details: ${error.message}`, 'CRITICAL');
                    this.log(`Stack trace: ${error.stack}`, 'CRITICAL');
                    
                    // Analyze the specific input that caused the error
                    this.log(`Problematic input: ${JSON.stringify(testCase.args, null, 2)}`, 'CRITICAL');
                }
            }
        }
    }

    async testOtherCognitiveTools() {
        this.log('Testing other cognitive tools...');
        
        const cognitiveTests = [
            {
                name: 'cognitive_architect',
                args: {
                    problem_statement: 'Test problem for diagnostic',
                    autonomous_mode: false,
                    max_cognitive_steps: 1
                }
            },
            {
                name: 'start_thinking',
                args: {
                    problem_statement: 'Simple diagnostic test problem'
                }
            }
        ];

        for (const test of cognitiveTests) {
            this.log(`Testing ${test.name}...`);
            
            try {
                const result = await this.client.callTool({
                    name: test.name,
                    arguments: test.args
                });
                
                this.log(`✓ ${test.name} test passed`);
            } catch (error) {
                this.logError(error, `${test.name} test`);
                
                if (error.message && error.message.includes('toLowerCase')) {
                    this.log(`🎯 FOUND THE ERROR in ${test.name}!`, 'CRITICAL');
                }
            }
        }
    }

    async inspectServerFiles() {
        this.log('Inspecting server files for potential issues...');
        
        const filesToCheck = [
            'tools/tool_wrappers.js',
            'dist/tools/tool_wrappers.js',
            'src/core/DynamicReasoningEngine.ts',
            'dist/src/core/DynamicReasoningEngine.js'
        ];

        for (const filePath of filesToCheck) {
            const fullPath = path.join(projectRoot, filePath);
            try {
                if (fs.existsSync(fullPath)) {
                    const content = fs.readFileSync(fullPath, 'utf8');
                    
                    // Look for toLowerCase usage
                    const lowerCaseMatches = content.match(/\.toLowerCase\(\)/g);
                    if (lowerCaseMatches) {
                        this.log(`Found ${lowerCaseMatches.length} toLowerCase() calls in ${filePath}`);
                        
                        // Find the lines with toLowerCase
                        const lines = content.split('\n');
                        lines.forEach((line, index) => {
                            if (line.includes('.toLowerCase()')) {
                                this.log(`Line ${index + 1}: ${line.trim()}`, 'ANALYSIS');
                            }
                        });
                    }
                    
                    // Look for potential undefined variable usage
                    const undefinedPatterns = [
                        /\w+\.toLowerCase\(\)/g,
                        /args\.[\w.]+\.toLowerCase\(\)/g,
                        /params\.[\w.]+\.toLowerCase\(\)/g,
                        /\w+\?\.[\w.]*\.toLowerCase\(\)/g
                    ];
                    
                    undefinedPatterns.forEach((pattern, patternIndex) => {
                        const matches = content.match(pattern);
                        if (matches) {
                            this.log(`Pattern ${patternIndex + 1} matches in ${filePath}: ${matches.join(', ')}`, 'ANALYSIS');
                        }
                    });
                } else {
                    this.log(`File not found: ${filePath}`, 'WARNING');
                }
            } catch (error) {
                this.logError(error, `File inspection: ${filePath}`);
            }
        }
    }

    async generateReport() {
        this.log('Generating comprehensive diagnostic report...');
        
        const report = {
            timestamp: new Date().toISOString(),
            testDuration: 'N/A', // Will be calculated
            summary: {
                totalTests: this.testResults.length,
                totalErrors: this.errorLog.length,
                criticalFindings: this.testResults.filter(r => r.includes('CRITICAL')).length
            },
            testResults: this.testResults,
            errorLog: this.errorLog,
            recommendations: [
                'Check for null/undefined values being passed to toLowerCase()',
                'Validate input parameters before processing',
                'Add defensive programming checks in tool_wrappers.js',
                'Implement proper error handling for cognitive tools',
                'Add null checks before calling string methods',
                'Use optional chaining (?.) for safer property access'
            ]
        };

        const reportPath = path.join(projectRoot, 'diagnostic-report.json');
        fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
        
        this.log(`Diagnostic report saved to: ${reportPath}`);
        
        // Also create a summary file
        const summaryPath = path.join(projectRoot, 'diagnostic-summary.txt');
        const summary = `
ERROR DIAGNOSTIC SUMMARY
========================

Total Tests: ${report.summary.totalTests}
Total Errors: ${report.summary.totalErrors}
Critical Findings: ${report.summary.criticalFindings}

CRITICAL FINDINGS:
${this.testResults.filter(r => r.includes('CRITICAL')).join('\n')}

RECOMMENDATIONS:
${report.recommendations.map(r => `- ${r}`).join('\n')}

Full report available in: diagnostic-report.json
`;
        
        fs.writeFileSync(summaryPath, summary);
        this.log(`Summary saved to: ${summaryPath}`);
        
        return report;
    }

    async cleanup() {
        this.log('Cleaning up test environment...');
        
        try {
            if (this.client) {
                await this.client.close();
            }
            
            if (this.transport) {
                await this.transport.close();
            }
            
            if (this.serverProcess) {
                this.serverProcess.kill();
            }
            
            this.log('Cleanup completed');
        } catch (error) {
            this.logError(error, 'Cleanup');
        }
    }

    async runFullDiagnostic() {
        this.log('Starting comprehensive error diagnostic...', 'START');
        const startTime = Date.now();
        
        try {
            // Step 1: Inspect files first (no server needed)
            await this.inspectServerFiles();
            
            // Step 2: Start server and connect
            const serverStarted = await this.startServer();
            if (!serverStarted) {
                this.log('Server failed to start, skipping client tests', 'WARNING');
                return await this.generateReport();
            }
            
            const clientConnected = await this.connectClient();
            if (!clientConnected) {
                this.log('Client failed to connect, skipping tool tests', 'WARNING');
                return await this.generateReport();
            }
            
            // Step 3: Test tool availability
            const tools = await this.testToolAvailability();
            
            // Step 4: Test cognitive_thinking with various inputs
            await this.testCognitiveThinkingWithVariousInputs();
            
            // Step 5: Test other cognitive tools
            await this.testOtherCognitiveTools();
            
            // Step 6: Generate report
            const report = await this.generateReport();
            
            const endTime = Date.now();
            const duration = (endTime - startTime) / 1000;
            this.log(`Diagnostic completed in ${duration} seconds`, 'COMPLETE');
            
            return report;
        } catch (error) {
            this.logError(error, 'Full Diagnostic');
            return await this.generateReport();
        } finally {
            await this.cleanup();
        }
    }
}

// Run the diagnostic if this file is executed directly
const tester = new ErrorDiagnosticTester();

tester.runFullDiagnostic()
    .then(report => {
        console.log('\n=== DIAGNOSTIC COMPLETE ===');
        console.log(`Total errors found: ${report.errorLog.length}`);
        console.log(`Critical findings: ${report.summary.criticalFindings}`);
        console.log('\nCheck diagnostic-report.json and diagnostic-summary.txt for detailed results.');
        
        if (report.summary.criticalFindings > 0) {
            console.log('\n🎯 CRITICAL ISSUES FOUND! Check the CRITICAL entries in the logs.');
            process.exit(1);
        } else {
            console.log('\n✓ No critical issues found in this diagnostic run.');
            process.exit(0);
        }
    })
    .catch(error => {
        console.error('Diagnostic failed:', error);
        process.exit(1);
    });

export default ErrorDiagnosticTester;
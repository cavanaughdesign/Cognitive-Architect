/**
 * Simple toLowerCase Error Tracer for MCP Server
 * This will test the MCP server directly to find the toLowerCase error
 */

import { MCPClient } from 'mcp-use';

// Function to trace toLowerCase calls
function traceToLowerCase() {
    const originalToLowerCase = String.prototype.toLowerCase;
    const callStack = [];
    
    String.prototype.toLowerCase = function() {
        const stack = new Error().stack;
        callStack.push({
            value: this,
            type: typeof this,
            stack: stack
        });
        
        console.log(`🔍 toLowerCase called on: "${this}" (type: ${typeof this})`);
        
        if (this === undefined || this === null) {
            console.error('❌ FOUND THE ERROR! toLowerCase called on:', this);
            console.error('Stack trace:', stack);
            throw new Error(`toLowerCase called on ${this}`);
        }
        
        return originalToLowerCase.call(this);
    };
    
    return {
        restore: () => {
            String.prototype.toLowerCase = originalToLowerCase;
        },
        getCallStack: () => callStack
    };
}

// Test the MCP server directly
async function testMCPServer() {
    console.log('🔬 Testing MCP Server directly...');
    
    const tracer = traceToLowerCase();
    
    try {
        // Connect to the MCP server
        const client = new MCPClient({
            name: 'test-client',
            version: '1.0.0'
        });
        
        // Connect to the server
        await client.connect({
            command: 'node',
            args: ['dist/index.js'],
            cwd: process.cwd()
        });
        
        console.log('✅ Connected to MCP server');
        
        // Test start_thinking tool
        console.log('🧠 Testing start_thinking tool...');
        
        const result = await client.callTool('start_thinking', {
            problem_statement: "Test the cognitive tools functionality",
            initial_focus_areas: ["error_prevention"],
            max_iterations: 1,
            output_detail_level: "summary"
        });
        
        console.log('✅ start_thinking test passed');
        console.log('Result:', JSON.stringify(result, null, 2));
        
        await client.disconnect();
        
    } catch (error) {
        console.error('❌ MCP Server test failed:', error.message);
        console.error('Full error:', error);
        
        // Check if it's the toLowerCase error
        if (error.message.includes('toLowerCase')) {
            console.error('🎯 FOUND toLowerCase ERROR!');
            console.error('Call stack:', tracer.getCallStack());
        }
    } finally {
        tracer.restore();
    }
}

// Test with different input variations
async function testVariousInputs() {
    console.log('\n🧪 Testing various input scenarios...');
    
    const testCases = [
        {
            name: "Normal input",
            args: {
                problem_statement: "Test with normal string",
                initial_focus_areas: ["test"],
                max_iterations: 1
            }
        },
        {
            name: "Empty string",
            args: {
                problem_statement: "",
                initial_focus_areas: ["test"],
                max_iterations: 1
            }
        },
        {
            name: "Missing problem_statement",
            args: {
                initial_focus_areas: ["test"],
                max_iterations: 1
            }
        }
    ];
    
    for (const testCase of testCases) {
        console.log(`\n📝 Testing: ${testCase.name}`);
        
        const tracer = traceToLowerCase();
        
        try {
            const client = new MCPClient({
                name: 'test-client',
                version: '1.0.0'
            });
            
            await client.connect({
                command: 'node',
                args: ['dist/index.js'],
                cwd: process.cwd()
            });
            
            const result = await client.callTool('start_thinking', testCase.args);
            console.log(`✅ ${testCase.name} passed`);
            
            await client.disconnect();
            
        } catch (error) {
            console.error(`❌ ${testCase.name} failed:`, error.message);
            
            if (error.message.includes('toLowerCase')) {
                console.error('🎯 FOUND toLowerCase ERROR in:', testCase.name);
                console.error('Args:', JSON.stringify(testCase.args, null, 2));
                console.error('Call stack:', tracer.getCallStack());
            }
        } finally {
            tracer.restore();
        }
    }
}

// Main test runner
async function runDiagnostics() {
    console.log('🔬 Starting MCP Server toLowerCase diagnostics...');
    console.log('=' .repeat(60));
    
    try {
        await testMCPServer();
        await testVariousInputs();
    } catch (error) {
        console.error('💥 Diagnostic failed:', error);
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('🏁 Diagnostics complete!');
}

// Run the diagnostics
runDiagnostics().catch(error => {
    console.error('💥 Diagnostic runner failed:', error);
    process.exit(1);
});
/**
 * Comprehensive toLowerCase Error Tracer
 * This test will systematically trace where the toLowerCase error is occurring
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import the tool wrappers to test
import * as toolWrappers from '../tools/tool_wrappers.js';

// Test data with various scenarios
const testCases = [
    {
        name: "Valid string input",
        args: {
            problem_statement: "Test with valid string",
            initial_focus_areas: ["test"],
            max_iterations: 1,
            output_detail_level: "summary"
        }
    },
    {
        name: "Empty string input",
        args: {
            problem_statement: "",
            initial_focus_areas: ["test"],
            max_iterations: 1,
            output_detail_level: "summary"
        }
    },
    {
        name: "Undefined problem_statement",
        args: {
            initial_focus_areas: ["test"],
            max_iterations: 1,
            output_detail_level: "summary"
        }
    },
    {
        name: "Null problem_statement",
        args: {
            problem_statement: null,
            initial_focus_areas: ["test"],
            max_iterations: 1,
            output_detail_level: "summary"
        }
    }
];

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

// Function to test cognitive_architect directly
async function testCognitiveArchitect() {
    console.log('\n🧠 Testing cognitive_architect directly...');
    
    const tracer = traceToLowerCase();
    
    try {
        // Test with minimal args
        const result = await toolWrappers.cognitive_architect({
            problem_statement: "Simple test",
            autonomous_mode: false,
            max_cognitive_steps: 1
        });
        
        console.log('✅ cognitive_architect test passed');
        console.log('Result:', JSON.stringify(result, null, 2));
        
    } catch (error) {
        console.error('❌ cognitive_architect failed:', error.message);
        console.error('Full error:', error);
    } finally {
        tracer.restore();
    }
}

// Function to test start_thinking
async function testStartThinking() {
    console.log('\n🚀 Testing start_thinking...');
    
    for (const testCase of testCases) {
        console.log(`\n📝 Testing: ${testCase.name}`);
        
        const tracer = traceToLowerCase();
        
        try {
            const result = await toolWrappers.start_thinking(testCase.args);
            console.log('✅ Test passed for:', testCase.name);
            
        } catch (error) {
            console.error(`❌ Test failed for ${testCase.name}:`, error.message);
            console.error('Args used:', JSON.stringify(testCase.args, null, 2));
            
            // Check if it's the toLowerCase error
            if (error.message.includes('toLowerCase')) {
                console.error('🎯 FOUND toLowerCase ERROR!');
                console.error('Call stack:', tracer.getCallStack());
            }
        } finally {
            tracer.restore();
        }
    }
}

// Function to check all files for toLowerCase usage
function analyzeToLowerCaseUsage() {
    console.log('\n🔍 Analyzing toLowerCase usage in codebase...');
    
    const filesToCheck = [
        '../index.js',
        '../tools/tool_wrappers.js',
        '../dist/index.js',
        '../dist/tools/tool_wrappers.js'
    ];
    
    filesToCheck.forEach(filePath => {
        const fullPath = path.resolve(__dirname, filePath);
        
        if (fs.existsSync(fullPath)) {
            console.log(`\n📄 Checking ${filePath}...`);
            
            const content = fs.readFileSync(fullPath, 'utf8');
            const lines = content.split('\n');
            
            lines.forEach((line, index) => {
                if (line.includes('toLowerCase()')) {
                    console.log(`  Line ${index + 1}: ${line.trim()}`);
                    
                    // Check if there's a type check before toLowerCase
                    const prevLine = lines[index - 1] || '';
                    const nextLine = lines[index + 1] || '';
                    
                    if (!prevLine.includes('typeof') && !line.includes('typeof')) {
                        console.log(`    ⚠️  No type check detected!`);
                    }
                }
            });
        } else {
            console.log(`❌ File not found: ${fullPath}`);
        }
    });
}

// Main test runner
async function runDiagnostics() {
    console.log('🔬 Starting comprehensive toLowerCase error diagnostics...');
    console.log('=' .repeat(60));
    
    // Step 1: Analyze code statically
    analyzeToLowerCaseUsage();
    
    // Step 2: Test cognitive_architect directly
    await testCognitiveArchitect();
    
    // Step 3: Test start_thinking with various inputs
    await testStartThinking();
    
    console.log('\n' + '='.repeat(60));
    console.log('🏁 Diagnostics complete!');
}

// Run the diagnostics
runDiagnostics().catch(error => {
    console.error('💥 Diagnostic runner failed:', error);
    process.exit(1);
});
import { call_tool, setMinorityReportDependencies } from '../tools/tool_wrappers.js';
import MinorityReportGenerator from '../agents/minority-report.js';

async function runTest(toolName: string, args: any) {
    console.log(`\n--- Running test for ${toolName} ---`);
    console.log(`Arguments: ${JSON.stringify(args, null, 2)}`);
    try {
        const response = await call_tool(toolName, args);
        console.log(`Response: ${JSON.stringify(response, null, 2)}`);
    } catch (error: any) {
        console.error(`Error during ${toolName} execution: ${error.message}`);
    }
}

async function main() {
    // Initialize MinorityReportGenerator dependencies
    console.log('\n--- Initializing MinorityReportGenerator ---');
    const minorityReportGenerator = new MinorityReportGenerator(process.env.GEMINI_API_KEY || 'dummy_api_key');
    setMinorityReportDependencies(minorityReportGenerator, true);
    console.log('MinorityReportGenerator initialized successfully');

    // Test for cognitive_architect
    await runTest('cognitive_architect', {
        "problem_statement": "Test and validate all available tools in the cognitive architect system including cognitive tools (start_thinking, cognitive_architect, cognitive_thinking), file operations (search_codebase, view_files, update_file), knowledge management (add_knowledge, query_knowledge), system operations (run_command, check_command_status), and specialized tools (search_libraries, fetch_library_documentation, web_search). Ensure each tool category functions correctly and returns production-ready results.",
        "initial_focus_areas": [
          "tool_validation",
          "system_testing",
          "cognitive_analysis",
          "knowledge_management",
          "file_operations"
        ],
    "max_iterations": 1,
        "output_detail_level": "actionable_sequence",
        "enable_precog": true
    });

    // Test for cognitive_thinking
    await runTest('cognitive_thinking', {
        "problem_statement": "Test and validate all available tools in the cognitive architect system including cognitive tools (start_thinking, cognitive_architect, cognitive_thinking), file operations (search_codebase, view_files, update_file), knowledge management (add_knowledge, query_knowledge), system operations (run_command, check_command_status), and specialized tools (search_libraries, fetch_library_documentation, web_search). Ensure each tool category functions correctly and returns production-ready results.",
        "previous_solution_summary": "Initial testing indicates strong production capabilities for file operations, web research, and system integration. Cognitive tools and knowledge retrieval require optimization.",
        "autonomous_mode": true,
        "max_cognitive_steps": 3,
        "focus_areas": ["analysis", "reasoning", "synthesis"]
    });

    // Test for start_thinking
    await runTest('start_thinking', {
        "problem_statement": "Test and validate all available tools in the cognitive architect system including cognitive tools (start_thinking, cognitive_architect, cognitive_thinking), file operations (search_codebase, view_files, update_file), knowledge management (add_knowledge, query_knowledge), system operations (run_command, check_command_status), and specialized tools (search_libraries, fetch_library_documentation, web_search). Ensure each tool category functions correctly and returns production-ready results.",
        "initial_focus_areas": [
          "tool_validation",
          "system_testing",
          "cognitive_analysis",
          "knowledge_management",
          "file_operations"
        ],
    "max_iterations": 1,
        "output_detail_level": "actionable_sequence",
        "enable_precog": true
    });
}

main().catch(console.error);
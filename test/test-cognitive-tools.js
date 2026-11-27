import 'dotenv/config';
import { SequentialThinkingServer } from '../dist/index.js';

async function main() {
  console.log('🧪 Starting cognitive tool test...');
  let serverModule;
  try {
    // Import the server module without triggering the auto-start
    serverModule = await import('../dist/index.js');
  } catch (err) {
    console.error('Failed to import dist/index.js. Make sure the project is built. Error:', err.message);
    process.exit(1);
  }


  if (!serverModule.SequentialThinkingServer) {
    console.error('❌ SequentialThinkingServer not found in exports. Build the project first.');
    process.exit(1);
  }

  try {
    // We pass `true` to the constructor to suppress auto-starting the server
    const server = new serverModule.SequentialThinkingServer(true);
    console.log('✅ SequentialThinkingServer instantiated in test mode.');

    const problem_statement = "Test and demonstrate the enhanced cognitive architecture capabilities including autonomous reasoning, multi-step problem solving, and tool orchestration. Show how the cognitive tools can analyze complex scenarios, develop dynamic plans, and provide comprehensive solutions with real-world implementation guidance.";

    console.log('\n🚀 Calling cognitive_architect (via processCognitiveThought)...');
    
    const response = await server.processCognitiveThought({
      problem_statement: problem_statement,
      autonomous_mode: true,
      max_cognitive_steps: 4,
      enable_real_tools: true,
      output_format: "markdown_report"
    });

    console.log('\n✅ cognitive_architect call completed.');
    console.log('\n📝 Response:');
    console.log(JSON.stringify(response, null, 2));
    
    console.log('\n\n🚀 Calling cognitive_thinking (via processThought)...');
    const thoughtResponse = await server.processThought({
        thought: 'Test thought for cognitive_thinking tool',
        nextThoughtNeeded: false,
        thoughtNumber: 1,
        totalThoughts: 1
    });

    console.log('\n✅ cognitive_thinking call completed.');
    console.log('\n📝 Response:');
    console.log(JSON.stringify(thoughtResponse, null, 2));


  } catch (error) {
    console.error('❌ An error occurred during the test:', error);
    process.exit(1);
  }
}

main();
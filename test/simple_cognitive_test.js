import 'dotenv/config';
import { SequentialThinkingServer } from '../dist/index.js';

async function runSimpleTest() {
  console.log('🔬 Running simple cognitive test...');
  
  try {
    const server = new SequentialThinkingServer(true); // Suppress server start
    console.log('✅ Server instantiated in test mode.');

    const problem = {
      problem_statement: "This is a simple test.",
      autonomous_mode: false
    };

    console.log('🚀 Calling cognitive_architect...');
    const result = await server.processCognitiveThought(problem);
    
    console.log('✅ Call complete. Response:');
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  } catch (e) {
    console.error('❌ Test failed:', e);
    process.exit(1);
  }
}

runSimpleTest();
/**
 * Test Postcog prompts and resources
 */

import { spawn } from 'child_process';

async function testEndpoint(method, label) {
  return new Promise((resolve) => {
    console.log(`\n🧪 Testing ${label}...\n`);
    
    const server = spawn('node', ['dist/postcog-agent.js'], {
      cwd: process.cwd(),
      stdio: ['pipe', 'pipe', 'pipe']
    });

    let output = '';

    server.stdout.on('data', (data) => {
      output += data.toString();
      
      const lines = output.split('\n');
      for (const line of lines) {
        if (line.trim().startsWith('{') && line.includes('"result"')) {
          try {
            const response = JSON.parse(line);
            if (response.result) {
              resolve(response.result);
              server.kill();
            }
          } catch (e) {
            // Not JSON
          }
        }
      }
    });

    setTimeout(() => {
      const request = JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: method
      }) + '\n';
      
      server.stdin.write(request);
    }, 1000);

    setTimeout(() => {
      server.kill();
      resolve(null);
    }, 5000);
  });
}

(async () => {
  // Test prompts
  const prompts = await testEndpoint('prompts/list', 'Prompts');
  if (prompts?.prompts) {
    console.log(`✅ Total prompts: ${prompts.prompts.length}`);
    prompts.prompts.forEach(p => {
      console.log(`   • ${p.name}: ${p.description?.substring(0, 60) || 'No description'}...`);
    });
  }

  // Test resources
  const resources = await testEndpoint('resources/list', 'Resources');
  if (resources?.resources) {
    console.log(`\n✅ Total resources: ${resources.resources.length}`);
    resources.resources.forEach(r => {
      console.log(`   • ${r.uri}: ${r.name}`);
    });
  }

  console.log('\n✨ All tests complete!\n');
  process.exit(0);
})();

/**
 * Test script to verify Postcog MCP server exposes native tools
 */

import { spawn } from 'child_process';

console.log('🧪 Testing Postcog MCP Server Tools...\n');

const server = spawn('node', ['dist/postcog-agent.js'], {
  cwd: process.cwd(),
  stdio: ['pipe', 'pipe', 'pipe']
});

let output = '';

server.stdout.on('data', (data) => {
  output += data.toString();
  
  // Look for JSON-RPC response
  const lines = output.split('\n');
  for (const line of lines) {
    if (line.trim().startsWith('{') && line.includes('"tools"')) {
      try {
        const response = JSON.parse(line);
        if (response.result?.tools) {
          const tools = response.result.tools;
          
          console.log(`✅ Total tools exposed: ${tools.length}\n`);
          
          // Count native vs delegated
          const nativeTools = tools.filter(t => t.name.startsWith('postcog_'));
          const delegatedTools = tools.filter(t => !t.name.startsWith('postcog_'));
          
          console.log(`📦 Native Postcog tools: ${nativeTools.length}`);
          nativeTools.forEach(t => {
            console.log(`   • ${t.name}: ${t.description.substring(0, 60)}...`);
          });
          
          console.log(`\n🔗 Delegated MCP server tools: ${delegatedTools.length}`);
          if (delegatedTools.length > 0) {
            const servers = [...new Set(delegatedTools.map(t => t.name.split(':')[0]))];
            servers.forEach(server => {
              const serverTools = delegatedTools.filter(t => t.name.startsWith(server + ':'));
              console.log(`   ${server}: ${serverTools.length} tools`);
            });
          }
          
          server.kill();
          process.exit(0);
        }
      } catch (e) {
        // Not JSON, continue
      }
    }
  }
});

server.stderr.on('data', (data) => {
  const text = data.toString();
  // Only show important stderr messages
  if (text.includes('✅') || text.includes('ERROR') || text.includes('Added')) {
    console.log(text.trim());
  }
});

// Send tools/list request
setTimeout(() => {
  const request = JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/list'
  }) + '\n';
  
  server.stdin.write(request);
}, 1000);

// Timeout after 5 seconds
setTimeout(() => {
  console.log('\n⏱️  Test timed out');
  server.kill();
  process.exit(1);
}, 5000);

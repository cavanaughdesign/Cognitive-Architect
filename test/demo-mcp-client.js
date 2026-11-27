import fetch from 'node-fetch';
import { spawn } from 'child_process';
import path from 'path';
import process from 'process';

const SERVER_PATH = path.resolve('./agents/mcp-server/index.ts');
// Use npx ts-node to run the TypeScript file reliably in projects with "type":"module"
const SPAWN_CMD = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const SPAWN_ARGS = ['ts-node', SERVER_PATH];

function wait(ms) {
  return new Promise((res) => setTimeout(res, ms));
}

async function runDemo() {
  console.log('Starting MCP server via ts-node...');
  const server = spawn(SPAWN_CMD, SPAWN_ARGS, {
    env: { ...process.env, MCP_SERVER_PORT: '3333' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  server.stdout.on('data', (d) => process.stdout.write(`[server] ${d}`));
  server.stderr.on('data', (d) => process.stderr.write(`[server-err] ${d}`));

  // Wait for server to boot
  await wait(1000);

  try {
    console.log('Fetching /tools...');
    let r = await fetch('http://localhost:3333/tools');
    let body = await r.json();
    console.log('Tools:', body);

    console.log('Calling get_knowledge with query "architecture"...');
    r = await fetch('http://localhost:3333/tool/get_knowledge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ args: { query: 'architecture', limit: 5 } }),
    });
    body = await r.json();
    console.log('get_knowledge result:', JSON.stringify(body, null, 2));
  } catch (err) {
    console.error('Demo error:', err);
  } finally {
    console.log('Stopping server...');
    server.kill();
  }
}

runDemo();
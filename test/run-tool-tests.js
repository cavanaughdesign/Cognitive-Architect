import 'dotenv/config';
import { execSync } from 'child_process';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

// Lightweight harness that starts the local server module by importing dist/index.js
// and sending ListTools and CallTool requests over the server request handlers.

async function main() {
  console.log('Starting test harness...');
  // Import the compiled server module if available
  let serverModule;
  try {
    serverModule = await import('../dist/index.js');
  }
  catch (err) {
    console.error('Failed to import dist/index.js. Make sure the project is built. Error:', err.message);
    process.exit(1);
  }

  // Prefer an exported Server instance; otherwise report inability to test in-process
  // Show exported symbols to help determine available entry points
  console.log('dist/index.js exports:', Object.keys(serverModule));

  const results = [];

  // Try to use SequentialThinkingServer if available
  if (serverModule.SequentialThinkingServer) {
    console.log('Found SequentialThinkingServer export. Running cognitive tool tests in-process.');
    try {
      const svc = new serverModule.SequentialThinkingServer();
      try {
        const resp = await svc.processCognitiveThought({ problem_statement: 'Smoke-test: enumerate tools', autonomous_mode: false });
        results.push({ name: 'cognitive_architect (processCognitiveThought)', ok: true, result: resp });
        console.log('processCognitiveThought returned.');
      }
      catch (err) {
        results.push({ name: 'cognitive_architect (processCognitiveThought)', ok: false, error: err.message || String(err) });
      }

      // Try processThought if present
      if (typeof svc.processThought === 'function') {
        try {
          const r2 = await svc.processThought({ thought: 'Test thought', nextThoughtNeeded: false, thoughtNumber: 1, totalThoughts: 1 });
          results.push({ name: 'cognitive_thinking (processThought)', ok: true, result: r2 });
        }
        catch (err) {
          results.push({ name: 'cognitive_thinking (processThought)', ok: false, error: err.message || String(err) });
        }
      }
    }
    catch (err) {
      console.error('Failed to instantiate SequentialThinkingServer:', err.message || err);
    }
  }

  // Import tool wrappers and call key registry functions
  try {
    const toolWrappers = await import('../dist/tools/tool_wrappers.js');
    console.log('tool_wrappers exports:', Object.keys(toolWrappers));

    const calls = [
      { fn: 'list_tools', args: {} },
      { fn: 'get_tool_info', args: { tool_name: 'cognitive_architect' } },
      { fn: 'batch_execute', args: { operations: [] } }
    ];

    for (const call of calls) {
      if (typeof toolWrappers[call.fn] === 'function') {
        try {
          const r = await toolWrappers[call.fn](call.args);
          results.push({ name: call.fn, ok: true, result: r });
        }
        catch (err) {
          results.push({ name: call.fn, ok: false, error: err.message || String(err) });
        }
      }
      else {
        results.push({ name: call.fn, ok: false, error: 'Function not exported' });
      }
    }
  }
  catch (err) {
    console.error('Failed to import tool_wrappers:', err.message || err);
    results.push({ name: 'tool_wrappers import', ok: false, error: err.message || String(err) });
  }

  // Summarize results
  console.log('\n=== Tool Test Summary ===');
  for (const r of results) {
    if (r.ok) {
      console.log(`OK: ${r.name}`);
    }
    else {
      console.error(`FAIL: ${r.name} -> ${r.error}`);
    }
  }

  // Exit with non-zero if any failures
  const anyFailed = results.some(r => !r.ok);
  process.exit(anyFailed ? 2 : 0);
}

main().catch(err => {
  console.error('Test harness failed:', err);
  process.exit(1);
});

// ---- Extended server CallTool tests ----
async function runServerCallToolTests() {
  console.log('\nRunning server CallTool tests (using ListToolsRequestSchema -> CallToolRequestSchema)...');
  const serverModule = await import('../dist/index.js');
  if (!serverModule.server || typeof serverModule.server.handleRequest !== 'function') {
    console.error('No server.handleRequest available in dist/index.js; skipping CallTool tests.');
    return;
  }

  const server = serverModule.server;
  // Call ListToolsRequestSchema to get tool list
  const listResp = await server.handleRequest({ schema: ListToolsRequestSchema, params: {} });
  let tools = [];
  try {
    const text = Array.isArray(listResp.content) && listResp.content[0] ? listResp.content[0].text : null;
    if (text) {
      const parsed = JSON.parse(text);
      tools = parsed.tools || parsed || [];
    } else if (listResp.tools) {
      tools = listResp.tools;
    }
  }
  catch (err) {
    console.error('Failed to parse ListTools response:', err.message || err);
    return;
  }

  console.log('Found', tools.length, 'tools to test.');
  const failures = [];
  for (const t of tools) {
    const name = t.name || t;
    try {
      const callResp = await server.handleRequest({ schema: { name: 'CallToolRequestSchema' }, params: { name } });
      console.log(`Tool call ${name}: OK`);
    }
    catch (err) {
      console.error(`Tool call ${name}: FAIL ->`, err.message || err);
      failures.push({ name, error: err.message || String(err) });
    }
  }

  if (failures.length > 0) {
    console.error('\nCallTool failures:', failures);
  }
  else {
    console.log('\nAll CallTool tests passed.');
  }
}

// Run extended tests if invoked directly (ES module safe)
const invokedDirectly = process.argv[1] && process.argv[1].endsWith('run-tool-tests.js');
if (invokedDirectly) {
  runServerCallToolTests().catch(err => console.error('Extended CallTool tests failed:', err));
}

// Run all internal tool methods on SequentialThinkingServer
async function runInternalToolTests() {
  console.log('\nRunning internal tool tests (calling _internal_ methods on SequentialThinkingServer)...');
  const serverModule = await import('../dist/index.js');
  if (!serverModule.SequentialThinkingServer) {
    console.error('SequentialThinkingServer not exported from dist/index.js; cannot run internal tool tests.');
    return;
  }

  const svc = new serverModule.SequentialThinkingServer();
  const proto = Object.getPrototypeOf(svc);
  const methodNames = Object.getOwnPropertyNames(proto).filter(n => n.startsWith('_internal_'));
  console.log('Found', methodNames.length, 'internal methods.');

  const failures = [];

  function dummyArgsFor(name) {
    // Map known internal method signatures to safe dummy args
    if (name === '_internal_web_fetch') return ['https://example.com'];
    if (name === '_internal_google_search') return ['smoke test query'];
    if (name === '_internal_deep_analysis') return ['This is a smoke test for deep analysis.'];
    if (name === '_internal_summarize') return ['This is a long test text that should be summarized.', 120, 'general'];
    if (name === '_internal_sentiment') return ['I love this project'];
    if (name === '_internal_extract_key_concepts') return ['Find key concepts in this small text.'];
    if (name === '_internal_detect_tone') return ['Please detect the tone of this sentence.'];
    if (name === '_internal_workspace_analysis') return ['.', 'Smoke test workspace analysis'];
    if (name === '_internal_web_interact') return ['Open the page and find the headline', 'headline'];
    if (name === '_internal_problem_decomposition') return ['Reduce deployment time', 'ci/cd'];
    if (name === '_internal_domain_research') return ['architectural-patterns', 'microservices'];
    if (name === '_internal_solution_design') return [['requirement1'], 'service-architecture'];
    if (name === '_internal_solution_validation') return [['solution_component'], 'Original problem statement'];
    if (name === '_internal_solution_synthesis') return [['comp1', 'comp2'], 'system-architecture'];
    // default fallback
    return ['test'];
  }

  function summarize(v) {
    try {
      if (v === undefined) return '<undefined>';
      if (v === null) return '<null>';
      if (typeof v === 'string') return v.length > 200 ? v.slice(0, 200) + '...' : v;
      if (typeof v === 'object') return JSON.stringify(v).slice(0, 100) + (JSON.stringify(v).length > 100 ? '...' : '');
      return String(v);
    }
    catch (e) { return String(e); }
  }

  for (const name of methodNames) {
    const fn = svc[name];
    if (typeof fn !== 'function') continue;
    const args = dummyArgsFor(name);
    try {
      const isAsync = fn.constructor.name === 'AsyncFunction';
      if (isAsync) {
        // timeout wrapper
        const res = await Promise.race([
          fn.apply(svc, args),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout after 5s')), 5000))
        ]);
        console.log(`OK: ${name} -> ${summarize(res)}`);
      } else {
        const res = fn.apply(svc, args);
        console.log(`OK: ${name} -> ${summarize(res)}`);
      }
    }
    catch (err) {
      console.error(`FAIL: ${name} -> ${err.message || err}`);
      failures.push({ name, error: err.message || String(err) });
    }
  }

  if (failures.length > 0) {
    console.error('\nInternal tool failures:', failures);
  } else {
    console.log('\nAll internal tool tests passed (or returned without throwing).');
  }
}

// Run internal tests when invoked directly (ES module safe)
if (invokedDirectly) {
  runInternalToolTests().catch(err => console.error('Internal tool tests failed:', err));
}

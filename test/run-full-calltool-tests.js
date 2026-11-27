import 'dotenv/config';

async function main() {
  let serverModule;
  try {
    serverModule = await import('../dist/index.js');
  } catch (err) {
    console.error('Failed to import dist/index.js:', err);
    process.exit(1);
  }

  const serverHandle = serverModule.serverHandleRequest || (serverModule.server && serverModule.server.handleRequest) || null;
  if (!serverHandle) {
    console.error('No serverHandleRequest or server.handleRequest exported from dist/index.js');
    process.exit(1);
  }

  // Helper to normalize server response
  function unwrap(resp) {
    if (!resp) return { ok: false, raw: resp };
    if (resp.content && Array.isArray(resp.content) && resp.content[0] && resp.content[0].text) {
      const text = resp.content[0].text;
      try {
        return { ok: true, parsed: JSON.parse(text), raw: resp };
      } catch {
        return { ok: true, text, raw: resp };
      }
    }
    if (resp.success !== undefined) {
      return { ok: true, parsed: resp, raw: resp };
    }
    return { ok: true, raw: resp };
  }

  // Get tools list
  const listResp = await serverHandle({ params: { name: 'list_tools', arguments: {} } });
  const listUn = unwrap(listResp);
  let tools = [];
  // Robust extraction: collect candidate tool arrays from multiple possible locations and pick the largest
  const candidates = [];
  try {
    if (listUn.parsed && listUn.parsed.tools && Array.isArray(listUn.parsed.tools)) candidates.push(listUn.parsed.tools);
    if (Array.isArray(listUn.parsed)) candidates.push(listUn.parsed);
    if (listUn.parsed && listUn.parsed.tool) candidates.push([listUn.parsed.tool]);
  } catch (e) { /* ignore */ }

  try {
    const rawText = listResp && listResp.content && Array.isArray(listResp.content) && listResp.content[0] && listResp.content[0].text ? listResp.content[0].text : null;
    if (rawText) {
      const parsedOuter = JSON.parse(rawText);
      if (parsedOuter && parsedOuter.tools && Array.isArray(parsedOuter.tools)) candidates.push(parsedOuter.tools);
      if (parsedOuter && parsedOuter.data && parsedOuter.data.tools && Array.isArray(parsedOuter.data.tools)) candidates.push(parsedOuter.data.tools);
      if (parsedOuter && parsedOuter.raw && parsedOuter.raw.tools && Array.isArray(parsedOuter.raw.tools)) candidates.push(parsedOuter.raw.tools);
    }
  } catch (e) { /* ignore parse errors */ }

  try {
    if (listUn.ok && listUn.raw && listUn.raw.tools && Array.isArray(listUn.raw.tools)) candidates.push(listUn.raw.tools);
  } catch (e) { /* ignore */ }

  // Choose the candidate with the most entries (best guess)
  if (candidates.length > 0) {
    candidates.sort((a, b) => b.length - a.length);
    tools = candidates[0];
  }

  if (!tools || tools.length === 0) {
    console.error('No tools found from list_tools response. Dumping raw response:');
    console.error(JSON.stringify(listUn, null, 2));
    process.exit(1);
  }

  console.log('Found', tools.length, 'tools; invoking each with empty args (safe default).');
  console.log('Found', tools.length, 'tools; invoking each with schema-driven defaults where possible.');

  function defaultForType(propName, propSchema) {
    const t = propSchema && propSchema.type;
    if (propName === 'libraryId') return 'nodejs/node';
    if (propName === 'path') return 'repo://README.md';
    if (propName === 'filename') return 'repo://test-output.txt';
    if (propName === 'command') return process.platform === 'win32' ? 'echo test' : 'echo test';
    if (t === 'string') return propSchema.default ?? 'test';
    if (t === 'number' || t === 'integer') return propSchema.default ?? 1;
    if (t === 'boolean') return propSchema.default ?? true;
    if (t === 'array') return propSchema.default ?? [];
    if (t === 'object') return propSchema.default ?? {};
    return propSchema && propSchema.default ? propSchema.default : 'test';
  }

  const results = [];
  let createdPlanId = null;

  function parseResponseEnvelope(resp) {
    if (!resp) return null;
    try {
      if (resp.content && Array.isArray(resp.content) && resp.content[0] && resp.content[0].text) {
        const txt = resp.content[0].text;
        try { return JSON.parse(txt); } catch { return { text: txt }; }
      }
      if (resp.success !== undefined) return resp;
    } catch (e) { /* ignore */ }
    return resp;
  }

  function extractPlanId(parsed) {
    if (!parsed) return null;
    // common places where plan id might live
    return parsed.plan_id || parsed.data?.plan_id || parsed.raw?.plan_id || parsed.raw?.plan?.id || parsed.plan?.id || null;
  }
  for (const t of tools) {
    const name = typeof t === 'string' ? t : (t.name || t);
    console.log('Calling', name);
    try {
      // Try to get tool schema to populate minimal args
      let schemaResp = await serverHandle({ params: { name: 'get_tool_info', arguments: { tool_name: name } } });
      let schemaObj = null;
      try {
        if (schemaResp && schemaResp.content && Array.isArray(schemaResp.content) && schemaResp.content[0] && schemaResp.content[0].text) {
          const parsed = JSON.parse(schemaResp.content[0].text);
          schemaObj = parsed.schema || parsed.inputSchema || parsed.metadata?.inputSchema || null;
        } else if (schemaResp && schemaResp.success && schemaResp.tool_name) {
          schemaObj = schemaResp.schema || schemaResp.inputSchema || null;
        }
      } catch (e) {
        schemaObj = null;
      }

      let args = {};
      if (schemaObj && schemaObj.required && Array.isArray(schemaObj.required)) {
        for (const req of schemaObj.required) {
          const propSchema = (schemaObj.properties && schemaObj.properties[req]) || {};
          args[req] = defaultForType(req, propSchema);
        }
      } else {
        // Fallback heuristics for known tools
        if (name === 'cognitive_architect') args = { problem_statement: 'Design a simple web server', enable_real_tools: false };
        else if (name === 'cognitive_thinking') args = { thought: 'Analyzing the problem statement', nextThoughtNeeded: true, thoughtNumber: 1, totalThoughts: 3 };
        else if (name === 'fetch_library_documentation') args = { libraryId: 'nodejs/node' };
        else if (name === 'read_file' || name === 'list_code_definition_names') args = { path: 'repo://README.md' };
        else if (name === 'write_to_file') args = { path: 'repo://test-output.txt', content: 'hello' };
        else if (name === 'replace_in_file') args = { path: 'repo://README.md', diff: '------- SEARCH\n# 🧠 Cognitive Architect\n=======\n# 🧠 Cognitive Architect - Test\n+++++++ REPLACE' };
        else if (name === 'list_files' || name === 'search_files') args = { path: 'repo://' };
        else if (name === 'execute_command') args = { command: process.platform === 'win32' ? 'echo test' : 'echo test' };
        else if (name === 'web_fetch') args = { url: 'https://example.com' };
        else if (name === 'query_knowledge') args = { query: 'example query about repository' };
        else if (name === 'add_knowledge') args = { type: 'text', content: 'Sample knowledge entry for tests' };
        else if (name === 'create_plan') args = { goal: 'Create a simple test plan: echo test' };
        else if (name === 'execute_plan') {
          if (createdPlanId) args = { plan_id: createdPlanId };
          else args = { plan_id: 'unknown' };
        }
        else if (name === 'browser_action') args = { action: 'launch', url: 'https://example.com' }; // Provide valid args for browser_action
        else if (name === 'analyze_image') args = { image_data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=' }; // Provide valid args for analyze_image
        else if (name === '_internal_google_search') args = { query: 'test query' }; // Provide valid args for _internal_google_search
      }

      const resp = await serverHandle({ params: { name, arguments: args } });
      // After calling, capture create_plan result so execute_plan can use it
      try {
        const parsed = parseResponseEnvelope(resp);
        if (name === 'create_plan') {
          const pid = extractPlanId(parsed);
          if (pid) createdPlanId = pid;
        }
        if (name === 'execute_plan' && (!args || !args.plan_id) && parsed) {
          const pid = extractPlanId(parsed);
          if (pid) createdPlanId = pid;
        }
      } catch (e) { /* ignore parsing errors */ }

      results.push({ name, success: true, response: resp });
      console.log(`  OK: ${name}`);
    } catch (err) {
      results.push({ name, success: false, error: String(err) });
      console.error(`  FAIL: ${name} -> ${String(err)}`);
    }
  }

  const fs = await import('fs');
  const outPath = './test/calltool-results.json';
  fs.writeFileSync(outPath, JSON.stringify(results, null, 2), 'utf8');
  console.log('\nFull results written to', outPath);
  // Print concise failure list
  const failures = results.filter(r => !r.success);
  if (failures.length === 0) {
    console.log('All tools invoked without throwing errors. See detailed results for tool outputs.');
  } else {
    console.log('Failures:', failures.map(f => ({ name: f.name, error: f.error }))); 
  }
}

main().catch(err => { console.error('Script failed:', err); process.exit(1); });

import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

let client;
let workflowDirectory;

before(async () => {
  workflowDirectory = await mkdtemp(
    path.join(os.tmpdir(), 'cognitive-architect-mcp-')
  );
  const env = {
    ...process.env,
    CA_WORKFLOW_DB: path.join(workflowDirectory, 'reviews.sqlite'),
    DISABLE_THOUGHT_LOGGING: 'true',
    ENABLE_ENHANCED_PRECOGS: 'false',
    ENABLE_LEGACY_PRECOGS: 'false',
    ENABLE_MINORITY_REPORT: 'false',
    ENABLE_NETWORK_HUB: 'false',
    ENABLE_PERMISSION_SYSTEM: 'true',
    INTERNAL_TOOLS_REQUIRE_PERMISSION: 'execute_command,read_file',
    MCP_ALLOW_PATHS: process.cwd(),
    MCP_DENY_TOOLS: 'execute_command,read_file,cognitive_thinking',
  };
  delete env.ADMIN_PORT;
  delete env.CA_MCP_HTTP_PORT;

  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.resolve('dist/index.js'), '--stdio'],
    cwd: workflowDirectory,
    env,
    stderr: 'ignore',
  });

  client = new Client(
    { name: 'cognitive-architect-integration-test', version: '1.0.0' },
    { capabilities: {} }
  );
  await client.connect(transport);
});

after(async () => {
  await client?.close();
  if (workflowDirectory)
    await rm(workflowDirectory, { recursive: true, force: true });
});

test('reports package version and a minimal public tool surface', async () => {
  assert.equal(client.getServerVersion()?.version, '3.0.0');

  const { tools } = await client.listTools();
  const names = tools.map((tool) => tool.name);
  assert.ok(names.includes('cognitive_architect'));
  assert.ok(!names.includes('grant_tool_permission'));
  assert.ok(!names.includes('execute_command'));
  assert.ok(!names.includes('read_file'));
});

test('serves advertised resources through resources/read', async () => {
  const { resources } = await client.listResources();
  assert.ok(resources.some((resource) => resource.uri === 'repo://README.md'));

  const result = await client.readResource({ uri: 'repo://README.md' });
  assert.equal(result.contents.length, 1);
  assert.match(result.contents[0].text, /Cognitive Architect/);
  const manifest = await client.readResource({ uri: 'repo://package.json' });
  assert.equal(
    JSON.parse(manifest.contents[0].text).name,
    '@modelcontextprotocol/server-cognitive-architect'
  );
});

test('Context7 reports upstream errors and preserves real documentation text', async (t) => {
  const { search_libraries, fetch_library_documentation } = await import(
    '../dist/tools/tool_wrappers.js'
  );
  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async (_url, options) => {
      assert.ok(options.signal instanceof AbortSignal);
      return new Response('provider error', { status: 429 });
    }
  );
  assert.equal((await search_libraries('SQLite')).success, false);
  const failure = await fetch_library_documentation('/websites/sqlite_docs');
  assert.equal(failure.success, false);
  assert.match(failure.error, /rate limit/i);
  assert.equal(failure.documentation, undefined);
  fetchMock.mock.mockImplementation(
    async () => new Response('Error recovery and transaction retries')
  );
  const docs = await fetch_library_documentation('/websites/sqlite_docs');
  assert.equal(docs.hasContent, true);
  assert.match(docs.documentation, /transaction retries/);
  t.mock.method(AbortSignal, 'timeout', () => AbortSignal.abort());
  fetchMock.mock.mockImplementation(async (_url, { signal }) =>
    signal.throwIfAborted()
  );
  assert.match((await search_libraries('SQLite')).error, /timed out/i);
});

test('rejects unadvertised and denied tools at the real MCP boundary', async () => {
  const command = await client.callTool({
    name: 'execute_command',
    arguments: { command: 'node -p 6*7' },
  });
  assert.equal(command.isError, true);
  assert.match(command.content[0].text, /not exposed|denied|permission/i);

  const fileRead = await client.callTool({
    name: 'read_file',
    arguments: { path: path.join(os.tmpdir(), 'outside-workspace.txt') },
  });
  assert.equal(fileRead.isError, true);

  const deniedPublicTool = await client.callTool({
    name: 'cognitive_thinking',
    arguments: {
      thought: 'This request must be denied before execution',
      nextThoughtNeeded: false,
      thoughtNumber: 1,
      totalThoughts: 1,
    },
  });
  assert.equal(deniedPublicTool.isError, true);
  assert.match(deniedPublicTool.content[0].text, /deny list/i);
});

test('preserves legitimate public MCP tool behavior', async () => {
  const result = await client.callTool({
    name: 'query_knowledge',
    arguments: { query: 'legitimate MCP control path', limit: 1 },
  });
  assert.notEqual(result.isError, true);
  assert.match(result.content[0].text, /success|results/i);
});

test('legacy hosts can start, poll, and cancel a durable architecture review', async () => {
  const result = await client.callTool({
    name: 'architecture_review_job',
    arguments: {
      action: 'start',
      review: {
        problem: 'Compare a local queue with a distributed queue.',
        requireClarification: true,
        requestId: 'legacy-architecture-review',
      },
    },
  });
  assert.equal(result.structuredContent.status, 'input_required');
  const { taskId } = result.structuredContent;
  const pending = await client.callTool({
    name: 'architecture_review_job',
    arguments: { action: 'get', taskId },
  });
  assert.equal(
    pending.structuredContent.inputRequests.priority.method,
    'elicitation/create'
  );
  const cancelled = await client.callTool({
    name: 'architecture_review_job',
    arguments: { action: 'cancel', taskId },
  });
  assert.equal(cancelled.structuredContent.status, 'cancelled');
});

test('direct wrappers fail closed outside the workspace and preserve valid reads', async () => {
  const { execute_command, read_file } = await import(
    '../dist/tools/tool_wrappers.js'
  );
  const tempDirectory = await mkdtemp(
    path.join(os.tmpdir(), 'cognitive-architect-')
  );
  const outsideFile = path.join(tempDirectory, 'outside.txt');

  try {
    await writeFile(outsideFile, 'outside workspace', 'utf8');

    const outsideRead = await read_file(outsideFile);
    assert.equal(outsideRead.success, false);
    assert.match(outsideRead.error, /allowed workspace|outside/i);

    const workspaceRead = await read_file(
      path.join(process.cwd(), 'README.md')
    );
    assert.equal(workspaceRead.success, true);

    const directCommand = await execute_command(
      { command: 'node -p 6*7' },
      false
    );
    assert.equal(directCommand.success, false);
    assert.match(directCommand.error, /authorization|approval/i);
  } finally {
    await rm(tempDirectory, { recursive: true, force: true });
  }
});

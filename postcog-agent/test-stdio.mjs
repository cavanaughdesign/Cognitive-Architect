import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { DownstreamClients } from './dist/src/downstream-clients.js';

test('Postcog resolves the OpenRouter credentials shown in public examples', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'postcog-provider-'));
  const credential = randomBytes(16).toString('hex');
  let calls = 0;
  const provider = createServer((request, response) => {
    calls++;
    request.resume();
    if (request.headers.authorization !== `Bearer ${credential}`) {
      response.writeHead(401).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(
      JSON.stringify({ choices: [{ message: { content: 'ready' } }] })
    );
  });
  t.after(async () => {
    await new Promise((resolve) => {
      provider.close(resolve);
    });
    await rm(directory, { recursive: true, force: true });
  });
  await new Promise((resolve) => {
    provider.listen(0, '127.0.0.1', resolve);
  });
  const { port } = provider.address();
  const configPath = join(directory, 'config.json');
  const cases = [
    ['${OPENROUTER_API_KEY}', credential, false],
    ['your_openrouter_api_key_here', credential, false],
    ['your_openrouter_api_key_here', 'your_openrouter_api_key_here', true],
  ];
  for (const [apiKey, environmentKey, missingKey] of cases) {
    await writeFile(
      configPath,
      JSON.stringify({
        openrouter: { apiKey, baseUrl: `http://127.0.0.1:${port}` },
      })
    );
    const client = new Client({
      name: 'postcog-provider-test',
      version: '1.0.0',
    });
    try {
      await client.connect(
        new StdioClientTransport({
          command: process.execPath,
          args: [
            fileURLToPath(new URL('./dist/postcog-agent.js', import.meta.url)),
          ],
          cwd: directory,
          env: {
            POSTCOG_CONFIG_PATH: configPath,
            POSTCOG_ENABLE_NETWORK: 'false',
            OPENROUTER_API_KEY: environmentKey,
          },
          stderr: 'ignore',
        })
      );
      const result = await client.callTool({
        name: 'postcog_openrouter_chat',
        arguments: { message: 'Reply with ready' },
      });
      const payload = JSON.parse(result.content[0].text);
      if (missingKey) {
        assert.equal(result.isError, true);
        assert.match(payload.error, /OpenRouter API key not configured/);
      } else {
        assert.equal(payload.content, 'ready');
      }
    } finally {
      await client.close();
    }
  }
  assert.equal(calls, 2);
});

test('Postcog lists its tools over stdio with an empty downstream configuration', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'postcog-stdio-'));
  const configPath = join(directory, 'config.json');
  await writeFile(configPath, '{"mcpServers":{}}');
  const client = new Client(
    { name: 'postcog-stdio-test', version: '1.0.0' },
    { versionNegotiation: { mode: 'legacy' } }
  );
  const protocolErrors = [];
  client.onerror = (error) => protocolErrors.push(error.message);
  t.after(async () => {
    await client.close();
    await rm(directory, { recursive: true, force: true });
  });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [
        fileURLToPath(new URL('./dist/postcog-agent.js', import.meta.url)),
      ],
      env: {
        POSTCOG_CONFIG_PATH: configPath,
        POSTCOG_ENABLE_NETWORK: 'false',
        ...(process.env.CA_REQUIRE_MCP_V2 === 'true'
          ? { CA_REQUIRE_MCP_V2: 'true' }
          : {}),
      },
      stderr: 'ignore',
    }),
    { timeout: 25_000 }
  );
  assert.equal(client.getServerVersion().name, 'postcog-agent');
  assert.ok((await client.listTools()).tools.length > 0);
  assert.deepEqual(protocolErrors, []);
});

const peer = `
  import { McpServer } from '@modelcontextprotocol/server';
  import { serveStdio } from '@modelcontextprotocol/server/stdio';
  import { Server } from '@modelcontextprotocol/sdk/server/index.js';
  import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
  import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
  const info = { name: 'postcog-test-peer', version: '1.0.0' };
  const tool = { name: 'identify', inputSchema: { type: 'object' } };
  if (process.argv[1] === 'legacy') {
    const server = new Server(info, { capabilities: { tools: {} } });
    server.setRequestHandler(ListToolsRequestSchema, () => ({ tools: [tool] }));
    server.setRequestHandler(CallToolRequestSchema, () => ({ content: [{ type: 'text', text: 'legacy' }] }));
    await server.connect(new StdioServerTransport());
  } else {
    serveStdio(({ era }) => {
      const server = new McpServer(info, { capabilities: { tools: {} } });
      server.server.setRequestHandler('tools/list', () => ({ tools: [tool] }));
      server.server.setRequestHandler('tools/call', ({ params }) => params.arguments?.fail
        ? { content: [{ type: 'text', text: 'Rejected' }], isError: true }
        : { content: [{ type: 'text', text: era }], structuredContent: { era } });
      server.registerResource('peer', 'peer://status', { mimeType: 'text/plain' }, uri => ({
        contents: [{ uri: uri.href, text: era }],
      }));
      return server;
    });
  }
`;

test('Postcog connects downstream over authenticated Streamable HTTP', async (t) => {
  const { startModernHttp } = await import('../dist/src/mcp/modern.mjs');
  const directory = await mkdtemp(join(tmpdir(), 'postcog-http-'));
  const reservation = createServer();
  await new Promise((resolve) => {
    reservation.listen(0, '127.0.0.1', resolve);
  });
  const { port } = reservation.address();
  await new Promise((resolve) => {
    reservation.close(resolve);
  });
  const token = randomBytes(32).toString('hex');
  const priorToken = process.env.POSTCOG_TEST_HTTP_TOKEN;
  process.env.POSTCOG_TEST_HTTP_TOKEN = token;
  const downstream = new DownstreamClients();
  let close;
  t.after(async () => {
    if (priorToken === undefined) delete process.env.POSTCOG_TEST_HTTP_TOKEN;
    else process.env.POSTCOG_TEST_HTTP_TOKEN = priorToken;
    await downstream.close();
    await close?.();
    await rm(directory, { recursive: true, force: true });
  });
  close = await startModernHttp(
    {
      legacy: {
        info: { name: 'postcog-http-test-peer', version: '1.0.0' },
        denied: [],
      },
      provider: async () => ({
        summary: 'HTTP downstream review',
        options: [
          { name: 'Local', tradeoffs: 'Simple' },
          { name: 'Shared', tradeoffs: 'Scales' },
        ],
        recommendation: 'Local',
        validation: ['Restart the worker'],
      }),
      databasePath: join(directory, 'workspace.sqlite'),
      skillsPath: fileURLToPath(new URL('../skills/', import.meta.url)),
    },
    { CA_MCP_HTTP_PORT: String(port), CA_MCP_HTTP_TOKEN: token }
  );
  const config = {
    url: `http://127.0.0.1:${port}/mcp`,
    headers: { Authorization: 'Bearer ${POSTCOG_TEST_HTTP_TOKEN}' },
  };
  const client = await downstream.connect('http-peer', config);
  assert.equal(client.getProtocolEra(), 'modern');
  const result = await client.callTool({
    name: 'review_architecture',
    arguments: { problem: 'Choose a queue' },
  });
  assert.equal(result.structuredContent.summary, 'HTTP downstream review');
  await client.close();
  const reconnected = await downstream.connect('http-peer', config);
  assert.notEqual(reconnected, client);
  assert.equal(reconnected.getProtocolEra(), 'modern');
});

test('Postcog negotiates both eras downstream and preserves delegated results', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'postcog-delegation-'));
  const configPath = join(directory, 'config.json');
  const packageDirectory = fileURLToPath(new URL('.', import.meta.url));
  await writeFile(
    configPath,
    JSON.stringify({
      mcpServers: Object.fromEntries(
        ['modern', 'legacy'].map((era) => [
          era,
          {
            command: process.execPath,
            cwd: packageDirectory,
            args: ['--input-type=module', '-e', peer, era],
          },
        ])
      ),
    })
  );
  const client = new Client(
    { name: 'postcog-delegation-test', version: '1.0.0' },
    { versionNegotiation: { mode: 'auto' } }
  );
  const errors = [];
  client.onerror = (error) => errors.push(error.message);
  t.after(async () => {
    await client.close();
    await rm(directory, { recursive: true, force: true });
  });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [
        fileURLToPath(new URL('./dist/postcog-agent.js', import.meta.url)),
      ],
      env: {
        POSTCOG_CONFIG_PATH: configPath,
        POSTCOG_ENABLE_NETWORK: 'false',
        CA_REQUIRE_MCP_V2: 'true',
      },
      stderr: 'ignore',
    }),
    { timeout: 25_000 }
  );
  assert.equal(client.getProtocolEra(), 'modern');
  const names = (await client.listTools()).tools.map((tool) => tool.name);
  assert.ok(names.includes('modern:identify'));
  assert.ok(names.includes('legacy:identify'));
  assert.ok(
    (await client.listResources()).resources.some(
      (resource) => resource.uri === 'modern:peer://status'
    )
  );
  const resource = await client.readResource({ uri: 'modern:peer://status' });
  assert.equal(resource.contents[0].text, 'modern');
  assert.equal(resource.contents[0].uri, 'modern:peer://status');
  const modern = await client.callTool({
    name: 'modern:identify',
    arguments: {},
  });
  assert.deepEqual(modern.structuredContent, { era: 'modern' });
  assert.equal(JSON.parse(modern.content[0].text).success, true);
  const legacy = await client.callTool({
    name: 'legacy:identify',
    arguments: {},
  });
  assert.equal(JSON.parse(legacy.content[0].text).result[0].text, 'legacy');
  const rejected = await client.callTool({
    name: 'modern:identify',
    arguments: { fail: true },
  });
  assert.equal(rejected.isError, true);
  assert.equal(JSON.parse(rejected.content[0].text).success, false);
  assert.deepEqual(errors, []);
});

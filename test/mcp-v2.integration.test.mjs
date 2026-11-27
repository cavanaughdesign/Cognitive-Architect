import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { createServer, request as httpRequest } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const serverPackageAvailable = (() => {
  try {
    import.meta.resolve('@modelcontextprotocol/server');
    return true;
  } catch (error) {
    if (
      process.env.CA_REQUIRE_MCP_V2 === 'true' ||
      error.code !== 'ERR_MODULE_NOT_FOUND'
    )
      throw error;
    return false;
  }
})();
const taskExt = 'io.modelcontextprotocol/tasks';
const eventExt = 'io.modelcontextprotocol/events';
const skillExt = 'io.modelcontextprotocol/skills';
const event = 'architecture.review.completed';
const envelope = {
  'io.modelcontextprotocol/protocolVersion': '2026-07-28',
  'io.modelcontextprotocol/clientInfo': {
    name: 'cognitive-architect-test',
    version: '1.0.0',
  },
  'io.modelcontextprotocol/clientCapabilities': {
    extensions: { [taskExt]: {}, [eventExt]: {} },
    elicitation: { form: {} },
  },
};

function fixtureOptions(directory, owner, skillsUrl) {
  return {
    legacy: {
      info: { name: 'cognitive-architect-test', version: '1.0.0' },
      tools: [],
      denied: [],
      resources: [],
      listPrompts: () => ({ prompts: [] }),
      getPrompt: () => ({ messages: [] }),
      complete: () => ({ completion: { values: [] } }),
    },
    provider: async (input, priority) => {
      if (input.problem === 'Simulate provider failure')
        throw new Error('Provider unavailable');
      return {
        summary: priority ?? 'Review produced',
        options: [
          { name: 'Local queue', tradeoffs: 'Easy to operate' },
          { name: 'Shared queue', tradeoffs: 'Multiple workers' },
        ],
        recommendation: 'Use the local queue',
        validation: ['Restart one worker'],
      };
    },
    databasePath: join(directory, 'reviews.sqlite'),
    skillsPath: fileURLToPath(skillsUrl),
    stdioOwner: owner,
  };
}

function fixtureSource(directory, owner) {
  return `
    import { startModernStdio } from ${JSON.stringify(new URL('../dist/src/mcp/modern.mjs', import.meta.url).href)};
    import { fileURLToPath } from 'node:url';
    import { join } from 'node:path';
    const close = await startModernStdio((${fixtureOptions.toString()})(${JSON.stringify(directory)}, ${JSON.stringify(owner)}, ${JSON.stringify(new URL('../skills/', import.meta.url).href)}));
    process.stdin.once('end', () => void close());
  `;
}

function startClient(directory, owner = 'test-owner') {
  const child = spawn(
    process.execPath,
    ['--input-type=module', '-e', fixtureSource(directory, owner)],
    {
      stdio: ['pipe', 'pipe', 'pipe'],
    }
  );
  const pending = new Map();
  let nextId = 0;
  let diagnostics = '';
  let failed;
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (data) => {
    diagnostics += data;
  });
  const closed = new Promise((resolve) => {
    child.once('close', resolve);
  });
  const fatal = (error) => {
    failed = error;
    for (const { reject } of pending.values()) reject(error);
    pending.clear();
  };
  child.on('error', fatal);
  child.on('close', (code) =>
    fatal(new Error(`MCP child exited (${code}): ${diagnostics}`))
  );
  createInterface({ input: child.stdout }).on('line', (line) => {
    try {
      const message = JSON.parse(line);
      pending.get(message.id)?.resolve(message);
    } catch {
      fatal(new Error(`Unexpected non-JSON stdout: ${line}`));
    }
  });
  return {
    async request(
      method,
      params = {},
      capabilities = envelope['io.modelcontextprotocol/clientCapabilities']
    ) {
      if (failed) throw failed;
      const id = ++nextId;
      const raw = new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
      });
      child.stdin.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id,
          method,
          params: {
            ...params,
            _meta: {
              ...envelope,
              'io.modelcontextprotocol/clientCapabilities': capabilities,
            },
          },
        }) + '\n'
      );
      const timeout = AbortSignal.timeout(20000);
      const expired = new Promise((_, reject) => {
        timeout.addEventListener(
          'abort',
          () => reject(new Error(`No response to ${method}: ${diagnostics}`)),
          { once: true }
        );
      });
      try {
        return await Promise.race([raw, expired]);
      } finally {
        pending.delete(id);
      }
    },
    async close() {
      child.stdin.end();
      const timer = setTimeout(2000).then(() => {
        if (child.exitCode === null) child.kill();
      });
      await Promise.race([closed, timer]);
      await closed;
    },
  };
}

test(
  'SDK v2 stdio discovers Skills, Tasks and Events and resumes a review',
  {
    skip: serverPackageAvailable
      ? false
      : 'Install the pinned MCP v2 dependencies to run the wire test',
  },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'cognitive-mcp-v2-'));
    let client = startClient(dir);
    t.after(async () => {
      await client.close();
      await rm(dir, { recursive: true, force: true });
    });
    const discover = (await client.request('server/discover')).result;
    for (const name of [taskExt, eventExt, skillExt])
      assert.ok(name in discover.capabilities.extensions, name);
    const skills = (await client.request('skills/list')).result.skills;
    for (const name of ['architecture-review', 'spec-design']) {
      const listed = skills.find((entry) => entry.frontmatter.name === name);
      assert.ok(listed, `Missing bundled skill: ${name}`);
      const skill = (await client.request('skills/get', { uri: listed.uri }))
        .result.skill;
      assert.equal(skill.frontmatter.name, name);
      assert.ok(skill.resources.some((file) => file.uri === skill.uri));
      for (const file of skill.resources) {
        const read = (await client.request('resources/read', { uri: file.uri }))
          .result.contents[0];
        assert.equal(
          createHash('sha256').update(read.text).digest('hex'),
          file.digest.replace(/^sha256:/, ''),
          file.uri
        );
      }
    }
    assert.equal(
      (await client.request('events/list')).result.events[0].name,
      event
    );
    const before = (
      await client.request('events/poll', { name: event, cursor: null })
    ).result.cursor;
    const params = {
      name: 'review_architecture',
      arguments: {
        problem: 'Choose a queue',
        requireClarification: true,
        requestId: 'sample',
      },
    };
    assert.equal(
      (await client.request('tools/call', params, {})).error.code,
      -32021
    );
    const task = (await client.request('tools/call', params)).result;
    assert.equal(task.resultType, 'task');
    assert.ok(task.taskId);
    await client.close();

    client = startClient(dir);
    const { taskId } = task;
    const pending = (await client.request('tasks/get', { taskId })).result;
    assert.equal(pending.status, 'input_required');
    assert.equal(pending.inputRequests.priority.method, 'elicitation/create');
    const answer = {
      priority: {
        action: 'accept',
        content: { priority: 'Prioritize recovery' },
      },
    };
    assert.equal(
      (await client.request('tasks/update', { taskId, inputResponses: answer }))
        .result.resultType,
      'complete'
    );
    let final;
    for (let retry = 0; retry < 30; retry++) {
      final = (await client.request('tasks/get', { taskId })).result;
      if (final.status === 'completed') break;
      await setTimeout(100);
    }
    assert.equal(final.status, 'completed');
    assert.equal(final.result.structuredContent.summary, 'Prioritize recovery');
    const failureInput = { problem: 'Simulate provider failure' };
    const { taskId: failedId } = (
      await client.request('tools/call', {
        name: 'review_architecture',
        arguments: failureInput,
      })
    ).result;
    let failed;
    for (let retry = 0; retry < 30; retry++) {
      failed = (await client.request('tasks/get', { taskId: failedId })).result;
      if (failed.status === 'failed') break;
      await setTimeout(100);
    }
    assert.equal(failed.status, 'failed');
    const job = (
      await client.request(
        'tools/call',
        {
          name: 'architecture_review_job',
          arguments: { action: 'get', taskId: failedId },
        },
        {}
      )
    ).result;
    assert.equal(job.structuredContent.status, 'failed');
    const delivery = (
      await client.request('events/poll', { name: event, cursor: before })
    ).result;
    assert.deepEqual(
      delivery.events.map((occurrence) => occurrence.data),
      [{ taskId }]
    );
    assert.deepEqual(
      (
        await client.request('events/poll', {
          name: event,
          cursor: delivery.cursor,
        })
      ).result.events,
      []
    );
  }
);

test(
  'the official v2 client negotiates modern stdio and receives a structured immediate review',
  {
    skip: serverPackageAvailable
      ? false
      : 'Install the pinned MCP v2 dependencies to run the client test',
  },
  async (t) => {
    const { Client } = await import('@modelcontextprotocol/client');
    const { StdioClientTransport } = await import(
      '@modelcontextprotocol/client/stdio'
    );
    const dir = await mkdtemp(join(tmpdir(), 'cognitive-mcp-client-'));
    const client = new Client(
      { name: 'official-cognitive-architect-test', version: '1.0.0' },
      {
        versionNegotiation: { mode: 'auto' },
      }
    );
    t.after(async () => {
      await client.close();
      await rm(dir, { recursive: true, force: true });
    });
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [
          '--input-type=module',
          '-e',
          fixtureSource(dir, 'official-client'),
        ],
        stderr: 'ignore',
      })
    );
    assert.equal(client.getProtocolEra(), 'modern');
    const { tools } = await client.listTools();
    assert.ok(tools.some((tool) => tool.name === 'review_architecture'));
    const result = await client.callTool({
      name: 'review_architecture',
      arguments: { problem: 'Choose a queue' },
    });
    assert.equal(result.structuredContent.summary, 'Review produced');
  }
);

test(
  'authenticated Streamable HTTP verifies its boundary and serves modern reviews',
  {
    skip: serverPackageAvailable
      ? false
      : 'Install the pinned MCP v2 dependencies to run the HTTP test',
  },
  async (t) => {
    const { Client, StreamableHTTPClientTransport } = await import(
      '@modelcontextprotocol/client'
    );
    const { startModernHttp } = await import('../dist/src/mcp/modern.mjs');
    const dir = await mkdtemp(join(tmpdir(), 'cognitive-mcp-http-'));
    const listener = createServer();
    await new Promise((resolve, reject) => {
      listener.once('error', reject).listen(0, '127.0.0.1', resolve);
    });
    const { port } = listener.address();
    await new Promise((resolve) => {
      listener.close(resolve);
    });
    const token = randomBytes(32).toString('hex');
    const endpoint = new URL(`http://127.0.0.1:${port}/mcp`);
    const authorization = `Bearer ${token}`;
    const options = fixtureOptions(
      dir,
      'stdio-only',
      new URL('../skills/', import.meta.url)
    );
    const release = Promise.withResolvers();
    const saturated = Promise.withResolvers();
    const fixtureProvider = options.provider;
    let waiting = 0;
    options.provider = async (input, priority) => {
      if (input.problem === 'Hold this immediate review') {
        if (++waiting === 4) saturated.resolve();
        await release.promise;
      }
      return fixtureProvider(input, priority);
    };
    const close = await startModernHttp(options, {
      CA_MCP_HTTP_PORT: String(port),
      CA_MCP_HTTP_TOKEN: token,
    });
    const client = new Client(
      { name: 'cognitive-http-test', version: '1.0.0' },
      {
        versionNegotiation: { mode: 'auto' },
      }
    );
    t.after(async () => {
      release.resolve();
      await client.close();
      await close();
      await rm(dir, { recursive: true, force: true });
    });
    const status = (path, headers) =>
      new Promise((resolve, reject) => {
        const request = httpRequest(
          new URL(path, endpoint),
          { headers },
          (response) => {
            response.resume();
            resolve(response.statusCode);
          }
        );
        request.once('error', reject).end();
      });
    assert.equal(await status('/mcp', {}), 401);
    assert.equal(
      await status('/mcp', { authorization, Host: 'invalid.example' }),
      403
    );
    assert.equal(
      await status('/mcp', {
        authorization,
        Origin: 'https://invalid.example',
      }),
      403
    );
    assert.equal(
      await status('/healthz', { authorization, Origin: endpoint.origin }),
      200
    );
    assert.equal(await status('/missing', { authorization }), 404);
    await client.connect(
      new StreamableHTTPClientTransport(endpoint, {
        requestInit: { headers: { authorization } },
      })
    );
    assert.equal(client.getProtocolEra(), 'modern');
    assert.deepEqual(
      (await client.listTools()).tools.map((tool) => tool.name).sort(),
      ['architecture_review_job', 'review_architecture']
    );
    const result = await client.callTool({
      name: 'review_architecture',
      arguments: { problem: 'Choose a queue' },
    });
    assert.equal(result.structuredContent.summary, 'Review produced');
    const hold = () =>
      client.callTool({
        name: 'review_architecture',
        arguments: { problem: 'Hold this immediate review' },
      });
    const inFlight = Promise.all(Array.from({ length: 4 }, hold));
    try {
      await Promise.race([
        saturated.promise,
        setTimeout(5000, undefined, { ref: false }).then(() =>
          assert.fail('HTTP review limit was not reached')
        ),
      ]);
      await assert.rejects(hold, /reviews are busy/i);
      assert.equal(await status('/healthz', { authorization }), 200);
    } finally {
      release.resolve();
      await inFlight;
    }
    assert.equal((await hold()).structuredContent.summary, 'Review produced');
  }
);

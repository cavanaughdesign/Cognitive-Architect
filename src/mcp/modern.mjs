import { createHash, timingSafeEqual } from 'node:crypto';
import { createServer as createHttpServer } from 'node:http';
import { z } from 'zod/v4';
import {
  CLIENT_CAPABILITIES_META_KEY,
  McpServer,
  ProtocolError,
  createMcpHandler,
} from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { loadSkills } from '@modelcontextprotocol/server/ext/skills/node';
import {
  ArchitectureReviews,
  ReviewFault,
  eventCapability,
  reviewEvent,
  reviewInput,
  taskCapability,
} from '../workflows/architecture-review.js';
import {
  callReviewJob,
  reviewJobTool,
  reviewTool,
} from '../workflows/review-tools.js';
const idParams = z.looseObject({ taskId: z.string().uuid() });
const taskResult = z.looseObject({ taskId: z.string(), status: z.string() });
const emptyResult = z.object({});
const eventParams = z.looseObject({
  name: z.string(),
  arguments: z.object({}).strict().optional(),
  cursor: z.string().max(160).nullable().default(null),
  maxEvents: z.number().int().positive().max(200).default(50),
  maxAgeMs: z
    .number()
    .int()
    .nonnegative()
    .max(Number.MAX_SAFE_INTEGER)
    .optional(),
});

function protocol(operation) {
  try {
    return operation();
  } catch (error) {
    if (error instanceof ReviewFault)
      throw ProtocolError.fromError(error.code, error.message, error.data);
    throw error;
  }
}

function checkName(ctx, value) {
  // Custom methods have no core routing descriptor for Mcp-Name.
  const headers = ctx.http?.req?.headers;
  if (headers && headers.get('mcp-name') !== value) {
    throw ProtocolError.fromError(
      -32020,
      'Mcp-Name must match the requested task or event'
    );
  }
}

function clientCapabilities(ctx) {
  return ctx.mcpReq.envelope?.[CLIENT_CAPABILITIES_META_KEY] ?? {};
}

function supportsForm(capabilities) {
  return (
    capabilities.elicitation &&
    (capabilities.elicitation.form !== undefined ||
      Object.keys(capabilities.elicitation).length === 0)
  );
}

function requireTasks(ctx) {
  if (
    !Object.hasOwn(clientCapabilities(ctx).extensions ?? {}, taskCapability)
  ) {
    throw new ReviewFault(-32021, 'This method requires MCP Tasks', {
      requiredCapabilities: { extensions: { [taskCapability]: {} } },
    });
  }
}

function registerTasks(server, reviews, owner) {
  server.setRequestHandler(
    'tasks/get',
    { params: idParams, result: taskResult },
    ({ taskId }, request) =>
      protocol(() => {
        checkName(request, taskId);
        requireTasks(request);
        const task = reviews.get(owner, taskId);
        if (
          task.status === 'input_required' &&
          !supportsForm(clientCapabilities(request))
        ) {
          throw new ReviewFault(-32021, 'This task requires form elicitation', {
            requiredCapabilities: { elicitation: { form: {} } },
          });
        }
        return task;
      })
  );
  server.setRequestHandler(
    'tasks/update',
    { params: idParams, result: emptyResult },
    ({ taskId }, request) =>
      protocol(() => {
        checkName(request, taskId);
        requireTasks(request);
        const responses = request.mcpReq.inputResponses;
        if (!responses)
          throw new ReviewFault(-32602, 'inputResponses is required');
        reviews.update(owner, taskId, responses.priority);
        return {};
      })
  );
  server.setRequestHandler(
    'tasks/cancel',
    { params: idParams, result: emptyResult },
    ({ taskId }, request) =>
      protocol(() => {
        checkName(request, taskId);
        requireTasks(request);
        reviews.cancel(owner, taskId);
        return {};
      })
  );
}

function registerEvents(server, reviews, owner) {
  server.setRequestHandler(
    'events/list',
    { params: z.looseObject({ cursor: z.string().optional() }) },
    ({ cursor }) => {
      if (cursor !== undefined)
        throw ProtocolError.fromError(
          -32602,
          'No continuation page for the event catalog'
        );
      return {
        events: [
          {
            name: reviewEvent,
            description:
              'An architecture review report is ready. Read the result using its task ID.',
            delivery: ['poll'],
            inputSchema: {
              type: 'object',
              properties: {},
              additionalProperties: false,
            },
            payloadSchema: {
              type: 'object',
              properties: { taskId: { type: 'string', format: 'uuid' } },
              required: ['taskId'],
            },
          },
        ],
      };
    }
  );
  server.setRequestHandler(
    'events/poll',
    { params: eventParams },
    (params, request) =>
      protocol(() => {
        checkName(request, params.name);
        if (params.name !== reviewEvent)
          throw new ReviewFault(-32023, 'Unknown event type', {
            kind: 'event',
          });
        return reviews.poll(
          owner,
          params.cursor,
          params.maxEvents,
          params.maxAgeMs
        );
      })
  );
}

export function createArchitectFactory({
  legacy,
  reviews,
  skills,
  stdioOwner,
}) {
  const maxHttpImmediateReviews = 4;
  let httpImmediateReviews = 0;
  return ({ era, authInfo } = {}) => {
    const isModern = era === 'modern';
    const owner = authInfo?.clientId ?? stdioOwner;
    const local = authInfo === undefined;
    const server = new McpServer(legacy.info, {
      capabilities: {
        tools: {},
        resources: {},
        ...(local ? { prompts: {}, completions: {} } : {}),
      },
    });
    const low = server.server;
    if (isModern) {
      low.registerCapabilities({
        extensions: { [taskCapability]: {}, [eventCapability]: {} },
      });
      registerTasks(low, reviews, owner);
      registerEvents(low, reviews, owner);
    }
    const resources = local ? legacy.resources : [];
    for (const entry of resources) {
      server.registerResource(
        entry.name,
        entry.uri,
        {
          description: entry.description,
          mimeType: entry.mimeType,
        },
        () => legacy.readResource({ params: { uri: entry.uri } })
      );
    }
    skills.attach(server);
    if (local) {
      low.setRequestHandler('prompts/list', legacy.listPrompts);
      low.setRequestHandler('prompts/get', legacy.getPrompt);
      low.setRequestHandler('completion/complete', legacy.complete);
    }
    low.setRequestHandler('tools/list', () => ({
      tools: [...(local ? legacy.tools : []), reviewTool, reviewJobTool],
    }));
    low.setRequestHandler('tools/call', async ({ params }, ctx) => {
      if (
        params.name !== reviewTool.name &&
        params.name !== reviewJobTool.name
      ) {
        if (local) return legacy.callTool(params.name, params.arguments);
        return {
          content: [
            { type: 'text', text: 'Tool is unavailable over this transport.' },
          ],
          isError: true,
        };
      }
      if (
        legacy.denied.includes(params.name) ||
        legacy.denied.includes(reviewTool.name)
      ) {
        return {
          content: [
            { type: 'text', text: 'Tool is blocked by the deny list.' },
          ],
          isError: true,
        };
      }
      if (params.name === reviewJobTool.name)
        return callReviewJob(reviews, owner, params.arguments);
      const parsed = reviewInput.safeParse(params.arguments);
      if (!parsed.success)
        throw ProtocolError.fromError(
          -32602,
          'Invalid architecture review input'
        );
      const capabilities = clientCapabilities(ctx);
      const supportsTasks =
        isModern &&
        Object.hasOwn(capabilities.extensions ?? {}, taskCapability);
      if (!supportsTasks && !parsed.data.requireClarification) {
        if (!local && httpImmediateReviews >= maxHttpImmediateReviews) {
          throw ProtocolError.fromError(
            -32000,
            'Immediate reviews are busy. Retry with backoff or start a durable review.'
          );
        }
        if (!local) httpImmediateReviews++;
        try {
          const result = await reviews.immediate(parsed.data, ctx.mcpReq.signal);
          return low.projectCallToolResult(result, reviewTool.outputSchema);
        } finally {
          if (!local) httpImmediateReviews--;
        }
      }
      if (
        !supportsTasks ||
        (parsed.data.requireClarification && !supportsForm(capabilities))
      ) {
        throw ProtocolError.fromError(
          -32021,
          'This review requires Tasks and form elicitation',
          {
            requiredCapabilities: {
              extensions: { [taskCapability]: {} },
              elicitation: { form: {} },
            },
          }
        );
      }
      return protocol(() => ({
        resultType: 'task',
        content: [],
        ...reviews.create(owner, parsed.data),
      }));
    });
    return server;
  };
}

async function createFactory(options) {
  const skills = await loadSkills(options.skillsPath);
  const reviews = new ArchitectureReviews(
    options.databasePath,
    options.provider
  );
  try {
    reviews.start();
    return {
      reviews,
      factory: createArchitectFactory({ ...options, skills, reviews }),
    };
  } catch (error) {
    await reviews.close();
    throw error;
  }
}

export async function startModernStdio(options) {
  const { factory, reviews } = await createFactory(options);
  const handle = serveStdio(factory);
  return async () => {
    await handle.close();
    await reviews.close();
  };
}

export async function startModernHttp(options, environment = process.env) {
  const port = Number(environment.CA_MCP_HTTP_PORT);
  const token = environment.CA_MCP_HTTP_TOKEN?.trim();
  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !token ||
    !/^[A-Za-z0-9_.~-]{32,256}$/.test(token)
  ) {
    throw new Error(
      'Set CA_MCP_HTTP_PORT and a random CA_MCP_HTTP_TOKEN of at least 32 characters'
    );
  }
  const endpoint = new URL(
    environment.CA_MCP_HTTP_URL ?? `http://127.0.0.1:${port}/mcp`
  );
  if (
    endpoint.pathname !== '/mcp' ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash ||
    (endpoint.protocol !== 'https:' &&
      !(endpoint.protocol === 'http:' && endpoint.hostname === '127.0.0.1'))
  ) {
    throw new Error(
      'CA_MCP_HTTP_URL must be an HTTPS /mcp URL or an HTTP loopback /mcp URL'
    );
  }
  const { toNodeHandler } = await import('@modelcontextprotocol/node');
  const digest = createHash('sha256').update(`Bearer ${token}`).digest();
  const { reviews, factory } = await createFactory(options);
  const handler = createMcpHandler(factory, {
    legacy: 'reject',
    maxRequestBodySize: 64 * 1024,
  });
  const nodeHandler = toNodeHandler(handler);
  const http = createHttpServer((request, response) => {
    if (
      request.headers.host !== endpoint.host ||
      (request.headers.origin !== undefined &&
        request.headers.origin !== endpoint.origin)
    ) {
      response.writeHead(403).end();
      return;
    }
    const authorization = request.headers.authorization ?? '';
    if (
      !timingSafeEqual(
        createHash('sha256').update(authorization).digest(),
        digest
      )
    ) {
      response.writeHead(401, { 'WWW-Authenticate': 'Bearer' }).end();
      return;
    }
    if (request.method === 'GET' && request.url === '/healthz') {
      response.writeHead(200, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      });
      response.end(JSON.stringify({ status: 'ready' }));
      return;
    }
    if (request.url !== '/mcp') {
      response.writeHead(404).end();
      return;
    }
    request.auth = {
      token,
      clientId: `http:${endpoint.origin}`,
      scopes: ['architecture:review'],
      resource: endpoint,
    };
    void nodeHandler(request, response).catch(() => {
      if (response.headersSent) response.destroy();
      else response.writeHead(500).end();
    });
  });
  try {
    await new Promise((resolve, reject) => {
      http.once('error', reject);
      http.listen(port, '127.0.0.1', () => {
        http.removeListener('error', reject);
        resolve();
      });
    });
  } catch (error) {
    await handler.close();
    await reviews.close();
    throw error;
  }
  console.error(`Cognitive Architect MCP HTTP ready on loopback port ${port}`);
  return async () => {
    const closed = new Promise((resolve, reject) => {
      http.close((error) => (error ? reject(error) : resolve()));
    });
    await handler.close();
    await reviews.close();
    await closed;
  };
}

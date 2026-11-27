import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';

const legacyMethods = new Set([
  'sampling/createMessage',
  'roots/list',
  'elicitation/create',
  'resources/subscribe',
  'resources/unsubscribe',
]);

export function servePostcog(info, capabilities, handlers) {
  const handle = serveStdio(({ era }) => {
    const modern = era === 'modern';
    const server = new McpServer(info, {
      capabilities: modern ? { tools: {}, resources: {}, prompts: {} } : capabilities,
    });
    for (const [method, handler] of handlers) {
      if (!modern || !legacyMethods.has(method)) server.server.setRequestHandler(method, handler);
    }
    return server;
  });
  process.stdin.once('end', () => void handle.close());
}

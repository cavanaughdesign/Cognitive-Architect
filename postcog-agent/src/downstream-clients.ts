import {
  Client,
  SSEClientTransport,
  StreamableHTTPClientTransport,
} from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

export interface DownstreamConfig {
  command?: string;
  args?: string[];
  cwd?: string;
  env?: Record<string, string>;
  url?: string;
  headers?: Record<string, string>;
  transport?: 'stdio' | 'http' | 'streamable-http' | 'sse';
  description?: string;
}

function expandEnvironment(
  values?: Record<string, string>
): Record<string, string> | undefined {
  if (!values) return undefined;
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      value.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g, (_, name: string) => {
        const setting = process.env[name];
        if (setting === undefined)
          throw new Error(
            `Downstream configuration requires environment variable ${name}`
          );
        return setting;
      }),
    ])
  );
}

export class DownstreamClients {
  private readonly clients = new Map<
    string,
    { client: Client; ready: Promise<Client> }
  >();
  private closed = false;

  connect(name: string, config: DownstreamConfig): Promise<Client> {
    if (this.closed)
      return Promise.reject(new Error('Postcog is shutting down'));
    const cached = this.clients.get(name);
    if (cached) return cached.ready;

    const legacySse =
      config.transport === 'sse' ||
      (!config.transport &&
        config.url &&
        new URL(config.url).pathname.endsWith('/sse'));
    const client = new Client(
      { name: 'postcog-agent', version: '2.1.0' },
      {
        versionNegotiation: { mode: legacySse ? 'legacy' : 'auto' },
      }
    );
    const transport = config.command
      ? new StdioClientTransport({
          command: config.command,
          args: config.args,
          cwd: config.cwd,
          env: expandEnvironment(config.env),
        })
      : this.createHttpTransport(config, Boolean(legacySse));
    client.onclose = () => {
      if (this.clients.get(name)?.client === client) this.clients.delete(name);
    };
    const ready = client.connect(transport, { timeout: 15_000 }).then(
      () => client,
      async (error) => {
        if (this.clients.get(name)?.client === client)
          this.clients.delete(name);
        await client.close().catch(() => undefined);
        throw error;
      }
    );
    this.clients.set(name, { client, ready });
    return ready;
  }

  private createHttpTransport(config: DownstreamConfig, legacySse: boolean) {
    if (!config.url) throw new Error('Configure an MCP command or HTTP URL');
    const url = new URL(config.url);
    if (url.protocol !== 'http:' && url.protocol !== 'https:')
      throw new Error('Downstream MCP URLs must use HTTP or HTTPS');
    const requestInit = {
      headers: expandEnvironment(config.headers),
      redirect: 'error' as const,
    };
    return legacySse
      ? new SSEClientTransport(url, { requestInit })
      : new StreamableHTTPClientTransport(url, { requestInit });
  }

  async close(): Promise<void> {
    this.closed = true;
    const connections = [...this.clients.values()];
    this.clients.clear();
    await Promise.allSettled(connections.map(({ client }) => client.close()));
  }
}

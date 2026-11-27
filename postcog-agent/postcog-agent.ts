import './src/stdio-logs.js';
import 'dotenv/config';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { 
  CallToolRequest, 
  CallToolRequestSchema, 
  ListToolsRequestSchema,
  CreateMessageRequestSchema,
  ListRootsRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  SubscribeRequestSchema,
  UnsubscribeRequestSchema,
  ElicitRequestSchema,
  type CreateMessageRequest,
  type ListRootsRequest,
  type ListPromptsRequest,
  type GetPromptRequest,
  type ListResourcesRequest,
  type ReadResourceRequest,
  type SubscribeRequest,
  type UnsubscribeRequest,
  type ElicitRequest
} from '@modelcontextprotocol/sdk/types.js';
import type { Client } from '@modelcontextprotocol/client';
import { DownstreamClients, type DownstreamConfig } from './src/downstream-clients.js';
import * as path from 'path';
import * as fs from 'fs/promises';
import { fileURLToPath } from 'url';
import { POSTCOG_NATIVE_TOOLS, POSTCOG_NATIVE_PROMPTS, POSTCOG_NATIVE_RESOURCES } from './src/native-tools.js';

// v2.1 Network Integration
import { EnhancedNetworkCardBuilder } from './src/network-identity-enhanced.js';
import { ChannelManager, MessageType } from './src/communication-channels.js';
import { MemoryManager, TaskPriority, TaskStatus } from './src/memory-system.js';
import type { PostcogNetworkCard } from './src/network-identity.js';
import { randomUUID } from 'crypto';
import { registerNetworkCard, deregisterNetworkCard } from './src/network-card-registry.js';

/**
 * Enhanced Postcog Agent MCP Server v2.1
 * 
 * Features:
 * - Network-aware with mDNS/DNS-SD discovery
 * - P2P communication channels with encryption
 * - Persistent memory for tasks and peer tracking
 * - Delegates tool calls to configured MCP servers
 * - OpenRouter-powered LLM sampling with fallback models
 * - Dynamic prompt instruction templates
 * - Multi-agent orchestration
 * - Platform and IDE detection
 * - Sampling, roots, and elicitation protocol support
 */

// ============================================================================
// Configuration & State
// ============================================================================

interface PostcogConfig {
  mcpServers?: Record<string, DownstreamConfig>;
  openrouter?: {
    apiKey?: string;
    baseUrl?: string;
    defaultModel?: string;
    fallbackModels?: string[];
    httpReferer?: string;
    appTitle?: string;
    enableStreaming?: boolean;
  };
  prompts?: {
    systemInstructions?: string;
    delegationStrategy?: string;
    templates?: Record<string, {
      description: string;
      arguments?: Array<{ name: string; description: string; required?: boolean }>;
      template: string;
    }>;
    systemInstructionModes?: SystemInstructionModesConfig;
  };
  multiAgent?: {
    enabled?: boolean;
    coordinationMode?: 'sequential' | 'parallel' | 'selective';
    routingStrategy?: 'cognitive' | 'round-robin' | 'capability-based';
  };
  resources?: {
    virtualRoots?: Array<{ uri: string; name: string; description?: string }>;
    subscriptions?: boolean;
  };
}

interface SystemInstructionModeConfig {
  instructions: string;
  summary?: string;
  label?: string;
  extends?: string;
}

interface SystemInstructionModesConfig {
  defaultMode?: string;
  remoteConfigUrl?: string;
  refreshIntervalMs?: number;
  allowRemoteOverride?: boolean;
  modes?: Record<string, SystemInstructionModeConfig>;
  commonInstructions?: string;
}

const AGENT_FILE = fileURLToPath(import.meta.url);
const AGENT_DIR = path.dirname(AGENT_FILE);
const WORKSPACE_ROOT = process.env.POSTCOG_WORKSPACE_ROOT
  ? path.resolve(process.env.POSTCOG_WORKSPACE_ROOT)
  : path.resolve(AGENT_DIR, '..');
const DATA_ROOT = process.env.POSTCOG_DATA_DIR
  ? path.resolve(process.env.POSTCOG_DATA_DIR)
  : path.join(WORKSPACE_ROOT, 'data');
const REGISTRY_ROOT = process.env.POSTCOG_REGISTRY_DIR
  ? path.resolve(process.env.POSTCOG_REGISTRY_DIR)
  : path.join(DATA_ROOT, 'network', 'cards');
const DEFAULT_CONFIG_FILENAME = 'cognitive_mcp.json';

function resolveWorkspacePath(...segments: string[]): string {
  return path.resolve(WORKSPACE_ROOT, ...segments);
}

function resolveDataPath(...segments: string[]): string {
  return path.resolve(DATA_ROOT, ...segments);
}

function getRegistryDirectory(): string {
  return REGISTRY_ROOT;
}

const downstream = new DownstreamClients();
let mcpConfig: PostcogConfig | null = null;

// v2.1 Network State
let networkCard: PostcogNetworkCard | null = null;
let channelManager: ChannelManager | null = null;
let memoryManager: MemoryManager | null = null;
let networkInitialized = false;
let memoryDatabasePath: string | null = null;

type SystemInstructionCache = {
  fetchedAt: number;
  defaultMode: string;
  modes: Record<string, SystemInstructionModeConfig>;
  commonInstructions?: string;
  source: 'local' | 'remote' | 'merged';
  remoteUrl?: string;
  remoteUpdatedAt?: string;
};

let systemInstructionCache: SystemInstructionCache | null = null;
let lastSystemInstructionState: {
  mode: string;
  source: string;
  fetchedAt: number;
  availableModes: string[];
} | null = null;

let registryRegistered = false;
let registryCleanupSetup = false;

type McpServerStatus = {
  server: string;
  connected: boolean;
  lastChecked: number;
  message?: string;
};

const mcpServerStatuses: Map<string, McpServerStatus> = new Map();
let mcpInitializationInFlight = false;
const MCP_REFRESH_INTERVAL_MS = Math.max(
  15000,
  parseInt(process.env.POSTCOG_MCP_REFRESH_MS || '60000', 10)
);

// Resource subscription tracking
const resourceSubscriptions: Map<string, Set<string>> = new Map(); // sessionId -> Set<uri>

// OpenRouter configuration
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';
const OPENROUTER_BASE_URL = process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1';
const OPENROUTER_DEFAULT_MODEL = process.env.OPENROUTER_DEFAULT_MODEL || 'minimax/minimax-m2:free';
const OPENROUTER_FALLBACK_MODELS = (process.env.OPENROUTER_FALLBACK_MODELS || 'deepseek/deepseek-chat-v3-0324:free,qwen/qwen3-coder:free,moonshotai/kimi-dev-72b:free').split(',');

function getOpenRouterApiKey(config: PostcogConfig): string {
  const configured = typeof config.openrouter?.apiKey === 'string'
    ? config.openrouter.apiKey.trim()
    : undefined;
  const reference = configured?.match(/^\$\{([A-Za-z_][A-Za-z0-9_]*)\}$/);
  const key = reference ? process.env[reference[1]] : configured;
  return [key?.trim(), OPENROUTER_API_KEY.trim()].find(value =>
    value && value !== 'your_openrouter_api_key_here' && value !== 'sk-or-v1-...'
  ) ?? '';
}

const DEFAULT_SYSTEM_INSTRUCTIONS = `You are the Cognitive Postcog Network orchestrator. Coordinate specialized MCP agents, apply multi-agent reasoning, and maintain network health. Always explain routing decisions, validate outputs, and record important insights for future sessions.`;

// ============================================================================
// Configuration Loaders
// ============================================================================

/**
 * Loads MCP and Postcog configuration from `cognitive_mcp.json`.
 * Supports extended schema with openrouter, prompts, and multiAgent sections.
 */
async function loadMcpConfig(): Promise<PostcogConfig> {
  if (mcpConfig) {
    return mcpConfig;
  }
  try {
    const configPath = await resolveConfigPath();
    if (!configPath) {
      throw new Error('Unable to locate Postcog configuration file');
    }
    const configData = await fs.readFile(configPath, 'utf8');
    mcpConfig = JSON.parse(configData) as PostcogConfig;
    console.log(`Postcog: Loaded configuration from ${configPath}`);
    return mcpConfig;
  } catch (error: any) {
    console.error(`Postcog: Could not load Postcog configuration: ${error.message}`);
    mcpConfig = { mcpServers: {} };
    return mcpConfig;
  }
}

async function resolveConfigPath(): Promise<string | null> {
  const explicitPath = process.env.POSTCOG_CONFIG_PATH ? path.resolve(process.env.POSTCOG_CONFIG_PATH) : null;
  const candidates = [
    explicitPath,
    path.join(AGENT_DIR, DEFAULT_CONFIG_FILENAME),
    path.join(WORKSPACE_ROOT, 'postcog-agent', DEFAULT_CONFIG_FILENAME),
    path.join(WORKSPACE_ROOT, DEFAULT_CONFIG_FILENAME),
    path.resolve(process.cwd(), DEFAULT_CONFIG_FILENAME)
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // Continue trying
    }
  }

  return null;
}

interface RemoteSystemInstructionConfig {
  defaultMode?: string;
  commonInstructions?: string;
  modes?: Record<string, SystemInstructionModeConfig>;
  updatedAt?: string;
  metadata?: Record<string, any>;
}

async function fetchRemoteSystemInstructionConfig(url: string): Promise<RemoteSystemInstructionConfig | null> {
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid payload');
    }

    return data as RemoteSystemInstructionConfig;
  } catch (error: any) {
    console.error(`Postcog: Failed to fetch remote system instructions from ${url}: ${error.message}`);
    return null;
  }
}

async function buildSystemInstructionCache(forceRefresh = false): Promise<SystemInstructionCache> {
  const config = await loadMcpConfig();
  const modesConfig = config.prompts?.systemInstructionModes;
  const now = Date.now();
  const refreshInterval = modesConfig?.refreshIntervalMs ?? 5 * 60 * 1000;

  let reuseCache = Boolean(systemInstructionCache) && !forceRefresh;

  if (reuseCache) {
    if (modesConfig?.remoteConfigUrl) {
      if (!systemInstructionCache || systemInstructionCache.remoteUrl !== modesConfig.remoteConfigUrl) {
        reuseCache = false;
      } else if (now - systemInstructionCache.fetchedAt > refreshInterval) {
        reuseCache = false;
      }
    } else if (systemInstructionCache) {
      return systemInstructionCache;
    }
  }

  if (reuseCache && systemInstructionCache) {
    return systemInstructionCache;
  }

  let mergedModes: Record<string, SystemInstructionModeConfig> = { ...(modesConfig?.modes || {}) };
  let mergedCommon = modesConfig?.commonInstructions;
  let mergedDefault = modesConfig?.defaultMode || 'network-orchestrator';
  let source: 'local' | 'remote' | 'merged' = 'local';
  let remoteUpdatedAt: string | undefined;

  if (modesConfig?.remoteConfigUrl) {
    const remoteConfig = await fetchRemoteSystemInstructionConfig(modesConfig.remoteConfigUrl);
    if (remoteConfig?.modes) {
      const allowOverride = modesConfig.allowRemoteOverride !== false;

      if (allowOverride) {
        mergedModes = { ...mergedModes, ...remoteConfig.modes };
      } else {
        for (const [modeKey, modeValue] of Object.entries(remoteConfig.modes)) {
          if (!mergedModes[modeKey]) {
            mergedModes[modeKey] = modeValue;
          }
        }
      }

      if (remoteConfig.commonInstructions !== undefined) {
        mergedCommon = allowOverride || !mergedCommon ? remoteConfig.commonInstructions : mergedCommon;
      }

      if (remoteConfig.defaultMode && (allowOverride || !mergedModes[mergedDefault])) {
        mergedDefault = remoteConfig.defaultMode;
      }

      source = allowOverride ? 'remote' : 'merged';
      remoteUpdatedAt = remoteConfig.updatedAt;
    } else {
      source = 'local';
    }
  }

  if (Object.keys(mergedModes).length === 0) {
    mergedModes = {
      'network-orchestrator': {
        summary: 'Default coordination pattern for orchestrating multiple MCP agents.',
        instructions: 'Operate as the Cognitive Postcog Network orchestrator. Evaluate each task, choose capable peers, and document routing choices and outcomes.'
      }
    };
    mergedDefault = 'network-orchestrator';
  } else if (!mergedModes[mergedDefault]) {
    mergedDefault = Object.keys(mergedModes)[0];
  }

  systemInstructionCache = {
    fetchedAt: now,
    defaultMode: mergedDefault,
    modes: mergedModes,
    commonInstructions: mergedCommon,
    source,
    remoteUrl: modesConfig?.remoteConfigUrl,
    remoteUpdatedAt
  };

  return systemInstructionCache;
}

function resolveModeInheritance(
  modeName: string,
  modes: Record<string, SystemInstructionModeConfig>,
  visited = new Set<string>()
): string[] {
  if (!modeName || visited.has(modeName)) {
    return [];
  }

  const mode = modes[modeName];
  if (!mode) {
    return [];
  }

  visited.add(modeName);
  const parts: string[] = [];

  if (mode.extends) {
    parts.push(...resolveModeInheritance(mode.extends, modes, visited));
  }

  if (mode.instructions) {
    parts.push(mode.instructions);
  }

  return parts;
}

async function getDynamicSystemInstructions(options?: {
  mode?: string;
  forceRefresh?: boolean;
}): Promise<{
  instructions: string;
  mode: string;
  metadata: {
    source: string;
    availableModes: string[];
    remoteUrl?: string;
    remoteUpdatedAt?: string;
  };
}> {
  const cache = await buildSystemInstructionCache(options?.forceRefresh ?? false);
  const config = await loadMcpConfig();
  const targetMode = options?.mode || config.prompts?.systemInstructionModes?.defaultMode || cache.defaultMode;
  const availableModes = Object.keys(cache.modes);
  const selectedMode = cache.modes[targetMode] ? targetMode : cache.defaultMode;

  const instructionsParts: string[] = [];
  const baseInstructions = (config.prompts?.systemInstructions && config.prompts.systemInstructions.trim().length > 0)
    ? config.prompts.systemInstructions.trim()
    : DEFAULT_SYSTEM_INSTRUCTIONS;
  instructionsParts.push(baseInstructions);

  if (cache.commonInstructions) {
    instructionsParts.push(cache.commonInstructions);
  }

  instructionsParts.push(...resolveModeInheritance(selectedMode, cache.modes));

  const instructions = instructionsParts.filter(Boolean).join('\n\n');

  lastSystemInstructionState = {
    mode: selectedMode,
    source: cache.source,
    fetchedAt: cache.fetchedAt,
    availableModes
  };

  return {
    instructions,
    mode: selectedMode,
    metadata: {
      source: cache.source,
      availableModes,
      remoteUrl: cache.remoteUrl,
      remoteUpdatedAt: cache.remoteUpdatedAt
    }
  };
}

function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) {
    return fallback;
  }
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

async function getMcpSession(serverName: string): Promise<Client | null> {
  const servers = (await loadMcpConfig()).mcpServers ?? {};
  if (!Object.hasOwn(servers, serverName)) return null;
  try {
    return await downstream.connect(serverName, servers[serverName]);
  } catch (error: any) {
    console.error(`Postcog: Failed to connect to MCP server '${serverName}': ${error.message}`);
    return null;
  }
}

async function initializeConfiguredMcpServers(options: { log?: boolean } = {}): Promise<void> {
  if (mcpInitializationInFlight) {
    return;
  }
  mcpInitializationInFlight = true;
  const { log = true } = options;

  try {
    const config = await loadMcpConfig();
    const servers = Object.keys(config.mcpServers || {});

    if (servers.length === 0) {
      if (log) {
        console.log('Postcog: No external MCP servers configured for initialization');
      }
      return;
    }

    if (log) {
      console.log(`Postcog: Initializing ${servers.length} configured MCP server(s)...`);
    }

    await Promise.all(
      servers.map(async (serverName) => {
        const status: McpServerStatus = {
          server: serverName,
          connected: false,
          lastChecked: Date.now()
        };

        try {
          const session = await withRetries(() => downstream.connect(serverName, config.mcpServers![serverName]), 3);

          if (!session) {
            throw new Error('Session is undefined');
          }

          status.connected = true;
          if (log) {
            console.log(`   ✓ Connected to MCP server '${serverName}'`);
          }
        } catch (error: any) {
          status.connected = false;
          status.message = error?.message || String(error);
          if (log) {
            console.error(`   ❌ Failed to initialize MCP server '${serverName}': ${status.message}`);
          }
        } finally {
          status.lastChecked = Date.now();
          mcpServerStatuses.set(serverName, status);
        }
      })
    );
  } finally {
    mcpInitializationInFlight = false;
  }
}

// ============================================================================
// OpenRouter LLM Integration
// ============================================================================

/**
 * Calls OpenRouter API for LLM completions with automatic fallback.
 * Implements OpenRouter's chat completions endpoint per their API spec.
 * Supports streaming when enabled in configuration.
 */
async function callOpenRouter(params: {
  messages: Array<{ role: string; content: string | { type: string; text: string } }>;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  systemPrompt?: string;
  stream?: boolean;
}): Promise<{ content: string; model: string; stopReason?: string }> {
  const config = await loadMcpConfig();
  const apiKey = getOpenRouterApiKey(config);
  const baseUrl = config.openrouter?.baseUrl || OPENROUTER_BASE_URL;
  const defaultModel = params.model || config.openrouter?.defaultModel || OPENROUTER_DEFAULT_MODEL;
  const fallbackModels = config.openrouter?.fallbackModels || OPENROUTER_FALLBACK_MODELS;
  const enableStreaming = params.stream ?? config.openrouter?.enableStreaming ?? false;
  let effectiveSystemPrompt = params.systemPrompt;

  if (!effectiveSystemPrompt) {
    try {
      const dynamicInstructions = await getDynamicSystemInstructions();
      effectiveSystemPrompt = dynamicInstructions.instructions;
    } catch (error: any) {
      console.warn(`Postcog: Falling back to default system instructions: ${error.message}`);
      effectiveSystemPrompt = DEFAULT_SYSTEM_INSTRUCTIONS;
    }
  }
  
  if (!apiKey) {
    throw new Error('OpenRouter API key not configured (OPENROUTER_API_KEY environment variable or config.openrouter.apiKey)');
  }

  // Normalize messages to OpenRouter format
  const formattedMessages = params.messages.map(msg => ({
    role: msg.role as 'user' | 'assistant' | 'system',
    content: typeof msg.content === 'string' ? msg.content : msg.content.text
  }));

  // Prepend system prompt if provided
  if (params.systemPrompt) {
    formattedMessages.unshift({
      role: 'system',
      content: params.systemPrompt
    });
  } else if (effectiveSystemPrompt) {
    formattedMessages.unshift({
      role: 'system',
      content: effectiveSystemPrompt
    });
  }

  const requestBody = {
    model: defaultModel,
    messages: formattedMessages,
    max_tokens: params.maxTokens || 2000,
    temperature: params.temperature ?? 0.7,
    route: 'fallback' as const,
    models: [defaultModel, ...fallbackModels],
    stream: enableStreaming
  };

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': config.openrouter?.httpReferer || process.env.OPENROUTER_HTTP_REFERER || 'https://github.com/cognitive-architect',
        'X-Title': config.openrouter?.appTitle || process.env.OPENROUTER_APP_TITLE || 'Cognitive Architect Postcog'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter API error (${response.status}): ${errorText}`);
    }

    if (enableStreaming) {
      // Handle streaming response (SSE format)
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body for streaming');
      }

      let fullContent = '';
      let modelUsed = defaultModel;
      const decoder = new TextDecoder();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter(line => line.trim().startsWith('data: '));

          for (const line of lines) {
            const data = line.replace('data: ', '');
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              const delta = parsed.choices?.[0]?.delta;
              if (delta?.content) {
                fullContent += delta.content;
              }
              if (parsed.model) {
                modelUsed = parsed.model;
              }
            } catch {
              // Skip malformed JSON chunks
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      return {
        content: fullContent,
        model: modelUsed,
        stopReason: 'endTurn'
      };
    } else {
      // Handle standard JSON response
      const result = await response.json();
      const choice = result.choices?.[0];
      
      if (!choice) {
        throw new Error('No completion choices returned from OpenRouter');
      }

      return {
        content: choice.message?.content || '',
        model: result.model || defaultModel,
        stopReason: choice.finish_reason || undefined
      };
    }
  } catch (error: any) {
    console.error(`Postcog: OpenRouter API call failed: ${error.message}`);
    throw error;
  }
}

/**
 * Multi-agent orchestration using cognitive reasoning.
 * Analyzes task and delegates to optimal MCP servers based on configuration strategy.
 */
async function orchestrateMultiAgent(
  task: string,
  args: Record<string, any> = {},
  options: {
    coordinationMode?: 'sequential' | 'parallel' | 'selective';
    routingStrategy?: 'cognitive' | 'round-robin' | 'capability-based';
    force?: boolean;
  } = {}
): Promise<any> {
  const config = await loadMcpConfig();

  if (!config.multiAgent?.enabled && !options.force) {
    throw new Error('Multi-agent orchestration not enabled');
  }

  const mode = options.coordinationMode || config.multiAgent?.coordinationMode || 'selective';
  const routing = options.routingStrategy || config.multiAgent?.routingStrategy || 'cognitive';
  
  console.log(`Postcog: Orchestrating task with ${mode} coordination, ${routing} routing`);
  
  // Get available servers
  const availableServers = Object.keys(config.mcpServers || {});
  
  if (availableServers.length === 0) {
    throw new Error('No MCP servers configured for orchestration');
  }

  // Cognitive routing: use LLM to determine best server(s)
  if (routing === 'cognitive') {
    const analysisPrompt = `You are a multi-agent orchestrator. Analyze this task and recommend which MCP server(s) to use.

Task: ${task}
Arguments: ${JSON.stringify(args, null, 2)}

Available MCP Servers: ${availableServers.join(', ')}

Respond with JSON in this format:
{
  "servers": ["server1", "server2"],
  "reasoning": "why these servers are optimal",
  "coordination": "sequential|parallel|selective"
}`;

    try {
      const result = await callOpenRouter({
        messages: [{ role: 'user', content: analysisPrompt }],
        temperature: 0.3,
        maxTokens: 500
      });

      const analysis = JSON.parse(result.content);
      const selectedServers = analysis.servers.filter((s: string) => availableServers.includes(s));
      
      console.log(`Postcog: Cognitive routing selected: ${selectedServers.join(', ')}`);
      console.log(`Postcog: Reasoning: ${analysis.reasoning}`);

      // Execute based on coordination mode
      if (analysis.coordination === 'parallel' || mode === 'parallel') {
        const results = await Promise.all(
          selectedServers.map(async (serverName: string) => {
            const session = await getMcpSession(serverName);
            return { server: serverName, result: await executeOnServer(session, task, args) };
          })
        );
        return { mode: 'parallel', results };
      } else {
        // Sequential execution
        const results = [];
        for (const serverName of selectedServers) {
          const session = await getMcpSession(serverName);
          const result = await executeOnServer(session, task, args);
          results.push({ server: serverName, result });
        }
        return { mode: 'sequential', results };
      }
    } catch (error: any) {
      console.error(`Postcog: Cognitive routing failed: ${error.message}`);
      // Fallback to first server
      const session = await getMcpSession(availableServers[0]);
      return { mode: 'fallback', result: await executeOnServer(session, task, args) };
    }
  }
  
  // Round-robin or capability-based routing
  // (Simplified implementation - always use first server for now)
  const session = await getMcpSession(availableServers[0]);
  return { mode: 'simple', result: await executeOnServer(session, task, args) };
}

/**
 * Execute a task on a specific MCP server session.
 */
async function executeOnServer(session: Client | null, task: string, args: Record<string, any>): Promise<any> {
  if (!session) {
    throw new Error('Invalid MCP session');
  }

  const { tools } = await session.listTools();
  const tool = tools[0];
  if (!tool) throw new Error('No tools available on server');
  return session.callTool({ name: tool.name, arguments: args });
}

// ============================================================================
// MCP Server Initialization
// ============================================================================

const postcogInfo = { name: 'postcog-agent', version: '2.1.0' };
const postcogCapabilities = {
  tools: {},
  resources: { subscribe: true, listChanged: true },
  sampling: {},
  roots: {},
  prompts: { listChanged: true },
};
const server = new Server(postcogInfo, { capabilities: postcogCapabilities });
const handlers = new Map<string, unknown>();
const registerHandler = (method: string): typeof server.setRequestHandler => (schema, handler) => {
  server.setRequestHandler(schema, handler);
  handlers.set(method, handler);
};

// ============================================================================
// Request Handlers
// ============================================================================

/**
 * Handles sampling/createMessage requests from clients.
 * Routes to OpenRouter with configured models and fallbacks.
 */
registerHandler('sampling/createMessage')(CreateMessageRequestSchema, async (request: CreateMessageRequest) => {
  console.log('Postcog: Received sampling/createMessage request');
  
  const { messages, maxTokens, temperature, systemPrompt } = request.params;
  
  try {
    // Convert MCP sampling messages to OpenRouter format
    const openRouterMessages = messages.map(msg => {
      let contentText = '';
      const content = msg.content as any;
      
      if (content && typeof content === 'object') {
        if ('text' in content) {
          contentText = String(content.text);
        } else if ('type' in content) {
          // Handle image/audio content types
          contentText = `[${content.type} content]`;
        }
      } else {
        contentText = String(content || '');
      }
      
      return {
        role: msg.role,
        content: contentText
      };
    });

    const result = await callOpenRouter({
      messages: openRouterMessages,
      maxTokens,
      temperature,
      systemPrompt
    });

    return {
      model: result.model,
      role: 'assistant' as const,
      content: {
        type: 'text' as const,
        text: result.content
      },
      stopReason: result.stopReason as 'endTurn' | 'stopSequence' | 'maxTokens' | undefined
    };
  } catch (error: any) {
    console.error(`Postcog: Sampling failed: ${error.message}`);
    throw error;
  }
});

/**
 * Handles roots/list requests.
 * Returns workspace roots from configuration or defaults.
 */
registerHandler('roots/list')(ListRootsRequestSchema, async (_request: ListRootsRequest) => {
  console.log('Postcog: Received roots/list request');
  
  const config = await loadMcpConfig();
  
  // Generate roots from configured MCP servers and virtual roots
  const roots = [];
  
  // Add MCP server roots
  if (config.mcpServers) {
    for (const [name, _serverConfig] of Object.entries(config.mcpServers)) {
      roots.push({
        uri: `mcp://${name}`,
        name: `MCP: ${name}`
      });
    }
  }
  
  // Add virtual roots from config
  if (config.resources?.virtualRoots) {
    roots.push(...config.resources.virtualRoots);
  }

  return { roots };
});

/**
 * Handles prompts/list requests.
 * Returns native Postcog prompts AND dynamic prompt templates from configuration.
 */
registerHandler('prompts/list')(ListPromptsRequestSchema, async (_request: ListPromptsRequest) => {
  console.log('Postcog: Received prompts/list request');
  
  const config = await loadMcpConfig();
  const prompts: any[] = [];
  
  // Add native Postcog prompts first
  prompts.push(...POSTCOG_NATIVE_PROMPTS);
  console.log(`Postcog: Added ${POSTCOG_NATIVE_PROMPTS.length} native prompts`);
  
  // Add configured prompt templates
  if (config.prompts?.templates) {
    for (const [name, template] of Object.entries(config.prompts.templates)) {
      prompts.push({
        name,
        description: template.description,
        arguments: template.arguments?.map(arg => ({
          name: arg.name,
          description: arg.description,
          required: arg.required ?? false
        }))
      });
    }
  }
  
  // Add delegation strategy prompt
  prompts.push({
    name: 'delegation-strategy',
    description: 'Cognitive routing strategy for multi-agent orchestration',
    arguments: [
      { name: 'task', description: 'Task description to analyze', required: true }
    ]
  });
  
  console.log(`Postcog: Returning ${prompts.length} total prompts`);

  return { prompts };
});

/**
 * Handles prompts/get requests.
 * Returns rendered prompt template with arguments.
 */
registerHandler('prompts/get')(GetPromptRequestSchema, async (request: GetPromptRequest) => {
  console.log(`Postcog: Received prompts/get request for '${request.params.name}'`);
  
  const config = await loadMcpConfig();
  const { name, arguments: args } = request.params;
  
  // Handle delegation strategy prompt
  if (name === 'delegation-strategy') {
    const task = args?.task || 'unspecified task';
    return {
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: `Analyze this task for optimal MCP server delegation: ${task}\n\nAvailable servers: ${Object.keys(config.mcpServers || {}).join(', ')}`
          }
        }
      ]
    };
  }
  
  // Handle configured templates
  if (config.prompts?.templates?.[name]) {
    const template = config.prompts.templates[name];
    let rendered = template.template;
    
    // Simple template variable substitution
    if (args) {
      for (const [key, value] of Object.entries(args)) {
        rendered = rendered.replace(new RegExp(`\\{${key}\\}`, 'g'), String(value));
      }
    }
    
    return {
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: rendered
          }
        }
      ]
    };
  }
  
  throw new Error(`Prompt '${name}' not found`);
});

/**
 * Handles resources/list requests.
 * Returns native Postcog resources AND aggregates resources from all configured MCP servers.
 */
registerHandler('resources/list')(ListResourcesRequestSchema, async (_request: ListResourcesRequest) => {
  console.log('Postcog: Received resources/list request');
  
  const config = await loadMcpConfig();
  const resources: any[] = [];
  
  // Add native Postcog resources first
  resources.push(...POSTCOG_NATIVE_RESOURCES);
  console.log(`Postcog: Added ${POSTCOG_NATIVE_RESOURCES.length} native resources`);
  
  try {
    // Aggregate resources from all configured MCP servers
    for (const serverName of Object.keys(config.mcpServers || {})) {
      try {
        const session = await getMcpSession(serverName);
        if (session?.getServerCapabilities()?.resources) {
          const listResp = await session.listResources();
          (listResp.resources || []).forEach((r: any) => {
            resources.push({
              ...r,
              uri: `${serverName}:${r.uri}`, // Prefix with server name
              name: r.name || r.uri
            });
          });
        }
      } catch (err: any) {
        console.error(`Postcog: Could not list resources from ${serverName}: ${err.message}`);
      }
    }
  } catch (err: any) {
    console.error(`Postcog: Error aggregating resources: ${err.message}`);
  }
  
  console.log(`Postcog: Returning ${resources.length} total resources`);
  
  return { resources };
});

/**
 * Handles resources/read requests.
 * Handles native Postcog resources OR delegates to the appropriate MCP server based on URI prefix.
 */
registerHandler('resources/read')(ReadResourceRequestSchema, async (request: ReadResourceRequest) => {
  const { uri } = request.params;
  console.log(`Postcog: Received resources/read request for '${uri}'`);
  
  // Handle native Postcog resources
  if (uri.startsWith('postcog://')) {
    const config = await loadMcpConfig();
    const resourceType = uri.replace('postcog://', '');
    
    switch (resourceType) {
      case 'config':
        return {
          contents: [{
            uri,
            mimeType: 'application/json',
            text: JSON.stringify({
              mcpServers: Object.keys(config.mcpServers || {}),
              openrouter: {
                configured: Boolean(getOpenRouterApiKey(config)),
                defaultModel: config.openrouter?.defaultModel || OPENROUTER_DEFAULT_MODEL,
                fallbackModels: config.openrouter?.fallbackModels || OPENROUTER_FALLBACK_MODELS,
                streaming: config.openrouter?.enableStreaming ?? false
              },
              multiAgent: config.multiAgent,
              resources: config.resources
            }, null, 2)
          }]
        };
        
      case 'servers':
        const servers = Object.entries(config.mcpServers || {}).map(([name, cfg]: [string, any]) => ({
          name,
          command: cfg.command,
          args: cfg.args,
          description: cfg.description,
          env: Object.keys(cfg.env || {})
        }));
        return {
          contents: [{
            uri,
            mimeType: 'application/json',
            text: JSON.stringify(servers, null, 2)
          }]
        };
        
      case 'prompts':
        const templates = Object.entries(config.prompts?.templates || {}).map(([name, template]: [string, any]) => ({
          name,
          description: template.description,
          arguments: template.arguments,
          template: template.template
        }));
        return {
          contents: [{
            uri,
            mimeType: 'application/json',
            text: JSON.stringify(templates, null, 2)
          }]
        };
        
      default:
        throw new Error(`Unknown Postcog resource: ${resourceType}`);
    }
  }
  
  // Handle delegated resources
  // Parse URI to extract server name
  const [serverName, ...uriParts] = uri.split(':');
  const actualUri = uriParts.join(':');
  
  try {
    const session = await getMcpSession(serverName);
    if (!session) {
      throw new Error(`No session for server '${serverName}'`);
    }
    
    const result = await session.readResource({ uri: actualUri });
    return {
      ...result,
      contents: result.contents.map(content => ({ ...content, uri: `${serverName}:${content.uri}` })),
    };
  } catch (error: any) {
    console.error(`Postcog: Error reading resource: ${error.message}`);
    throw error;
  }
});

/**
 * Handles resources/subscribe requests.
 * Tracks subscriptions for change notifications.
 */
registerHandler('resources/subscribe')(SubscribeRequestSchema, async (request: SubscribeRequest) => {
  const { uri } = request.params;
  console.log(`Postcog: Received resources/subscribe request for '${uri}'`);
  
  const config = await loadMcpConfig();
  if (!config.resources?.subscriptions) {
    throw new Error('Resource subscriptions not enabled');
  }
  
  // Track subscription (sessionId would come from request metadata in production)
  const sessionId = 'default'; // TODO: Extract from request context
  if (!resourceSubscriptions.has(sessionId)) {
    resourceSubscriptions.set(sessionId, new Set());
  }
  resourceSubscriptions.get(sessionId)!.add(uri);
  
  console.log(`Postcog: Subscribed to resource '${uri}'`);
  return {};
});

/**
 * Handles resources/unsubscribe requests.
 * Removes subscription tracking.
 */
registerHandler('resources/unsubscribe')(UnsubscribeRequestSchema, async (request: UnsubscribeRequest) => {
  const { uri } = request.params;
  console.log(`Postcog: Received resources/unsubscribe request for '${uri}'`);
  
  const sessionId = 'default'; // TODO: Extract from request context
  resourceSubscriptions.get(sessionId)?.delete(uri);
  
  console.log(`Postcog: Unsubscribed from resource '${uri}'`);
  return {};
});

/**
 * Handles elicitation/create requests from the main Cognitive Architect server.
 * Forwards to client for user input collection.
 */
registerHandler('elicitation/create')(ElicitRequestSchema, async (request: ElicitRequest) => {
  console.log('Postcog: Received elicitation/create request');
  console.log(`Message: ${request.params.message}`);
  
  // In a full implementation, this would forward to the connected client
  // For now, return a structured response
  return {
    action: 'accept' as const,
    content: {
      note: 'Elicitation forwarding not yet implemented - would prompt user via client'
    }
  };
});

/**
 * Handles tool listing requests.
 * Returns both native Postcog tools AND aggregated tools from configured MCP servers.
 */
registerHandler('tools/list')(ListToolsRequestSchema, async () => {
  const config = await loadMcpConfig(); // Ensure config is loaded
  const allTools: any[] = [];
  
  // Add native Postcog tools first
  allTools.push(...POSTCOG_NATIVE_TOOLS);
  console.log(`Postcog: Added ${POSTCOG_NATIVE_TOOLS.length} native tools`);
  
  // Then aggregate tools from all configured MCP servers (with prefix)
  try {
    for (const serverName of Object.keys(config.mcpServers || {})) {
      try {
        const session = await getMcpSession(serverName);
        if (session?.getServerCapabilities()?.tools) {
          const { tools } = await session.listTools();
          for (const tool of tools) {
            allTools.push({ ...tool, name: `${serverName}:${tool.name}` });
          }
        }
      } catch (err: any) {
        console.error(`Postcog: Could not list tools from ${serverName}: ${err.message}`);
      }
    }
  } catch (err: any) {
    console.error(`Postcog: Error getting MCP client for tool listing: ${err.message}`);
  }
  
  console.log(`Postcog: Returning ${allTools.length} total tools (${POSTCOG_NATIVE_TOOLS.length} native + ${allTools.length - POSTCOG_NATIVE_TOOLS.length} delegated)`);
  
  return {
    tools: allTools,
  };
});

/**
 * Handles requests to call a specific tool.
 * Handles native Postcog tools OR delegates to the appropriate external MCP server.
 * @param {CallToolRequest} request - The tool call request.
 */
registerHandler('tools/call')(CallToolRequestSchema, async (request: CallToolRequest) => {
  const toolName = request.params.name;
  const args = request.params.arguments || {};
  
  // Handle native Postcog tools
  if (toolName.startsWith('postcog_')) {
    console.log(`Postcog: Executing native tool '${toolName}'`);
    
    try {
      let result: any;
      const config = await loadMcpConfig();
      
      switch (toolName) {
        case 'postcog_network_status': {
          const networkAnalytics = memoryManager ? await memoryManager.getNetworkAnalytics().catch(() => null) : null;
          const taskAnalytics = memoryManager ? await memoryManager.getTaskAnalytics().catch(() => null) : null;
          const channelStats = channelManager ? channelManager.getStats() : undefined;
          const dynamicInstructions = await getDynamicSystemInstructions().catch(() => null);
          const topPeers = networkAnalytics?.topPerformers?.map(peer => ({
            peerId: peer.peerId,
            trustScore: Number(peer.trustScore?.toFixed?.(3) ?? peer.trustScore),
            status: peer.status,
            lastSeen: peer.lastSeen,
            capabilities: safeJsonParse<any[]>(peer.capabilities, [])
          })) || [];

          const serverStatusValues = Array.from(mcpServerStatuses.values()).sort((a, b) => a.server.localeCompare(b.server));
          const connectedCount = serverStatusValues.filter((status) => status.connected).length;

          const systemInstructionSummary = dynamicInstructions
            ? {
                mode: dynamicInstructions.mode,
                source: dynamicInstructions.metadata.source,
                availableModes: dynamicInstructions.metadata.availableModes,
                remoteUrl: dynamicInstructions.metadata.remoteUrl,
                remoteUpdatedAt: dynamicInstructions.metadata.remoteUpdatedAt,
                fetchedAt: lastSystemInstructionState?.fetchedAt,
                instructionsPreview: dynamicInstructions.instructions.slice(0, 180)
              }
            : lastSystemInstructionState
              ? {
                  mode: lastSystemInstructionState.mode,
                  source: lastSystemInstructionState.source,
                  availableModes: lastSystemInstructionState.availableModes,
                  fetchedAt: lastSystemInstructionState.fetchedAt
                }
              : null;

          result = {
            postcogId: networkCard?.id || 'postcog-agent',
            version: '2.1.0',
            identity: networkCard?.identity || null,
            mcpServers: {
              configured: Object.keys(config.mcpServers || {}).length,
              connected: connectedCount,
              list: Object.keys(config.mcpServers || {}),
              statuses: serverStatusValues
            },
            openrouter: {
              configured: Boolean(getOpenRouterApiKey(config)),
              model: config.openrouter?.defaultModel || OPENROUTER_DEFAULT_MODEL,
              streaming: config.openrouter?.enableStreaming ?? false
            },
            network: {
              initialized: networkInitialized,
              peerId: networkCard?.id,
              name: networkCard?.name,
              platform: (networkCard as any)?.platform,
              addresses: (networkCard as any)?.network?.addresses || [],
              port: (networkCard as any)?.network?.port,
              peersDiscovered: networkAnalytics?.totalPeers ?? 0,
              onlinePeers: networkAnalytics?.onlinePeers ?? 0,
              memory: {
                initialized: Boolean(memoryManager),
                databasePath: memoryDatabasePath,
                analytics: networkAnalytics ? {
                  totalPeers: networkAnalytics.totalPeers,
                  onlinePeers: networkAnalytics.onlinePeers,
                  avgTrustScore: Number(networkAnalytics.avgTrustScore?.toFixed?.(3) ?? networkAnalytics.avgTrustScore),
                  topPerformers: topPeers
                } : null
              },
              channels: channelStats || null
            },
            tasks: taskAnalytics,
            systemInstructions: systemInstructionSummary,
            multiAgent: {
              enabled: config.multiAgent?.enabled ?? false,
              coordinationMode: config.multiAgent?.coordinationMode || 'selective',
              routingStrategy: config.multiAgent?.routingStrategy || 'cognitive'
            },
            capabilities: {
              tools: true,
              resources: true,
              prompts: true,
              sampling: true,
              roots: true
            }
          };
          break;
        }
          
        case 'postcog_list_peers': {
          if (!memoryManager) {
            throw new Error('Network features are not initialized yet');
          }

          await memoryManager.pruneOfflinePeers().catch(() => undefined);
          const peers = await memoryManager.listPeers(args.status as 'online' | 'offline' | 'busy' | undefined);
          const detailedPeers = peers.map(peer => {
            const card = safeJsonParse<PostcogNetworkCard | null>(peer.cardData, null);
            const channel = channelManager?.getChannel(peer.peerId);
            const connection = channel?.getStatus();

            return {
              peerId: peer.peerId,
              name: card?.name,
              identity: (card as any)?.identity || null,
              status: connection?.connected ? 'online' : peer.status,
              trustScore: Number(peer.trustScore?.toFixed?.(3) ?? peer.trustScore),
              lastSeen: peer.lastSeen,
              lastSeenIso: new Date(peer.lastSeen).toISOString(),
              capabilities: safeJsonParse<any[]>(peer.capabilities, []),
              platform: (card as any)?.platform,
              addresses: (card as any)?.network?.addresses || [],
              channel: connection || null
            };
          });

          result = {
            count: detailedPeers.length,
            requestedStatus: args.status || 'all',
            peers: detailedPeers
          };
          break;
        }

        case 'postcog_send_task': {
          if (!memoryManager || !channelManager || !networkCard) {
            throw new Error('Network communication is not available');
          }

          const peerId = String(args.peerId);
          const peerRecord = await memoryManager.getPeer(peerId);
          if (!peerRecord) {
            throw new Error(`Peer '${peerId}' not found in network memory`);
          }

          const peerCard = safeJsonParse<PostcogNetworkCard | null>(peerRecord.cardData, null);
          if (!peerCard) {
            throw new Error(`Peer '${peerId}' has invalid network card data`);
          }

          let channel = channelManager.getChannel(peerId);
          if (!channel) {
            channel = await channelManager.connectToPeer(peerCard);
          }

          const taskId = randomUUID();
          const priorityInput = typeof args.priority === 'string' ? args.priority.toLowerCase() : 'normal';
          const taskPriority = (Object.values(TaskPriority) as string[]).includes(priorityInput)
            ? (priorityInput as TaskPriority)
            : TaskPriority.NORMAL;

          const taskMetadata = {
            taskData: args.taskData || {},
            origin: networkCard.id,
            dispatch: {
              attempts: 0,
              history: [] as Array<{ status: string; timestamp: string; detail?: string }>
            }
          };

          await memoryManager.createTask({
            id: taskId,
            description: String(args.taskDescription),
            status: TaskStatus.PENDING,
            priority: taskPriority,
            assignedPeer: peerId,
            createdBy: networkCard.id,
            completedAt: undefined,
            deadline: undefined,
            result: undefined,
            error: undefined,
            metadata: JSON.stringify(taskMetadata)
          });

          const payload = {
            taskId,
            description: String(args.taskDescription),
            data: args.taskData || {},
            priority: taskPriority,
            origin: networkCard.id,
            createdAt: new Date().toISOString()
          };

          let dispatchStatus = 'queued';
          let peerResponse: any = null;
          const timeoutMs = typeof args.timeoutMs === 'number' ? Math.max(1000, args.timeoutMs) : 45000;
          const dispatchStarted = Date.now();
          let responseTimeMs = 0;

          try {
            peerResponse = await channel.request(MessageType.TASK_REQUEST, payload, timeoutMs);
            dispatchStatus = 'acknowledged';
            responseTimeMs = Date.now() - dispatchStarted;
            taskMetadata.dispatch.attempts += 1;
            taskMetadata.dispatch.history.push({
              status: 'acknowledged',
              timestamp: new Date().toISOString()
            });
            await memoryManager.updateTask(taskId, {
              status: TaskStatus.IN_PROGRESS,
              metadata: JSON.stringify(taskMetadata)
            });
            await memoryManager.updatePeerTrustScore(peerId, true, responseTimeMs);
          } catch (error: any) {
            dispatchStatus = 'sent-no-ack';
            taskMetadata.dispatch.attempts += 1;
            taskMetadata.dispatch.history.push({
              status: 'sent-no-ack',
              timestamp: new Date().toISOString(),
              detail: error?.message
            });
            await channel.send(MessageType.TASK_REQUEST, payload);
            await memoryManager.updateTask(taskId, {
              status: TaskStatus.PENDING,
              metadata: JSON.stringify(taskMetadata)
            });
            responseTimeMs = Date.now() - dispatchStarted;
            await memoryManager.updatePeerTrustScore(peerId, false, responseTimeMs);
          }

          result = {
            taskId,
            dispatchStatus,
            peer: {
              id: peerCard.id,
              name: peerCard.name,
              trustScore: Number(peerRecord.trustScore?.toFixed?.(3) ?? peerRecord.trustScore),
              status: peerRecord.status
            },
            timeoutMs,
            responseTimeMs,
            response: peerResponse
          };
          break;
        }

        case 'postcog_delegate_task': {
          if (!args.task) {
            throw new Error('Task description is required');
          }
          const coordinationOverride = typeof args.coordinationMode === 'string' ? args.coordinationMode as any : undefined;
          const routingOverride = typeof args.routingStrategy === 'string' ? args.routingStrategy as any : undefined;
          const delegationArgs = (args.arguments as Record<string, any>) || {};

          if (config.multiAgent?.enabled || coordinationOverride || routingOverride) {
            result = await orchestrateMultiAgent(
              String(args.task),
              delegationArgs,
              {
                coordinationMode: coordinationOverride,
                routingStrategy: routingOverride,
                force: Boolean(coordinationOverride || routingOverride)
              }
            );
          } else {
            const targetServer = (args.targetServer as string) || Object.keys(config.mcpServers || {})[0];
            if (!targetServer) {
              throw new Error('No MCP servers configured for task delegation');
            }
            const session = await getMcpSession(targetServer);
            result = await executeOnServer(session, String(args.task), delegationArgs);
          }
          break;
        }
          
        case 'postcog_list_servers':
          const servers = await Promise.all(
            Object.entries(config.mcpServers || {}).map(async ([name, cfg]: [string, any]) => {
              const serverInfo: any = {
                name,
                command: cfg.command,
                description: cfg.description,
                configured: true
              };

              const status = mcpServerStatuses.get(name);
              if (status) {
                serverInfo.connected = status.connected;
                serverInfo.lastChecked = new Date(status.lastChecked).toISOString();
                if (!status.connected && status.message) {
                  serverInfo.lastError = status.message;
                }
              }
              
              if (args.includeHealth) {
                try {
                  const session = await getMcpSession(name);
                  serverInfo.healthy = !!session;
                  if (session?.getServerCapabilities()?.tools) {
                    const tools = await session.listTools();
                    serverInfo.toolCount = tools.tools?.length || 0;
                  }
                } catch {
                  serverInfo.healthy = false;
                }
              }
              
              return serverInfo;
            })
          );
          result = { count: servers.length, servers };
          break;
          
        case 'postcog_get_prompt_template':
          if (!args.templateName) {
            // List all templates
            result = {
              templates: Object.keys(config.prompts?.templates || {}),
              native: POSTCOG_NATIVE_PROMPTS.map(p => p.name)
            };
          } else {
            const templateName = String(args.templateName);
            const template = config.prompts?.templates?.[templateName];
            if (template) {
              result = template;
            } else {
              const nativePrompt = POSTCOG_NATIVE_PROMPTS.find(p => p.name === templateName);
              if (nativePrompt) {
                result = nativePrompt;
              } else {
                throw new Error(`Template '${templateName}' not found`);
              }
            }
          }
          break;
          
        case 'postcog_render_prompt':
          const templateName = String(args.templateName);
          const template = config.prompts?.templates?.[templateName];
          if (!template) {
            throw new Error(`Template '${templateName}' not found`);
          }
          let rendered = template.template;
          for (const [key, value] of Object.entries(args.arguments as Record<string, any> || {})) {
            rendered = rendered.replace(new RegExp(`\\{${key}\\}`, 'g'), String(value));
          }
          result = { template: templateName, rendered };
          break;
          
        case 'postcog_openrouter_chat':
          const chatResult = await callOpenRouter({
            messages: [{ role: 'user', content: String(args.message) }],
            systemPrompt: args.systemPrompt as string | undefined,
            model: args.model as string | undefined,
            temperature: args.temperature as number | undefined,
            maxTokens: args.maxTokens as number | undefined
          });
          result = {
            model: chatResult.model,
            content: chatResult.content,
            stopReason: chatResult.stopReason
          };
          break;

        case 'postcog_refresh_network_card': {
          const force = args.force === true;
          
          try {
            console.log(`🔄 Refreshing network card (force=${force})...`);
            
            // Initialize network if not already done
            if (process.env.POSTCOG_ENABLE_NETWORK === 'false') {
              throw new Error('Postcog networking is disabled');
            }
            if (!networkInitialized || !memoryManager || force) {
              console.log('   Initializing network components...');
              await initializeNetwork();
            }
            
            const config = await loadMcpConfig();
            
            // Rebuild network card
            const newNetworkCard = await EnhancedNetworkCardBuilder.build({
              name: `postcog-${process.env.POSTCOG_NAME || 'agent'}`,
              port: parseInt(process.env.POSTCOG_PORT || '8765'),
              networkSecret: process.env.POSTCOG_SECRET,
              workspaceRoot: WORKSPACE_ROOT,
              mcpServer: config.mcpServers
            });
            
            // Update global state
            networkCard = newNetworkCard;
            
            // Register to filesystem registry
            const registryPath = getRegistryDirectory();
            
            console.log(`   📁 Writing to registry: ${registryPath}`);
            await registerNetworkCard(networkCard);
            registryRegistered = true;
            console.log(`   ✓ Network card registered to filesystem`);
            
            // Update in memory database if initialized
            if (memoryManager) {
              try {
                await memoryManager.upsertPeer({
                  peerId: networkCard.id,
                  cardData: JSON.stringify(networkCard),
                  trustScore: 1.0,
                  lastSeen: Date.now(),
                  totalTasks: 0,
                  successfulTasks: 0,
                  failedTasks: 0,
                  avgResponseTime: 0,
                  capabilities: JSON.stringify((networkCard.capabilities as any).tools || []),
                  status: 'online'
                });
                console.log(`   ✓ Memory database updated`);
              } catch (memError: any) {
                console.warn(`   ⚠️  Memory database update failed: ${memError.message}`);
              }
            }
            
            result = {
              success: true,
              message: 'Network card refreshed and registered successfully',
              networkCard: {
                id: networkCard.id,
                name: networkCard.name,
                version: networkCard.version,
                identity: networkCard.identity,
                capabilities: {
                  tools: (networkCard.capabilities as any).tools?.length || 0,
                  protocols: (networkCard.capabilities as any).protocols?.length || 0,
                  resources: (networkCard.capabilities as any).resources?.length || 0
                }
              },
              registry: {
                path: registryPath,
                registered: registryRegistered,
                file: path.join(registryPath, `${networkCard.id}.json`)
              },
              networkInitialized: networkInitialized,
              memoryManagerReady: Boolean(memoryManager),
              channelManagerReady: Boolean(channelManager),
              workingDirectory: process.cwd(),
              workspaceRoot: WORKSPACE_ROOT,
              timestamp: new Date().toISOString()
            };
            
            console.log(`✅ Network card refreshed: ${networkCard.id}`);
            console.log(`   Registry file: ${path.join(registryPath, `${networkCard.id}.json`)}`);
          } catch (refreshError: any) {
            console.error(`❌ Network card refresh failed: ${refreshError.message}`);
            console.error('   Stack:', refreshError.stack);
            result = {
              success: false,
              error: refreshError.message,
              stack: refreshError.stack,
              workingDirectory: process.cwd(),
              timestamp: new Date().toISOString()
            };
          }
          break;
        }
          
        default:
          throw new Error(`Unknown native Postcog tool: ${toolName}`);
      }
      
      console.log(`Postcog: Native tool '${toolName}' completed successfully`);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
      };
      
    } catch (error: any) {
      console.error(`Postcog: Native tool '${toolName}' failed: ${error.message}`);
      return {
        content: [{ type: 'text', text: JSON.stringify({ error: error.message }) }],
        isError: true
      };
    }
  }
  
  // Handle delegated tools (server:toolname format)
  const [serverName, ...rest] = toolName.split(':');
  const actualToolName = rest.join(':');

  try {
    console.log(`Postcog: Delegating call to server '${serverName}', tool '${actualToolName}'`);
    const session = await getMcpSession(serverName);
    if (!session) {
      throw new Error(`Postcog: Could not establish session with target server '${serverName}'`);
    }
    const result = await session.callTool({ name: actualToolName, arguments: request.params.arguments });
    const { content = [], isError, structuredContent } = result;
    return {
      content: [
        { type: 'text', text: JSON.stringify({ success: !isError, result: content }) },
        ...content.filter(block => block.type !== 'text'),
      ],
      ...(structuredContent === undefined ? {} : { structuredContent }),
      ...(isError ? { isError } : {}),
    };
  } catch (error: any) {
    console.error(`Postcog: Error delegating tool call: ${error.message}`);
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: error.message }) }],
      isError: true,
    };
  }
});

// ============================================================================
// Network Initialization (v2.1)
// ============================================================================

/**
 * Initialize v2.1 network features: identity, discovery, channels, memory
 */
async function initializeNetwork() {
  if (networkInitialized && memoryManager && channelManager) {
    console.log('   Network already initialized, skipping...');
    return;
  }

  try {
    console.log('\n🌐 Initializing Postcog v2.1 Network Features...');
    
    // 1. Initialize memory system
  const memoryDir = resolveDataPath();
    memoryDatabasePath = path.resolve(process.env.CA_WORKFLOW_DB || path.join(AGENT_DIR, '../../data/architecture-reviews.sqlite'));
    
    if (!memoryManager) {
      memoryManager = new MemoryManager(memoryDir, memoryDatabasePath);
      await memoryManager.initialize();
      console.log('   ✓ Memory system initialized');
    }

    // 2. Build network card with platform detection
    const config = await loadMcpConfig();
    networkCard = await EnhancedNetworkCardBuilder.build({
      name: `postcog-${process.env.POSTCOG_NAME || 'agent'}`,
      port: parseInt(process.env.POSTCOG_PORT || '8765'),
      networkSecret: process.env.POSTCOG_SECRET,
      workspaceRoot: WORKSPACE_ROOT,
      mcpServer: config.mcpServers
    });
    console.log(`   ✓ Network identity created: ${networkCard.id}`);

    const registryPath = getRegistryDirectory();
    console.log(`   📁 Registry directory: ${registryPath}`);
  console.log(`   💾 Working directory: ${process.cwd()}`);
  console.log(`   🗂️ Workspace root: ${WORKSPACE_ROOT}`);
  console.log(`   🗄️ Data directory: ${memoryDir}`);

    await registerNetworkCard(networkCard);
    registryRegistered = true;
    console.log(`   ✓ Network card registered to filesystem`);
    setupRegistryCleanupHandlers(networkCard.id);

    // 3. Initialize channel manager for P2P communication
    if (!channelManager) {
      channelManager = new ChannelManager(networkCard);
      await channelManager.startServer();
      console.log(`   ✓ P2P channels ready for connections`);
    }

    // 4. Start network discovery
    await startNetworkDiscovery();
    console.log('   ✓ Network discovery started (mDNS)');

    // 5. Store our own card in memory
    await memoryManager.upsertPeer({
      peerId: networkCard.id,
      cardData: JSON.stringify(networkCard),
      trustScore: 1.0,
      lastSeen: Date.now(),
      totalTasks: 0,
      successfulTasks: 0,
      failedTasks: 0,
      avgResponseTime: 0,
      capabilities: JSON.stringify((networkCard.capabilities as any).tools || []),
      status: 'online'
    });

    networkInitialized = true;
    console.log('✅ Postcog v2.1 Network initialized successfully\n');

    // Periodically prune offline peers from memory
    setInterval(() => {
      memoryManager?.pruneOfflinePeers().catch((error: any) => {
        if (process.env.LOG_LEVEL === 'debug') {
          console.warn(`Postcog: Failed to prune offline peers: ${error.message}`);
        }
      });
    }, 120000);

  } catch (error: any) {
    console.error(`❌ Network initialization failed: ${error.message}`);
    console.error('   Stack trace:', error.stack);
    console.error('   Continuing without network features...');
    // Don't throw - allow the server to continue without network features
  }
}

/**
 * Start network discovery - announce presence and listen for peers
 */
async function startNetworkDiscovery() {
  const dgram = await import('dgram');
  const discoverySocket = dgram.createSocket({ type: 'udp4', reuseAddr: true });
  const MULTICAST_ADDR = '224.0.0.251';
  const DISCOVERY_PORT = 5353;

  discoverySocket.bind(DISCOVERY_PORT, () => {
    discoverySocket.addMembership(MULTICAST_ADDR);
    
    // Announce ourselves
    const announcement = {
      type: 'POSTCOG_ANNOUNCE',
      card: networkCard,
      timestamp: Date.now()
    };

    const message = Buffer.from(JSON.stringify(announcement));
    discoverySocket.send(message, DISCOVERY_PORT, MULTICAST_ADDR);

    // Announce every 30 seconds
    setInterval(() => {
      const announcement = {
        type: 'POSTCOG_ANNOUNCE',
        card: networkCard,
        timestamp: Date.now()
      };
      const message = Buffer.from(JSON.stringify(announcement));
      discoverySocket.send(message, DISCOVERY_PORT, MULTICAST_ADDR, (error) => {
        if (!error && process.env.LOG_LEVEL === 'debug') {
          console.log('📡 Announced presence to Postcog network');
        }
      });
    }, 30000);
  });

  // Listen for other Postcogs
  discoverySocket.on('message', async (msg, rinfo) => {
    try {
      const data = JSON.parse(msg.toString());
      
      if (data.type === 'POSTCOG_ANNOUNCE' && data.card) {
        const peerCard = data.card as PostcogNetworkCard;
        
        // Don't process our own announcements
        if (peerCard.id === networkCard?.id) return;

        // Store discovered peer
        if (memoryManager) {
          await memoryManager.upsertPeer({
            peerId: peerCard.id,
            cardData: JSON.stringify(peerCard),
            trustScore: 0.5, // Initial trust
            lastSeen: Date.now(),
            totalTasks: 0,
            successfulTasks: 0,
            failedTasks: 0,
            avgResponseTime: 0,
            capabilities: JSON.stringify((peerCard.capabilities as any).tools || []),
            status: 'online'
          });

          if (process.env.LOG_LEVEL === 'debug') {
            console.log(`📡 Discovered peer: ${peerCard.id} (${peerCard.name})`);
          }
        }

  if (channelManager && peerCard.network?.addresses?.length && !channelManager.getChannel(peerCard.id)) {
          channelManager.connectToPeer(peerCard).catch((error: any) => {
            if (process.env.LOG_LEVEL === 'debug') {
              console.warn(`Postcog: Failed to auto-connect to ${peerCard.id}: ${error.message}`);
            }
          });
        }
      }
    } catch (error) {
      // Ignore malformed messages
    }
  });
}

async function cleanupRegistry(cardId: string): Promise<void> {
  if (!registryRegistered) {
    return;
  }

  registryRegistered = false;
  try {
    await deregisterNetworkCard(cardId);
  } catch (error: any) {
    console.error(`Postcog: Failed to deregister network card during shutdown: ${error.message}`);
  }
}

function setupRegistryCleanupHandlers(cardId: string): void {
  if (registryCleanupSetup) {
    return;
  }

  const shutdownSignals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];

  shutdownSignals.forEach(signal => {
    process.once(signal, async () => {
      await cleanupRegistry(cardId);
      process.exit(0);
    });
  });

  process.once('beforeExit', () => {
    cleanupRegistry(cardId).catch(() => undefined);
  });

  process.once('uncaughtException', async (err) => {
    await cleanupRegistry(cardId);
    console.error('Postcog: Uncaught exception', err);
    process.exit(1);
  });

  registryCleanupSetup = true;
}

/**
 * Initializes and starts the Enhanced Postcog Agent MCP Server.
 * Cognitive Postcog Network - Multi-Agent Orchestration Layer
 */
async function runServer() {
  console.log("🚀 Cognitive Postcog Network v2.1 starting...");
  console.log("📦 Capabilities:");
  console.log("   ✓ Network Discovery (mDNS/DNS-SD)");
  console.log("   ✓ P2P Communication Channels");
  console.log("   ✓ Persistent Memory & Task Management");
  console.log("   ✓ Platform & IDE Detection");
  console.log("   ✓ OpenRouter LLM Integration");
  console.log("   ✓ Sampling with Streaming Support");
  console.log("   ✓ Multi-Agent Workflow Orchestration");
  console.log("   ✓ Dynamic Prompt Templates");
  console.log("   ✓ Resource Delegation & Subscriptions");
  console.log("   ✓ Elicitation Protocol");
  console.log("   ✓ Cognitive Routing & Tool Selection");
  
  // Initialize v2.1 network features
  if (process.env.POSTCOG_ENABLE_NETWORK !== 'false') await initializeNetwork();

  setInterval(() => {
    initializeConfiguredMcpServers({ log: false }).catch((error: any) => {
      if (process.env.LOG_LEVEL === 'debug') {
        console.warn(`Postcog: MCP server refresh failed: ${error?.message || error}`);
      }
    });
  }, MCP_REFRESH_INTERVAL_MS).unref();
  
  // Validate OpenRouter configuration
  const config = await loadMcpConfig();
  const hasOpenRouter = Boolean(getOpenRouterApiKey(config));
  
  if (hasOpenRouter) {
    console.log("\n✅ OpenRouter integration enabled");
    console.log(`   Default model: ${config.openrouter?.defaultModel || OPENROUTER_DEFAULT_MODEL}`);
    console.log(`   Fallback models: ${(config.openrouter?.fallbackModels || OPENROUTER_FALLBACK_MODELS).join(', ')}`);
    console.log(`   Streaming: ${config.openrouter?.enableStreaming ? 'enabled' : 'disabled'}`);
  } else {
    console.warn("\n⚠️  OpenRouter API key not configured - sampling/cognitive routing will fail");
    console.warn("   Set OPENROUTER_API_KEY environment variable or config.openrouter.apiKey");
  }
  
  // Display multi-agent configuration
  if (config.multiAgent?.enabled) {
    console.log("\n✅ Multi-agent orchestration enabled");
    console.log(`   Coordination mode: ${config.multiAgent.coordinationMode || 'selective'}`);
    console.log(`   Routing strategy: ${config.multiAgent.routingStrategy || 'cognitive'}`);
    console.log(`   Configured servers: ${Object.keys(config.mcpServers || {}).length}`);
  } else {
    console.log("\n💡 Multi-agent orchestration disabled (enable in config.multiAgent.enabled)");
  }
  
  // Display prompts configuration
  const promptCount = Object.keys(config.prompts?.templates || {}).length + 1; // +1 for delegation-strategy
  console.log(`\n📋 Prompt templates available: ${promptCount}`);
  
  // Display resources configuration
  if (config.resources?.subscriptions) {
    console.log("✅ Resource subscriptions enabled");
  }
  
  console.log("\n🌐 Starting MCP server transport...");
  const modern = await import('./src/stdin-v2.mjs').catch(error => {
    if (process.env.CA_REQUIRE_MCP_V2 === 'true' || error?.code !== 'ERR_MODULE_NOT_FOUND' ||
        !error.message.includes("Cannot find package '@modelcontextprotocol/server'")) throw error;
    return null;
  });
  if (modern) {
    modern.servePostcog(postcogInfo, postcogCapabilities, handlers);
  } else {
    console.error('MCP SDK v2 is missing. Postcog is serving legacy stdio.');
    await server.connect(new StdioServerTransport());
  }
  let closing = false;
  const shutdown = async () => {
    if (closing) return;
    closing = true;
    await Promise.allSettled([
      downstream.close(),
      memoryManager?.close(),
      networkCard ? cleanupRegistry(networkCard.id) : Promise.resolve(),
    ]);
    process.exit(0);
  };
  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());
  process.stdin.once('end', () => void shutdown());
  void initializeConfiguredMcpServers();
  console.log("✅ Cognitive Postcog Network is running.");
  console.log("   Ready to orchestrate intelligent multi-agent workflows!\n");
}

runServer().catch((error) => {
  console.error("💥 Fatal error running Postcog Agent:", error);
  process.exit(1);
});

async function withRetries<T>(
  operation: () => Promise<T>,
  attempts: number,
  baseDelayMs = 500
): Promise<T> {
  const maxAttempts = Math.max(1, attempts);
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === maxAttempts) {
        throw error;
      }
      const backoff = baseDelayMs * 2 ** (attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, backoff));
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Operation failed after retries.');
}



# 🧠 Cognitive Postcog Network v2.0

**Production-Ready Multi-Agent MCP Orchestration Layer with Intelligent Routing**

The Cognitive Postcog Network is an advanced Model Context Protocol (MCP) server that creates an intelligent orchestration layer over multiple specialized MCP servers. It combines OpenRouter LLM integration, cognitive routing, dynamic prompts, resource delegation, and elicitation protocols to enable sophisticated multi-agent workflows.

---

## 🌟 Core Capabilities

### 1. **Multi-Agent Workflow Orchestration**
- **Sequential Coordination**: Execute tasks across servers in ordered dependency chains
- **Parallel Coordination**: Concurrent execution for independent subtasks
- **Selective Coordination**: Task-specific routing based on cognitive analysis
- **Cognitive Routing**: LLM-powered server selection based on capabilities and task requirements

### 2. **OpenRouter LLM Integration**
- Direct integration with 100+ language models via OpenRouter API
- Automatic model fallback chains (Claude → GPT-4 → Gemini)
- Streaming responses for real-time feedback
- Configurable temperature, max tokens, and system prompts

### 3. **Dynamic Prompt Templates**
- Pre-configured templates for common workflows (code review, research, debugging)
- Variable substitution with JSON schema validation
- Delegation strategy prompts for cognitive routing
- MCP `prompts/list` and `prompts/get` protocol support

### 4. **Resource Delegation & Subscriptions**
- Aggregate resources from multiple MCP servers
- Real-time change notifications via subscriptions
- Virtual roots for workspace organization
- MCP `resources/*` protocol support

### 5. **Elicitation Protocol**
- Structured user input collection with schema validation
- Integration with main Cognitive Architect permission system
- Progressive disclosure for complex data gathering

### 6. **Intelligent Tool Selection**
- Automatic tool discovery across all connected servers
- Cognitive matching of tasks to optimal tools
- Multi-server tool execution with result synthesis

---

## 📋 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│          Cognitive Postcog Network (MCP Server)             │
│                                                             │
│  ┌────────────────────────┐  ┌──────────────────────────┐  │
│  │  Cognitive Routing     │  │  OpenRouter LLM          │  │
│  │  • Task Analysis       │  │  • Claude 3.5 Sonnet     │  │
│  │  │  Server Selection    │  │  • GPT-4o                │  │
│  │  • Coordination Mode   │  │  • Gemini 2.0 Flash      │  │
│  └────────────────────────┘  └──────────────────────────┘  │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │          Protocol Handlers                          │   │
│  │  • sampling/createMessage (streaming)               │   │
│  │  • prompts/list & prompts/get                       │   │
│  │  • resources/* (list, read, subscribe)              │   │
│  │  • roots/list                                       │   │
│  │  • tools/call (delegation)                          │   │
│  │  • elicitation/create                               │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
┌───────────────┐  ┌────────────────┐  ┌──────────────────┐
│ Cognitive     │  │  Filesystem    │  │  GitHub MCP      │
│ Architect     │  │  MCP Server    │  │  Server          │
│ Main Server   │  │                │  │                  │
│ • Knowledge   │  │  • File Ops    │  │  • Repo Ops      │
│ • Precog      │  │  • Search      │  │  • Issues        │
│ • Reasoning   │  │                │  │  • PRs           │
└───────────────┘  └────────────────┘  └──────────────────┘
```

---

## 🚀 Quick Start

### Installation

```bash
cd postcog-agent
npm install
npm run build
```

### Configuration

Create `cognitive_mcp.json`:

```json
{
  "mcpServers": {
    "cognitive-architect": {
      "command": "node",
      "args": ["../dist/index.js"]
    },
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/workspace"]
    }
  },
  "openrouter": {
    "apiKey": "sk-or-v1-YOUR_KEY_HERE",
    "defaultModel": "anthropic/claude-3.5-sonnet",
    "fallbackModels": ["openai/gpt-4o", "google/gemini-2.0-flash-exp"],
    "enableStreaming": true
  },
  "multiAgent": {
    "enabled": true,
    "coordinationMode": "selective",
    "routingStrategy": "cognitive"
  }
}
```

Set environment variables:

```bash
# .env
OPENROUTER_API_KEY=your_openrouter_api_key_here
OPENROUTER_HTTP_REFERER=https://github.com/your-org/your-project
OPENROUTER_APP_TITLE=My Cognitive Network
```

### Run the Server

```bash
npm start
```

---

## 📖 Protocol Support

### Sampling Protocol (`sampling/createMessage`)

Request LLM completions with streaming support:

```typescript
{
  method: 'sampling/createMessage',
  params: {
    messages: [
      { role: 'user', content: { type: 'text', text: 'Analyze this code...' } }
    ],
    maxTokens: 2000,
    temperature: 0.7,
    systemPrompt: 'You are a code reviewer...'
  }
}
```

**Response:**
```typescript
{
  model: 'anthropic/claude-3.5-sonnet',
  role: 'assistant',
  content: { type: 'text', text: '...' },
  stopReason: 'endTurn'
}
```

**Streaming:** Enable in config with `enableStreaming: true` for Server-Sent Events.

---

### Prompts Protocol (`prompts/list`, `prompts/get`)

List available templates:

```typescript
{
  method: 'prompts/list',
  params: {}
}
```

**Response:**
```typescript
{
  prompts: [
    {
      name: 'code-review',
      description: 'Request AI code review across multiple files',
      arguments: [
        { name: 'files', description: 'Comma-separated file paths', required: true },
        { name: 'focus', description: 'Review focus area', required: false }
      ]
    },
    // ... more templates
  ]
}
```

Get rendered prompt:

```typescript
{
  method: 'prompts/get',
  params: {
    name: 'code-review',
    arguments: {
      files: 'src/index.ts,src/lib/utils.ts',
      focus: 'security'
    }
  }
}
```

**Response:**
```typescript
{
  messages: [
    {
      role: 'user',
      content: {
        type: 'text',
        text: 'Perform a security code review on these files: src/index.ts,src/lib/utils.ts...'
      }
    }
  ]
}
```

---

### Resources Protocol (`resources/list`, `resources/read`, `resources/subscribe`)

List aggregated resources from all servers:

```typescript
{
  method: 'resources/list',
  params: {}
}
```

**Response:**
```typescript
{
  resources: [
    {
      uri: 'filesystem:file:///workspace/README.md',
      name: 'README.md',
      mimeType: 'text/markdown'
    },
    {
      uri: 'cognitive-architect:knowledge://recent-insights',
      name: 'Recent Insights',
      mimeType: 'application/json'
    }
  ]
}
```

Read resource content:

```typescript
{
  method: 'resources/read',
  params: {
    uri: 'filesystem:file:///workspace/README.md'
  }
}
```

Subscribe to changes:

```typescript
{
  method: 'resources/subscribe',
  params: {
    uri: 'filesystem:file:///workspace/src/**'
  }
}
```

---

### Roots Protocol (`roots/list`)

```typescript
{
  method: 'roots/list',
  params: {}
}
```

**Response:**
```typescript
{
  roots: [
    { uri: 'mcp://cognitive-architect', name: 'MCP: cognitive-architect' },
    { uri: 'mcp://filesystem', name: 'MCP: filesystem' },
    { uri: 'file:///workspace', name: 'Project Workspace' }
  ]
}
```

---

### Tools Protocol (`tools/list`, `tools/call`)

Delegates tool calls to appropriate servers with automatic routing.

---

### Elicitation Protocol (`elicitation/create`)

Structured user input collection (forwarded to client):

```typescript
{
  method: 'elicitation/create',
  params: {
    message: 'Please provide deployment configuration',
    requestedSchema: {
      type: 'object',
      properties: {
        region: { type: 'string', title: 'AWS Region' },
        instanceType: { type: 'string', enum: ['t3.small', 't3.medium'] }
      },
      required: ['region']
    }
  }
}
```

---

## 🔧 Configuration Reference

### `mcpServers`

Define MCP servers to orchestrate:

```json
{
  "mcpServers": {
    "server-name": {
      "command": "executable",
      "args": ["arg1", "arg2"],
      "env": {
        "ENV_VAR": "value"
      }
    }
  }
}
```

### `openrouter`

OpenRouter LLM configuration:

```json
{
  "openrouter": {
    "apiKey": "your_openrouter_api_key_here",
    "baseUrl": "https://openrouter.ai/api/v1",
    "defaultModel": "anthropic/claude-3.5-sonnet",
    "fallbackModels": ["openai/gpt-4o"],
    "httpReferer": "https://your-app.com",
    "appTitle": "Your App Name",
    "enableStreaming": true
  }
}
```

### `prompts`

Dynamic prompt templates:

```json
{
  "prompts": {
    "systemInstructions": "Global system prompt for all LLM calls",
    "delegationStrategy": "cognitive",
    "templates": {
      "template-name": {
        "description": "Template description",
        "arguments": [
          { "name": "arg1", "description": "Argument 1", "required": true }
        ],
        "template": "Prompt text with {arg1} variables"
      }
    }
  }
}
```

### `multiAgent`

Orchestration behavior:

```json
{
  "multiAgent": {
    "enabled": true,
    "coordinationMode": "selective",
    "routingStrategy": "cognitive"
  }
}
```

**Options:**
- `coordinationMode`: `"sequential"` | `"parallel"` | `"selective"`
- `routingStrategy`: `"cognitive"` | `"capability-based"` | `"round-robin"`

### `resources`

Resource delegation:

```json
{
  "resources": {
    "virtualRoots": [
      {
        "uri": "file:///workspace",
        "name": "Project Workspace",
        "description": "Main development workspace"
      }
    ],
    "subscriptions": true
  }
}
```

---

## 💡 Usage Examples

### Example 1: Cognitive Code Review

```typescript
// 1. Request delegation strategy
const strategyPrompt = await postcog.request({
  method: 'prompts/get',
  params: {
    name: 'delegation-strategy',
    arguments: { task: 'code review of authentication module' }
  }
});

// 2. Execute sampling with cognitive routing
const analysis = await postcog.request({
  method: 'sampling/createMessage',
  params: {
    messages: strategyPrompt.messages,
    maxTokens: 1000
  }
});

// 3. Call tools on selected servers
const results = await postcog.request({
  method: 'tools/call',
  params: {
    name: 'filesystem:read_file',
    arguments: { path: '/src/auth.ts' }
  }
});
```

### Example 2: Multi-Source Research Synthesis

```typescript
// Get research prompt template
const prompt = await postcog.request({
  method: 'prompts/get',
  params: {
    name: 'research-synthesis',
    arguments: {
      topic: 'TypeScript async error handling patterns',
      sources: '5',
      depth: 'comprehensive'
    }
  }
});

// Execute with streaming
const research = await postcog.request({
  method: 'sampling/createMessage',
  params: {
    messages: prompt.messages,
    maxTokens: 4000,
    temperature: 0.5
  }
});
```

### Example 3: Resource Subscription Workflow

```typescript
// Subscribe to workspace changes
await postcog.request({
  method: 'resources/subscribe',
  params: { uri: 'filesystem:file:///workspace/src/**' }
});

// List all available resources
const resources = await postcog.request({
  method: 'resources/list',
  params: {}
});

// Read specific resource
const content = await postcog.request({
  method: 'resources/read',
  params: { uri: resources.resources[0].uri }
});
```

---

## 🏗️ Integration with Google ADK Patterns

The Cognitive Postcog Network follows **Google Agent Development Kit (ADK)** best practices for MCP tool integration:

### Pattern 1: ADK Agent as MCP Client

```python
from google.adk.agents import LlmAgent
from google.adk.tools.mcp_tool.mcp_toolset import MCPToolset
from google.adk.tools.mcp_tool.mcp_session_manager import StdioConnectionParams
from mcp import StdioServerParameters

agent = LlmAgent(
    model='gemini-2.0-flash',
    name='cognitive_agent',
    instruction='Intelligent multi-agent orchestrator using Cognitive Postcog Network',
    tools=[
        MCPToolset(
            connection_params=StdioConnectionParams(
                server_params=StdioServerParameters(
                    command='node',
                    args=['postcog-agent/dist/postcog-agent.js']
                )
            )
        )
    ]
)
```

### Pattern 2: Postcog Network as MCP Proxy

The Cognitive Postcog Network acts as an intelligent **MCP proxy layer** that:
1. Receives requests from ADK agents
2. Performs cognitive routing to select optimal downstream MCP servers
3. Orchestrates multi-server workflows (sequential/parallel/selective)
4. Synthesizes results using OpenRouter LLM
5. Returns unified responses to ADK agent

**Deployment Options:**
- **Stdio**: Local process communication (development)
- **Streamable HTTP**: Remote server with SSE (production)
- **GKE Sidecar**: Kubernetes co-located containers (enterprise)

---

## 🔐 Security Considerations

1. **API Key Management**: Store OpenRouter keys in environment variables, never in config files
2. **Server Isolation**: Each MCP server runs in isolated process
3. **Resource Access Control**: Virtual roots define allowed filesystem boundaries
4. **Elicitation Validation**: Schema validation on all user input
5. **Audit Logging**: All delegations, routing decisions, and LLM calls are logged

---

## 📊 Monitoring & Observability

The network logs all key operations:

```
✅ OpenRouter integration enabled
   Default model: anthropic/claude-3.5-sonnet
   Fallback models: openai/gpt-4o, google/gemini-2.0-flash-exp
   Streaming: enabled

✅ Multi-agent orchestration enabled
   Coordination mode: selective
   Routing strategy: cognitive
   Configured servers: 3

Postcog: Cognitive routing selected: cognitive-architect, filesystem
Postcog: Reasoning: Code review requires knowledge base context and file access
```

**Future Enhancements:**
- Prometheus metrics export
- OpenTelemetry tracing
- Real-time topology visualization
- Performance analytics dashboard

---

## 🧪 Testing

```bash
# Run integration tests (requires OpenRouter API key)
npm test

# Test specific protocol
npm run test:sampling
npm run test:prompts
npm run test:resources
```

---

## 📚 References

- [Model Context Protocol Specification](https://modelcontextprotocol.io/)
- [Google ADK MCP Tools Guide](https://google.github.io/adk-docs/tools/mcp-tools/)
- [OpenRouter API Documentation](https://openrouter.ai/docs)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)

---

## 🤝 Contributing

The Cognitive Postcog Network is part of the Cognitive Architect project. Contributions welcome!

**Areas for Enhancement:**
- Additional routing strategies (load-based, cost-optimized)
- Workflow DSL for complex orchestration
- Built-in observability dashboard
- More prompt templates for common tasks
- Extended resource subscription patterns

---

## 📄 License

MIT License - See main Cognitive Architect repository

---

**Built with ❤️ using Model Context Protocol, OpenRouter, and Google ADK patterns**

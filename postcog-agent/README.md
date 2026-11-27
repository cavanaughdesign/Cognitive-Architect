# Enhanced Postcog Agent MCP Server

**Version 2.0** - Intelligent MCP proxy with OpenRouter LLM integration, sampling, roots, and multi-agent orchestration.

## 🚀 Features

### Core Capabilities
- **MCP Tool Delegation**: Proxy tool calls to configured downstream MCP servers
- **OpenRouter LLM Integration**: Powered by OpenRouter with automatic model fallback
- **Sampling Protocol**: Full `sampling/createMessage` support for LLM completions
- **Roots Protocol**: Workspace context via `roots/list` endpoint
- **Elicitation Support**: Structured user input collection (ready for future integration)
- **Dynamic Prompts**: Configurable system instructions and delegation strategies
- **Multi-Agent Orchestration**: Coordinate multiple MCP servers (sequential/parallel/selective)

### OpenRouter Integration
- **Model Fallback**: Automatic failover across multiple LLM providers
- **Cost Optimization**: Route to least expensive available model
- **Provider Diversity**: Support for OpenAI, Anthropic, Google, and 50+ other models
- **HTTP Attribution**: App leaderboard tracking on openrouter.ai

---

## 📦 Installation

### Prerequisites
- Node.js 22.13 or newer
- An OpenRouter API key for chat, sampling, and model-based routing
- Parent Cognitive Architect MCP server or other MCP servers to delegate to

### Setup

1. **Install dependencies**:
   ```bash
   cd postcog-agent
   npm install
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env
   # Uncomment and replace OPENROUTER_API_KEY if you use OpenRouter features
   ```

3. **Configure MCP servers**:
   ```bash
   cp cognitive_mcp.example.json cognitive_mcp.json
   # Edit cognitive_mcp.json to add your MCP server configurations
   ```

4. **Build**:
   ```bash
   npm run build
   ```

5. **Run**:
   ```bash
   npm start
   ```

---

## ⚙️ Configuration

### Environment Variables (`.env`)

Postcog reads credentials from its launch environment first, then from its local `.env`. `OPENROUTER_API_KEY` authenticates chat, sampling, and model-based routing. Delegation to configured MCP servers can run without it. If you enable the GitHub server in the full example, set `GITHUB_TOKEN` to the token for that server. Keep both values in your local environment. [Full Postcog configuration example](cognitive_mcp.full-example.json) · [Cognitive Architect credentials](../README.md#credentials)

```env
# Required for OpenRouter chat and sampling
OPENROUTER_API_KEY=your_openrouter_api_key_here

# Optional: OpenRouter Settings
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_DEFAULT_MODEL=anthropic/claude-3.5-sonnet
OPENROUTER_FALLBACK_MODELS=openai/gpt-4o,google/gemini-2.0-flash-exp

# Optional: App Attribution
OPENROUTER_HTTP_REFERER=https://github.com/your-org/your-project
OPENROUTER_APP_TITLE=Your App Name

# Optional: Multi-Agent Settings
MULTIAGENT_ENABLED=false
MULTIAGENT_COORDINATION_MODE=sequential
```

### MCP Server Configuration (`cognitive_mcp.json`)

Keep `cognitive_mcp.json` local. The example's `${OPENROUTER_API_KEY}` reference reads the key from the Postcog process environment, which can get it from the local `.env` file. [Postcog environment example](.env.example)

```json
{
  "mcpServers": {
    "cognitive-architect": {
      "command": "node",
      "args": ["dist/index.js"],
      "cwd": "../",
      "env": {}
    },
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/workspace"]
    }
  },
  
  "openrouter": {
    "apiKey": "${OPENROUTER_API_KEY}",
    "defaultModel": "anthropic/claude-3.5-sonnet",
    "fallbackModels": [
      "openai/gpt-4o",
      "google/gemini-2.0-flash-exp"
    ]
  },

  "prompts": {
    "systemInstructions": "You are Postcog, an intelligent MCP agent proxy...",
    "delegationStrategy": "selective"
  },

  "multiAgent": {
    "enabled": false,
    "coordinationMode": "sequential"
  }
}
```

---

## 🔧 Usage

### As MCP Client Tool Proxy

```typescript
// Client connects to Postcog Agent
const client = new Client({ name: 'my-client', version: '1.0' });
await client.connect(transport);

// List tools from all configured MCP servers
const { tools } = await client.listTools();
// Returns: [{ name: 'cognitive-architect:tool_name', ... }, ...]

// Call a delegated tool
const result = await client.callTool('cognitive-architect:query_knowledge', {
  query: 'semantic search example'
});
```

### Sampling (LLM Completions)

```typescript
// Request LLM completion via OpenRouter
const response = await client.request(
  {
    method: 'sampling/createMessage',
    params: {
      messages: [
        { role: 'user', content: { type: 'text', text: 'Explain MCP protocol' } }
      ],
      maxTokens: 500,
      temperature: 0.7
    }
  },
  CreateMessageResultSchema
);

console.log(response.content.text);
// OpenRouter automatically routes to configured model with fallbacks
```

### Roots (Workspace Context)

```typescript
// Get workspace roots
const { roots } = await client.request(
  { method: 'roots/list' },
  ListRootsResultSchema
);

console.log(roots);
// [{ uri: 'mcp://cognitive-architect', name: 'cognitive-architect' }, ...]
```

---

## 🎯 OpenRouter Models

### Recommended Primary Models
- **`anthropic/claude-3.5-sonnet`** - Best reasoning, code generation
- **`openai/gpt-4o`** - Strong general-purpose, vision
- **`google/gemini-2.0-flash-exp`** - Fast, cost-effective

### Recommended Fallback Chain
```json
{
  "defaultModel": "anthropic/claude-3.5-sonnet",
  "fallbackModels": [
    "openai/gpt-4o",
    "google/gemini-2.0-flash-exp",
    "anthropic/claude-3-haiku"
  ]
}
```

### Cost Optimization
OpenRouter's `route: 'fallback'` automatically selects the cheapest available model from your list. Costs are tracked per request via `/api/v1/generation` endpoint.

---

## 🔄 Multi-Agent Orchestration

### Coordination Modes

1. **Sequential** (default): Execute tool calls one after another
   ```json
   { "coordinationMode": "sequential" }
   ```

2. **Parallel**: Concurrent execution for independent tools
   ```json
   { "coordinationMode": "parallel" }
   ```

3. **Selective**: Context-aware routing based on tool capabilities
   ```json
   { "coordinationMode": "selective" }
   ```

### Example Workflow
```typescript
// With multiAgent.enabled = true and coordinationMode = "sequential"
await client.callTool('cognitive-architect:analyze_file', { path: 'src/index.ts' });
// → Delegates to cognitive-architect server
// → Returns analysis result
// → Proceeds to next queued operation
```

---

## 🛡️ Error Handling

### OpenRouter Failures
If OpenRouter API fails, the agent:
1. Logs error details to console
2. Throws descriptive error with HTTP status
3. Client receives error in tool call response

### MCP Session Failures
If downstream MCP server is unreachable:
1. Returns `null` from `getMcpSession()`
2. Tool call fails with "Could not establish session" error
3. Other servers remain operational

### Missing API Key
If `OPENROUTER_API_KEY` not configured:
- Server starts with warning
- Tool delegation works normally
- Sampling requests fail with configuration error

---

## 📊 Monitoring & Debugging

### Logging
```bash
# View server startup and configuration
npm start

# Output:
🚀 Enhanced Postcog Agent MCP Server v2.0 starting...
📦 Features: OpenRouter LLM, Sampling, Roots, Multi-Agent Delegation
Postcog: Loaded configuration from cognitive_mcp.json
✅ OpenRouter integration enabled
   Default model: anthropic/claude-3.5-sonnet
   Fallback models: openai/gpt-4o, google/gemini-2.0-flash-exp
✅ Postcog Agent MCP Server is running.
```

### Request Tracing
```
Postcog: Received sampling/createMessage request
Postcog: Delegating call to server 'cognitive-architect', tool 'query_knowledge'
Postcog: Raw result from cognitive-architect:query_knowledge: { ... }
Postcog: Delegation successful for cognitive-architect:query_knowledge
```

---

## 🧪 Testing

### Manual Testing
```bash
# Test tool listing
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | npm start

# Test sampling
echo '{"jsonrpc":"2.0","id":2,"method":"sampling/createMessage","params":{"messages":[{"role":"user","content":{"type":"text","text":"Hello"}}],"maxTokens":50}}' | npm start
```

### Integration Testing
See `../test/postcog-integration.test.ts` for comprehensive test suite.

---

## 🔗 Integration with Cognitive Architect

### Default Setup
The example configuration delegates to the parent Cognitive Architect server:

```json
{
  "mcpServers": {
    "cognitive-architect": {
      "command": "node",
      "args": ["dist/index.js"],
      "cwd": "../"
    }
  }
}
```

### Tool Namespacing
All delegated tools are prefixed with server name:
- `cognitive-architect:cognitive_architect` → Main cognitive orchestration
- `cognitive-architect:query_knowledge` → Knowledge base search
- `cognitive-architect:start_thinking` → Multi-step reasoning

---

## 📚 API Reference

### Server Capabilities
```typescript
{
  capabilities: {
    tools: {},       // Tool delegation
    resources: {},   // (Reserved for future use)
    sampling: {},    // LLM completions via OpenRouter
    roots: {}        // Workspace context
  }
}
```

### Configuration Schema
See `cognitive_mcp.example.json` for full JSON schema and inline documentation.

---

## 🤝 Contributing

Contributions welcome! Areas for enhancement:
- [ ] Elicitation handler implementation
- [ ] Resource delegation (files, databases)
- [ ] Prompt template expansion
- [ ] Multi-agent workflow DSL
- [ ] Streaming support for sampling
- [ ] Token usage tracking and budgets

---

## 📄 License

MIT License - see parent project LICENSE file.

---

## 🆘 Troubleshooting

### "OpenRouter API error (401)"
→ Check `OPENROUTER_API_KEY` in `.env` is valid

### "Could not establish session with target server"
→ Verify MCP server command/path in `cognitive_mcp.json`
→ Check server is built (`npm run build` in parent directory)

### "Server does not support sampling"
→ Ensure client advertises `sampling: {}` capability during initialization

### "No completion choices returned from OpenRouter"
→ Check model name is valid (see [openrouter.ai/models](https://openrouter.ai/models))
→ Verify fallback models exist and are accessible

---

## 🔮 Roadmap

- **v2.1**: Streaming sampling responses
- **v2.2**: Elicitation UI integration
- **v2.3**: Advanced multi-agent workflows with conditions
- **v2.4**: Prompt template library and dynamic injection
- **v3.0**: Resource federation and unified file access

---

For more information, see:
- [OpenRouter Documentation](https://openrouter.ai/docs)
- [MCP Protocol Specification](https://modelcontextprotocol.io)
- [Cognitive Architect Main README](../README.md)

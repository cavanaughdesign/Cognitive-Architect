# Postcog Agent v2.0 - Quick Start Guide

## 🚀 60-Second Setup

```bash
# 1. Get OpenRouter API Key
# Visit: https://openrouter.ai/keys

# 2. Configure
cd postcog-agent
cp .env.example .env
# Edit .env and set OPENROUTER_API_KEY=your-key-here

# 3. Build & Run
npm install
npm run build
npm start
```

---

## 💡 Key Capabilities

| Feature | Endpoint | Status |
|---------|----------|--------|
| **Tool Delegation** | `tools/call` | ✅ Working |
| **LLM Sampling** | `sampling/createMessage` | ✅ Working |
| **Workspace Roots** | `roots/list` | ✅ Working |
| **Elicitation** | `elicitation/create` | 🚧 Planned |
| **Multi-Agent** | Config-driven | 🚧 Planned |

---

## 📝 Common Usage Patterns

### Call Delegated Tool

```typescript
const result = await client.callTool(
  'cognitive-architect:query_knowledge',
  { query: 'semantic search example' }
);
```

### Request LLM Completion

```typescript
const response = await client.request({
  method: 'sampling/createMessage',
  params: {
    messages: [
      { role: 'user', content: { type: 'text', text: 'Explain MCP' } }
    ],
    maxTokens: 500
  }
}, CreateMessageResultSchema);

console.log(response.content.text);
// OpenRouter routes to best available model
```

### List Workspace Roots

```typescript
const { roots } = await client.request(
  { method: 'roots/list' },
  ListRootsResultSchema
);
// [{ uri: 'mcp://cognitive-architect', name: 'cognitive-architect' }]
```

---

## ⚙️ Configuration Hierarchy

```
1. cognitive_mcp.json (if exists)
   ↓
2. Environment variables (.env)
   ↓
3. Hardcoded defaults
```

**Priority**: Config file > Env vars > Defaults

---

## 🎯 Recommended Models

| Use Case | Primary Model | Fallback |
|----------|---------------|----------|
| **Reasoning** | `anthropic/claude-3.5-sonnet` | `openai/gpt-4o` |
| **Speed** | `google/gemini-2.0-flash-exp` | `anthropic/claude-3-haiku` |
| **Cost** | `anthropic/claude-3-haiku` | `google/gemini-2.0-flash-exp` |

---

## 🐛 Troubleshooting

```bash
# Problem: "OpenRouter API error (401)"
→ Check OPENROUTER_API_KEY in .env

# Problem: "Could not establish session"
→ Verify mcpServers config in cognitive_mcp.json
→ Run `npm run build` in parent directory

# Problem: "Server does not support sampling"
→ Client must advertise `sampling: {}` capability

# Problem: Build fails
→ Delete node_modules and dist
→ npm install && npm run build
```

---

## 📊 Feature Comparison

| Feature | v1.0 | v2.0 |
|---------|------|------|
| Tool Delegation | ✅ | ✅ |
| MCP Sessions | ✅ | ✅ |
| OpenRouter LLM | ❌ | ✅ |
| Sampling Protocol | ❌ | ✅ |
| Roots Protocol | ❌ | ✅ |
| Config File | ❌ | ✅ |
| Multi-Agent | ❌ | 🚧 |
| Elicitation | ❌ | 🚧 |

---

## 🔗 Useful Links

- **OpenRouter Dashboard**: https://openrouter.ai/settings/keys
- **Model Catalog**: https://openrouter.ai/models
- **MCP Spec**: https://modelcontextprotocol.io
- **TypeScript SDK**: https://github.com/modelcontextprotocol/typescript-sdk

---

## 📦 Environment Variables

```env
# Required
OPENROUTER_API_KEY=your_openrouter_api_key_here

# Optional (with defaults)
OPENROUTER_DEFAULT_MODEL=anthropic/claude-3.5-sonnet
OPENROUTER_FALLBACK_MODELS=openai/gpt-4o,google/gemini-2.0-flash-exp
OPENROUTER_HTTP_REFERER=https://github.com/cognitive-architect
OPENROUTER_APP_TITLE=Cognitive Architect Postcog
```

---

## 🧪 Quick Test

```bash
# Test tool listing
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | npm start

# Test sampling (requires API key)
echo '{
  "jsonrpc":"2.0",
  "id":2,
  "method":"sampling/createMessage",
  "params":{
    "messages":[{"role":"user","content":{"type":"text","text":"Hi"}}],
    "maxTokens":50
  }
}' | npm start
```

---

## 📚 Next Steps

1. ✅ Set up API key
2. ✅ Test tool delegation
3. ✅ Test LLM sampling
4. 📖 Read full README.md
5. 🔧 Customize prompts in config
6. 🚀 Integrate with your MCP client

---

For detailed documentation, see: [README.md](./README.md)

# 🔌 Postcog Agent IDE & MCP Client Setup Guide

**Complete guide for connecting Postcog Agent to VS Code, Claude Desktop, Cline, Cursor, Windsurf, and other MCP clients**

---

## 📋 Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Quick Reference](#quick-reference)
- [VS Code Setup](#vs-code-setup)
- [Claude Desktop Setup](#claude-desktop-setup)
- [Cline Extension Setup](#cline-extension-setup)
- [Cursor IDE Setup](#cursor-ide-setup)
- [Windsurf IDE Setup](#windsurf-ide-setup)
- [Continue.dev Setup](#continuedev-setup)
- [Generic MCP Client Setup](#generic-mcp-client-setup)
- [Troubleshooting](#troubleshooting)
- [Advanced Configuration](#advanced-configuration)

---

## Overview

The **Postcog Agent** is an MCP server that acts as an intelligent orchestration layer, providing:
- Tool delegation to multiple downstream MCP servers
- OpenRouter LLM integration for AI completions
- Multi-agent workflow coordination
- Dynamic prompt templates and resource federation

This guide shows you how to connect Postcog to various IDEs and MCP clients.

---

## Prerequisites

### Required
- ✅ Node.js 18+ installed
- ✅ Postcog Agent built (`cd postcog-agent && npm install && npm run build`)
- ✅ OpenRouter API key ([get one free](https://openrouter.ai/keys))

### Optional
- 🔧 Parent Cognitive Architect server (for enhanced features)
- 🔧 Other MCP servers (filesystem, GitHub, database, etc.)
- 🔧 Gemini API key (for Precog intelligence features)

---

## Quick Reference

### Connection Parameters

| IDE/Client | Config File | Server Type | Command |
|------------|-------------|-------------|---------|
| **VS Code (MCP Extension)** | `.vscode/settings.json` | `stdio` | `node` |
| **Claude Desktop** | `claude_desktop_config.json` | `stdio` | `node` |
| **Cline** | Cline Settings UI | `stdio` | `node` |
| **Cursor** | `.cursor/mcp.json` | `stdio` | `node` |
| **Windsurf** | `windsurf.config.json` | `stdio` | `node` |
| **Continue.dev** | `config.json` | `stdio` | `node` |

### Standard Postcog Startup Command

```bash
node /absolute/path/to/cognitive-architect/postcog-agent/dist/postcog-agent.js
```

---

## VS Code Setup

### Method 1: MCP Extension (Recommended)

1. **Install MCP Extension**
   - Open VS Code
   - Install "Model Context Protocol" extension from marketplace
   - Reload VS Code

2. **Configure MCP Server**
   
   Create or edit `.vscode/settings.json` in your workspace:

   ```json
   {
     "mcp.servers": {
       "postcog-agent": {
         "type": "stdio",
         "command": "node",
         "args": [
           "C:/Users/Admin/Documents/GitHub/cognitive-architect/postcog-agent/dist/postcog-agent.js"
         ],
         "env": {
           "OPENROUTER_API_KEY": "sk-or-v1-YOUR_KEY_HERE"
         }
       }
     }
   }
   ```

3. **Restart VS Code** and check MCP status in the status bar

### Method 2: GitHub Copilot Chat Integration

```json
{
  "github.copilot.chat.mcpServers": {
    "postcog": {
      "command": "node",
      "args": [
        "C:/Users/Admin/Documents/GitHub/cognitive-architect/postcog-agent/dist/postcog-agent.js"
      ],
      "env": {
        "OPENROUTER_API_KEY": "sk-or-v1-YOUR_KEY_HERE"
      }
    }
  }
}
```

### Verification

Open VS Code Terminal and check MCP panel:
- Should show "postcog-agent" as connected
- Tools should be listed under "Available Tools"

---

## Claude Desktop Setup

### macOS Configuration

**Location**: `~/Library/Application Support/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "postcog-agent": {
      "command": "node",
      "args": [
        "/Users/yourusername/cognitive-architect/postcog-agent/dist/postcog-agent.js"
      ],
      "env": {
        "OPENROUTER_API_KEY": "sk-or-v1-YOUR_KEY_HERE"
      }
    }
  }
}
```

### Windows Configuration

**Location**: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "postcog-agent": {
      "command": "node",
      "args": [
        "C:\\Users\\Admin\\Documents\\GitHub\\cognitive-architect\\postcog-agent\\dist\\postcog-agent.js"
      ],
      "env": {
        "OPENROUTER_API_KEY": "sk-or-v1-YOUR_KEY_HERE"
      }
    }
  }
}
```

### Linux Configuration

**Location**: `~/.config/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "postcog-agent": {
      "command": "node",
      "args": [
        "/home/yourusername/cognitive-architect/postcog-agent/dist/postcog-agent.js"
      ],
      "env": {
        "OPENROUTER_API_KEY": "sk-or-v1-YOUR_KEY_HERE"
      }
    }
  }
}
```

### Verification

1. Restart Claude Desktop
2. Open a conversation
3. Look for 🔌 icon indicating MCP servers are connected
4. Type `/tools` to see available Postcog tools

---

## Cline Extension Setup

### Installation

1. Install Cline extension in VS Code
2. Open Cline sidebar (`Ctrl+Shift+P` → "Cline: Focus on Cline View")

### Configuration

1. Click ⚙️ Settings icon in Cline sidebar
2. Navigate to "MCP Servers" section
3. Click "+ Add Server"
4. Enter configuration:

   ```json
   {
     "name": "postcog-agent",
     "command": "node",
     "args": [
       "C:/Users/Admin/Documents/GitHub/cognitive-architect/postcog-agent/dist/postcog-agent.js"
     ],
     "env": {
       "OPENROUTER_API_KEY": "sk-or-v1-YOUR_KEY_HERE"
     }
   }
   ```

5. Click "Save" and reload Cline

### Alternative: Settings JSON

Edit `.vscode/settings.json`:

```json
{
  "cline.mcpServers": {
    "postcog-agent": {
      "command": "node",
      "args": [
        "C:/Users/Admin/Documents/GitHub/cognitive-architect/postcog-agent/dist/postcog-agent.js"
      ],
      "env": {
        "OPENROUTER_API_KEY": "sk-or-v1-YOUR_KEY_HERE"
      }
    }
  }
}
```

### Verification

- Check Cline's tool list (should show Postcog tools)
- Try using a tool: "Use the network_manager tool to list peers"

---

## Cursor IDE Setup

### Configuration File

**Location**: `.cursor/mcp.json` in your project root

```json
{
  "servers": {
    "postcog-agent": {
      "type": "stdio",
      "command": "node",
      "args": [
        "C:/Users/Admin/Documents/GitHub/cognitive-architect/postcog-agent/dist/postcog-agent.js"
      ],
      "env": {
        "OPENROUTER_API_KEY": "sk-or-v1-YOUR_KEY_HERE"
      }
    }
  }
}
```

### Global Configuration (Alternative)

**macOS/Linux**: `~/.cursor/mcp.json`  
**Windows**: `%USERPROFILE%\.cursor\mcp.json`

Same JSON format as above.

### Verification

1. Restart Cursor
2. Open Cursor Chat (Cmd/Ctrl + L)
3. Check available tools in settings
4. Try: "Show me the network topology using Postcog"

---

## Windsurf IDE Setup

### Configuration File

**Location**: `windsurf.config.json` in project root

```json
{
  "mcpServers": {
    "postcog-agent": {
      "type": "stdio",
      "command": "node",
      "args": [
        "C:/Users/Admin/Documents/GitHub/cognitive-architect/postcog-agent/dist/postcog-agent.js"
      ],
      "env": {
        "OPENROUTER_API_KEY": "sk-or-v1-YOUR_KEY_HERE"
      }
    }
  }
}
```

### Verification

1. Reload Windsurf workspace
2. Check MCP status in Windsurf sidebar
3. Postcog tools should appear in tool palette

---

## Continue.dev Setup

### Configuration File

**Location**: `~/.continue/config.json` (macOS/Linux) or `%USERPROFILE%\.continue\config.json` (Windows)

```json
{
  "mcpServers": [
    {
      "name": "postcog-agent",
      "command": "node",
      "args": [
        "/absolute/path/to/cognitive-architect/postcog-agent/dist/postcog-agent.js"
      ],
      "env": {
        "OPENROUTER_API_KEY": "sk-or-v1-YOUR_KEY_HERE"
      }
    }
  ]
}
```

### VS Code Extension Integration

If using Continue.dev as VS Code extension, add to `.vscode/settings.json`:

```json
{
  "continue.mcpServers": [
    {
      "name": "postcog-agent",
      "command": "node",
      "args": [
        "C:/Users/Admin/Documents/GitHub/cognitive-architect/postcog-agent/dist/postcog-agent.js"
      ],
      "env": {
        "OPENROUTER_API_KEY": "sk-or-v1-YOUR_KEY_HERE"
      }
    }
  ]
}
```

---

## Generic MCP Client Setup

### Standard MCP SDK Connection

For any MCP client using the official SDK:

```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const transport = new StdioClientTransport({
  command: 'node',
  args: [
    '/absolute/path/to/cognitive-architect/postcog-agent/dist/postcog-agent.js'
  ],
  env: {
    OPENROUTER_API_KEY: 'sk-or-v1-YOUR_KEY_HERE'
  }
});

const client = new Client(
  { name: 'my-client', version: '1.0.0' },
  { capabilities: { tools: {}, sampling: {}, roots: {} } }
);

await client.connect(transport);

// List available tools
const { tools } = await client.listTools();
console.log('Available tools:', tools.map(t => t.name));

// Call a tool
const result = await client.callTool({
  name: 'network_manager',
  arguments: { action: 'list_peers' }
});
```

---

## Troubleshooting

### Issue: "Server not connecting"

**Solution**:
1. Verify Node.js is installed: `node --version` (should be 18+)
2. Check absolute path to `postcog-agent.js` is correct
3. Ensure Postcog is built: `cd postcog-agent && npm run build`
4. Check IDE/client logs for error messages

### Issue: "OpenRouter API error (401)"

**Solution**:
1. Verify `OPENROUTER_API_KEY` is set in `env` section
2. Get a valid key from [openrouter.ai/keys](https://openrouter.ai/keys)
3. Check key format: should start with `sk-or-v1-`

### Issue: "No tools available"

**Solution**:
1. Check `cognitive_mcp.json` configuration in `postcog-agent/` directory
2. Verify downstream MCP servers are configured correctly
3. Test Postcog standalone: `npm start` in `postcog-agent/` folder
4. Look for tool delegation errors in console output

### Issue: "Permission denied" (macOS/Linux)

**Solution**:
```bash
chmod +x /path/to/cognitive-architect/postcog-agent/dist/postcog-agent.js
```

### Issue: "Module not found" errors

**Solution**:
```bash
cd postcog-agent
npm install
npm run build
```

### Debugging Tips

1. **Test Postcog manually**:
   ```bash
   cd postcog-agent
   npm start
   ```
   Should output: "✅ Postcog Agent MCP Server is running."

2. **Check server logs**:
   Most clients log MCP server output to console/debug panel

3. **Verify tool listing**:
   ```bash
   echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | npm start
   ```

---

## Advanced Configuration

### Multiple Postcog Instances

You can run multiple Postcog agents with different configurations:

**VS Code Example**:
```json
{
  "mcp.servers": {
    "postcog-dev": {
      "command": "node",
      "args": ["path/to/postcog-agent/dist/postcog-agent.js"],
      "env": {
        "OPENROUTER_API_KEY": "your_openrouter_api_key_here",
        "POSTCOG_CONFIG": "cognitive_mcp.dev.json"
      }
    },
    "postcog-prod": {
      "command": "node",
      "args": ["path/to/postcog-agent/dist/postcog-agent.js"],
      "env": {
        "OPENROUTER_API_KEY": "your_openrouter_api_key_here",
        "POSTCOG_CONFIG": "cognitive_mcp.prod.json"
      }
    }
  }
}
```

### Custom Environment Variables

```json
{
  "env": {
    "OPENROUTER_API_KEY": "your_openrouter_api_key_here",
    "OPENROUTER_DEFAULT_MODEL": "anthropic/claude-3.5-sonnet",
    "OPENROUTER_FALLBACK_MODELS": "openai/gpt-4o,google/gemini-2.0-flash-exp",
    "MULTIAGENT_ENABLED": "true",
    "MULTIAGENT_COORDINATION_MODE": "selective",
    "GEMINI_API_KEY": "your-gemini-key-here"
  }
}
```

### Working Directory Override

```json
{
  "command": "node",
  "args": ["dist/postcog-agent.js"],
  "cwd": "/absolute/path/to/cognitive-architect/postcog-agent",
  "env": { "OPENROUTER_API_KEY": "..." }
}
```

### Network Hub Features

Enable Postcog network discovery and orchestration:

```json
{
  "env": {
    "OPENROUTER_API_KEY": "your_openrouter_api_key_here",
    "ENABLE_NETWORK_HUB": "true",
    "NETWORK_DISCOVERY_PORT": "5353",
    "NETWORK_HEARTBEAT_INTERVAL": "30000"
  }
}
```

---

## Environment-Specific Configs

### Development Environment

```json
{
  "mcpServers": {
    "postcog-dev": {
      "command": "node",
      "args": ["path/to/postcog-agent/dist/postcog-agent.js"],
      "env": {
        "NODE_ENV": "development",
        "OPENROUTER_API_KEY": "your_openrouter_api_key_here",
        "OPENROUTER_DEFAULT_MODEL": "google/gemini-2.0-flash-exp",
        "LOG_LEVEL": "debug"
      }
    }
  }
}
```

### Production Environment

```json
{
  "mcpServers": {
    "postcog-prod": {
      "command": "node",
      "args": ["path/to/postcog-agent/dist/postcog-agent.js"],
      "env": {
        "NODE_ENV": "production",
        "OPENROUTER_API_KEY": "your_openrouter_api_key_here",
        "OPENROUTER_DEFAULT_MODEL": "anthropic/claude-3.5-sonnet",
        "ENABLE_NETWORK_HUB": "true"
      }
    }
  }
}
```

---

## Platform-Specific Notes

### Windows Path Formats

- Use double backslashes: `C:\\Users\\Admin\\...`
- Or forward slashes: `C:/Users/Admin/...`
- Avoid single backslashes (escape character)

### macOS/Linux Permissions

```bash
# Make script executable
chmod +x /path/to/postcog-agent/dist/postcog-agent.js

# Check file permissions
ls -la /path/to/postcog-agent/dist/postcog-agent.js
```

### Node.js Path Issues

If `node` command not found, use absolute path:

**macOS/Linux**:
```json
{
  "command": "/usr/local/bin/node",
  "args": ["..."]
}
```

**Windows**:
```json
{
  "command": "C:\\Program Files\\nodejs\\node.exe",
  "args": ["..."]
}
```

Find Node.js path:
- Windows: `where node`
- macOS/Linux: `which node`

---

## Next Steps

1. ✅ Choose your IDE/client from the list above
2. ✅ Copy the appropriate configuration
3. ✅ Update paths and API keys
4. ✅ Restart your IDE/client
5. ✅ Verify connection and test tools
6. 📚 Read [Postcog Agent README](./README.md) for advanced features
7. 🌐 Explore [Network Hub Guide](../docs/POSTCOG_NETWORK_HUB.md) for multi-agent orchestration

---

## Support & Resources

- **Issues**: [GitHub Issues](https://github.com/cavanaughdesign/Cognitive-Architect/issues)
- **Discussions**: [GitHub Discussions](https://github.com/cavanaughdesign/Cognitive-Architect/discussions)
- **OpenRouter Docs**: [openrouter.ai/docs](https://openrouter.ai/docs)
- **MCP Specification**: [modelcontextprotocol.io](https://modelcontextprotocol.io)

**Happy orchestrating! 🚀**

/**
 * Postcog Native Tool Definitions v2.1
 * 
 * Simplified native tools for Postcog MCP server with network awareness
 */

export const POSTCOG_NATIVE_TOOLS = [
  {
    name: 'postcog_network_status',
    description: 'Get current Postcog network status, configuration, and discovered peers',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'postcog_list_peers',
    description: 'List all discovered Postcog peers on the network with their capabilities',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['online', 'offline', 'busy'],
          description: 'Filter peers by status'
        }
      }
    }
  },
  {
    name: 'postcog_send_task',
    description: 'Send a task to another Postcog peer for execution',
    inputSchema: {
      type: 'object',
      properties: {
        peerId: {
          type: 'string',
          description: 'Target peer ID to send task to'
        },
        taskDescription: {
          type: 'string',
          description: 'Description of the task to execute'
        },
        taskData: {
          type: 'object',
          description: 'Task data and parameters'
        },
        priority: {
          type: 'string',
          enum: ['low', 'normal', 'high', 'urgent'],
          description: 'Task priority (default: normal)'
        },
        timeoutMs: {
          type: 'number',
          description: 'Time to wait for acknowledgement in milliseconds (default: 45000)'
        }
      },
      required: ['peerId', 'taskDescription']
    }
  },
  {
    name: 'postcog_delegate_task',
    description: 'Delegate a task to configured MCP servers with multi-agent orchestration',
    inputSchema: {
      type: 'object',
      properties: {
        task: {
          type: 'string',
          description: 'Task description to delegate'
        },
        arguments: {
          type: 'object',
          description: 'Task arguments as key-value pairs'
        },
        targetServer: {
          type: 'string',
          description: 'Specific MCP server to use (optional, uses cognitive routing if omitted)'
        },
        coordinationMode: {
          type: 'string',
          enum: ['sequential', 'parallel', 'selective'],
          description: 'Multi-agent coordination mode'
        },
        routingStrategy: {
          type: 'string',
          enum: ['cognitive', 'round-robin', 'capability-based'],
          description: 'Routing strategy override for the orchestrator'
        }
      },
      required: ['task']
    }
  },
  {
    name: 'postcog_list_servers',
    description: 'List all configured MCP servers with their capabilities and status',
    inputSchema: {
      type: 'object',
      properties: {
        includeHealth: {
          type: 'boolean',
          description: 'Include health check for each server (default: false)'
        }
      }
    }
  },
  {
    name: 'postcog_get_prompt_template',
    description: 'Get available prompt templates for multi-agent workflows',
    inputSchema: {
      type: 'object',
      properties: {
        templateName: {
          type: 'string',
          description: 'Template name (code-review, research-synthesis, workflow-plan, debug-analysis) or list all'
        }
      }
    }
  },
  {
    name: 'postcog_render_prompt',
    description: 'Render a prompt template with provided arguments',
    inputSchema: {
      type: 'object',
      properties: {
        templateName: {
          type: 'string',
          description: 'Template name to render'
        },
        arguments: {
          type: 'object',
          description: 'Template arguments as key-value pairs'
        }
      },
      required: ['templateName', 'arguments']
    }
  },
  {
    name: 'postcog_openrouter_chat',
    description: 'Chat with OpenRouter LLM using configured models with automatic fallback',
    inputSchema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          description: 'User message'
        },
        systemPrompt: {
          type: 'string',
          description: 'System prompt to guide the model'
        },
        model: {
          type: 'string',
          description: 'Model to use (defaults to configured default model)'
        },
        temperature: {
          type: 'number',
          description: 'Temperature 0.0-2.0 (default: 0.7)',
          minimum: 0,
          maximum: 2
        },
        maxTokens: {
          type: 'number',
          description: 'Maximum tokens in response (default: 2000)'
        }
      },
      required: ['message']
    }
  },
  {
    name: 'postcog_refresh_network_card',
    description: 'Manually refresh/recreate the Postcog network card and register it to the shared registry for cross-IDE discovery',
    inputSchema: {
      type: 'object',
      properties: {
        force: {
          type: 'boolean',
          description: 'Force recreate network card even if already registered (default: false)'
        }
      }
    }
  }
];

/**
 * Native tool prompts for Postcog workflows
 */
export const POSTCOG_NATIVE_PROMPTS = [
  {
    name: 'postcog-code-review',
    description: 'Request comprehensive AI code review across multiple files',
    arguments: [
      { name: 'files', description: 'Comma-separated file paths to review', required: true },
      { name: 'focus', description: 'Review focus area: security, performance, style, architecture, testing', required: false }
    ]
  },
  {
    name: 'postcog-research-synthesis',
    description: 'Synthesize research across multiple knowledge sources',
    arguments: [
      { name: 'topic', description: 'Research topic or question', required: true },
      { name: 'sources', description: 'Minimum number of authoritative sources', required: false },
      { name: 'depth', description: 'Analysis depth: surface, standard, comprehensive', required: false }
    ]
  },
  {
    name: 'postcog-workflow-plan',
    description: 'Generate detailed multi-agent workflow plan',
    arguments: [
      { name: 'goal', description: 'Workflow objective or project goal', required: true },
      { name: 'constraints', description: 'Time, resource, or technical constraints', required: false },
      { name: 'priority', description: 'Priority: low, medium, high, critical', required: false }
    ]
  },
  {
    name: 'postcog-debug-analysis',
    description: 'Deep debugging analysis across codebase',
    arguments: [
      { name: 'error', description: 'Error message or symptom description', required: true },
      { name: 'context', description: 'File paths, stack traces, or reproduction steps', required: false }
    ]
  }
];

/**
 * Native resources for Postcog
 */
export const POSTCOG_NATIVE_RESOURCES = [
  {
    uri: 'postcog://config',
    name: 'Postcog Configuration',
    description: 'Current Postcog configuration including MCP servers, OpenRouter settings, and multi-agent options',
    mimeType: 'application/json'
  },
  {
    uri: 'postcog://servers',
    name: 'MCP Servers List',
    description: 'All configured MCP servers with their connection details and capabilities',
    mimeType: 'application/json'
  },
  {
    uri: 'postcog://prompts',
    name: 'Prompt Templates',
    description: 'Available prompt templates for multi-agent workflows',
    mimeType: 'application/json'
  }
];

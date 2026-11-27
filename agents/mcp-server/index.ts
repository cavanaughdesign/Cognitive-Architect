import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { read_file, write_to_file, list_files, search_files, execute_command } from '../../tools/tool_wrappers.js';
import { TODO_PROMPT_TEMPLATES, todoPromptEngine, TodoContext } from '../../prompts/TodoPromptTemplates.js';
import { PROMPT_TEMPLATES } from '../../prompts/BasePromptSystem.js';
import McpAwarePromptSystemModule from '../../prompts/McpAwarePromptSystem.js';
const { MCP_AWARE_PROMPT_TEMPLATES: INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES } = McpAwarePromptSystemModule;

/**
 * Minimal MCP-style server scaffold
 * - Exposes /tools endpoint listing available tools
 * - Exposes /tool/:name to invoke a tool via POST { args: {...} }
 *
 * Tool implemented: get_knowledge(query: string) -> returns matching entries from data/knowledge/knowledge.json
 */

const app = express();
app.use(express.json());

const PORT = process.env.MCP_SERVER_PORT ? parseInt(process.env.MCP_SERVER_PORT) : 3333;

// Load knowledge data (synchronous for simplicity)
const knowledgePath = path.resolve(__dirname, '../../data/knowledge/knowledge.json');
let knowledgeData: any[] = [];
try {
  const raw = fs.readFileSync(knowledgePath, 'utf8');
  const parsed = JSON.parse(raw);
  // The repo's knowledge/ file may store objects under different keys; normalize to an array
  if (Array.isArray(parsed)) {
    knowledgeData = parsed;
  } else if (parsed && parsed.items) {
    knowledgeData = parsed.items;
  } else {
    // attempt to pull values
    knowledgeData = Object.values(parsed);
  }
} catch (err) {
  console.warn('Could not load knowledge data:', err);
  knowledgeData = [];
}

// Tool registry
type ToolHandler = (...args: any[]) => Promise<any>;
const tools: Record<string, { description: string; handler: ToolHandler }> = {};

// Register get_knowledge tool
tools['get_knowledge'] = {
  description: 'Search the local knowledge base for a query and return matched items',
  handler: async (args: { query?: string; limit?: number }) => {
    const q = (args?.query || '').toString().toLowerCase().trim();
    const limit = typeof args?.limit === 'number' ? args.limit : 10;
    if (!q) return { results: [], query: q };

    const results = knowledgeData
      .map((item) => {
        const text = JSON.stringify(item).toLowerCase();
        const score = text.includes(q) ? 1 : 0;
        return { item, score };
      })
      .filter((r) => r.score > 0)
      .slice(0, limit)
      .map((r) => r.item);

    return { results, query: q };
  },
};

// Register file system tools
tools['read_file'] = {
  description: 'Reads a file and returns its content.',
  handler: read_file,
};
tools['write_to_file'] = {
  description: 'Writes content to a file.',
  handler: (filePath: string, content: string) => write_to_file(filePath, content),
};
tools['list_files'] = {
  description: 'Lists files and directories in a given path.',
  handler: list_files,
};
tools['search_files'] = {
  description: 'Searches for files matching a regex pattern.',
  handler: (searchPath: string, regex: string, file_pattern?: string) => search_files(searchPath, regex, file_pattern),
};
tools['execute_command'] = {
  description: 'Executes a shell command.',
  handler: (args: any, requires_approval: boolean) => execute_command(args, requires_approval),
};

app.get('/tools', (req: Request, res: Response) => {
  const list = Object.keys(tools).map((name) => ({
    name,
    description: tools[name].description,
  }));
  res.json({ tools: list });
});

app.post('/tool/:name', async (req: Request, res: Response) => {
  const name = req.params.name;
  const tool = tools[name];
  if (!tool) {
    res.status(404).json({ error: 'Tool not found' });
    return;
  }
  try {
    const result = await tool.handler((req.body as any)?.args || {});
    res.json({ result });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || String(err) });
  }
});

// =============================================================================
// 📋 PROMPT MANAGEMENT ENDPOINTS
// =============================================================================

// List all available prompt templates
app.get('/prompts/list', (req: Request, res: Response) => {
  try {
    const allPrompts = {
      base_prompts: Object.keys(PROMPT_TEMPLATES).map(id => ({
        id,
        name: PROMPT_TEMPLATES[id].name || id,
        domain: PROMPT_TEMPLATES[id].domain || 'general',
        type: 'base'
      })),
      todo_prompts: Object.keys(TODO_PROMPT_TEMPLATES).map(id => ({
        id,
        name: TODO_PROMPT_TEMPLATES[id].name || id,
        domain: TODO_PROMPT_TEMPLATES[id].domain || 'task-management',
        type: 'todo'
      })),
      mcp_aware_prompts: Object.keys(INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES).map(id => ({
        id,
        name: id.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        domain: 'mcp-integration',
        type: 'mcp-aware'
      }))
    };
    
    const totalCount = allPrompts.base_prompts.length + 
                      allPrompts.todo_prompts.length + 
                      allPrompts.mcp_aware_prompts.length;
    
    res.json({
      prompts: allPrompts,
      total_count: totalCount,
      categories: {
        base: allPrompts.base_prompts.length,
        todo: allPrompts.todo_prompts.length,
        mcp_aware: allPrompts.mcp_aware_prompts.length
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to list prompts', details: err?.message || String(err) });
  }
});

// Get a specific prompt template with optional context
app.post('/prompts/get/:type/:id', async (req: Request, res: Response) => {
  const { type, id } = req.params;
  const { context, problem_statement } = req.body;
  
  try {
    let promptTemplate: any = null;
    let generatedPrompt: string = '';
    
    switch (type) {
      case 'base':
        promptTemplate = PROMPT_TEMPLATES[id];
        if (promptTemplate) {
          generatedPrompt = promptTemplate.basePrompt;
          if (promptTemplate.contextFramework) {
            generatedPrompt += `\n\n${promptTemplate.contextFramework}`;
          }
          if (promptTemplate.reasoningPattern) {
            generatedPrompt += `\n\n${promptTemplate.reasoningPattern}`;
          }
          if (promptTemplate.expectedOutputStructure) {
            generatedPrompt += `\n\n${promptTemplate.expectedOutputStructure}`;
          }
        }
        break;
        
      case 'todo':
        promptTemplate = TODO_PROMPT_TEMPLATES[id];
        if (promptTemplate && problem_statement) {
          const todoContext: TodoContext = context || {};
          generatedPrompt = todoPromptEngine.generateTodoPrompt(id, todoContext, problem_statement);
        } else if (promptTemplate) {
          generatedPrompt = promptTemplate.basePrompt;
        }
        break;
        
      case 'mcp-aware':
        promptTemplate = INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES[id];
        if (promptTemplate) {
          generatedPrompt = promptTemplate.basePrompt;
          if (promptTemplate.mcpToolGuidance) {
            generatedPrompt += `\n\n## MCP Tool Guidance:\n${promptTemplate.mcpToolGuidance}`;
          }
          if (promptTemplate.toolOrchestrationStrategy) {
            generatedPrompt += `\n\n## Tool Orchestration:\n${promptTemplate.toolOrchestrationStrategy}`;
          }
        }
        break;
        
      default:
        return res.status(400).json({ error: 'Invalid prompt type. Must be: base, todo, or mcp-aware' });
    }
    
    if (!promptTemplate) {
      return res.status(404).json({ error: `Prompt template '${id}' not found in category '${type}'` });
    }
    
    res.json({
      template: {
        id,
        type,
        name: promptTemplate.name || id,
        domain: promptTemplate.domain || 'general',
        description: promptTemplate.description || 'No description available',
        quality_metrics: promptTemplate.qualityMetrics || [],
        adaptation_rules: promptTemplate.adaptationRules || []
      },
      generated_prompt: generatedPrompt,
      context_applied: !!context,
      problem_statement_applied: !!problem_statement,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to generate prompt', details: err?.message || String(err) });
  }
});

// Get prompt template metadata only (without generation)
app.get('/prompts/meta/:type/:id', (req: Request, res: Response) => {
  const { type, id } = req.params;
  
  try {
    let promptTemplate: any = null;
    
    switch (type) {
      case 'base':
        promptTemplate = PROMPT_TEMPLATES[id];
        break;
      case 'todo':
        promptTemplate = TODO_PROMPT_TEMPLATES[id];
        break;
      case 'mcp-aware':
        promptTemplate = INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES[id];
        break;
      default:
        return res.status(400).json({ error: 'Invalid prompt type. Must be: base, todo, or mcp-aware' });
    }
    
    if (!promptTemplate) {
      return res.status(404).json({ error: `Prompt template '${id}' not found in category '${type}'` });
    }
    
    res.json({
      id,
      type,
      name: promptTemplate.name || id,
      domain: promptTemplate.domain || 'general',
      description: promptTemplate.description || 'No description available',
      quality_metrics: promptTemplate.qualityMetrics || [],
      adaptation_rules: promptTemplate.adaptationRules || [],
      has_context_framework: !!promptTemplate.contextFramework,
      has_reasoning_pattern: !!promptTemplate.reasoningPattern,
      has_output_structure: !!promptTemplate.expectedOutputStructure,
      supports_dynamic_generation: type === 'todo'
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to get prompt metadata', details: err?.message || String(err) });
  }
});

// Health
app.get('/health', (req: Request, res: Response) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`MCP-style server listening on http://localhost:${PORT}`);
});
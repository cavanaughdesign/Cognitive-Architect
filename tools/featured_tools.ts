import { Tool } from "@modelcontextprotocol/sdk/types.js";

export const COGNITIVE_ARCHITECT_TOOL: Tool = {
  name: "cognitive_architect",
  description: `🧠 Cognitive Architect - Autonomous Cognitive Orchestrator 

This advanced tool can autonomously analyze complex problem statements, develop dynamic plans, and execute *real external tool calls* to derive comprehensive solutions and interact with the system. It operates in a thinking/planning/summary execution loop.

FEATURES:
- Autonomous Mode: Activates an intelligent orchestration loop for complex problem-solving.
- Dynamic Planning: Adapts its approach based on the problem and intermediate results.
- **Real Tool Orchestration**: Can directly call tools like \`read_file\`, \`write_to_file\`, \`execute_command\`, \`web_fetch\`, etc., to interact with the user's system and environment.
- Cognitive Trace: Provides a detailed log of its internal reasoning steps and decisions.
- Configurable Steps: Control the depth of autonomous processing to balance speed and thoroughness.

Use this tool for open-ended questions, multi-step problem-solving, or when you need a detailed breakdown of the cognitive process, and for automating tasks that require system interaction.`,
  inputSchema: {
    type: "object",
    properties: {
      problem_statement: {
        type: "string",
        description: "The complex problem or query to be solved autonomously."
      },
      autonomous_mode: {
        type: "boolean",
        description: "If true, activates the autonomous cognitive orchestration loop.",
        default: true
      },
      max_cognitive_steps: {
        type: "integer",
        description: "Maximum internal steps for autonomous reasoning.",
        default: 6,
        minimum: 1,
        maximum: 10
      },
      focus_areas: {
        type: "array",
        items: {
          type: "string",
          enum: ["sentiment", "key_concepts", "summary", "urgency", "tone", "research", "analysis", "cloud_security", "database_optimization", "frontend_performance", "api_design" , "cost_efficiency", "time_to_market", "regulatory_compliance"]
        },
        description: "Specific areas to guide the autonomous analysis (optional)."
      },
      enable_real_tools: {
        type: "boolean",
        description: "If true, enables the use of real external tools (e.g., read_file, execute_command) instead of simulated ones.",
        default: true
      },
      output_format: {
        type: "string",
        enum: ["markdown_report", "json_components", "mermaid_architecture", "prd_markdown", "technical_spec_markdown", "user_stories_json", "test_plan_markdown", "presentation_slides_json"],
        description: "Desired output format for the solution (optional)."
      },
      previous_solution_summary: {
        type: "string",
        description: "Previous solution summary to refine or iterate upon (optional)."
      }
    },
    required: ["problem_statement"]
  }
};

export const COGNITIVE_THINKING_TOOL: Tool = {
  name: "cognitive_thinking",
  description: `🧠 Cognitive Thinking - Advanced AI-powered reasoning engine optimized for software development

SPECIALIZED FOR CODING: Transforms programming thoughts into structured software engineering insights with comprehensive code analysis, pattern recognition, and architectural guidance.

💻 CODING FEATURES:
- Language Detection: JavaScript, TypeScript, Python, Java, C#, C++, Rust, Go, SQL, HTML, CSS
- Complexity Analysis: Algorithm complexity detection (linear, logarithmic, quadratic, exponential)
- Pattern Recognition: Design patterns, architectural patterns, anti-patterns
- Code Quality: Smell detection, SOLID principles, best practices
- Architecture: Clean architecture, microservices, domain-driven design
- Refactoring: Improvement suggestions and optimization opportunities

🔬 SOFTWARE ENGINEERING:
- Design Patterns: Gang of Four patterns + architectural patterns
- Principles: SOLID, DRY, KISS, YAGNI adherence analysis
- Testing: Unit, integration, E2E testing strategies
- Security: Vulnerability detection and secure coding practices
- Performance: Optimization strategies and bottleneck identification

🌐 DOMAINS: Frontend, Backend, Mobile, DevOps, Data Science, Systems, Security

Transform your coding thoughts into structured software engineering architecture.`,
  inputSchema: {
    type: "object",
    properties: {
      thought: {
        type: "string",
        description: "Your current thinking step"
      },
      nextThoughtNeeded: {
        type: "boolean",
        description: "Whether another thought step is needed"
      },
      thoughtNumber: {
        type: "integer",
        description: "Current thought number",
        minimum: 1
      },
      totalThoughts: {
        type: "integer",
        description: "Estimated total thoughts needed",
        minimum: 1
      },
      isRevision: {
        type: "boolean",
        description: "Whether this revises previous thinking"
      },
      revisesThought: {
        type: "integer",
        description: "Which thought is being reconsidered",
        minimum: 1
      },
      branchFromThought: {
        type: "integer",
        description: "Branching point thought number",
        minimum: 1
      },
      branchId: {
        type: "string",
        description: "Branch identifier"
      },
      needsMoreThoughts: {
        type: "boolean",
        description: "If more thoughts are needed"
      }
    },
    required: ["thought", "nextThoughtNeeded", "thoughtNumber", "totalThoughts"]
  }
};

export const START_THINKING_TOOL: Tool = {
  name: "start_thinking",
  description: `💡 Start Thinking - Initiates an advanced cognitive problem-solving workflow.

This tool orchestrates other cognitive tools (Architect, Thinking, Precog) to dynamically analyze problems,
refine solutions through iterative abstraction, and generate actionable output sequences.

FEATURES:
- **Dynamic Orchestration**: Chains cognitive_architect, cognitive_thinking, and Precog tools.
- **Chain of Abstraction**: Iteratively modifies problem statements and focus areas.
- **Actionable Output**: Delivers step-by-step instructions and predictive insights.
- **Integrated Intelligence**: Combines planning, analysis, and foresight.`,
  inputSchema: {
    type: "object",
    properties: {
      problem_statement: {
        type: "string",
        description: "The complex problem or query to initiate thinking on."
      },
      initial_focus_areas: {
        type: "array",
        items: { "type": "string" },
        description: "Initial areas to guide the cognitive process (e.g., 'architecture', 'performance', 'security')."
      },
      max_iterations: {
        type: "integer",
        description: "Maximum number of abstraction/refinement iterations.",
        default: 3,
        minimum: 1
      },
      output_detail_level: {
        type: "string",
        enum: ["summary", "detailed", "trace", "actionable_sequence"],
        description: "Level of detail for the final output."
      },
      enable_precog: {
        type: "boolean",
        description: "If true, integrates Precog agents for predictive intelligence and alternative perspectives.",
        default: false
      }
    },
    required: ["problem_statement"]
  }
};

export const SEARCH_LIBRARIES_TOOL: Tool = {
  name: "search_libraries",
  description: "Search for libraries and frameworks using Context7 API. Find relevant libraries based on your query.",
  inputSchema: {
    type: "object",
    properties: {
      query: { 
        type: "string", 
        description: "Search query for libraries (e.g., 'react hooks', 'machine learning python', 'web scraping')" 
      },
      clientIp: { 
        type: "string", 
        description: "Optional client IP address for request headers" 
      }
    },
    required: ["query"]
  }
};

export const FETCH_LIBRARY_DOCUMENTATION_TOOL: Tool = {
  name: "fetch_library_documentation",
  description: "Fetch detailed documentation and context for a specific library using Context7 API.",
  inputSchema: {
    type: "object",
    properties: {
      libraryId: { 
        type: "string", 
        description: "Library ID from search results (e.g., 'react', 'tensorflow', 'express')" 
      },
      tokens: { 
        type: "number", 
        description: "Optional number of tokens to limit the response" 
      },
      topic: { 
        type: "string", 
        description: "Optional specific topic to focus on within the library documentation" 
      },
      clientIp: { 
        type: "string", 
        description: "Optional client IP address for request headers" 
      }
    },
    required: ["libraryId"]
    }
};

export const ADD_KNOWLEDGE_TOOL: Tool = {
    name: "add_knowledge",
    description: "Add an entry to the persistent knowledge base with content, type, tags, and metadata.",
    inputSchema: {
    type: "object",
    properties: {
        content: { type: "string" },
        type: { type: "string" },
        tags: { type: "array", items: { type: "string" }, default: [] },
        metadata: { type: "object", default: {} }
    },
    required: ["content", "type"],
    additionalProperties: false
    }
};

export const QUERY_KNOWLEDGE_TOOL: Tool = {
    name: "query_knowledge",
    description: "Query the knowledge base using semantic search with optional filtering by type and tags.",
    inputSchema: {
    type: "object",
    properties: {
        query: { type: "string" },
        type: { type: "string" },
        tags: { type: "array", items: { type: "string" } },
        limit: { type: "number", default: 10, minimum: 1, maximum: 100 }
    },
    required: ["query"],
    additionalProperties: false
    }
};

export const ADD_TO_KNOWLEDGE_BASE_TOOL: Tool = {
  name: "add_to_knowledge_base",
  description: "Add a structured knowledge entry with semantic indexing and embedding generation.",
  inputSchema: {
    type: "object",
    properties: {
      data: {
        type: "object",
        description: "Entry payload to store in the enhanced knowledge base.",
        properties: {
          content: {
            description: "Free-form content for the knowledge entry (string or structured object).",
            anyOf: [{ type: "string" }, { type: "object" }]
          },
          type: { type: "string", description: "Domain-specific type label, e.g. 'fact', 'plan', 'analysis'." },
          tags: {
            type: "array",
            items: { type: "string" },
            description: "Optional tags used for filtering and semantic grouping."
          },
          source: { type: "string", description: "Human-readable provenance or source identifier." },
          confidence: {
            type: "number",
            minimum: 0,
            maximum: 1,
            description: "Confidence score between 0 and 1."
          },
          relationships: {
            type: "array",
            items: { type: "string" },
            description: "IDs of related knowledge entries to link."
          }
        },
        required: ["content"],
        additionalProperties: true
      }
    },
    required: ["data"],
    additionalProperties: false
  }
};

export const UPDATE_KNOWLEDGE_BASE_TOOL: Tool = {
  name: "update_knowledge_base",
  description: "Update an existing knowledge entry, refreshing embeddings and semantic index metadata.",
  inputSchema: {
    type: "object",
    properties: {
      id: { type: "string", description: "Identifier of the knowledge entry to update." },
      data: {
        type: "object",
        description: "Partial entry payload to merge into the target record.",
        properties: {
          content: {
            description: "Replacement content for the entry (string or structured object).",
            anyOf: [{ type: "string" }, { type: "object" }]
          },
          type: { type: "string", description: "Updated type label for the entry." },
          metadata: {
            type: "object",
            description: "Arbitrary metadata to merge with the existing entry metadata.",
            additionalProperties: true
          }
        },
        additionalProperties: true
      },
      content: {
        description: "Shorthand for data.content.",
        anyOf: [{ type: "string" }, { type: "object" }]
      },
      type: { type: "string", description: "Shorthand for data.type." },
      metadata: {
        type: "object",
        description: "Metadata overrides merged into the entry.",
        additionalProperties: true
      },
      append_tags: {
        type: "array",
        items: { type: "string" },
        description: "Tags to add to the entry while preserving existing ones."
      },
      remove_tags: {
        type: "array",
        items: { type: "string" },
        description: "Tags to remove from the entry."
      },
      append_relationships: {
        type: "array",
        items: { type: "string" },
        description: "Relationship IDs to add to the entry."
      },
      remove_relationships: {
        type: "array",
        items: { type: "string" },
        description: "Relationship IDs to remove from the entry."
      }
    },
    required: ["id"],
    additionalProperties: true
  }
};

export const QUERY_KNOWLEDGE_BASE_TOOL: Tool = {
  name: "query_knowledge_base",
  description: "Search the enhanced knowledge base using embeddings with optional tag, type, or similarity filters.",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string", description: "Natural language query or keywords to match semantically." },
      max_results: { type: "integer", minimum: 1, maximum: 50, default: 10, description: "Maximum number of results to return." },
      min_similarity: { type: "number", minimum: 0, maximum: 1, description: "Minimum cosine similarity threshold for matches." },
      tags: {
        description: "Filter results by one or more tags.",
        anyOf: [
          { type: "string" },
          { type: "array", items: { type: "string" } }
        ]
      },
      type: {
        description: "Filter results by one or more entry types.",
        anyOf: [
          { type: "string" },
          { type: "array", items: { type: "string" } }
        ]
      },
      category: { type: "string", description: "Optional application-specific category context." }
    },
    required: ["query"],
    additionalProperties: false
  }
};

export const TODO_CREATE_TOOL: Tool = {
  name: "todo_create",
  description: "Create a new todo item.",
  inputSchema: {
    type: "object",
    properties: {
      content: { type: "string", description: "The content of the todo item." },
      priority: { type: "string", enum: ["high", "medium", "low"], description: "The priority of the todo item (high, medium, low)." },
      due_at: { type: "string", description: "Optional due date for the todo item (ISO timestamp)." },
      tags: { type: "array", items: { type: "string" }, description: "Optional tags for the todo item." },
      metadata: { type: "object", description: "Optional metadata for the todo item." },
    },
    required: ["content"],
  },
};

export const TODO_LIST_TOOL: Tool = {
  name: "todo_list",
  description: "List todo items with optional filters.",
  inputSchema: {
    type: "object",
    properties: {
      status: { type: "string", enum: ["pending", "in_progress", "completed"], description: "Filter todos by status." },
      priority: { type: "string", enum: ["high", "medium", "low"], description: "Filter todos by priority." },
      tag: { type: "string", description: "Filter todos by tag." },
      limit: { type: "number", description: "Maximum number of todos to return." },
      sortBy: { type: "string", enum: ["created_at", "updated_at", "due_at", "priority", "content"], description: "Field to sort todos by." },
      sortOrder: { type: "string", enum: ["asc", "desc"], description: "Sort order (asc or desc)." },
    },
  },
};

export const TODO_GET_TOOL: Tool = {
  name: "todo_get",
  description: "Get a single todo item by ID.",
  inputSchema: {
    type: "object",
    properties: {
      id: { type: "string", description: "The ID of the todo item." },
    },
    required: ["id"],
  },
};

export const TODO_UPDATE_TOOL: Tool = {
  name: "todo_update",
  description: "Update an existing todo item.",
  inputSchema: {
    type: "object",
    properties: {
      id: { type: "string", description: "The ID of the todo item to update." },
      content: { type: "string", description: "New content for the todo item." },
      priority: { type: "string", enum: ["high", "medium", "low"], description: "New priority for the todo item." },
      due_at: { type: "string", description: "New due date for the todo item (ISO timestamp)." },
      tags: { type: "array", items: { type: "string" }, description: "New tags for the todo item." },
      metadata: { type: "object", description: "New metadata for the todo item." },
    },
    required: ["id"],
  },
};

export const TODO_SET_STATUS_TOOL: Tool = {
  name: "todo_set_status",
  description: "Set the status of a todo item.",
  inputSchema: {
    type: "object",
    properties: {
      id: { type: "string", description: "The ID of the todo item." },
      status: { type: "string", enum: ["pending", "in_progress", "completed"], description: "The new status for the todo item." },
    },
    required: ["id", "status"],
  },
};

export const TODO_DELETE_TOOL: Tool = {
  name: "todo_delete",
  description: "Delete a todo item by ID.",
  inputSchema: {
    type: "object",
    properties: {
      id: { type: "string", description: "The ID of the todo item to delete." },
    },
    required: ["id"],
  },
};

export const TODO_SET_IN_PROGRESS_TOOL: Tool = {
  name: "todo_set_in_progress",
  description: "Set a todo item as in progress, optionally pausing existing in-progress items.",
  inputSchema: {
    type: "object",
    properties: {
      id: { type: "string", description: "The ID of the todo item to set as in progress." },
      autoPauseExisting: { type: "boolean", description: "If true, automatically sets any existing in-progress todo to pending.", default: false },
    },
    required: ["id"],
  },
};

// ============================================================================
// Network Management Tools
// ============================================================================

export const NETWORK_MANAGER_TOOL: Tool = {
  name: "network_manager",
  description: `🌐 Network Manager - Postcog Network Management

Manage the Postcog network hub for peer discovery, health monitoring, and topology analysis.
Powered by Precog agents (Agatha, Arthur, Dash) for intelligent network analysis with graceful fallback.

ACTIONS:
- list_peers: Get all discovered Postcog peers with optional filtering
- get_peer: Retrieve detailed information about a specific peer
- get_topology: View complete network topology with connections and clusters
- get_health: Check health status of specific peer or entire network
- refresh_discovery: Trigger new mDNS discovery announcement
- sync_registry: Manually synchronize registry to discover new peers
- get_clusters: View peer clusters grouped by capabilities

FEATURES:
- Precog-powered peer analysis (pattern recognition, workflow optimization)
- Trust scoring based on reliability and capabilities
- Real-time health monitoring with heartbeat tracking
- Platform/IDE detection for discovered peers
- Encryption key management for secure communication`,
  inputSchema: {
    type: "object",
    properties: {
      action: {
        type: "string",
        enum: ["list_peers", "get_peer", "get_topology", "get_health", "refresh_discovery", "sync_registry", "get_clusters"],
        description: "Network management action to perform"
      },
      peerId: {
        type: "string",
        description: "Peer ID (required for get_peer and get_health when checking specific peer)"
      },
      filter: {
        type: "object",
        properties: {
          status: {
            type: "string",
            enum: ["online", "degraded", "offline"],
            description: "Filter by peer health status"
          },
          minTrustScore: {
            type: "number",
            description: "Minimum trust score (0-1)"
          },
          requiredCapabilities: {
            type: "array",
            items: { type: "string" },
            description: "Required capabilities (tool names)"
          }
        }
      }
    },
    required: ["action"]
  }
};

export const NETWORK_ORCHESTRATOR_TOOL: Tool = {
  name: "network_orchestrator",
  description: `🎯 Network Orchestrator - Multi-Peer Task Coordination

Coordinate complex workflows across multiple Postcog peers with intelligent routing.
Uses Precog agents for optimal peer selection and workflow planning with fallback strategies.

ACTIONS:
- execute_task: Delegate a task to optimal peer based on capabilities
- broadcast_message: Send messages to all or specific peers
- query_peers: Query active peers for status and capabilities
- coordinate_workflow: Plan and execute multi-step workflows across peers

FEATURES:
- Precog-powered peer selection (Arthur for workflow optimization)
- Automatic peer matching based on capabilities
- Multi-step workflow coordination (sequential/parallel/adaptive)
- Task delegation with retry policies
- Message broadcasting with encryption support
- Workflow dependency tracking and execution planning`,
  inputSchema: {
    type: "object",
    properties: {
      action: {
        type: "string",
        enum: ["execute_task", "broadcast_message", "query_peers", "coordinate_workflow"],
        description: "Orchestration action to perform"
      },
      task: {
        type: "object",
        properties: {
          description: { type: "string" },
          requiredCapabilities: {
            type: "array",
            items: { type: "string" }
          },
          targetPeerId: { type: "string", description: "Optional: specific peer to execute on" },
          timeout: { type: "number", description: "Timeout in milliseconds" },
          retryPolicy: {
            type: "string",
            enum: ["none", "exponential", "linear"]
          }
        },
        required: ["description", "requiredCapabilities"]
      },
      message: {
        type: "object",
        properties: {
          type: { type: "string" },
          payload: { type: "object" },
          targetPeerIds: {
            type: "array",
            items: { type: "string" },
            description: "Empty = broadcast to all"
          }
        },
        required: ["type", "payload"]
      },
      workflow: {
        type: "object",
        properties: {
          name: { type: "string" },
          steps: {
            type: "array",
            items: {
              type: "object",
              properties: {
                stepId: { type: "string" },
                peerId: { type: "string", description: "Auto-select if not provided" },
                requiredCapabilities: {
                  type: "array",
                  items: { type: "string" }
                },
                action: { type: "string" },
                dependencies: {
                  type: "array",
                  items: { type: "string" },
                  description: "Other step IDs"
                }
              },
              required: ["stepId", "requiredCapabilities", "action"]
            }
          },
          coordinationMode: {
            type: "string",
            enum: ["sequential", "parallel", "adaptive"]
          }
        },
        required: ["name", "steps", "coordinationMode"]
      }
    },
    required: ["action"]
  }
};
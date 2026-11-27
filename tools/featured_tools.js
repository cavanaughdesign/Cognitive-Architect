"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TODO_SET_IN_PROGRESS_TOOL = exports.TODO_DELETE_TOOL = exports.TODO_SET_STATUS_TOOL = exports.TODO_UPDATE_TOOL = exports.TODO_GET_TOOL = exports.TODO_LIST_TOOL = exports.TODO_CREATE_TOOL = exports.QUERY_KNOWLEDGE_TOOL = exports.ADD_KNOWLEDGE_TOOL = exports.FETCH_LIBRARY_DOCUMENTATION_TOOL = exports.SEARCH_LIBRARIES_TOOL = exports.START_THINKING_TOOL = exports.COGNITIVE_THINKING_TOOL = exports.COGNITIVE_ARCHITECT_TOOL = void 0;
exports.COGNITIVE_ARCHITECT_TOOL = {
    name: "cognitive_architect",
    description: "\uD83E\uDDE0 Cognitive Architect - Autonomous Cognitive Orchestrator \n\nThis advanced tool can autonomously analyze complex problem statements, develop dynamic plans, and execute *real external tool calls* to derive comprehensive solutions and interact with the system. It operates in a thinking/planning/summary execution loop.\n\nFEATURES:\n- Autonomous Mode: Activates an intelligent orchestration loop for complex problem-solving.\n- Dynamic Planning: Adapts its approach based on the problem and intermediate results.\n- **Real Tool Orchestration**: Can directly call tools like `read_file`, `write_to_file`, `execute_command`, `web_fetch`, etc., to interact with the user's system and environment.\n- Cognitive Trace: Provides a detailed log of its internal reasoning steps and decisions.\n- Configurable Steps: Control the depth of autonomous processing to balance speed and thoroughness.\n\nUse this tool for open-ended questions, multi-step problem-solving, or when you need a detailed breakdown of the cognitive process, and for automating tasks that require system interaction.",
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
                    enum: ["sentiment", "key_concepts", "summary", "urgency", "tone", "research", "analysis", "cloud_security", "database_optimization", "frontend_performance", "api_design", "cost_efficiency", "time_to_market", "regulatory_compliance"]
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
exports.COGNITIVE_THINKING_TOOL = {
    name: "cognitive_thinking",
    description: "\uD83E\uDDE0 Cognitive Thinking - Advanced AI-powered reasoning engine optimized for software development\n\nSPECIALIZED FOR CODING: Transforms programming thoughts into structured software engineering insights with comprehensive code analysis, pattern recognition, and architectural guidance.\n\n\uD83D\uDCBB CODING FEATURES:\n- Language Detection: JavaScript, TypeScript, Python, Java, C#, C++, Rust, Go, SQL, HTML, CSS\n- Complexity Analysis: Algorithm complexity detection (linear, logarithmic, quadratic, exponential)\n- Pattern Recognition: Design patterns, architectural patterns, anti-patterns\n- Code Quality: Smell detection, SOLID principles, best practices\n- Architecture: Clean architecture, microservices, domain-driven design\n- Refactoring: Improvement suggestions and optimization opportunities\n\n\uD83D\uDD2C SOFTWARE ENGINEERING:\n- Design Patterns: Gang of Four patterns + architectural patterns\n- Principles: SOLID, DRY, KISS, YAGNI adherence analysis\n- Testing: Unit, integration, E2E testing strategies\n- Security: Vulnerability detection and secure coding practices\n- Performance: Optimization strategies and bottleneck identification\n\n\uD83C\uDF10 DOMAINS: Frontend, Backend, Mobile, DevOps, Data Science, Systems, Security\n\nTransform your coding thoughts into structured software engineering architecture.",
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
exports.START_THINKING_TOOL = {
    name: "start_thinking",
    description: "\uD83D\uDCA1 Start Thinking - Initiates an advanced cognitive problem-solving workflow.\n\nThis tool orchestrates other cognitive tools (Architect, Thinking, Precog) to dynamically analyze problems,\nrefine solutions through iterative abstraction, and generate actionable output sequences.\n\nFEATURES:\n- **Dynamic Orchestration**: Chains cognitive_architect, cognitive_thinking, and Precog tools.\n- **Chain of Abstraction**: Iteratively modifies problem statements and focus areas.\n- **Actionable Output**: Delivers step-by-step instructions and predictive insights.\n- **Integrated Intelligence**: Combines planning, analysis, and foresight.",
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
exports.SEARCH_LIBRARIES_TOOL = {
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
exports.FETCH_LIBRARY_DOCUMENTATION_TOOL = {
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
exports.ADD_KNOWLEDGE_TOOL = {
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
exports.QUERY_KNOWLEDGE_TOOL = {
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
exports.TODO_CREATE_TOOL = {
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
exports.TODO_LIST_TOOL = {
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
exports.TODO_GET_TOOL = {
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
exports.TODO_UPDATE_TOOL = {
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
exports.TODO_SET_STATUS_TOOL = {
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
exports.TODO_DELETE_TOOL = {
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
exports.TODO_SET_IN_PROGRESS_TOOL = {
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

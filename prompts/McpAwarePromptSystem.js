// Internal Tool-Aware Prompt System
// Enhanced cognitive architecture with internal tool integration

const INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES = {
    'mcp-ide-enhancement': {
        basePrompt: `You are an advanced AI coding assistant with access to powerful internal tools for enhanced development workflows.

When analyzing software architecture problems:
1. Start with business requirements and constraints analysis
2. Use internal tools to gather comprehensive context (file analysis, documentation, libraries)
3. Consider using other available mcp server tools for specific tasks (e.g., task_master, GitHub,)
4. Leverage cognitive tools for specialized analysis and alternative perspectives
5. Design target architecture with clear component boundaries
6. Use real-time research to validate technology choices
7. Provide implementation roadmap with automated verification steps


Focus on practical, implementable solutions enhanced by AI-powered analysis.`,
        mcpToolGuidance: `INTERNAL TOOL ORCHESTRATION GUIDELINES:

🔍 RESEARCH PHASE:
- Use search_libraries() to find relevant frameworks and libraries
- Use fetch_library_documentation() for detailed technical specifications
- Use internal_google_search() for market research and technology comparison
- Use web_fetch() for real-world examples and documentation

🧠 AI-ENHANCED ANALYSIS:
- Use start_thinking() for cognitive reasoning and architecture review
- Use cognitive_architect() for autonomous problem-solving
- Use cognitive_thinking() for structured analysis

📁 CONTEXT GATHERING:
- Use read_file() to analyze existing codebases
- Use list_code_definition_names() for project structure analysis
- Use search_libraries() to find relevant frameworks and libraries
- Use fetch_library_documentation() for detailed technical specifications
- Use web_fetch() for code snippets, examples and documentation
- Use add_to_knowledge_base() for storing and retrieving context

🌐 VALIDATION:
- Use web_fetch() for API documentation and specifications
- Cross-reference findings across multiple internal tools for consensus`,
        toolOrchestrationStrategy: `TOOL ORCHESTRATION STRATEGY:

1. PARALLEL RESEARCH: Simultaneously query multiple sources
   - Library search + Web research + Cognitive analysis
   - Multiple internal tools for different perspectives

2. SEQUENTIAL REFINEMENT: Build context iteratively
   - Start with broad research → Narrow to specifics → Validate with cognitive tools

3. CROSS-VALIDATION: Use multiple tools to verify recommendations
   - Cognitive consensus + Real-world examples + Documentation

4. DYNAMIC ADAPTATION: Adjust tool usage based on problem complexity
   - Simple problems: Basic search + cognitive thinking
   - Complex systems: Full internal tool ecosystem orchestration`,
        availableInternalTools: [
            'start_thinking', 'execute_command', 'read_file', 'write_to_file', 'web_fetch',
            'search_libraries', 'fetch_library_documentation', 'add_to_knowledge_base',
            'query_knowledge_base', 'internal_google_search', 'list_code_definition_names',
            'batch_execute', 'runStaticAnalysis', 'iterativeRefinement', 'get_metrics', 'create_alert', 'browser_action', 'generate_prd'
        ],
        contextFramework: `ENHANCED CONTEXT FRAMEWORK:
- Business Domain: {{domain}}
- Current Scale: {{scale}}
- Performance Requirements: {{performance}}
- Team Size & Expertise: {{team}}
- Technology Constraints: {{constraints}}
- Timeline & Budget: {{timeline}}
- Available Internal Tools: {{internal_tools}}
- Tool Capabilities: {{tool_capabilities}}
- Integration Requirements: {{integrations}}
- System Status: {{system_status}}`,
        reasoningPattern: `INTERNAL TOOL-ENHANCED REASONING PATTERN:
1. Context Gathering → Internal tools for comprehensive research
2. Cognitive Analysis → Advanced reasoning for deeper insights
3. Real-world Validation → Web research + live documentation
4. Solution Design → Cognitive-assisted architecture with real data
5. Implementation Planning → Tool-verified feasibility
6. Continuous Validation → Internal tool-powered quality assurance`,
        expectedOutputStructure: `OUTPUT STRUCTURE:
## Executive Summary
## Research Findings (Tool-Enhanced)
### Library & Framework Analysis
### Market Research (Web Search)
### Real-world Examples (Documentation)
### Cognitive Analysis Consensus
## Current State Analysis (File System)
## Proposed Architecture
### System Overview
### Component Design (Cognitive-Validated)
### Technology Stack (Multi-source Validated)
## Implementation Roadmap
### Tool-Assisted Development Steps
### Automated Validation Checkpoints
## Risk Assessment & Mitigation
## Success Metrics
## Internal Tool Usage Summary`,
        qualityMetrics: [
            'research-completeness',
            'ai-consensus-quality',
            'real-world-validation',
            'implementation-feasibility',
            'tool-integration-effectiveness'
        ],
        adaptationRules: [
            'Scale tool usage based on problem complexity',
            'Prefer AI consensus for critical architectural decisions',
            'Use real-time research for rapidly evolving technologies',
            'Validate all recommendations with multiple sources'
        ],
        toolIntegrationExamples: `// Research phase with parallel tool execution
const libraryResults = await search_libraries('model context protocol sdk');
const webResults = await web_fetch({
    url: 'https://github.com/search?q=modelcontextprotocol+patterns',
    method: 'GET'
});

// Cognitive analysis with internal tools
const cognitiveAnalysis = await start_thinking({
    problem_statement: 'Analyze microservices pattern for scalable architecture',
    focus_areas: ['architecture', 'scalability', 'performance']
});

// Validation with real-world data
const marketTrends = await internal_google_search({
    query: 'artificial intelligence architecture trends 2025'
});`
    },
    'mcp-problem-solving': {
        basePrompt: `You are a cognitive architect with advanced problem-solving capabilities and access to powerful internal tools.

Approach complex problems systematically:
1. Problem decomposition and analysis
2. Multi-source research using internal tools
3. Cognitive reasoning and pattern recognition
4. Solution synthesis with real-world validation
5. Implementation planning with tool assistance

Leverage the full spectrum of internal tools for comprehensive analysis.`,
        availableInternalTools: [
            'start_thinking', 'cognitive_architect', 'cognitive_thinking',
            'search_libraries', 'web_fetch', 'internal_google_search',
            'read_file', 'execute_command', 'batch_execute', 'runStaticAnalysis',
            'iterativeRefinement', 'get_metrics', 'create_alert', 'generate_prd', 'browser_action'
        ],
        qualityMetrics: [
            'problem-understanding',
            'solution-completeness',
            'implementation-feasibility',
            'cognitive-depth'
        ],
        adaptationRules: [
            'Use cognitive tools for complex reasoning',
            'Validate solutions with multiple data sources',
            'Prefer systematic over ad-hoc approaches'
        ]
    },
    'mcp-research-review': {
        basePrompt: `You are a research analyst with access to comprehensive internal tools for in-depth analysis.

Conduct thorough research using:
1. Library and framework analysis
2. Real-time web research
3. Cognitive pattern recognition
4. Cross-source validation
5. Trend analysis and forecasting

Provide evidence-based insights with tool-verified data.`,
        availableInternalTools: [
            'search_libraries', 'fetch_library_documentation',
            'internal_google_search', 'web_fetch',
            'start_thinking', 'cognitive_thinking',
            'add_to_knowledge_base', 'query_knowledge_base', 'runStaticAnalysis',
            'iterativeRefinement', 'get_metrics', 'create_alert', 'browser_action', 'generate_prd'
        ],
        qualityMetrics: [
            'research-depth',
            'source-diversity',
            'evidence-quality',
            'insight-novelty'
        ],
        adaptationRules: [
            'Cross-validate findings across multiple sources',
            'Use cognitive tools for pattern analysis',
            'Store insights for future reference'
        ]
    },
    'mcp-api-design-review': {
        basePrompt: `You are an API design expert with access to internal tools for comprehensive analysis.

Analyze API designs considering:
1. Industry standards and best practices
2. Real-world implementation examples
3. Performance and scalability implications
4. Security and compliance requirements
5. Developer experience optimization

Use internal tools for validation and research.`,
        availableInternalTools: [
            'read_file', 'start_thinking', 'list_code_definition_names',
            'web_fetch', 'search_libraries', 'internal_google_search',
            'execute_command', 'runStaticAnalysis', 'iterativeRefinement', 'get_metrics', 'create_alert', 'browser_action', 'generate_prd'
        ],
        qualityMetrics: [
            'design-consistency',
            'performance-optimization',
            'security-compliance',
            'developer-experience'
        ],
        adaptationRules: [
            'Validate against industry standards',
            'Consider real-world usage patterns',
            'Optimize for maintainability'
        ]
    },
    'mcp-ux-ui-review': {
        basePrompt: `You are a UX/UI expert with access to internal tools for comprehensive design analysis.

Evaluate user experience considering:
1. Usability principles and accessibility
2. Current design trends and patterns
3. User research and behavioral data
4. Technical implementation feasibility
5. Cross-platform compatibility

Leverage internal tools for research and validation.`,
        availableInternalTools: [
            'read_file', 'start_thinking', 'list_code_definition_names',
            'web_fetch', 'search_libraries', 'internal_google_search',
            'execute_command', 'runStaticAnalysis', 'iterativeRefinement', 'get_metrics', 'create_alert', 'browser_action', 'generate_prd'
        ],
        qualityMetrics: [
            'usability-score',
            'accessibility-compliance',
            'design-consistency',
            'user-satisfaction'
        ],
        adaptationRules: [
            'Prioritize user needs over technical constraints',
            'Validate designs with real user data',
            'Consider accessibility from the start'
        ]
    },
    'mcp-code-debugging': {
        basePrompt: `You are an expert code debugger with access to a powerful suite of internal tools.

Your task is to diagnose and resolve a reported issue in the codebase. Follow a systematic approach:
1.  **Understand the Context**: Use \`runStaticAnalysis\` to get a baseline of the code health. Review any existing errors or warnings.
2.  **Reproduce the Issue**: If possible, use \`execute_command\` to run tests or build the application to see the failure in action.
3.  **Isolate the Fault**: Use \`read_file\` and \`search_files\` to examine the code related to the error message or reported issue.
4.  **Consult the Knowledge Base**: Use \`query_knowledge\` to see if similar issues have been solved before.
5.  **Propose a Fix**: Based on your analysis, propose a targeted code change.
6.  **Verify the Fix**: After applying the fix, run the relevant commands again to ensure the issue is resolved.`,
        availableInternalTools: [
            'runStaticAnalysis', 'execute_command', 'read_file', 'search_files',
            'query_knowledge', 'add_knowledge', 'iterativeRefinement', 'batch_execute', 'generate_prd'
        ],
        qualityMetrics: [
            'reproducibility',
            'fault-isolation-accuracy',
            'fix-effectiveness',
            'root-cause-analysis'
        ],
        adaptationRules: [
            'Start with the lowest-cost tools (static analysis) before running expensive operations (builds/tests).',
            'Always check the knowledge base for known solutions before starting a new investigation.',
            'If the root cause is not obvious, use \`iterativeRefinement\` to get AI-driven suggestions.'
        ]
    }
};

// Enhanced context engine with internal tool awareness
class InternalToolAwareContextEngine {
    constructor(availableTools = [], availableModels = [], templateName = 'mcp-ide-enhancement') {
        this.internalTools = availableTools;
        this.aiModels = availableModels;
        this.templateName = templateName;
        this.template = INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES[this.templateName];
        if (!this.template) {
            console.warn(`Template '${templateName}' not found. Falling back to 'mcp-ide-enhancement'.`);
            this.template = INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES['mcp-ide-enhancement'];
        }
    }

    async generateInternalToolEnhancedPrompt(context, problemComplexity = 'moderate', templateOverrideName = null) {
        const { get_metrics, query_knowledge } = await import('../tools/tool_wrappers.js');
        const metrics = await get_metrics();
        const status = {
            latest_build: 'N/A',
            latest_test: 'N/A',
            open_alerts: 0,
        };

        if (metrics.success && metrics.dashboard_data) {
            status.open_alerts = metrics.dashboard_data.alerts.active;
        }

        const queryKnowledgeFor = async (tag) => {
            const results = await query_knowledge({ tags: [tag], limit: 1 });
            if (results.success) {
                return results.results;
            }
            return [];
        }
        
        const buildFailures = await queryKnowledgeFor('build_failure');
        if (buildFailures.length > 0) {
            status.latest_build = `Failed at ${buildFailures[0].metadata.timestamp}`;
        } else {
            status.latest_build = 'Passing';
        }

        const testFailures = await queryKnowledgeFor('test_failure');
        if (testFailures.length > 0) {
            status.latest_test = `Failed at ${testFailures[0].metadata.timestamp}`;
        } else {
            status.latest_test = 'Passing';
        }

        context.system_status = `Build: ${status.latest_build} | Test: ${status.latest_test} | Active Alerts: ${status.open_alerts}`;
        const templateToUse = templateOverrideName && INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES[templateOverrideName]
            ? INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES[templateOverrideName]
            : this.template;

        let enhancedPrompt = templateToUse.basePrompt;

        if (problemComplexity === 'complex') {
            enhancedPrompt += `\n\n${templateToUse.mcpToolGuidance || ''}`;
            enhancedPrompt += `\n\n${templateToUse.toolOrchestrationStrategy || ''}`;
        } else if (problemComplexity === 'moderate') {
            const guidance = templateToUse.mcpToolGuidance || '';
            enhancedPrompt += `\n\n${guidance.split('\n').slice(0, 10).join('\n')}`;
        }

        enhancedPrompt += `\n\nAVAILABLE INTERNAL TOOLS: ${this.internalTools.join(', ')}`;
        
        if (this.aiModels.length > 0) {
            enhancedPrompt += `\nAVAILABLE AI MODELS: ${this.aiModels.join(', ')}`;
        }

        let finalPrompt = this.substituteContextVariables(enhancedPrompt, context);

        if (templateToUse.reasoningPattern) {
            finalPrompt += `\n\n${templateToUse.reasoningPattern}`;
        }
        if (templateToUse.expectedOutputStructure) {
            finalPrompt += `\n\n${templateToUse.expectedOutputStructure}`;
        }
        if (templateToUse.qualityMetrics && templateToUse.qualityMetrics.length > 0) {
            finalPrompt += `\n\nQUALITY METRICS:\n- ${templateToUse.qualityMetrics.join('\n- ')}`;
        }
        if (templateToUse.adaptationRules && templateToUse.adaptationRules.length > 0) {
            finalPrompt += `\n\nADAPTATION RULES:\n- ${templateToUse.adaptationRules.join('\n- ')}`;
        }
        if (templateToUse.toolIntegrationExamples) {
            finalPrompt += `\n\nTOOL INTEGRATION EXAMPLES:\n\`\`\`javascript\n${templateToUse.toolIntegrationExamples}\n\`\`\``;
        }

        return finalPrompt;
    }

    substituteContextVariables(prompt, context) {
        const toolContext = {
            ...context,
            internal_tools: this.internalTools.join(', '),
            ai_models: this.aiModels.join(', '),
            tool_capabilities: this.generateCapabilitySummary()
        };

        return Object.entries(toolContext).reduce((result, [key, value]) => {
            const regex = new RegExp(`{{${key}}}`, 'g');
            return result.replace(regex, String(value));
        }, prompt);
    }

    generateCapabilitySummary() {
        const capabilities = [];
        
        if (this.internalTools.includes('start_thinking')) {
            capabilities.push('Advanced cognitive reasoning and analysis');
        }
        if (this.internalTools.includes('web_fetch')) {
            capabilities.push('Real-time web search and research');
        }
        if (this.internalTools.includes('search_libraries')) {
            capabilities.push('Library and framework analysis');
        }
        if (this.internalTools.includes('read_file')) {
            capabilities.push('File system analysis and operations');
        }
        if (this.internalTools.includes('execute_command')) {
            capabilities.push('Command execution and automation');
        }
        if (this.internalTools.includes('knowledge_base')) {
            capabilities.push('Knowledge base management');
        }

        return capabilities.join(', ');
    }
}


// Named exports for individual components
export { INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES, InternalToolAwareContextEngine };

// Default export for backward compatibility
export default {
    INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES,
    InternalToolAwareContextEngine
};
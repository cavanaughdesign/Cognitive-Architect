/**
 * 🔗 MCP-Aware Prompt System
 * Enhanced prompt templates that leverage the full MCP ecosystem
 * including external servers, tool orchestration, and dynamic capabilities
 */
export interface McpAwarePromptTemplate {
    id: string;
    name: string;
    domain: string;
    basePrompt: string;
    mcpToolGuidance: string;
    toolOrchestrationStrategy: string;
    availableMcpServers: string[];
    contextFramework: string;
    reasoningPattern: string;
    expectedOutputStructure: string;
    qualityMetrics: string[];
    adaptationRules: string[];
    mcpIntegrationExamples: string;
}
export declare const MCP_AWARE_PROMPT_TEMPLATES: Record<string, McpAwarePromptTemplate>;
export declare class McpAwareContextEngine {
    private mcpServers;
    private aiModels;
    constructor(availableServers?: string[], availableModels?: string[]);
    generateMcpEnhancedPrompt(template: McpAwarePromptTemplate, context: any, problemComplexity?: 'simple' | 'moderate' | 'complex'): Promise<string>;
    private substituteContextVariables;
    private generateCapabilitySummary;
}
declare const _default: {
    MCP_AWARE_PROMPT_TEMPLATES: Record<string, McpAwarePromptTemplate>;
    McpAwareContextEngine: typeof McpAwareContextEngine;
};
export default _default;
//# sourceMappingURL=McpAwarePromptSystem.d.ts.map
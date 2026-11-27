#!/usr/bin/env node
/**
 * 🔗 MCP-Enhanced Cognitive Context Integration Layer
 *
 * This module integrates the Base Prompt System with MCP-aware cognitive processing,
 * providing enhanced context engineering and tool orchestration capabilities.
 */
import { CognitiveContext, QualityMetrics } from './BasePromptSystem.js';
export interface EnhancedCognitiveInput {
    problem_statement: string;
    max_cognitive_steps?: number;
    focus_areas?: string[];
    enable_real_tools?: boolean;
    autonomous_mode?: boolean;
    output_format?: 'markdown_report' | 'json_components' | 'mermaid_architecture';
    previous_solution_summary?: string;
    mcp_context?: {
        available_servers?: string[];
        preferred_ai_models?: string[];
        enable_tool_orchestration?: boolean;
        max_parallel_requests?: number;
    };
    client_context?: {
        type: 'vscode' | 'claude-desktop' | 'cline' | 'roocode' | 'generic';
        version?: string;
        workspace_root?: string;
        active_file?: string;
        selected_text?: string;
        recent_files?: string[];
    };
    domain_hint?: string;
    quality_requirements?: {
        min_quality_score?: number;
        priority_metrics?: string[];
        output_style?: 'detailed' | 'concise' | 'executive';
    };
    session_context?: {
        session_id?: string;
        previous_sessions?: string[];
        user_preferences?: Record<string, any>;
    };
}
export interface EnhancedCognitiveOutput {
    solution_summary: string;
    cognitive_trace: any[];
    tools_used_internally: string[];
    final_confidence_score: number;
    processing_time_ms: number;
    next_action_suggestion?: string;
    quality_metrics: QualityMetrics;
    context_used: CognitiveContext;
    base_prompt_applied: string;
    template_id: string;
    mcp_tools_used?: string[];
    ai_models_consulted?: string[];
    tool_orchestration_summary?: string;
    optimization_suggestions?: string[];
    follow_up_questions?: string[];
}
export declare class EnhancedCognitiveProcessor {
    private sessionMemory;
    private qualityHistory;
    private mcpContextEngine;
    constructor(availableServers?: string[], availableModels?: string[]);
    /**
     * Process cognitive input with MCP-enhanced context engineering
     */
    processEnhancedCognitive(input: EnhancedCognitiveInput, originalProcessor: (input: any) => any): Promise<EnhancedCognitiveOutput>;
    /**
     * Assess problem complexity for MCP tool selection
     */
    private assessProblemComplexity;
    /**
     * Select appropriate MCP-aware template based on problem
     */
    private selectMcpAwareTemplate;
    /**
     * Enhance input with MCP context and capabilities
     */
    private enhanceInputWithMcpContext;
    /**
     * Extract MCP usage information from processing output
     */
    private extractMcpUsageInfo;
    /**
     * Extract AI model from cognitive trace
     */
    private extractModelFromTrace;
    /**
     * Assess quality with MCP-specific metrics
     */
    private assessMcpEnhancedQuality;
    /**
     * Calculate quality bonus for effective MCP usage
     */
    private calculateMcpQualityBonus;
    /**
     * Generate MCP-aware optimization suggestions
     */
    private generateMcpOptimizationSuggestions;
    /**
     * Build comprehensive cognitive context from input
     */
    private buildCognitiveContext;
    /**
     * Detect problem type from statement and context
     */
    private detectProblemType;
    /**
     * Enhance input with contextual prompt
     */
    private enhanceInputWithPrompt;
    /**
     * Enhance focus areas based on context
     */
    private enhanceFocusAreas;
    /**
     * Generate optimization suggestions based on quality metrics
     */
    private generateOptimizationSuggestions;
    /**
     * Generate contextual follow-up questions
     */
    private generateFollowUpQuestions;
    /**
     * Record session learning for future improvement
     */
    recordSessionLearning(sessionId: string, problemType: string, context: CognitiveContext, qualityMetrics: QualityMetrics): void;
    private detectLanguage;
    private detectFramework;
    private detectProjectType;
    private generateCodebaseSummary;
    private inferDomain;
    /**
     * Get session statistics
     */
    getSessionStats(sessionId: string): any;
}
export declare const enhancedProcessor: EnhancedCognitiveProcessor;
declare const _default: {
    EnhancedCognitiveProcessor: typeof EnhancedCognitiveProcessor;
    enhancedProcessor: EnhancedCognitiveProcessor;
};
export default _default;
//# sourceMappingURL=CognitiveIntegration.d.ts.map
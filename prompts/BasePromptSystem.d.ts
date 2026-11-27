/**
 * This system provides specialized prompts, context templates, and reasoning frameworks
 * to enhance the cognitive processing capabilities of the MCP server across different
 * problem domains and client integrations.
 */
export interface PromptTemplate {
    id: string;
    name: string;
    domain: string;
    basePrompt: string;
    contextFramework: string;
    reasoningPattern: string;
    expectedOutputStructure: string;
    qualityMetrics: string[];
    adaptationRules: string[];
}
export interface CognitiveContext {
    sessionId: string;
    domain: string;
    clientType: 'vscode' | 'claude-desktop' | 'cline' | 'roocode' | 'generic';
    previousSessions: string[];
    userPreferences: Record<string, any>;
    workspaceContext: WorkspaceContext;
    currentProblemType: string;
}
export interface WorkspaceContext {
    rootPath?: string;
    language?: string;
    framework?: string;
    projectType?: string;
    recentFiles?: string[];
    activeFile?: string;
    codebase_summary?: string;
}
export declare const PROMPT_TEMPLATES: Record<string, PromptTemplate>;
export declare class ContextEngineeringEngine {
    private templates;
    private contextHistory;
    private learningPatterns;
    /**
     * Generate contextual prompt for a specific problem type and client
     */
    generateContextualPrompt(problemType: string, cognitiveContext: CognitiveContext, problemStatement: string): string;
    /**
     * Select the most appropriate template based on problem type and context
     */
    private selectOptimalTemplate;
    /**
     * Contextualize prompt with specific problem and workspace information
     */
    private contextualizePrompt;
    /**
     * Add personalization based on client type and user preferences
     */
    private addPersonalizationLayer;
    /**
     * Populate context framework template with actual values
     */
    private populateContextFramework;
    /**
     * Format workspace context for inclusion in prompt
     */
    private formatWorkspaceContext;
    /**
     * Format insights from previous sessions
     */
    private formatPreviousInsights;
    /**
     * Infer domain from problem type and context
     */
    private inferDomain;
    /**
     * Estimate codebase size from context
     */
    private estimateCodebaseSize;
    /**
     * Infer system scale from context
     */
    private inferSystemScale;
    /**
     * Learn from successful sessions to improve future prompting
     */
    recordSessionSuccess(sessionId: string, problemType: string, context: CognitiveContext, qualityScore: number): void;
    /**
     * Get template by ID
     */
    getTemplate(templateId: string): PromptTemplate | undefined;
    /**
     * List all available templates
     */
    listTemplates(): PromptTemplate[];
    /**
     * Add or update a template
     */
    addTemplate(template: PromptTemplate): void;
}
export interface QualityMetrics {
    completeness: number;
    accuracy: number;
    clarity: number;
    actionability: number;
    contextRelevance: number;
    overallScore: number;
}
export declare class QualityAssessmentEngine {
    /**
     * Assess the quality of cognitive output against expected metrics
     */
    assessOutputQuality(output: string, template: PromptTemplate, problemStatement: string, context: CognitiveContext): QualityMetrics;
    private assessCompleteness;
    private assessAccuracy;
    private assessClarity;
    private assessActionability;
    private assessContextRelevance;
    private extractKeywords;
}
export declare const contextEngine: ContextEngineeringEngine;
export declare const qualityEngine: QualityAssessmentEngine;
declare const _default: {
    ContextEngineeringEngine: typeof ContextEngineeringEngine;
    QualityAssessmentEngine: typeof QualityAssessmentEngine;
    PROMPT_TEMPLATES: Record<string, PromptTemplate>;
    contextEngine: ContextEngineeringEngine;
    qualityEngine: QualityAssessmentEngine;
};
export default _default;
//# sourceMappingURL=BasePromptSystem.d.ts.map
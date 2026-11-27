#!/usr/bin/env node
/**
 * 🔗 MCP-Enhanced Cognitive Context Integration Layer
 *
 * This module integrates the Base Prompt System with MCP-aware cognitive processing,
 * providing enhanced context engineering and tool orchestration capabilities.
 */
import { contextEngine, qualityEngine, PROMPT_TEMPLATES } from './BasePromptSystem.js';
import { INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES } from './McpAwarePromptSystem.js';
// =============================================================================
// 🧠 MCP-ENHANCED COGNITIVE PROCESSOR
// =============================================================================
export class EnhancedCognitiveProcessor {
    sessionMemory = new Map();
    qualityHistory = new Map();
    // Removed mcpContextEngine;
    constructor(availableServers = [], availableModels = []) {
        // Removed mcpContextEngine initialization
    }
    /**
     * Process cognitive input with MCP-enhanced context engineering
     */
    async processEnhancedCognitive(input, originalProcessor) {
        const startTime = Date.now();
        
        // 0. Check for elicitation requirements
        const elicitationRequest = this.checkElicitationRequirements(input);
        if (elicitationRequest) {
            throw new Error(`ELICITATION_REQUIRED:${JSON.stringify(elicitationRequest)}`);
        }
        
        // 1. Build comprehensive cognitive context
        const cognitiveContext = this.buildCognitiveContext(input);
        // 2. Generate standard prompt
        const templateId = this.detectProblemType(input.problem_statement, cognitiveContext);
        const basePrompt = contextEngine.generateContextualPrompt(templateId, cognitiveContext, input.problem_statement);
        // 4. Add MCP server awareness to input
        const enhancedInput = this.enhanceInputWithMcpContext(input, basePrompt, cognitiveContext);
        // 5. Process with original cognitive processor
        const rawOutput = await originalProcessor(enhancedInput);
        // 6. Extract MCP usage information
        const mcpUsageInfo = this.extractMcpUsageInfo(rawOutput);
        // 7. Assess output quality with MCP-aware metrics
        const mcpTemplateId = this.selectMcpAwareTemplate(input.problem_statement, cognitiveContext, templateId);
        const usesMcpTemplate = mcpTemplateId !== null;
        const template = usesMcpTemplate
            ? INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES[mcpTemplateId]
            : contextEngine.getTemplate(templateId) || PROMPT_TEMPLATES['problem-solving'];
        const qualityMetrics = this.assessMcpEnhancedQuality(rawOutput.solution_summary || JSON.stringify(rawOutput), template, input.problem_statement, cognitiveContext, mcpUsageInfo);
        // 8. Generate MCP-aware optimization suggestions
        const optimizationSuggestions = this.generateMcpOptimizationSuggestions(qualityMetrics, cognitiveContext, rawOutput, mcpUsageInfo);
        // 9. Store session learning
        const sessionId = input.session_context?.session_id || 'default';
        this.recordSessionLearning(sessionId, templateId, cognitiveContext, qualityMetrics);
        // 10. Build enhanced output with MCP information
        const enhancedOutput = {
            ...rawOutput,
            quality_metrics: qualityMetrics,
            context_used: cognitiveContext,
            base_prompt_applied: basePrompt, // Full prompt without truncation
            template_id: templateId,
            mcp_tools_used: mcpUsageInfo?.toolsUsed || [],
            ai_models_consulted: mcpUsageInfo?.modelsUsed || [],
            tool_orchestration_summary: mcpUsageInfo?.orchestrationSummary,
            optimization_suggestions: optimizationSuggestions,
            follow_up_questions: this.generateFollowUpQuestions(input.problem_statement, cognitiveContext)
        };
        enhancedOutput.processing_time_ms = Date.now() - startTime;
        return enhancedOutput;
    }
    /**
     * Check if elicitation is required based on input validation
     */
    checkElicitationRequirements(input) {
        // Check if problem_statement is missing or empty
        if (!input.problem_statement || input.problem_statement.trim() === '') {
            return {
                method: "elicitation/create",
                params: {
                    requestedSchema: {
                        type: "object",
                        properties: {
                            problem_statement: {
                                type: "string",
                                description: "Please describe the problem you'd like me to help solve."
                            }
                        },
                        required: ["problem_statement"]
                    }
                }
            };
        }

        // Check if focus_areas is missing
        if (!input.focus_areas || input.focus_areas.length === 0) {
            return {
                method: "elicitation/create",
                params: {
                    requestedSchema: {
                        type: "object",
                        properties: {
                            focus_areas: {
                                type: "array",
                                items: { type: "string" },
                                description: "What specific areas should I focus on? (e.g., scalability, performance, security)"
                            }
                        },
                        required: ["focus_areas"]
                    }
                }
            };
        }

        // Check for microservice architecture without cloud provider preference
        const isMicroserviceArchitecture = input.problem_statement.toLowerCase().includes('microservice');
        const hasCloudProvider = input.session_context?.user_preferences?.cloud_provider;
        
        if (isMicroserviceArchitecture && !hasCloudProvider) {
            return {
                method: "elicitation/create",
                params: {
                    requestedSchema: {
                        type: "object",
                        properties: {
                            cloud_provider: {
                                type: "string",
                                enum: ["aws", "azure", "gcp", "on-premise"],
                                description: "Which cloud provider would you prefer for the microservice architecture?"
                            }
                        },
                        required: ["cloud_provider"]
                    }
                }
            };
        }

        return null; // No elicitation required
    }

    /**
     * Assess problem complexity for MCP tool selection
     */
    assessProblemComplexity(problem, context) {
        const indicators = {
            simple: ['basic', 'simple', 'quick', 'straightforward'],
            moderate: ['design', 'implement', 'create', 'build'],
            complex: ['architecture', 'enterprise', 'scalable', 'comprehensive', 'system', 'integration']
        };
        const lowerProblem = problem.toLowerCase();
        if (indicators.complex.some(indicator => lowerProblem.includes(indicator))) {
            return 'complex';
        }
        if (indicators.moderate.some(indicator => lowerProblem.includes(indicator))) {
            return 'moderate';
        }
        return 'simple';
    }
    /**
     * Select appropriate MCP-aware template based on problem
     */
    selectMcpAwareTemplate(problem, context, templateName) {
        if (templateName && INTERNAL_TOOL_AWARE_PROMPT_TEMPLATES[templateName]) {
            return templateName;
        }
        const problemLower = problem.toLowerCase();
        if (problemLower.includes('architecture') || problemLower.includes('system design') || problemLower.includes('scalable')) {
            return 'mcp-software-architecture';
        }
        if (problemLower.includes('ide') || problemLower.includes('extension') || problemLower.includes('developer experience')) {
            return 'mcp-ide-enhancement';
        }
        // Default to MCP-enhanced problem solving for complex problems
        if (this.assessProblemComplexity(problem, context) === 'complex') {
            return 'mcp-problem-solving';
        }
        return null; // Use standard templates for simpler problems
    }
    /**
     * Enhance input with MCP context and capabilities
     */
    enhanceInputWithMcpContext(input, basePrompt, context) {
        const mcpContext = input.mcp_context || {};
        return {
            ...input,
            problem_statement: `${basePrompt}\n\nPROBLEM TO SOLVE:\n${input.problem_statement}`,
            enable_real_tools: input.enable_real_tools !== false, // Default to true for MCP
            max_cognitive_steps: input.max_cognitive_steps || (mcpContext.enable_tool_orchestration ? 8 : 5),
            _mcp_enhanced: true,
            _available_servers: mcpContext.available_servers || [],
            _preferred_models: mcpContext.preferred_ai_models || []
        };
    }
    /**
     * Extract MCP usage information from processing output
     */
    extractMcpUsageInfo(output) {
        if (!output.tools_used_internally) {
            return null;
        }
        const mcpTools = output.tools_used_internally.filter((tool) => tool.includes('use_mcp_tool') || tool.includes('task-master') || tool.includes('github') ||
            tool.includes('brave-search') || tool.includes('filesystem'));
        // Extract AI models from cognitive trace if available
        const modelsUsed = [];
        if (output.cognitive_trace) {
            output.cognitive_trace.forEach((trace) => {
                if (trace.tool_suggestion?.includes('task-master-mcp')) {
                    const model = this.extractModelFromTrace(trace);
                    if (model && !modelsUsed.includes(model)) {
                        modelsUsed.push(model);
                    }
                }
            });
        }
        return {
            toolsUsed: mcpTools,
            modelsUsed,
            orchestrationSummary: mcpTools.length > 3 ? `Used ${mcpTools.length} MCP tools with ${modelsUsed.length} AI models` : undefined
        };
    }
    /**
     * Extract AI model from cognitive trace
     */
    extractModelFromTrace(trace) {
        const text = JSON.stringify(trace);
        const models = ['claude-3.5-sonnet', 'gpt-4', 'perplexity-sonar', 'groq'];
        return models.find(model => text.includes(model)) || null;
    }
    /**
     * Assess quality with MCP-specific metrics
     */
    assessMcpEnhancedQuality(output, template, problem, context, mcpInfo) {
        // Start with base quality assessment
        const baseQuality = qualityEngine.assessOutputQuality(output, template, problem, context);
        // Add MCP-specific quality factors
        const mcpBonus = this.calculateMcpQualityBonus(mcpInfo);
        return {
            ...baseQuality,
            overallScore: Math.min(1.0, baseQuality.overallScore + mcpBonus),
            mcp_integration_quality: mcpInfo ? 0.8 + (mcpInfo.toolsUsed.length * 0.05) : 0.0
        };
    }
    /**
     * Calculate quality bonus for effective MCP usage
     */
    calculateMcpQualityBonus(mcpInfo) {
        if (!mcpInfo)
            return 0;
        let bonus = 0;
        // Bonus for tool diversity
        if (mcpInfo.toolsUsed.length >= 2)
            bonus += 0.1;
        if (mcpInfo.toolsUsed.length >= 4)
            bonus += 0.1;
        // Bonus for AI model usage
        if (mcpInfo.modelsUsed.length >= 1)
            bonus += 0.05;
        if (mcpInfo.modelsUsed.length >= 2)
            bonus += 0.05;
        // Bonus for orchestration
        if (mcpInfo.orchestrationSummary)
            bonus += 0.1;
        return Math.min(0.3, bonus); // Cap at 30% bonus
    }
    /**
     * Generate MCP-aware optimization suggestions
     */
    generateMcpOptimizationSuggestions(quality, context, output, mcpInfo) {
        const suggestions = [];
        // Base optimization suggestions
        suggestions.push(...this.generateOptimizationSuggestions(quality, context, output));
        // MCP-specific suggestions
        if (!mcpInfo || mcpInfo.toolsUsed.length === 0) {
            suggestions.push('Consider using MCP tools for enhanced research and validation');
        }
        if (!mcpInfo || mcpInfo.modelsUsed.length === 0) {
            suggestions.push('Leverage multiple AI models via task-master-mcp for diverse perspectives');
        }
        if (mcpInfo && mcpInfo.toolsUsed.length === 1) {
            suggestions.push('Combine multiple MCP servers for more comprehensive analysis');
        }
        const mcpQuality = quality.mcp_integration_quality || 0;
        if (mcpQuality < 0.5) {
            suggestions.push('Improve MCP tool orchestration for better integration quality');
        }
        return suggestions;
    }
    /**
     * Build comprehensive cognitive context from input
     */
    buildCognitiveContext(input) {
        const sessionId = input.session_context?.session_id || 'default';
        // Retrieve or create session context
        let baseContext = this.sessionMemory.get(sessionId);
        if (!baseContext) {
            baseContext = {
                sessionId,
                domain: 'general',
                clientType: 'generic',
                previousSessions: [],
                userPreferences: {},
                workspaceContext: {},
                currentProblemType: 'problem-solving'
            };
        }
        // Update with current input context
        const workspaceContext = {
            rootPath: input.client_context?.workspace_root,
            activeFile: input.client_context?.active_file,
            recentFiles: input.client_context?.recent_files,
            language: this.detectLanguage(input.client_context),
            framework: this.detectFramework(input.client_context),
            projectType: this.detectProjectType(input.client_context),
            codebase_summary: this.generateCodebaseSummary(input.client_context)
        };
        const enhancedContext = {
            ...baseContext,
            clientType: input.client_context?.type || baseContext.clientType,
            domain: input.domain_hint || this.inferDomain(input.problem_statement),
            previousSessions: input.session_context?.previous_sessions || baseContext.previousSessions,
            userPreferences: { ...baseContext.userPreferences, ...input.session_context?.user_preferences },
            workspaceContext,
            currentProblemType: this.detectProblemType(input.problem_statement, baseContext)
        };
        // Store updated context
        this.sessionMemory.set(sessionId, enhancedContext);
        return enhancedContext;
    }
    /**
     * Detect problem type from statement and context
     */
    detectProblemType(problemStatement, context) {
        // Ensure problemStatement is a string before calling toLowerCase
        const statement = (problemStatement && typeof problemStatement === 'string') 
            ? problemStatement.toLowerCase() 
            : '';
        // Direct keyword matching
        if (statement.includes('architecture') || statement.includes('system design') || statement.includes('microservice')) {
            return 'software-architecture';
        }
        if (statement.includes('ide') || statement.includes('extension') || statement.includes('vscode') || statement.includes('editor')) {
            return 'ide-enhancement';
        }
        if (statement.includes('code') || statement.includes('refactor') || statement.includes('optimization') || statement.includes('performance')) {
            return 'code-analysis';
        }
        // Context-based inference
        if (context.workspaceContext.language || context.workspaceContext.framework) {
            if (statement.includes('analyze') || statement.includes('review') || statement.includes('improve')) {
                return 'code-analysis';
            }
            return 'software-architecture';
        }
        if (context.clientType === 'vscode' && (statement.includes('workspace') || statement.includes('project'))) {
            return 'ide-enhancement';
        }
        return 'problem-solving';
    }
    /**
     * Enhance input with contextual prompt
     */
    enhanceInputWithPrompt(input, basePrompt, context) {
        // Create enhanced problem statement with context
        const contextualProblemStatement = `
${basePrompt}

ORIGINAL PROBLEM:
${input.problem_statement}

Please analyze this problem using the framework and reasoning pattern provided above. 
Ensure your response follows the expected output structure and maintains high quality across all specified metrics.
`;
        return {
            ...input,
            problem_statement: contextualProblemStatement,
            // Add context hints to focus areas
            focus_areas: this.enhanceFocusAreas(input.focus_areas, context),
            // Ensure autonomous mode for complex processing
            autonomous_mode: input.autonomous_mode !== false,
            // Extend max steps for complex problems
            max_cognitive_steps: Math.max(input.max_cognitive_steps || 5, 7)
        };
    }
    /**
     * Enhance focus areas based on context
     */
    enhanceFocusAreas(originalFocusAreas, context) {
        const baseFocusAreas = originalFocusAreas || ['analysis'];
        // Add context-specific focus areas
        switch (context.currentProblemType) {
            case 'software-architecture':
                return [...baseFocusAreas, 'system_design', 'scalability', 'performance'];
            case 'ide-enhancement':
                return [...baseFocusAreas, 'user_experience', 'integration', 'performance'];
            case 'code-analysis':
                return [...baseFocusAreas, 'code_quality', 'security', 'maintainability'];
            default:
                return baseFocusAreas;
        }
    }
    /**
     * Generate optimization suggestions based on quality metrics
     */
    generateOptimizationSuggestions(qualityMetrics, context, rawOutput) {
        const suggestions = [];
        if (qualityMetrics.completeness < 0.7) {
            suggestions.push('Consider adding more detailed sections to improve completeness');
        }
        if (qualityMetrics.actionability < 0.6) {
            suggestions.push('Include more specific action steps and implementation details');
        }
        if (qualityMetrics.clarity < 0.7) {
            suggestions.push('Break down complex concepts into smaller, clearer sections');
        }
        if (qualityMetrics.contextRelevance < 0.6) {
            suggestions.push(`Better incorporate ${context.clientType} specific considerations`);
        }
        // Template-specific suggestions
        const template = contextEngine.getTemplate(context.currentProblemType);
        if (template && qualityMetrics.overallScore < 0.8) {
            suggestions.push(`Follow the ${template.name} template more closely for better structure`);
        }
        return suggestions;
    }
    /**
     * Generate contextual follow-up questions
     */
    generateFollowUpQuestions(problemStatement, context) {
        const questions = [];
        // General follow-ups
        questions.push('Would you like me to elaborate on any specific aspect of the solution?');
        questions.push('Are there any constraints or requirements I should consider?');
        // Context-specific questions
        switch (context.currentProblemType) {
            case 'software-architecture':
                questions.push('What is the expected scale and performance requirements?');
                questions.push('Are there specific technology preferences or constraints?');
                break;
            case 'ide-enhancement':
                questions.push('Which IDE features are most important to your workflow?');
                questions.push('How many developers would be using this enhancement?');
                break;
            case 'code-analysis':
                questions.push('What are the main quality concerns in your codebase?');
                questions.push('Are there specific performance bottlenecks you\'ve noticed?');
                break;
        }
        return questions;
    }
    /**
     * Record session learning for future improvement
     */
    recordSessionLearning(sessionId, problemType, context, qualityMetrics) {
        // Store quality history
        if (!this.qualityHistory.has(sessionId)) {
            this.qualityHistory.set(sessionId, []);
        }
        this.qualityHistory.get(sessionId).push(qualityMetrics);
        // Record with context engine
        contextEngine.recordSessionSuccess(sessionId, problemType, context, qualityMetrics.overallScore);
    }
    // =============================================================================
    // 🔍 UTILITY METHODS
    // =============================================================================
    detectLanguage(clientContext) {
        if (!clientContext?.active_file)
            return undefined;
        const extension = clientContext.active_file.split('.').pop()?.toLowerCase();
        const languageMap = {
            'js': 'javascript',
            'ts': 'typescript',
            'py': 'python',
            'java': 'java',
            'cpp': 'c++',
            'c': 'c',
            'cs': 'c#',
            'go': 'go',
            'rs': 'rust',
            'php': 'php',
            'rb': 'ruby'
        };
        return extension ? languageMap[extension] : undefined;
    }
    detectFramework(clientContext) {
        if (!clientContext?.recent_files)
            return undefined;
        const files = clientContext.recent_files.join(' ').toLowerCase();
        if (files.includes('package.json')) {
            if (files.includes('next') || files.includes('react'))
                return 'Next.js/React';
            if (files.includes('vue'))
                return 'Vue.js';
            if (files.includes('angular'))
                return 'Angular';
            if (files.includes('express'))
                return 'Express.js';
            return 'Node.js';
        }
        if (files.includes('requirements.txt') || files.includes('pyproject.toml')) {
            if (files.includes('django'))
                return 'Django';
            if (files.includes('flask'))
                return 'Flask';
            if (files.includes('fastapi'))
                return 'FastAPI';
            return 'Python';
        }
        return undefined;
    }
    detectProjectType(clientContext) {
        if (!clientContext?.recent_files)
            return undefined;
        const files = clientContext.recent_files.join(' ').toLowerCase();
        if (files.includes('dockerfile') || files.includes('docker-compose'))
            return 'containerized';
        if (files.includes('kubernetes') || files.includes('k8s'))
            return 'kubernetes';
        if (files.includes('terraform') || files.includes('.tf'))
            return 'infrastructure';
        if (files.includes('package.json'))
            return 'web-application';
        if (files.includes('requirements.txt'))
            return 'python-project';
        if (files.includes('pom.xml') || files.includes('build.gradle'))
            return 'java-project';
        return 'general';
    }
    generateCodebaseSummary(clientContext) {
        if (!clientContext?.recent_files)
            return undefined;
        const fileCount = clientContext.recent_files.length;
        const language = this.detectLanguage(clientContext);
        const framework = this.detectFramework(clientContext);
        return `${fileCount} recent files, ${language || 'multi-language'} ${framework ? `with ${framework}` : ''}`.trim();
    }
    inferDomain(problemStatement) {
        const statement = (typeof problemStatement === 'string' ? problemStatement : String(problemStatement || '')).toLowerCase();
        if (statement.includes('code') || statement.includes('programming') || statement.includes('software')) {
            return 'software-engineering';
        }
        if (statement.includes('design') || statement.includes('architecture')) {
            return 'system-design';
        }
        if (statement.includes('ide') || statement.includes('editor') || statement.includes('development tool')) {
            return 'developer-experience';
        }
        return 'general';
    }
    /**
     * Get session statistics
     */
    getSessionStats(sessionId) {
        const qualityHistory = this.qualityHistory.get(sessionId) || [];
        const sessionContext = this.sessionMemory.get(sessionId);
        if (qualityHistory.length === 0) {
            return { message: 'No sessions recorded yet' };
        }
        const avgQuality = qualityHistory.reduce((sum, metrics) => sum + metrics.overallScore, 0) / qualityHistory.length;
        const latestQuality = qualityHistory[qualityHistory.length - 1];
        return {
            sessionId,
            totalSessions: qualityHistory.length,
            averageQuality: avgQuality,
            latestQuality: latestQuality.overallScore,
            improvementTrend: qualityHistory.length > 1
                ? latestQuality.overallScore - qualityHistory[qualityHistory.length - 2].overallScore
                : 0,
            context: sessionContext,
            qualityBreakdown: {
                completeness: latestQuality.completeness,
                accuracy: latestQuality.accuracy,
                clarity: latestQuality.clarity,
                actionability: latestQuality.actionability,
                contextRelevance: latestQuality.contextRelevance
            }
        };
    }
}
// =============================================================================
// 🚀 EXPORT MCP-AWARE ENHANCED PROCESSOR
// =============================================================================
// Initialize MCP-aware enhanced processor with default server configuration
async function createMcpAwareProcessor() {
    try {
        // Get available MCP servers from the initialization
        const { listMcpServers } = await import('../tools/tool_wrappers.js');
        const availableServers = await listMcpServers();
        // Default AI models available via task-master-mcp
        const availableModels = [
            'claude-3.5-sonnet', 'claude-3-opus', 'claude-3-haiku',
            'gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo',
            'perplexity-sonar', 'groq-llama', 'gemini-pro'
        ];
        console.error(`🧠 Initialized MCP-aware processor with ${availableServers.length} servers and ${availableModels.length} AI models`);
        return new EnhancedCognitiveProcessor(availableServers, availableModels);
    }
    catch (error) {
        console.warn('⚠️ Could not initialize MCP-aware processor, falling back to basic:', error);
        return new EnhancedCognitiveProcessor([], []);
    }
}
// Export the enhanced processor (initialized asynchronously)
export const enhancedProcessor = await createMcpAwareProcessor();
export default {
    EnhancedCognitiveProcessor,
    enhancedProcessor
};
//# sourceMappingURL=CognitiveIntegration.js.map
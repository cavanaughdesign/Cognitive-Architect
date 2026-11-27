#!/usr/bin/env node

/**
 * 🔗 MCP-Enhanced Cognitive Context Integration Layer
 * 
 * This module integrates the Base Prompt System with MCP-aware cognitive processing,
 * providing enhanced context engineering and tool orchestration capabilities.
 */

import { 
  contextEngine, 
  qualityEngine, 
  CognitiveContext, 
  WorkspaceContext,
  QualityMetrics,
  PROMPT_TEMPLATES 
} from './BasePromptSystem.js';

import { TodoPromptEngine, TodoContext } from './TodoPromptTemplates.js';
import { getTodoServiceInstance } from '../tools/tool_wrappers.js';
import { TodoService } from '../src/utils/TodoService.js';

// =============================================================================
// 🎯 MCP-ENHANCED COGNITIVE INPUT PROCESSING WITH TODO INTEGRATION
// =============================================================================

export interface TodoTaskContext {
  active_todos?: Array<{
    id: string;
    content: string;
    status: 'pending' | 'in_progress' | 'completed';
    priority: 'high' | 'medium' | 'low';
    created_at: number;
    due_at?: number;
    tags?: string[];
  }>;
  todo_patterns?: {
    completion_rate: number;
    average_task_duration: number;
    priority_distribution: Record<string, number>;
    common_task_types: string[];
  };
  task_dependencies?: Array<{
    task_id: string;
    depends_on: string[];
    blocks: string[];
  }>;
  autonomous_planning_enabled?: boolean;
  task_prioritization_strategy?: 'deadline' | 'priority' | 'dependency' | 'complexity' | 'impact';
}

export interface EnhancedCognitiveInput {
  problem_statement: string;
  max_cognitive_steps?: number;
  focus_areas?: string[];
  enable_real_tools?: boolean;
  autonomous_mode?: boolean;
  output_format?: 'markdown_report' | 'json_components' | 'mermaid_architecture' | 'prd_markdown' | 'technical_spec_markdown' | 'user_stories_json' | 'test_plan_markdown' | 'presentation_slides_json';
  previous_solution_summary?: string;
  tool_timeout_seconds?: number;
  
  client_context?: {
    type: 'vscode' | 'claude-desktop' | 'cline' | 'roocode' | 'generic' |'kilo-code';
    version?: string;
    workspace_root?: string;
    active_file?: string;
    selected_text?: string;
    recent_files?: string[];
    workspace_context_summary?: string;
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
  
  todo_context?: TodoTaskContext;
  elicitation_context?: ElicitationContext;
}

export interface ElicitationContext {
  missing_requirements?: string[];
  clarification_needed?: string[];
  user_preferences?: Record<string, any>;
}

// Interface for the Elicitation Request, matching the JSON-RPC structure
export interface ElicitationRequest {
  jsonrpc: string;
  id: number;
  method: "elicitation/create";
  params: {
    message: string;
    requestedSchema: {
      type: string;
      properties: Record<string, any>;
      required?: string[];
    };
  };
}

export interface EnhancedCognitiveOutput {
  solution_summary: string;
  cognitive_trace: any[];
  tools_used_internally: string[];
  final_confidence_score: number;
  processing_time_ms: number;
  next_action_suggestion?: string;
  
  // MCP-enhanced output fields
  quality_metrics: QualityMetrics;
  context_used: CognitiveContext;
  base_prompt_applied: string;
  template_id: string;
  optimization_suggestions?: string[];
  follow_up_questions?: string[];
  output_format?: 'markdown_report' | 'json_components' | 'mermaid_architecture' | 'prd_markdown' | 'technical_spec_markdown' | 'user_stories_json' | 'test_plan_markdown' | 'presentation_slides_json';
  
  // Todo-enhanced output fields
  suggested_todos?: Array<{
    content: string;
    priority: 'high' | 'medium' | 'low';
    estimated_duration?: number;
    dependencies?: string[];
    tags?: string[];
  }>;
  task_prioritization?: {
    strategy_used: string;
    priority_reasoning: string;
    recommended_order: string[];
  };
  autonomous_planning_results?: {
    plan_generated: boolean;
    planning_strategy: string;
    execution_timeline?: Array<{
      phase: string;
      tasks: string[];
      estimated_duration: number;
    }>;
  };
}

// =============================================================================
// 🧠 MCP-ENHANCED COGNITIVE PROCESSOR
// =============================================================================

import { GoogleGenerativeAI } from '@google/generative-ai'; // Import for LLM calls

export class EnhancedCognitiveProcessor {
  private sessionMemory: Map<string, CognitiveContext> = new Map();
  private qualityHistory: Map<string, QualityMetrics[]> = new Map();
  private todoPromptEngine: TodoPromptEngine;
  private genAI: GoogleGenerativeAI; // Initialize Google Generative AI
  private todoService: TodoService | null = null;
  private elicitationTemplates: Record<string, any> = {}; // To store loaded templates

  constructor(availableServers: string[] = [], availableModels: string[] = []) {
    this.todoPromptEngine = new TodoPromptEngine();
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || ""); // Initialize with API key
    this.initializeTodoService().catch(error => console.error("Failed to initialize TodoService on construction", error));

  }

  private async initializeTodoService(): Promise<void> {
    try {
      this.todoService = await getTodoServiceInstance();
    } catch (error) {
      console.warn('TodoService not available:', error);
    }
  }



  /**
   * Process cognitive input with MCP-enhanced context engineering and todo integration
   */
  public async processWithElicitation(input: EnhancedCognitiveInput): Promise<ElicitationRequest | null> {
    // 1. Analyze input for missing information
    const gaps = await this.identifyInformationGaps(input);

    // 2. Generate elicitation prompts if needed
    if ((gaps.missing_requirements ?? []).length > 0 || (gaps.clarification_needed ?? []).length > 0) {
      return this.generateElicitationRequest(gaps);
    }

    return null;
  }

  /**
   * Identifies information gaps in the input.
   * This is a placeholder for actual LLM-driven gap identification.
   */
  private async identifyInformationGaps(input: EnhancedCognitiveInput): Promise<ElicitationContext> {
    const missingRequirements: string[] = [];
    const clarificationNeeded: string[] = [];
    const userPreferences: Record<string, any> = input.session_context?.user_preferences || {};

    // Example gap identification logic (replace with LLM-driven analysis)
    if (!input.problem_statement) {
      missingRequirements.push("problem_statement");
    }
    if (!input.focus_areas || input.focus_areas.length === 0) {
      clarificationNeeded.push("focus_areas: What specific areas should I focus on?");
    }
    if (input.problem_statement && /\bmicroservices?\b/i.test(input.problem_statement) && !userPreferences.cloud_provider) {
      clarificationNeeded.push("cloud_provider: What's your preferred cloud provider (AWS, Azure, GCP)?");
    }

    return {
      missing_requirements: missingRequirements,
      clarification_needed: clarificationNeeded,
      user_preferences: userPreferences,
    };
  }

  /**
   * Generates an ElicitationRequest based on identified gaps.
   * This will be sent back to the MCP client.
   */
  private async generateElicitationRequest(gaps: ElicitationContext): Promise<ElicitationRequest> {
    let message = `To proceed, I need more information.`;
    let requestedSchema: any = { type: "object", properties: {}, required: [] };

    // Prioritize specific templates if applicable
    if (gaps.missing_requirements?.includes("problem_statement") || gaps.clarification_needed?.includes("focus_areas")) {
      // Try to use a relevant template based on problem type or domain hint
      const problemType = this.detectProblemTypeWithTemplates(gaps); // New helper to detect problem type with templates
      const template = this.elicitationTemplates[problemType];
      if (template) {
        message = template.prompt;
        requestedSchema = template.schema;
      }
    }

    // Fallback to generic properties if no template is used or if template is incomplete
    gaps.missing_requirements?.forEach((req) => {
      if (!requestedSchema.properties[req]) { // Only add if not already in template
        requestedSchema.properties[req] = { type: "string", description: `Please provide the ${req}.` };
        if (!requestedSchema.required.includes(req)) {
          requestedSchema.required.push(req);
        }
      }
    });

    gaps.clarification_needed?.forEach((clarification) => {
      const fieldName = clarification.split(':')[0].trim();
      if (!requestedSchema.properties[fieldName]) { // Only add if not already in template
        requestedSchema.properties[fieldName] = fieldName === 'cloud_provider'
          ? {
              type: 'string',
              description: clarification,
              enum: ['aws', 'azure', 'gcp', 'on-premise'],
            }
          : { type: "string", description: clarification };
      }
    });

    return {
      jsonrpc: "2.0",
      id: Math.floor(Math.random() * 100000), // Unique ID for the request
      method: "elicitation/create",
      params: {
        message: message,
        requestedSchema: requestedSchema,
      },
    };
  }

  private detectProblemTypeWithTemplates(gaps: ElicitationContext): string {
    // This is a simplified example. In a real scenario, this would involve more sophisticated LLM logic
    // to analyze the problem statement and context to determine the best template.
    if (gaps.clarification_needed?.some(c => c.includes("cloud_provider"))) {
      return "software-architecture";
    }
    if (gaps.clarification_needed?.some(c => c.includes("team_size"))) {
      return "development-workflow";
    }
    return "default"; // Fallback to a generic template or no template
  }

  /**
   * Process cognitive input with MCP-enhanced context engineering and todo integration
   */
  public async processEnhancedCognitive(
    input: EnhancedCognitiveInput,
    originalProcessor: (input: any) => any
  ): Promise<EnhancedCognitiveOutput> {
    const startTime = Date.now();

    // Check for elicitation needs first
    const elicitationResult = await this.processWithElicitation(input);
    if (elicitationResult?.method === "elicitation/create") {
      // If an elicitation request is returned, throw an error to signal the MCP server
      // that more information is needed from the user.
      // The MCP server will then handle this ElicitationRequest and prompt the user.
      throw new Error("ELICITATION_REQUIRED:" + JSON.stringify(elicitationResult));
    }
    // No elicitation was needed, so continue with the supplied processor.

    // 1. Build comprehensive cognitive context with todo integration
    const cognitiveContext = await this.buildCognitiveContextWithTodos(input);

    // 2. Detect problem type and check for todo-related patterns
    const templateId = this.detectProblemTypeWithTodos(input.problem_statement, cognitiveContext, input.todo_context);

    // 3. Generate contextual prompt with todo awareness
    const basePrompt = await this.generateTodoAwarePrompt(templateId, cognitiveContext, input);

    // 4. Enhance input with contextual prompt and todo context
    const enhancedInput = this.enhanceInputWithPromptAndTodos(input, basePrompt, cognitiveContext);

    // 5. Process with original cognitive processor
    const rawOutput = await originalProcessor(enhancedInput);

    // 6. Enhance cognitive trace with LLM-generated justifications and confidence
    const enhancedCognitiveTrace = await this.enhanceCognitiveTrace(rawOutput.cognitive_trace, input.problem_statement);

    // 7. Assess output quality
    const template = contextEngine.getTemplate(templateId) || PROMPT_TEMPLATES['problem-solving'];

    const qualityMetrics = qualityEngine.assessOutputQuality(
      rawOutput.solution_summary || JSON.stringify(rawOutput),
      template,
      input.problem_statement,
      cognitiveContext
    );

    // 8. Generate optimization suggestions
    const optimizationSuggestions = this.generateOptimizationSuggestions(
      qualityMetrics,
      cognitiveContext,
      rawOutput
    );

    // 9. Generate todo suggestions and task prioritization
    const todoSuggestions = await this.generateTodoSuggestions(input.problem_statement, rawOutput, input.todo_context);
    const taskPrioritization = await this.generateTaskPrioritization(input.todo_context, input.problem_statement);
    const autonomousPlanningResults = await this.performAutonomousPlanning(input, rawOutput);

    // 10. Store session learning
    const sessionId = input.session_context?.session_id || 'default';
    this.recordSessionLearning(sessionId, templateId, cognitiveContext, qualityMetrics);

    // 11. Build enhanced output with MCP and todo information
    const enhancedOutput: EnhancedCognitiveOutput = {
      ...rawOutput,
      cognitive_trace: enhancedCognitiveTrace,
      quality_metrics: qualityMetrics,
      context_used: cognitiveContext,
      base_prompt_applied: basePrompt,
      template_id: templateId,
      optimization_suggestions: optimizationSuggestions,
      follow_up_questions: this.generateFollowUpQuestions(input.problem_statement, cognitiveContext),
      suggested_todos: todoSuggestions,
      task_prioritization: taskPrioritization,
      autonomous_planning_results: autonomousPlanningResults
    };

    enhancedOutput.processing_time_ms = Date.now() - startTime;
    return enhancedOutput;
  }

  /**
   * Enhances the cognitive trace with LLM-generated justifications and confidence scores.
   */
  private async enhanceCognitiveTrace(trace: any[], problemStatement: string): Promise<any[]> {
    const enhancedTrace: any[] = [];
    for (const entry of trace) {
      if (entry.tool_called) {
        const { justification, confidence } = await this.generateJustificationAndConfidence(
          entry.tool_called,
          entry.tool_args,
          entry.tool_result_summary,
          problemStatement
        );
        enhancedTrace.push({
          ...entry,
          justification,
          confidence,
          modelInfo: {
            modelName: 'gemini-2.5-flash', // Assuming Gemini for justification generation
            confidence,
            justification,
          },
        });
      } else {
        enhancedTrace.push(entry);
      }
    }
    return enhancedTrace;
  }

  /**
   * Generates an LLM-powered justification and confidence score for a tool call.
   * This is a simulated LLM call for now.
   */
  private async generateJustificationAndConfidence(
    toolName: string,
    toolArgs: any,
    toolResultSummary: string,
    problemStatement: string
  ): Promise<{ justification: string; confidence: number }> {
    const prompt = `Given the problem: "${problemStatement}", and the tool call: "${toolName}" with arguments ${JSON.stringify(toolArgs)}, and its result summary: "${toolResultSummary}". Provide a concise justification for why this tool call was made and a confidence score (0-1) for its relevance and effectiveness.`;

    try {
  const model = this.genAI.getGenerativeModel({ model: process.env.GEMINI_TEXT_MODEL || "gemini-2.5-flash" });
      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text();

      const justificationMatch = text.match(/Justification:\s*(.*)/i);
      const confidenceMatch = text.match(/Confidence:\s*(\d+(\.\d+)?)/i);

      const justification = justificationMatch ? justificationMatch[1].trim() : `Tool call to ${toolName} was relevant to the problem.`;
      const confidence = confidenceMatch ? parseFloat(confidenceMatch[1]) : 0.7;

      return { justification, confidence: Math.min(1, Math.max(0, confidence)) };
    } catch (error) {
      console.error("Error generating justification with LLM:", error);
      return {
        justification: `Automated justification for ${toolName}: This tool was selected to address a part of the problem.`,
        confidence: 0.5,
      };
    }
  }

  /**
   * Runs a prompt against multiple models and returns a blended result.
   */
  private async runMultiModelInference(
    prompt: string,
  models: string[] = [process.env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash']
  ): Promise<{ blendedContent: string; modelProvenance: Record<string, string> }> {
    const modelProvenance: Record<string, string> = {};
    const results: string[] = [];

    for (const modelName of models) {
      try {
        const model = this.genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        const response = result.response;
        const text = response.text();
        results.push(text);
        modelProvenance[modelName] = text;
      } catch (error) {
        console.error(`Error with model ${modelName}:`, error);
        modelProvenance[modelName] = `Error: ${error instanceof Error ? error.message : String(error)}`;
      }
    }

    // Simple blending strategy: concatenate results
    const blendedContent = results.join('\n\n---\n\n');
    return { blendedContent, modelProvenance };
  }

  /**
   * Assess problem complexity for MCP tool selection
   */
  private assessProblemComplexity(problem: string, context: CognitiveContext): 'simple' | 'moderate' | 'complex' {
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
   * Build comprehensive cognitive context from input
   */
  private buildCognitiveContext(input: EnhancedCognitiveInput): CognitiveContext {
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
    const workspaceContext: WorkspaceContext = {
      rootPath: input.client_context?.workspace_root,
      activeFile: input.client_context?.active_file,
      recentFiles: input.client_context?.recent_files,
      language: this.detectLanguage(input.client_context),
      framework: this.detectFramework(input.client_context),
      projectType: this.detectProjectType(input.client_context),
      codebase_summary: this.generateCodebaseSummary(input.client_context)
    };
    
    const enhancedContext: CognitiveContext = {
      ...baseContext,
      clientType: (input.client_context?.type as any) || baseContext.clientType,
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
  private detectProblemType(problemStatement: string, context: CognitiveContext): string {
    const statement = (typeof problemStatement === 'string' ? problemStatement : String(problemStatement || '')).toLowerCase();
    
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
  private enhanceInputWithPrompt(
    input: EnhancedCognitiveInput,
    basePrompt: string,
    context: CognitiveContext
  ): any {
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
  private enhanceFocusAreas(originalFocusAreas: string[] | undefined, context: CognitiveContext): string[] {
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
  private generateOptimizationSuggestions(
    qualityMetrics: QualityMetrics,
    context: CognitiveContext,
    rawOutput: any
  ): string[] {
    const suggestions: string[] = [];
    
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
  private generateFollowUpQuestions(problemStatement: string, context: CognitiveContext): string[] {
    const questions: string[] = [];
    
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
  public recordSessionLearning(
    sessionId: string,
    problemType: string,
    context: CognitiveContext,
    qualityMetrics: QualityMetrics
  ): void {
    // Store quality history
    if (!this.qualityHistory.has(sessionId)) {
      this.qualityHistory.set(sessionId, []);
    }
    this.qualityHistory.get(sessionId)!.push(qualityMetrics);
    
    // Record with context engine
    contextEngine.recordSessionSuccess(
      sessionId,
      problemType,
      context,
      qualityMetrics.overallScore
    );
  }
  
  // =============================================================================
  // 🔍 UTILITY METHODS
  // =============================================================================
  
  private detectLanguage(clientContext?: any): string | undefined {
    if (!clientContext?.active_file) return undefined;
    
    const extension = clientContext.active_file.split('.').pop()?.toLowerCase();
    const languageMap: Record<string, string> = {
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
  
  private detectFramework(clientContext?: any): string | undefined {
    if (!clientContext?.recent_files) return undefined;
    
    const files = clientContext.recent_files.join(' ').toLowerCase();
    
    if (files.includes('package.json')) {
      if (files.includes('next') || files.includes('react')) return 'Next.js/React';
      if (files.includes('vue')) return 'Vue.js';
      if (files.includes('angular')) return 'Angular';
      if (files.includes('express')) return 'Express.js';
      return 'Node.js';
    }
    
    if (files.includes('requirements.txt') || files.includes('pyproject.toml')) {
      if (files.includes('django')) return 'Django';
      if (files.includes('flask')) return 'Flask';
      if (files.includes('fastapi')) return 'FastAPI';
      return 'Python';
    }
    
    return undefined;
  }
  
  private detectProjectType(clientContext?: any): string | undefined {
    if (!clientContext?.recent_files) return undefined;
    
    const files = clientContext.recent_files.join(' ').toLowerCase();
    
    if (files.includes('dockerfile') || files.includes('docker-compose')) return 'containerized';
    if (files.includes('kubernetes') || files.includes('k8s')) return 'kubernetes';
    if (files.includes('terraform') || files.includes('.tf')) return 'infrastructure';
    if (files.includes('package.json')) return 'web-application';
    if (files.includes('requirements.txt')) return 'python-project';
    if (files.includes('pom.xml') || files.includes('build.gradle')) return 'java-project';
    
    return 'general';
  }
  
  private generateCodebaseSummary(clientContext?: any): string | undefined {
    if (!clientContext?.recent_files) return undefined;
    
    const fileCount = clientContext.recent_files.length;
    const language = this.detectLanguage(clientContext);
    const framework = this.detectFramework(clientContext);
    
    return `${fileCount} recent files, ${language || 'multi-language'} ${framework ? `with ${framework}` : ''}`.trim();
  }
  
  private inferDomain(problemStatement: string): string {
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

    if (statement.includes('data science') || statement.includes('machine learning') || statement.includes('ai')) {
      return 'artificial-intelligence';
    }

    if (statement.includes('cloud') || statement.includes('aws') || statement.includes('azure') || statement.includes('gcp')) {
      return 'cloud-computing';
    }

    if (statement.includes('security') || statement.includes('vulnerability') || statement.includes('encryption')) {
      return 'cybersecurity';
    }

    if (statement.includes('database') || statement.includes('sql') || statement.includes('nosql')) {
      return 'databases';
    }

    if (statement.includes('frontend') || statement.includes('ui') || statement.includes('user interface')) {
      return 'frontend-development';
    }

    if (statement.includes('backend') || statement.includes('api') || statement.includes('microservice')) {
      return 'backend-development';
    }

    if (statement.includes('devops') || statement.includes('ci/cd') || statement.includes('automation')) {
      return 'devops';
    }

    if (statement.includes('mobile') || statement.includes('android') || statement.includes('ios')) {
      return 'mobile-development';
    }

    if (statement.includes('game') || statement.includes('unity') || statement.includes('unreal')) {
      return 'game-development';
    }

    if (statement.includes('testing') || statement.includes('unit test') || statement.includes('integration test')) {
      return 'software-testing';
    }

    return 'general';
  }

  // =============================================================================
  // 🎯 TODO-ENHANCED METHODS
  // =============================================================================

  private async buildCognitiveContextWithTodos(input: EnhancedCognitiveInput): Promise<CognitiveContext> {
    const baseContext = this.buildCognitiveContext(input);
    
    // Add todo-specific context if available
    if (input.todo_context && this.todoService) {
      try {
        const activeTodos = await this.todoService.list({ status: 'in_progress' });
        const pendingTodos = await this.todoService.list({ status: 'pending' });
        
        // Enhance context with todo information
        baseContext.workspaceContext = {
          ...baseContext.workspaceContext,
          // Todo counts are included in the context but not in the interface
          // activeTodoCount: activeTodos.length,
          // pendingTodoCount: pendingTodos.length,
          // todoPatterns: input.todo_context.todo_patterns
        };
      } catch (error) {
        console.warn('Failed to fetch todo context:', error);
      }
    }
    
    return baseContext;
  }

  private detectProblemTypeWithTodos(problemStatement: string, context: CognitiveContext, todoContext?: TodoTaskContext): string {
    // First check for todo-specific patterns
    const statement = (typeof problemStatement === 'string' ? problemStatement : String(problemStatement || '')).toLowerCase();
    
    if (statement.includes('todo') || statement.includes('task') || statement.includes('planning')) {
      if (statement.includes('autonomous') || statement.includes('automatic')) {
        return 'todo-autonomous-planning';
      }
      if (statement.includes('progress') || statement.includes('tracking') || statement.includes('status')) {
        return 'todo-progress-tracking';
      }
      if (statement.includes('completion') || statement.includes('workflow') || statement.includes('quality')) {
        return 'todo-completion-workflow';
      }
      if (statement.includes('context') || statement.includes('integration')) {
        return 'todo-context-integration';
      }
      return 'todo-task-planning';
    }
    
    // Fall back to base problem type detection
    return this.detectProblemType(problemStatement, context);
  }

  private async generateTodoAwarePrompt(templateId: string, context: CognitiveContext, input: EnhancedCognitiveInput): Promise<string> {
    // Check if this is a todo-specific template
    if (templateId.startsWith('todo-') && input.todo_context) {
      // Convert TodoTaskContext to TodoContext format
      const todoContext: TodoContext = {
        projectScope: 'Not specified', // TodoTaskContext doesn't have project_scope
        timeline: 'Not specified', // TodoTaskContext doesn't have timeline
        teamCapacity: 'Not specified', // TodoTaskContext doesn't have team_capacity
        priorityFramework: 'Standard (High/Medium/Low)', // TodoTaskContext doesn't have priority_framework
        dependencies: [], // TodoTaskContext doesn't have dependencies
        workspaceContext: JSON.stringify(input.client_context?.workspace_root || {}) // Use workspace_root from client_context
      };
      return this.todoPromptEngine.generateTodoPrompt(templateId, todoContext, input.problem_statement);
    }
    
    // Fall back to base prompt generation
    const template = contextEngine.getTemplate(templateId) || PROMPT_TEMPLATES['problem-solving'];
    return contextEngine.generateContextualPrompt(templateId, context, input.problem_statement);
  }

  private enhanceInputWithPromptAndTodos(input: EnhancedCognitiveInput, basePrompt: string, context: CognitiveContext): any {
    const enhancedInput = this.enhanceInputWithPrompt(input, basePrompt, context);
    
    // Add todo-specific enhancements
    if (input.todo_context) {
      enhancedInput.todo_context = input.todo_context;
      enhancedInput.focus_areas = [...(enhancedInput.focus_areas || []), 'task_management', 'workflow_optimization'];
    }
    
    return enhancedInput;
  }

  private async generateTodoSuggestions(problemStatement: string, rawOutput: any, todoContext?: TodoTaskContext): Promise<Array<{content: string; priority: 'high' | 'medium' | 'low'; estimated_duration?: number; dependencies?: string[]; tags?: string[]}>> {
    const suggestions: Array<{content: string; priority: 'high' | 'medium' | 'low'; estimated_duration?: number; dependencies?: string[]; tags?: string[]}> = [];
    
    // Analyze the problem and output to generate relevant todo suggestions
    const statement = (typeof problemStatement === 'string' ? problemStatement : String(problemStatement || '')).toLowerCase();
    
    if (statement.includes('implement') || statement.includes('build') || statement.includes('create')) {
      suggestions.push({
        content: `Implement solution for: ${problemStatement.substring(0, 80)}...`,
        priority: 'high',
        estimated_duration: 120, // 2 hours
        tags: ['implementation', 'development']
      });
      
      suggestions.push({
        content: 'Write tests for the implementation',
        priority: 'medium',
        estimated_duration: 60, // 1 hour
        dependencies: ['implementation'],
        tags: ['testing', 'quality']
      });
      
      suggestions.push({
        content: 'Update documentation',
        priority: 'medium',
        estimated_duration: 30, // 30 minutes
        dependencies: ['implementation'],
        tags: ['documentation']
      });
    }
    
    if (statement.includes('debug') || statement.includes('fix') || statement.includes('error')) {
      suggestions.push({
        content: `Debug and fix: ${problemStatement.substring(0, 80)}...`,
        priority: 'high',
        estimated_duration: 90, // 1.5 hours
        tags: ['debugging', 'bugfix']
      });
    }
    
    if (statement.includes('optimize') || statement.includes('performance')) {
      suggestions.push({
        content: `Performance optimization for: ${problemStatement.substring(0, 60)}...`,
        priority: 'medium',
        estimated_duration: 180, // 3 hours
        tags: ['optimization', 'performance']
      });
    }
    
    return suggestions;
  }

  private async generateTaskPrioritization(todoContext?: TodoTaskContext, problemStatement?: string): Promise<{strategy_used: string; priority_reasoning: string; recommended_order: string[]}> {
    const strategy = todoContext?.task_prioritization_strategy || 'priority';
    
    let reasoning = '';
    let recommendedOrder: string[] = [];
    
    switch (strategy) {
      case 'deadline':
        reasoning = 'Prioritizing tasks based on due dates and time constraints';
        recommendedOrder = ['urgent_deadline_tasks', 'upcoming_deadline_tasks', 'no_deadline_tasks'];
        break;
      case 'dependency':
        reasoning = 'Prioritizing tasks based on dependency chains and blocking relationships';
        recommendedOrder = ['blocking_tasks', 'independent_tasks', 'dependent_tasks'];
        break;
      case 'complexity':
        reasoning = 'Prioritizing tasks based on complexity and effort estimation';
        recommendedOrder = ['simple_tasks', 'medium_complexity_tasks', 'complex_tasks'];
        break;
      case 'impact':
        reasoning = 'Prioritizing tasks based on business impact and value delivery';
        recommendedOrder = ['high_impact_tasks', 'medium_impact_tasks', 'low_impact_tasks'];
        break;
      default:
        reasoning = 'Prioritizing tasks based on assigned priority levels';
        recommendedOrder = ['high_priority_tasks', 'medium_priority_tasks', 'low_priority_tasks'];
    }
    
    return {
      strategy_used: strategy,
      priority_reasoning: reasoning,
      recommended_order: recommendedOrder
    };
  }

  private async performAutonomousPlanning(input: EnhancedCognitiveInput, rawOutput: any): Promise<{plan_generated: boolean; planning_strategy: string; execution_timeline?: Array<{phase: string; tasks: string[]; estimated_duration: number}>}> {
    if (!input.todo_context?.autonomous_planning_enabled) {
      return {
        plan_generated: false,
        planning_strategy: 'manual'
      };
    }
    
    // Generate autonomous planning based on the problem and output
    const timeline = [
      {
        phase: 'Analysis & Planning',
        tasks: ['Analyze requirements', 'Define scope', 'Create task breakdown'],
        estimated_duration: 60 // 1 hour
      },
      {
        phase: 'Implementation',
        tasks: ['Core implementation', 'Testing', 'Code review'],
        estimated_duration: 240 // 4 hours
      },
      {
        phase: 'Validation & Deployment',
        tasks: ['Final testing', 'Documentation', 'Deployment'],
        estimated_duration: 120 // 2 hours
      }
    ];
    
    return {
      plan_generated: true,
      planning_strategy: 'autonomous_ml_based',
      execution_timeline: timeline
    };
  }
  
  /**
   * Get session statistics
   */
  public getSessionStats(sessionId: string): any {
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


export default {
  EnhancedCognitiveProcessor,
};

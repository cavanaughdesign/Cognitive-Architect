import { PrecognitiveAgentSystem } from '../../agents/precog-system.js';
import { PersistentKnowledgeBase } from '../../knowledge/KnowledgeBase.js';
import { LLMInterface } from './llm-interface.js';
import { Logger } from '../utils/Logger.js';
import { Tool } from '@modelcontextprotocol/sdk/types.js'; // Import Tool type
import { TOOL_REGISTRY } from '../../tools/tool_wrappers.js'; // Import TOOL_REGISTRY
import MinorityReportGenerator, { MinorityReport } from '../../agents/minority-report.js'; // Import MinorityReportGenerator

// Enhanced interfaces for dynamic reasoning
export interface ProblemDecompositionResult {
  objectives: string[];
  subProblems: string[];
  entities: string[];
  constraints: string[];
  successMetrics: string[];
  complexity: 'low' | 'medium' | 'high' | 'critical';
  estimatedSteps: number;
  requiredTools: string[];
  riskFactors: string[];
}

export interface ResearchResult {
  internalKnowledge: any[];
  externalSources: any[];
  patterns: string[];
  insights: string[];
  gaps: string[];
  confidence: number;
  relevanceScore: number;
}

export interface SolutionProposal {
  approach: string;
  design: any;
  implementation: {
    steps: Array<{
      description: string;
      tools: string[];
      expectedOutcome: string;
      riskLevel: 'low' | 'medium' | 'high';
      dependencies: string[];
      estimatedTime: number;
      toolExecutionDetails?: { tool_name: string; success: boolean; output: string; error?: string }[];
    }>;
  };
  alternatives: string[];
  tradeoffs: string[];
  successProbability: number;
}

export interface ValidationReport {
  objectivesMet: boolean;
  feasibilityScore: number;
  risks: string[];
  assumptions: string[];
  recommendations: string[];
  confidenceLevel: number;
  qualityMetrics: {
    completeness: number;
    accuracy: number;
    efficiency: number;
    maintainability: number;
  };
}

export interface SynthesisResult {
  summary: string;
  insights: string[];
  nextSteps: string[];
  learnings: string[];
  confidence: number;
  executionPlan: {
    phases: Array<{
      name: string;
      description: string;
      steps: string[];
      tools: string[];
      successCriteria: string[];
      estimatedDuration: number;
    }>;
    totalEstimatedTime: number;
    criticalPath: string[];
    riskMitigation: string[];
  };
  minorityReport?: MinorityReport; // Add optional minority report
}

// Enhanced reasoning strategies
export interface ReasoningStrategy {
  name: string;
  description: string;
  applicability: (problem: string, context: any) => Promise<number>; // 0-1 score
  execute: (decomposition: ProblemDecompositionResult, research: ResearchResult) => Promise<SolutionProposal>;
  validate: (result: SolutionProposal) => Promise<ValidationReport>;
}

// Dynamic tool orchestration interface
export interface ToolOrchestrator {
  availableTools: Map<string, any>;
  selectOptimalTools: (requirements: string[], context: any) => Promise<string[]>;
  executeToolChain: (tools: Array<{ name: string; args: any }>, enableRealTools: boolean) => Promise<Array<{ tool_name: string; result: any; error?: any }>>;
  validateToolResults: (results: any[]) => Promise<boolean>;
  adaptStrategy: (feedback: any) => Promise<void>;
}

// Adaptive learning interface
export interface AdaptiveLearning {
  learnFromExecution: (problem: string, solution: any, outcome: any) => Promise<void>;
  updateStrategies: (performance: any) => Promise<void>;
  predictOutcome: (problem: string, approach: string) => Promise<number>;
  recommendOptimizations: (currentApproach: any) => Promise<string[]>;
}

export default class DynamicReasoningEngine {
  private precogSystem: PrecognitiveAgentSystem;
  private knowledgeBase: PersistentKnowledgeBase;
  private llm: LLMInterface;
  private logger: Logger;
  private reasoningStrategies: Map<string, ReasoningStrategy>;
  private toolOrchestrator!: ToolOrchestrator;
  private adaptiveLearning!: AdaptiveLearning;
  private performanceMetrics: Map<string, any>;

  private registeredTools: Map<string, Tool>; // Store the actual Tool objects
  private minorityReportGenerator: MinorityReportGenerator; // New property for MinorityReportGenerator
  private enableMinorityReport: boolean; // New property to control minority report generation

  private toolExecutor: (toolName: string, args: any, enableRealTools: boolean) => Promise<{ summary: string, content: string, confidence: number }>; // Function to execute tools

  constructor(
    precogSystem: PrecognitiveAgentSystem,
    knowledgeBase: PersistentKnowledgeBase,
    llm: LLMInterface,
    // New parameters for tool orchestration
    availableTools: Map<string, Tool>,
    toolExecutor: (toolName: string, args: any, enableRealTools: boolean) => Promise<{ summary: string, content: string, confidence: number }>,
    minorityReportGenerator: MinorityReportGenerator, // New parameter
    enableMinorityReport: boolean // New parameter
  ) {
    if (!knowledgeBase || typeof knowledgeBase.semanticSearch !== 'function') {
      throw new Error('DynamicReasoningEngine requires a valid KnowledgeBase with a semanticSearch method.');
    }
    this.precogSystem = precogSystem;
    this.knowledgeBase = knowledgeBase;
    this.llm = llm;
    this.logger = new Logger({ context: 'DynamicReasoningEngine' });
    this.reasoningStrategies = new Map();
    this.performanceMetrics = new Map();
    this.registeredTools = availableTools; // Store the provided available tools
    this.toolExecutor = toolExecutor; // Store the tool execution function
    this.minorityReportGenerator = minorityReportGenerator; // Store the MinorityReportGenerator
    this.enableMinorityReport = enableMinorityReport; // Store the flag
    
    this.initializeReasoningStrategies();
    this.initializeToolOrchestrator();
    this.initializeAdaptiveLearning();
  }

  /**
   * Enhanced problem decomposition with intelligent analysis
   */
  async decomposeProblem(problemStatement: string, context: any = {}): Promise<ProblemDecompositionResult> {
    this.logger.info('Starting enhanced problem decomposition', { problem: problemStatement });
    
    try {
      // Use precog system for predictive analysis
      const precogInsights = await this.precogSystem.generatePrecogPredictions(problemStatement, {
        type: 'problem_analysis',
        depth: 'comprehensive'
      });

      // Query knowledge base for similar problems
      const similarProblems = await this.knowledgeBase.semanticSearch({
        query: problemStatement,
        topK: 5,
        threshold: 0.7
      });

      this.logger.debug('Precog Insights:', precogInsights); // Added logging
      this.logger.debug('Similar Problems:', similarProblems); // Added logging

      // Select optimal reasoning strategy
      const strategy = await this.selectReasoningStrategy(problemStatement, context);
      
      // Perform intelligent decomposition
      const decompositionText = await this.llm.generateText(
        this.buildDecompositionPrompt(problemStatement, precogInsights, similarProblems)
      );
      
      // Extract and parse JSON from the text response
      const decomposition = this.extractAndParseJSON(decompositionText);

      // Enhance with complexity analysis
      const complexityAnalysis = await this.analyzeComplexity(decomposition);
      
      // Validate decomposition quality
      const validation = await this.validateDecomposition(decomposition, problemStatement);

      const result: ProblemDecompositionResult = {
        ...decomposition,
        complexity: complexityAnalysis.level,
        estimatedSteps: complexityAnalysis.steps,
        requiredTools: await this.identifyRequiredTools(decomposition),
        riskFactors: validation.risks
      };

      // Learn from this decomposition
      await this.adaptiveLearning.learnFromExecution(problemStatement, result, null);
      
      this.logger.info('Problem decomposition completed', { complexity: result.complexity });
      return result;
      
    } catch (error) {
      this.logger.error('Problem decomposition failed', { error });
      throw new Error(`Failed to decompose problem: ${(error as Error).message}`);
    }
  }

  /**
   * Intelligent research with multi-source integration
   */
  async performResearch(decomposition: ProblemDecompositionResult, focusAreas: string[] = []): Promise<ResearchResult> {
    this.logger.info('Starting intelligent research', { objectives: decomposition.objectives });
    
    try {
      // Parallel research across multiple sources
      const [internalKnowledge, externalSources, patterns] = await Promise.all([
        this.researchInternalKnowledge(decomposition, focusAreas),
        this.researchExternalSources(decomposition, focusAreas),
        this.identifyPatterns(decomposition)
      ]);

      // Generate insights using precog system
      const insights = await this.precogSystem.generatePrecogPredictions(JSON.stringify({ decomposition, internalKnowledge, externalSources }), {
        type: 'research_synthesis',
        depth: 'comprehensive'
      });

      // Identify knowledge gaps
      const gaps = await this.identifyKnowledgeGaps(decomposition, internalKnowledge, externalSources);
      
      // Calculate confidence and relevance scores
      const confidence = this.calculateConfidence(internalKnowledge, externalSources, insights);
      const relevanceScore = this.calculateRelevance(decomposition, internalKnowledge, externalSources);

      const result: ResearchResult = {
        internalKnowledge,
        externalSources,
        patterns,
        insights: insights.map(p => p.prediction) || [],
        gaps,
        confidence,
        relevanceScore
      };

      this.logger.info('Research completed', { confidence, relevanceScore });
      return result;
      
    } catch (error) {
      this.logger.error('Research failed', { error });
      throw new Error(`Failed to perform research: ${(error as Error).message}`);
    }
  }

  /**
   * Dynamic solution generation with adaptive strategies
   */
  async generateSolution(
    decomposition: ProblemDecompositionResult,
    research: ResearchResult,
    constraints: any = {},
    enableRealTools: boolean = true // Add enableRealTools parameter
  ): Promise<SolutionProposal> {
    this.logger.info('Starting dynamic solution generation');
    
    try {
      // Select optimal solution strategy
      const strategy = await this.selectSolutionStrategy(decomposition, research, constraints);
      
      // Generate solution using selected strategy
      const solution = await strategy.execute(decomposition, research);
      
      // Enhance with tool orchestration
      // Pass enableRealTools to selectOptimalTools (if applicable)
      const toolChain = await this.toolOrchestrator.selectOptimalTools(
        decomposition.requiredTools,
        { decomposition, research, constraints, enableRealTools } // Pass enableRealTools here
      );
      
      // Execute the tool chain
      const executedTools = await this.toolOrchestrator.executeToolChain(
        toolChain.map(name => ({ name, args: {} })), // Assuming basic args for now, will need refinement
        enableRealTools
      );

      // Generate implementation steps
      const implementationSteps = await this.generateImplementationSteps(
        solution,
        toolChain, // Still passing toolChain (names)
        decomposition,
        executedTools // Pass executed tools results for richer implementation steps
      );
      
      // Calculate success probability
      const successProbability = await this.adaptiveLearning.predictOutcome(
        JSON.stringify(decomposition),
        solution.approach
      );
      
      const result: SolutionProposal = {
        approach: solution.approach,
        design: solution.design,
        implementation: {
          steps: implementationSteps
        },
        alternatives: solution.alternatives || [],
        tradeoffs: solution.tradeoffs || [],
        successProbability
      };
      
      this.logger.info('Solution generation completed', { successProbability });
      return result;
      
    } catch (error) {
      this.logger.error('Solution generation failed', { error });
      throw new Error(`Failed to generate solution: ${(error as Error).message}`);
    }
  }
  
  /**
   * Intelligent synthesis of all gathered information
   */
  async synthesizeInsights(
    problemStatement: string, // Add problemStatement here
    decomposition: ProblemDecompositionResult,
    research: ResearchResult,
    solution: SolutionProposal,
    validation: ValidationReport
  ): Promise<SynthesisResult> {
    this.logger.info('Starting intelligent synthesis');
    
    try {
      // Generate comprehensive summary
       const summary = await this.generateSynthesisSummary(decomposition, research, solution, validation);
       const insights = await this.extractKeyInsights(decomposition, research, solution, validation);
       const nextSteps = await this.generateNextSteps(solution, validation);
       const learnings = await this.captureLearnings(decomposition, research, solution, validation);
       let executionPlan = await this.generateExecutionPlan(solution, validation);
       
       let minorityReport: MinorityReport | undefined;
       if (this.enableMinorityReport) {
         const precogPredictions = await this.precogSystem.generatePrecogPredictions(problemStatement);
         minorityReport = await this.minorityReportGenerator.generateReport(
           precogPredictions,
           problemStatement
         );
       }
 
 
       const result: SynthesisResult = {
         summary,
         insights,
         nextSteps,
         learnings,
         confidence: validation.confidenceLevel,
         executionPlan,
         minorityReport, // Include the generated minority report
       };
      
      // Store learnings in knowledge base
      await this.knowledgeBase.addEntry({
          content: JSON.stringify(result),
          type: 'solution',
          metadata: {
            timestamp: new Date().toISOString(),
            source: 'dynamic_reasoning_engine',
            confidence: result.confidence,
            tags: [],
            relationships: []
          }
        });
      
      this.logger.info('Synthesis completed', { confidence: result.confidence });
      return result;
      
    } catch (error) {
      this.logger.error('Synthesis failed', { error });
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to synthesize insights: ${errorMessage}`);
    }
  }

  /**
   * Comprehensive solution validation with quality metrics
   */
  async validateSolution(
    solution: SolutionProposal,
    decomposition: ProblemDecompositionResult,
    research: ResearchResult
  ): Promise<ValidationReport> {
    this.logger.info('Starting comprehensive solution validation');
    
    try {
      // Validate against objectives
      const objectivesMet = await this.validateObjectives(solution, decomposition);
      
      // Calculate feasibility score
      const feasibilityScore = await this.calculateFeasibility(solution, decomposition);
      
      // Identify risks and assumptions
      const risks = await this.identifyRisks(solution, decomposition);
      const assumptions = await this.extractAssumptions(solution);
      
      // Generate recommendations
      const recommendations = await this.generateRecommendations(solution, decomposition);
      
      // Calculate quality metrics
      const qualityMetrics = await this.calculateQualityMetrics(solution);
      
      // Calculate overall confidence
      const confidenceLevel = this.calculateValidationConfidence(
        objectivesMet,
        feasibilityScore,
        risks.length,
        qualityMetrics
      );

      const result: ValidationReport = {
        objectivesMet,
        feasibilityScore,
        risks,
        assumptions,
        recommendations,
        confidenceLevel,
        qualityMetrics
      };

      this.logger.info('Solution validation completed', { confidenceLevel, feasibilityScore });
      return result;
      
    } catch (error) {
      this.logger.error('Solution validation failed', { error });
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to validate solution: ${errorMessage}`);
    }
  }



  // Private helper methods for initialization and core functionality
private async initializeReasoningStrategies(): Promise<void> {
    // Dynamically initialize reasoning strategies, potentially from a knowledge base or LLM
    // For now, we'll initialize a default strategy.
    this.reasoningStrategies.set('default', {
      name: 'Default Reasoning',
      description: 'A general-purpose reasoning strategy.',
      applicability: async (problem, context) => 0.5, // Default applicability
      execute: (decomposition, research) => this.executeDefaultReasoning(decomposition, research),
      validate: (result) => this.validateDefaultResult(result)
    });
    // In a real system, this might involve querying the knowledgeBase for available strategies
    // or using the LLM to generate new ones based on metadata.
    // Example:
    // const dynamicStrategies = await this.knowledgeBase.getReasoningStrategies();
    // dynamicStrategies.forEach(strategy => this.reasoningStrategies.set(strategy.name, strategy));
  }

  private initializeToolOrchestrator(): void {
    this.toolOrchestrator = {
      availableTools: this.registeredTools, // Use the injected available tools
      selectOptimalTools: async (requirements, context) => {
        // Implement intelligent tool selection logic
        return this.selectOptimalToolsImpl(requirements, context);
      },
      executeToolChain: async (tools: Array<{ name: string; args: any }>, enableRealTools: boolean) => {
        // Execute tool chain using the injected toolExecutor
        const results: Array<{ tool_name: string; result: any; error?: any }> = [];
        for (const tool of tools) {
          try {
            // Pass enableRealTools to the toolExecutor
            const toolResult = await this.toolExecutor(tool.name, tool.args, enableRealTools);
            results.push({ tool_name: tool.name, result: toolResult });
          } catch (error) {
            this.logger.error(`Error executing tool ${tool.name}: ${error}`);
            results.push({ tool_name: tool.name, result: null, error: error });
          }
        }
        return results;
      },
      validateToolResults: async (results) => {
        // Implement result validation logic
        return this.validateToolResultsImpl(results);
      },
      adaptStrategy: async (feedback) => {
        // Implement strategy adaptation based on feedback
        return this.adaptStrategyImpl(feedback);
      }
    };
  }

  private initializeAdaptiveLearning(): void {
    this.adaptiveLearning = {
      learnFromExecution: async (problem, solution, outcome) => {
        // Implement learning from execution results
        return this.learnFromExecutionImpl(problem, solution, outcome);
      },
      updateStrategies: async (performance) => {
        // Implement strategy updates based on performance
        return this.updateStrategiesImpl(performance);
      },
      predictOutcome: async (problem, approach) => {
        // Implement outcome prediction using ML
        return this.predictOutcomeImpl(problem, approach);
      },
      recommendOptimizations: async (currentApproach) => {
        // Implement optimization recommendations
        return this.recommendOptimizationsImpl(currentApproach);
      }
    };
  }

  // Enhanced implementations with intelligent orchestration
  private async selectReasoningStrategy(problem: string, context: any): Promise<ReasoningStrategy> {
    const strategies = Array.from(this.reasoningStrategies.values());
    const scores = await Promise.all(
      strategies.map(async (strategy) => ({
        strategy,
        score: await strategy.applicability(problem, context)
      }))
    );
    
    // Select strategy with highest applicability score
    const bestStrategy = scores.reduce((best, current) => 
      current.score > best.score ? current : best
    );
    
    this.logger.info('Selected reasoning strategy', { 
      strategy: bestStrategy.strategy.name, 
      score: bestStrategy.score 
    });
    
    return bestStrategy.strategy;
  }

  private buildDecompositionPrompt(problem: string, precogInsights: any, similarProblems: any[]): string {
    const similarContext = similarProblems.length > 0 
      ? `\nSimilar problems solved before:\n${similarProblems.map(p => `- ${p.content}`).join('\n')}`
      : '';
    
    const precogContext = precogInsights?.predictions 
      ? `\nPredictive insights:\n${precogInsights.predictions.map((p: any) => `- ${p.description}`).join('\n')}`
      : '';
    
    return `
Analyze and decompose the following problem into structured components, considering the available tools and aiming for production-ready, specific content:

Problem: ${problem}

Provide a comprehensive decomposition including:
1. Clear objectives and success metrics
2. Sub-problems and dependencies
3. Key entities and constraints
4. Risk factors and mitigation strategies
5. Required tools and resources (consider the tools available in the Cognitive Architect system, such as file operations, search, command execution, and knowledge management)
${precogContext}${similarContext}

You MUST respond with valid JSON only. Generate SPECIFIC, PRODUCTION-READY content based on the actual problem statement. DO NOT use generic placeholders like "objective1" or "subproblem1". Each field must contain concrete, actionable items directly related to the problem.

Example structure (replace with actual problem-specific content):
{
  "objectives": ["Implement secure user authentication with JWT tokens", "Create responsive login/register forms with TypeScript validation"],
  "subProblems": ["Design secure password hashing strategy", "Implement form validation with real-time feedback"],
  "entities": ["User credentials", "Authentication tokens", "Form validation state"],
  "constraints": ["Must support TypeScript strict mode", "Compatible with React 18+ hooks"],
  "successMetrics": ["Authentication success rate >99%", "Form validation response time <100ms"],
  "riskFactors": ["Password security vulnerabilities", "Token expiration handling"]
}

Generate specific content for the actual problem. Do not include any text before or after the JSON. Return only valid JSON with production-ready, specific content.`;
  }

  private async analyzeComplexity(decomposition: any): Promise<{ level: 'low' | 'medium' | 'high' | 'critical', steps: number }> {
    const factors = {
      objectiveCount: decomposition.objectives?.length || 0,
      subProblemCount: decomposition.subProblems?.length || 0,
      constraintCount: decomposition.constraints?.length || 0,
      entityCount: decomposition.entities?.length || 0,
      riskCount: decomposition.riskFactors?.length || 0
    };
    
    const complexityScore = (
      factors.objectiveCount * 0.2 +
      factors.subProblemCount * 0.3 +
      factors.constraintCount * 0.2 +
      factors.entityCount * 0.1 +
      factors.riskCount * 0.2
    );
    
    let level: 'low' | 'medium' | 'high' | 'critical';
    let steps: number;
    
    if (complexityScore <= 3) {
      level = 'low';
      steps = Math.max(3, Math.ceil(complexityScore * 2));
    } else if (complexityScore <= 7) {
      level = 'medium';
      steps = Math.max(5, Math.ceil(complexityScore * 1.5));
    } else if (complexityScore <= 12) {
      level = 'high';
      steps = Math.max(8, Math.ceil(complexityScore * 1.2));
    } else {
      level = 'critical';
      steps = Math.max(12, Math.ceil(complexityScore));
    }
    
    this.logger.info('Complexity analysis completed', { level, steps, score: complexityScore });
    return { level, steps };
  }

  private async validateDecomposition(decomposition: any, problem: string): Promise<{ risks: string[] }> {
    const risks: string[] = [];
    
    // Validate completeness
    if (!decomposition.objectives || decomposition.objectives.length === 0) {
      risks.push('No clear objectives defined');
    }
    
    if (!decomposition.successMetrics || decomposition.successMetrics.length === 0) {
      risks.push('No success metrics specified');
    }
    
    // Validate consistency
    if (decomposition.subProblems?.length > 10) {
      risks.push('Excessive sub-problem fragmentation may indicate over-decomposition');
    }
    
    if (decomposition.constraints?.length > decomposition.objectives?.length * 2) {
      risks.push('High constraint-to-objective ratio may indicate infeasible problem');
    }
    
    // Validate alignment with original problem
    const alignmentScore = this.calculateAlignmentScore(decomposition, problem);
    if (alignmentScore < 0.7) {
      risks.push('Decomposition may not fully address the original problem');
    }
    
    this.logger.info('Decomposition validation completed', { riskCount: risks.length });
    return { risks };
  }

   private async identifyRequiredTools(decomposition: any): Promise<string[]> {
     const tools = new Set<string>();
     const allAvailableTools = Array.from(this.registeredTools.keys()); // Get all registered tool names
 
     // Combine objectives and sub-problems for comprehensive analysis
     const problemKeywords = [
       ...(decomposition.objectives || []),
       ...(decomposition.subProblems || []),
       ...(decomposition.entities || []),
       ...(decomposition.constraints || []),
     ].map((s: string) => s.toLowerCase());
 
     // Iterate through all available tools and check for keyword matches in their names or descriptions
     for (const toolName of allAvailableTools) {
       const registeredTool = this.registeredTools.get(toolName);
       const toolDescription = (registeredTool?.description || '').toLowerCase();
       const category = registeredTool?._meta?.category;
       const toolCategory = (typeof category === 'string' ? category : '').toLowerCase();
 
       for (const keyword of problemKeywords) {
         // Direct keyword match in tool name or description
         if (toolName.toLowerCase().includes(keyword) || toolDescription.includes(keyword)) {
           tools.add(toolName);
         }
 
         // Category-based matching
         if (toolCategory.includes(keyword)) {
           tools.add(toolName);
         }
 
         // More specific keyword associations
         if (keyword.includes('file') || keyword.includes('code') || keyword.includes('document')) {
           if (toolName.includes('file') || toolCategory.includes('file') || toolDescription.includes('file')) {
             tools.add(toolName);
           }
         }
         if (keyword.includes('search') || keyword.includes('find') || keyword.includes('query')) {
           if (toolName.includes('search') || toolName.includes('query') || toolCategory.includes('search')) {
             tools.add(toolName);
           }
         }
         if (keyword.includes('run') || keyword.includes('execute') || keyword.includes('command')) {
           if (toolName.includes('command') || toolCategory.includes('system')) {
             tools.add(toolName);
           }
         }
         if (keyword.includes('test') || keyword.includes('validate')) {
           if (toolName.includes('test') || toolName.includes('validate') || toolCategory.includes('testing')) {
             tools.add(toolName);
           }
         }
         if (keyword.includes('web') || keyword.includes('api') || keyword.includes('internet')) {
           if (toolName.includes('web') || toolName.includes('browser') || toolCategory.includes('web')) {
             tools.add(toolName);
           }
         }
         if (keyword.includes('knowledge') || keyword.includes('learn') || keyword.includes('data')) {
           if (toolName.includes('knowledge') || toolCategory.includes('knowledge')) {
             tools.add(toolName);
           }
         }
         if (keyword.includes('plan') || keyword.includes('orchestrate') || keyword.includes('workflow')) {
           if (toolName.includes('plan') || toolName.includes('orchestrate') || toolCategory.includes('planning')) {
             tools.add(toolName);
           }
         }
       }
     }
 
     const toolArray = Array.from(tools);
     this.logger.info('Required tools identified', { tools: toolArray });
     return toolArray;
   }

  // Enhanced research methods with intelligent analysis
  private async researchInternalKnowledge(decomposition: ProblemDecompositionResult, focusAreas: string[]): Promise<any[]> {
    const searchQueries = [
      ...decomposition.objectives,
      ...decomposition.subProblems,
      ...focusAreas
    ];
    
    const results = [];
    for (const query of searchQueries) {
      try {
        const searchResults = await this.knowledgeBase.semanticSearch({
          query: query,
          topK: 3,
          threshold: 0.6
        });
        results.push(...searchResults);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        this.logger.warn('Internal knowledge search failed', { query, error: errorMessage });
      }
    }
    
    // Deduplicate and rank results
    const uniqueResults = this.deduplicateResults(results);
    const rankedResults = this.rankResultsByRelevance(uniqueResults, decomposition);
    
    this.logger.info('Internal knowledge research completed', { resultCount: rankedResults.length });
    return rankedResults;
  }

   private async researchExternalSources(decomposition: ProblemDecompositionResult, focusAreas: string[]): Promise<any[]> {
     const externalSources: any[] = [];
     const searchQueries = [
       ...decomposition.objectives,
       ...decomposition.subProblems,
       ...focusAreas,
       'best practices',
       'technical documentation',
       'industry standards',
     ].filter(q => q.length > 5); // Filter out very short queries
 
     // Use a set to store unique search results to avoid duplication
     const uniqueResults = new Set<string>();
 
     for (const query of searchQueries) {
       try {
         // Execute _internal_google_search tool
         const searchResult = await this.toolExecutor('_internal_google_search', { query: query, max_results: 3, relevance_threshold: 0.7 }, true);
         
         let parsedResult: any = null;
         try {
           parsedResult = JSON.parse(searchResult.content);
         } catch (parseError) {
           this.logger.warn(`Failed to parse search result content for "${query}": ${(parseError as Error).message}. Raw content: ${searchResult.content.substring(0, 200)}...`);
           // If content is not valid JSON, treat it as plain text content from the tool
           parsedResult = { success: false, error: "Invalid JSON in tool content", rawContent: searchResult.content };
         }
 
         if (parsedResult.success && parsedResult.results && Array.isArray(parsedResult.results)) {
           parsedResult.results.forEach((res: any) => {
             if (!uniqueResults.has(res.url)) {
               externalSources.push({
                 source: res.title || 'Web Search',
                 content: res.snippet || res.title || `Content from ${res.url}`,
                 relevance: res.relevance_score || 0.5,
                 type: res.source_type || 'web_search',
                 url: res.url,
               });
               uniqueResults.add(res.url);
             }
           });
         } else {
           this.logger.warn(`External search for "${query}" failed or returned no valid results: ${parsedResult.error || searchResult.summary || 'Unknown error'}`);
         }
       } catch (error) {
         this.logger.error(`Error during external search for "${query}": ${(error as Error).message}`);
       }
     }
     
     // Fallback if no external sources are found through search
     if (externalSources.length === 0) {
       externalSources.push(
         {
           source: 'Best Practices Database',
           content: `Relevant patterns for ${decomposition.objectives.join(', ')}`,
           relevance: 0.8,
           type: 'pattern'
         },
         {
           source: 'Technical Documentation',
           content: `Implementation guidelines for ${focusAreas.join(', ')}`,
           relevance: 0.7,
           type: 'documentation'
         }
       );
     }
 
     this.logger.info('External source research completed', { sourceCount: externalSources.length });
     return externalSources;
   }

  private async identifyPatterns(decomposition: ProblemDecompositionResult): Promise<string[]> {
    const patterns = [];
    
    // Analyze problem structure for common patterns
    if (decomposition.subProblems.length > 3) {
      patterns.push('Complex multi-step problem requiring phased approach');
    }
    
    if (decomposition.constraints.length > decomposition.objectives.length) {
      patterns.push('Constraint-heavy problem requiring careful optimization');
    }
    
    if (decomposition.entities.some(e => e.includes('user') || e.includes('client'))) {
      patterns.push('User-facing solution requiring UX considerations');
    }
    
    if (decomposition.entities.some(e => e.includes('data') || e.includes('database'))) {
      patterns.push('Data-intensive solution requiring storage optimization');
    }
    
    // Use precog system for pattern recognition
    try {
      const precogPatterns = await this.precogSystem.generatePrecogPredictions(JSON.stringify(decomposition), {
        type: 'problem_patterns'
      });
      patterns.push(...(precogPatterns.map((p: any) => p.prediction)));
    } catch (error) {
      this.logger.warn('Precog pattern identification failed', { error });
    }
    
    this.logger.info('Pattern identification completed', { patternCount: patterns.length });
    return patterns;
  }

  private async identifyKnowledgeGaps(decomposition: ProblemDecompositionResult, internal: any[], external: any[]): Promise<string[]> {
    const gaps = [];
    const coveredTopics = new Set();
    
    // Extract covered topics from research results
    [...internal, ...external].forEach(result => {
      if (result.tags) {
        result.tags.forEach((tag: string) => {
          if (typeof tag === 'string') { // Add defensive check
            if (tag && typeof tag === 'string') coveredTopics.add(tag.toLowerCase());
          }
        });
      }
      if (result.type && typeof result.type === 'string') { // Add defensive check
        if (result.type && typeof result.type === 'string') coveredTopics.add(result.type.toLowerCase());
      }
    });
    
    // Check for gaps in objective coverage
    for (const objective of decomposition.objectives) {
      this.logger.debug(`Objective: ${objective}, Type: ${typeof objective}`);
      if (objective && typeof objective === 'string') {
        const objectiveKeywords = (objective && typeof objective === 'string') ? objective.toLowerCase().split(' ') : [];
        const covered = objectiveKeywords.some(keyword => coveredTopics.has(keyword));
        if (!covered) {
          gaps.push(`Insufficient knowledge about: ${objective}`);
        }
      }
    }

    // Check for gaps in sub-problem coverage
    for (const subProblem of decomposition.subProblems) {
      this.logger.debug(`SubProblem: ${subProblem}, Type: ${typeof subProblem}`);
      if (subProblem && typeof subProblem === 'string') {
        const subProblemKeywords = (subProblem && typeof subProblem === 'string') ? subProblem.toLowerCase().split(' ') : [];
        const covered = subProblemKeywords.some(keyword => coveredTopics.has(keyword));
        if (!covered) {
          gaps.push(`Limited information on: ${subProblem}`);
        }
      }
    }
    
    this.logger.info('Knowledge gap analysis completed', { gapCount: gaps.length });
    return gaps;
  }

  private calculateConfidence(internal: any[], external: any[], insights: any): number {
    const internalWeight = 0.4;
    const externalWeight = 0.3;
    const insightWeight = 0.3;
    
    const internalScore = Math.min(internal.length / 5, 1.0); // Normalize to max 5 results
    const externalScore = Math.min(external.length / 3, 1.0); // Normalize to max 3 results
    const insightScore = insights?.confidence || 0.5;
    
    const confidence = (
      internalScore * internalWeight +
      externalScore * externalWeight +
      insightScore * insightWeight
    );
    
    return Math.round(confidence * 100) / 100; // Round to 2 decimal places
  }

  private calculateRelevance(decomposition: ProblemDecompositionResult, internal: any[], external: any[]): number {
    const allResults = [...internal, ...external];
    if (allResults.length === 0) return 0.0;
    
    const relevanceScores = allResults.map(result => {
      if (result.relevance) return result.relevance;
      if (result.score) return result.score;
      return 0.5; // Default relevance
    });
    
    const averageRelevance = relevanceScores.reduce((sum, score) => sum + score, 0) / relevanceScores.length;
    return Math.round(averageRelevance * 100) / 100;
  }

  // Enhanced solution generation methods with intelligent strategy selection
  private async selectSolutionStrategy(decomposition: ProblemDecompositionResult, research: ResearchResult, constraints: any): Promise<ReasoningStrategy> {
    const strategies = Array.from(this.reasoningStrategies.values());
    const scores = await Promise.all(
      strategies.map(async (strategy) => ({
        strategy,
        score: await strategy.applicability(JSON.stringify(decomposition), { research, constraints })
      }))
    );
    
    // Select strategy with highest applicability score
    const bestStrategy = scores.reduce((best, current) =>
      current.score > best.score ? current : best
    );
    
    this.logger.info('Selected solution strategy', {
      strategy: bestStrategy.strategy.name,
      score: bestStrategy.score
    });
    
    return bestStrategy.strategy;
  }

  private async generateMultipleApproaches(decomposition: ProblemDecompositionResult, research: ResearchResult, strategy: any): Promise<any[]> {
    const approaches = [];
    
    // Generate base approaches based on strategy
    switch (strategy.name) {
      case 'constraint-optimization':
        approaches.push({
          name: 'Constraint-First Approach',
          description: 'Address constraints systematically before optimization',
          priority: 'constraints',
          steps: this.generateConstraintSteps(decomposition),
          estimatedEffort: 'high',
          riskLevel: 'medium',
          design: { type: 'constraint-based', focus: 'optimization' }
        });
        break;
        
      case 'divide-and-conquer':
        approaches.push({
          name: 'Modular Decomposition',
          description: 'Break down into independent modules',
          priority: 'modularity',
          steps: this.generateModularSteps(decomposition),
          estimatedEffort: 'medium',
          riskLevel: 'low',
          design: { type: 'modular', focus: 'separation' }
        });
        break;
        
      case 'user-centric':
        approaches.push({
          name: 'User Experience First',
          description: 'Prioritize user interface and experience',
          priority: 'user_experience',
          steps: this.generateUserCentricSteps(decomposition),
          estimatedEffort: 'medium',
          riskLevel: 'medium',
          design: { type: 'user-focused', focus: 'experience' }
        });
        break;
        
      case 'data-driven':
        approaches.push({
          name: 'Data Architecture Focus',
          description: 'Design around data flow and storage',
          priority: 'data_architecture',
          steps: this.generateDataDrivenSteps(decomposition),
          estimatedEffort: 'high',
          riskLevel: 'medium',
          design: { type: 'data-centric', focus: 'architecture' }
        });
        break;
        
      default:
        approaches.push({
          name: 'Adaptive Implementation',
          description: 'Flexible approach adapting to requirements',
          priority: 'flexibility',
          steps: this.generateAdaptiveSteps(decomposition),
          estimatedEffort: 'medium',
          riskLevel: 'low',
          design: { type: 'adaptive', focus: 'flexibility' }
        });
    }
    
    // Generate alternative approaches
    approaches.push({
      name: 'Incremental Development',
      description: 'Build and validate incrementally',
      priority: 'validation',
      steps: this.generateIncrementalSteps(decomposition),
      estimatedEffort: 'low',
      riskLevel: 'low',
      design: { type: 'incremental', focus: 'validation' }
    });
    
    this.logger.info('Solution approaches generated', { count: approaches.length, strategy: strategy.name });
    return approaches;
  }

  private async evaluateApproaches(approaches: any[], decomposition: ProblemDecompositionResult, constraints: any): Promise<any[]> {
    return approaches.map(approach => {
      const evaluation = {
        ...approach,
        scores: {
          feasibility: this.calculateFeasibilityScore(approach, decomposition),
          efficiency: this.calculateEfficiencyScore(approach, decomposition),
          maintainability: this.calculateMaintainabilityScore(approach),
          scalability: this.calculateScalabilityScore(approach),
          riskMitigation: this.calculateRiskScore(approach)
        }
      };
      
      // Calculate overall score
      const weights = { feasibility: 0.3, efficiency: 0.2, maintainability: 0.2, scalability: 0.15, riskMitigation: 0.15 };
      evaluation.overallScore = Object.entries(evaluation.scores)
        .reduce((sum, [key, score]) => sum + ((score as number) * weights[key as keyof typeof weights]), 0);
      
      return evaluation;
    }).sort((a, b) => b.overallScore - a.overallScore);
  }

  private async generateDetailedImplementation(approach: any, decomposition: ProblemDecompositionResult, research: ResearchResult): Promise<any> {
    const implementation = {
      approach: approach.name,
      timeline: this.estimateTimeline(approach, decomposition),
      resources: this.identifyRequiredResources(approach, decomposition),
      dependencies: this.identifyDependencies(approach, decomposition),
      milestones: this.defineMilestones(approach, decomposition),
      riskMitigation: this.defineRiskMitigation(approach),
      qualityGates: this.defineQualityGates(approach),
      steps: [] as Array<{
        description: string;
        tools: string[];
        expectedOutcome: string;
        riskLevel: 'low' | 'medium' | 'high';
        dependencies: string[];
        estimatedTime: number;
      }>
    };
    
    // Generate detailed steps
    for (let i = 0; i < approach.steps.length; i++) {
      const step = approach.steps[i];
      const phaseStep = {
        description: step.name || step.description || `Implement ${decomposition.objectives[i] || 'objective'}`,
        tools: step.tools || decomposition.requiredTools.slice(i, i + 2) || [],
        expectedOutcome: step.expectedOutcome || `Complete ${step.name || 'step'}`,
        riskLevel: (step.riskLevel || approach.riskLevel || 'medium') as 'low' | 'medium' | 'high',
        dependencies: step.dependencies || (i > 0 ? [`step_${i}`] : []),
        estimatedTime: step.estimatedTime || this.estimateStepTime(step, decomposition.complexity)
      };
      
      implementation.steps.push(phaseStep);
    }
    
    this.logger.info('Detailed implementation generated', { 
      approach: approach.name, 
      stepCount: implementation.steps.length 
    });
    
    return implementation;
  }

  private async analyzeTradeoffs(approaches: any[]): Promise<string[]> {
    const tradeoffs = [];
    
    if (approaches.length > 1) {
      const highEffort = approaches.filter(a => a.estimatedEffort === 'high');
      const lowRisk = approaches.filter(a => a.riskLevel === 'low');
      
      if (highEffort.length > 0 && lowRisk.length > 0) {
        tradeoffs.push('Higher effort approaches may provide better results but increase implementation risk');
      }
      
      const modular = approaches.find(a => a.priority === 'modularity');
      const performance = approaches.find(a => a.priority === 'efficiency');
      
      if (modular && performance) {
        tradeoffs.push('Modular design improves maintainability but may impact performance optimization');
      }
      
      tradeoffs.push('Time-to-market vs. feature completeness requires careful balance');
      tradeoffs.push('Scalability considerations may increase initial complexity');
    }
    
    return tradeoffs;
  }

  // Implementation helper methods for solution generation
  private async generateImplementationSteps(
    solution: any,
    toolChain: string[],
    decomposition: ProblemDecompositionResult,
    executedTools: Array<{ tool_name: string; result: any; error?: any }>
  ): Promise<Array<{
    description: string;
    tools: string[];
    expectedOutcome: string;
    riskLevel: 'low' | 'medium' | 'high';
    dependencies: string[];
    estimatedTime: number;
    toolExecutionDetails?: { tool_name: string; success: boolean; output: string; error?: string }[];
  }>> {
    return decomposition.objectives.map((objective, index) => {
      const relevantTools = toolChain.slice(index, index + 2);
      const toolExecutionDetails = executedTools
        .filter(execTool => relevantTools.includes(execTool.tool_name))
        .map(execTool => ({
          tool_name: execTool.tool_name,
          success: execTool.error === undefined,
          output: execTool.result ? JSON.stringify(execTool.result).substring(0, 200) + '...' : 'No output', // Truncate for brevity
          error: execTool.error ? String(execTool.error) : undefined,
        }));

      let description = `Implement ${objective}`;
      const objectiveLower = objective.toLowerCase();
      const isCodeRelated = objectiveLower.includes('implement') || objectiveLower.includes('code') || objectiveLower.includes('develop') || objectiveLower.includes('fix');

      if (toolExecutionDetails.length > 0) {
        description += ` (Tools executed: ${toolExecutionDetails.map(d => d.tool_name).join(', ')})`;
        toolExecutionDetails.forEach(detail => {
          if (!detail.success) {
            description += ` [Warning: ${detail.tool_name} failed: ${detail.error}]`;
          }
        });
      }

      const stepTools = [...relevantTools];
      if (isCodeRelated && !stepTools.includes('runStaticAnalysis')) {
        stepTools.push('runStaticAnalysis');
      }

      return {
        description: description,
        tools: stepTools,
        expectedOutcome: `Completed ${objective}`,
        riskLevel: toolExecutionDetails.some(d => !d.success) ? 'high' : ('medium' as const),
        dependencies: index > 0 ? [`step_${index}`] : [],
        estimatedTime: 30,
        toolExecutionDetails: toolExecutionDetails.length > 0 ? toolExecutionDetails : undefined,
      };
    });
  }

  // Helper methods for approach generation
  private generateConstraintSteps(decomposition: ProblemDecompositionResult): any[] {
    return decomposition.constraints.map(constraint => ({
      name: `Address ${constraint}`,
      description: `Implement solution for constraint: ${constraint}`,
      type: 'constraint-resolution'
    }));
  }

  private generateModularSteps(decomposition: ProblemDecompositionResult): any[] {
    return decomposition.subProblems.map(subProblem => ({
      name: `Module for ${subProblem}`,
      description: `Create independent module: ${subProblem}`,
      type: 'module-development'
    }));
  }

  private generateUserCentricSteps(decomposition: ProblemDecompositionResult): any[] {
    return [
      { name: 'User Interface Design', description: 'Design user-friendly interface', type: 'ui-design' },
      { name: 'User Experience Flow', description: 'Optimize user interaction flow', type: 'ux-optimization' },
      ...decomposition.objectives.map(obj => ({
        name: `User-focused ${obj}`,
        description: `Implement ${obj} with user experience priority`,
        type: 'user-implementation'
      }))
    ];
  }

  private generateDataDrivenSteps(decomposition: ProblemDecompositionResult): any[] {
    return [
      { name: 'Data Architecture', description: 'Design data storage and flow architecture', type: 'data-architecture' },
      { name: 'Data Processing', description: 'Implement data processing pipelines', type: 'data-processing' },
      ...decomposition.objectives.map(obj => ({
        name: `Data-centric ${obj}`,
        description: `Implement ${obj} with data optimization`,
        type: 'data-implementation'
      }))
    ];
  }

  private generateAdaptiveSteps(decomposition: ProblemDecompositionResult): any[] {
    return decomposition.objectives.map(objective => ({
      name: `Adaptive ${objective}`,
      description: `Flexible implementation of ${objective}`,
      type: 'adaptive-implementation'
    }));
  }

  private generateIncrementalSteps(decomposition: ProblemDecompositionResult): any[] {
    return decomposition.objectives.map((objective, index) => ({
      name: `Increment ${index + 1}: ${objective}`,
      description: `Incremental development of ${objective}`,
      type: 'incremental-development'
    }));
  }

  // Scoring methods for approach evaluation
  private calculateFeasibilityScore(approach: any, decomposition: ProblemDecompositionResult): number {
    const complexityFactor = decomposition.complexity === 'low' ? 0.9 : 
                           decomposition.complexity === 'medium' ? 0.7 : 
                           decomposition.complexity === 'high' ? 0.5 : 0.3;
    const effortFactor = approach.estimatedEffort === 'low' ? 0.9 : 
                        approach.estimatedEffort === 'medium' ? 0.7 : 0.5;
    return complexityFactor * effortFactor;
  }

  private calculateEfficiencyScore(approach: any, decomposition: ProblemDecompositionResult): number {
    const baseScore = approach.priority === 'efficiency' ? 0.9 : 0.7;
    const stepCount = approach.steps?.length || decomposition.objectives.length;
    const stepFactor = Math.max(0.5, 1 - (stepCount * 0.05));
    return baseScore * stepFactor;
  }

  private calculateMaintainabilityScore(approach: any): number {
    const priorityScore = approach.priority === 'modularity' ? 0.9 : 
                         approach.priority === 'flexibility' ? 0.8 : 0.7;
    const riskFactor = approach.riskLevel === 'low' ? 0.9 : 
                      approach.riskLevel === 'medium' ? 0.7 : 0.5;
    return priorityScore * riskFactor;
  }

  private calculateScalabilityScore(approach: any): number {
    return approach.design?.type === 'modular' ? 0.9 : 
           approach.design?.type === 'data-centric' ? 0.8 : 
           approach.design?.type === 'adaptive' ? 0.8 : 0.7;
  }

  private calculateRiskScore(approach: any): number {
    return approach.riskLevel === 'low' ? 0.9 : 
           approach.riskLevel === 'medium' ? 0.7 : 0.5;
  }

  // Timeline and resource estimation methods
  private estimateTimeline(approach: any, decomposition: ProblemDecompositionResult): any {
    const baseTime = decomposition.estimatedSteps * 15; // 15 minutes per step
    const effortMultiplier = approach.estimatedEffort === 'high' ? 1.5 : 
                            approach.estimatedEffort === 'medium' ? 1.2 : 1.0;
    return {
      estimated: Math.ceil(baseTime * effortMultiplier),
      unit: 'minutes',
      phases: approach.steps?.length || decomposition.objectives.length
    };
  }

  private identifyRequiredResources(approach: any, decomposition: ProblemDecompositionResult): string[] {
    const resources = [...decomposition.requiredTools];
    if (approach.priority === 'user_experience') {
      resources.push('UI/UX design tools', 'User testing framework');
    }
    if (approach.priority === 'data_architecture') {
      resources.push('Database management tools', 'Data processing frameworks');
    }
    return [...new Set(resources)];
  }

  private identifyDependencies(approach: any, decomposition: ProblemDecompositionResult): string[] {
    const dependencies = [];
    if (decomposition.constraints.length > 0) {
      dependencies.push('Constraint validation');
    }
    if (approach.priority === 'modularity') {
      dependencies.push('Module interface definitions');
    }
    return dependencies;
  }

  private defineMilestones(approach: any, decomposition: ProblemDecompositionResult): any[] {
    return decomposition.objectives.map((objective, index) => ({
      milestone: index + 1,
      name: `${objective} completion`,
      criteria: decomposition.successMetrics[index] || `${objective} implemented successfully`
    }));
  }

  private defineRiskMitigation(approach: any): string[] {
    const mitigation = [];
    if (approach.riskLevel === 'high') {
      mitigation.push('Implement comprehensive testing strategy');
      mitigation.push('Create detailed rollback procedures');
    }
    if (approach.estimatedEffort === 'high') {
      mitigation.push('Break down into smaller deliverable chunks');
    }
    return mitigation;
  }

  private defineQualityGates(approach: any): string[] {
    return [
      'Code review completion',
      'Unit test coverage > 80%',
      'Integration test success',
      'Performance benchmark validation'
    ];
  }

  private generatePhaseTasks(step: any, decomposition: ProblemDecompositionResult): string[] {
    return [
      `Plan ${step.name || step}`,
      `Implement ${step.name || step}`,
      `Test ${step.name || step}`,
      `Validate ${step.name || step}`
    ];
  }

  private generatePhaseDeliverables(step: any): string[] {
    return [
      `${step.name || step} implementation`,
      `${step.name || step} documentation`,
      `${step.name || step} test results`
    ];
  }

  private estimateStepTime(step: any, complexity: string): number {
    const baseTime = 30;
    const complexityMultiplier = complexity === 'low' ? 0.8 : 
                                complexity === 'medium' ? 1.0 : 
                                complexity === 'high' ? 1.5 : 2.0;
    return Math.ceil(baseTime * complexityMultiplier);
  }

  // Utility methods for research and analysis
  private deduplicateResults(results: any[]): any[] {
    const seen = new Set();
    return results.filter(result => {
      const key = result.content || result.description || JSON.stringify(result);
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  private rankResultsByRelevance(results: any[], decomposition: ProblemDecompositionResult): any[] {
    return results.map(result => {
      let relevanceScore = 0;
      const content = String(result.content || result.description || '').toLowerCase();
      
      // Score based on objective matches
      (decomposition.objectives || []).forEach(objective => {
        if (objective && typeof objective === 'string' && content.includes(objective.toLowerCase())) {
          relevanceScore += 0.3;
        }
      });
      
      // Score based on entity matches
      (decomposition.entities || []).forEach(entity => {
        if (entity && typeof entity === 'string' && content.includes(entity.toLowerCase())) {
          relevanceScore += 0.2;
        }
      });
      
      // Score based on existing relevance
      if (result.relevance) {
        relevanceScore += result.relevance * 0.5;
      }
      
      return { ...result, calculatedRelevance: Math.min(1.0, relevanceScore) };
    }).sort((a, b) => b.calculatedRelevance - a.calculatedRelevance);
  }

  // Additional utility methods for success prediction
  private getComplexityFactor(complexity: string): number {
    switch (complexity) {
      case 'low': return 0.9;
      case 'medium': return 0.7;
      case 'high': return 0.5;
      case 'very_high': return 0.3;
      default: return 0.6;
    }
  }

  private getConstraintAlignmentFactor(approach: any, decomposition: ProblemDecompositionResult): number {
    if (decomposition.constraints.length === 0) return 0.9;
    
    const alignmentScore = approach.priority === 'constraints' ? 0.9 : 0.7;
    const constraintComplexity = decomposition.constraints.length > 5 ? 0.6 : 0.8;
    
    return alignmentScore * constraintComplexity;
  }

  private getResourceAvailabilityFactor(approach: any): number {
    // Assume good resource availability for most approaches
    const effortPenalty = approach.estimatedEffort === 'high' ? 0.7 : 
                         approach.estimatedEffort === 'medium' ? 0.8 : 0.9;
    return effortPenalty;
  }

  private getTechnicalRiskFactor(approach: any): number {
    return approach.riskLevel === 'low' ? 0.9 : 
           approach.riskLevel === 'medium' ? 0.7 : 0.5;
  }

  private getTimelineRealismFactor(approach: any): number {
    // Assume realistic timelines for most approaches
    return approach.estimatedEffort === 'high' ? 0.6 : 0.8;
  }

  // Tradeoff analysis methods
  private analyzeTimeQualityTradeoff(approach: any): any {
    return {
      timeImpact: approach.estimatedEffort === 'high' ? 'high' : 'medium',
      qualityImpact: approach.riskLevel === 'low' ? 'high' : 'medium',
      recommendation: approach.estimatedEffort === 'high' ? 
        'Consider phased delivery to balance time and quality' : 
        'Good balance between time and quality'
    };
  }

  private analyzeCostPerformanceTradeoff(approach: any): any {
    return {
      costImpact: approach.estimatedEffort === 'high' ? 'high' : 'medium',
      performanceImpact: approach.priority === 'efficiency' ? 'high' : 'medium',
      recommendation: 'Optimize critical paths for best cost-performance ratio'
    };
  }

  private analyzeSimplicityFlexibilityTradeoff(approach: any): any {
    return {
      simplicityImpact: approach.priority === 'modularity' ? 'medium' : 'high',
      flexibilityImpact: approach.priority === 'flexibility' ? 'high' : 'medium',
      recommendation: 'Design for future extensibility while maintaining simplicity'
    };
  }

  private analyzeSecurityUsabilityTradeoff(approach: any): any {
    return {
      securityImpact: 'high',
      usabilityImpact: approach.priority === 'user_experience' ? 'high' : 'medium',
      recommendation: 'Implement security by design without compromising user experience'
    };
  }

  private analyzeScalabilityMaintainabilityTradeoff(approach: any): any {
    return {
      scalabilityImpact: approach.design?.type === 'modular' ? 'high' : 'medium',
      maintainabilityImpact: approach.priority === 'modularity' ? 'high' : 'medium',
      recommendation: 'Use modular architecture to support both scalability and maintainability'
    };
  }

  private generateTradeoffRecommendations(tradeoffs: any, decomposition: ProblemDecompositionResult): string[] {
    const recommendations = [];
    
    if (tradeoffs.timeVsQuality.timeImpact === 'high') {
      recommendations.push('Consider iterative development to manage time constraints');
    }
    
    if (tradeoffs.costVsPerformance.costImpact === 'high') {
      recommendations.push('Focus on performance optimization in critical components only');
    }
    
    if (decomposition.constraints.length > 3) {
      recommendations.push('Prioritize constraint satisfaction over feature richness');
    }
    
    recommendations.push('Regular stakeholder reviews to validate tradeoff decisions');
    
    return recommendations;
  }

  // Validation helper methods
  private async validateObjectives(solution: SolutionProposal, decomposition: ProblemDecompositionResult): Promise<boolean> {
    return decomposition.objectives.length > 0 && solution.approach.length > 0;
  }

  private async calculateFeasibility(solution: SolutionProposal, decomposition: ProblemDecompositionResult): Promise<number> {
    const complexityFactor = decomposition.complexity === 'low' ? 0.9 : 
                           decomposition.complexity === 'medium' ? 0.7 : 
                           decomposition.complexity === 'high' ? 0.5 : 0.3;
    return Math.min(0.95, solution.successProbability * complexityFactor);
  }

  private async identifyRisks(solution: SolutionProposal, decomposition: ProblemDecompositionResult): Promise<string[]> {
    const risks = [];
    if (decomposition.complexity === 'high' || decomposition.complexity === 'critical') {
      risks.push('High complexity may lead to implementation challenges');
    }
    if (solution.implementation.steps.length > 10) {
      risks.push('Large number of implementation steps increases failure risk');
    }
    return risks;
  }

  private async extractAssumptions(solution: SolutionProposal): Promise<string[]> {
    return [
      'Required tools and resources are available',
      'Implementation team has necessary expertise',
      'No major external dependencies will change'
    ];
  }

  private async generateRecommendations(solution: SolutionProposal, decomposition: ProblemDecompositionResult): Promise<string[]> {
    const recommendations = [];
    if (decomposition.complexity === 'high') {
      recommendations.push('Consider breaking down into smaller phases');
    }
    if (solution.successProbability < 0.7) {
      recommendations.push('Review and strengthen the approach before implementation');
    }
    return recommendations;
  }

  private async calculateQualityMetrics(solution: SolutionProposal): Promise<{
    completeness: number;
    accuracy: number;
    efficiency: number;
    maintainability: number;
  }> {
    return {
      completeness: solution.implementation.steps.length > 0 ? 0.85 : 0.5,
      accuracy: solution.successProbability,
      efficiency: 0.8,
      maintainability: 0.75
    };
  }

  // Synthesis helper methods
   private async generateSynthesisSummary(
     decomposition: ProblemDecompositionResult,
     research: ResearchResult,
     solution: SolutionProposal,
     validation: ValidationReport
   ): Promise<string> {
     const summaryParts: string[] = [
       `Comprehensive analysis for problem: "${decomposition.objectives[0] || 'Unknown Problem'}"`,
       `Solution Approach: ${solution.approach}`,
       `Feasibility Score: ${validation.feasibilityScore.toFixed(2)} (Confidence: ${validation.confidenceLevel.toFixed(2)})`,
       `Key Insights: ${research.insights.slice(0, 2).join(', ') || 'None'}.`,
       `Identified Risks: ${validation.risks.length > 0 ? validation.risks.join(', ') : 'None'}.`,
       `Recommended Next Steps: ${validation.recommendations.slice(0, 2).join(', ') || 'None'}.`,
     ];
     return summaryParts.join('\n');
   }

   private async extractKeyInsights(
     decomposition: ProblemDecompositionResult,
     research: ResearchResult,
     solution: SolutionProposal,
     validation: ValidationReport
   ): Promise<string[]> {
     const insights = [];
     insights.push(`Problem complexity: ${decomposition.complexity} (estimated steps: ${decomposition.estimatedSteps})`);
     insights.push(`Research confidence: ${research.confidence.toFixed(2)} (Relevance: ${research.relevanceScore.toFixed(2)})`);
     insights.push(`Solution feasibility: ${validation.feasibilityScore.toFixed(2)} (Accuracy: ${validation.qualityMetrics.accuracy.toFixed(2)})`);
     insights.push(`Key patterns identified: ${research.patterns.join(', ') || 'None'}`);
     if (research.gaps.length > 0) {
       insights.push(`Knowledge gaps: ${research.gaps.join(', ')}`);
     }
     // Safely access solution.alternatives
     if (solution.alternatives && solution.alternatives.length > 0) {
       insights.push(`Alternative approaches considered: ${solution.alternatives.join(', ')}`);
     }
     // Safely access solution.tradeoffs
     if (solution.tradeoffs && solution.tradeoffs.length > 0) {
       insights.push(`Key tradeoffs analyzed: ${solution.tradeoffs.join(', ')}`);
     }
     return insights;
   }

   private async generateNextSteps(solution: SolutionProposal, validation: ValidationReport): Promise<string[]> {
     const nextSteps = [];
     if (validation.objectivesMet) {
       nextSteps.push('Proceed with detailed implementation planning based on the proposed solution.');
     } else {
       nextSteps.push('Refine the proposed solution to better align with objectives and address identified gaps.');
     }
     if (validation.risks.length > 0) {
       nextSteps.push(`Develop comprehensive risk mitigation strategies for: ${validation.risks.join(', ')}`);
     }
     if (validation.recommendations.length > 0) {
       nextSteps.push(...validation.recommendations);
     }
     nextSteps.push('Conduct stakeholder review and gather feedback on the generated plan.');
     return [...new Set(nextSteps)]; // Ensure unique steps
   }

   private async captureLearnings(
     decomposition: ProblemDecompositionResult,
     research: ResearchResult,
     solution: SolutionProposal,
     validation: ValidationReport
   ): Promise<string[]> {
     const learnings = [
       `Problem type "${decomposition.complexity}" typically requires ${solution.implementation.steps.length} implementation steps.`,
       `Research confidence of ${research.confidence.toFixed(2)} proved crucial for a solution feasibility of ${validation.feasibilityScore.toFixed(2)}.`,
       `Validation identified ${validation.risks.length} critical risk factors, highlighting areas for future pre-emptive analysis.`,
       `The chosen approach "${solution.approach}" balanced tradeoffs between ${solution.tradeoffs.join(' and ')}.`,
     ];
     // Add learnings from tool execution details if available
       solution.implementation.steps.forEach(step => {
         if (step.toolExecutionDetails && step.toolExecutionDetails.length > 0) {
           step.toolExecutionDetails.forEach(detail => {
             if (!detail.success) {
               learnings.push(`Tool execution failure for ${detail.tool_name} during "${step.description}" indicates a need for improved tool robustness or input validation.`);
             }
           });
         }
       });
     return learnings;
   }

   private async generateExecutionPlan(
     solution: SolutionProposal,
     validation: ValidationReport,
     minorityReport?: MinorityReport // Make minorityReport optional
   ): Promise<{
     phases: Array<{
       name: string;
       description: string;
       steps: string[];
       tools: string[];
       successCriteria: string[];
       estimatedDuration: number;
     }>;
     totalEstimatedTime: number;
     criticalPath: string[];
     riskMitigation: string[];
   }> {
     const phases = solution.implementation.steps.map((step, index) => ({
       name: `Phase ${index + 1}: ${step.description.substring(0, 50)}...`,
       description: step.description,
       steps: [step.description],
       tools: step.tools,
       successCriteria: [step.expectedOutcome],
       estimatedDuration: step.estimatedTime,
     }));

     let combinedRiskMitigation = [...validation.recommendations];

     // Safely access minorityReport properties
     if (this.enableMinorityReport && minorityReport?.dissenting_opinion?.has_dissent && minorityReport?.dissenting_opinion?.dissent_reason) {
       combinedRiskMitigation.push(`Minority Report: ${minorityReport.dissenting_opinion.dissent_reason}`);
     }

     return {
       phases,
       totalEstimatedTime: solution.implementation.steps.reduce((sum, step) => sum + step.estimatedTime, 0),
       criticalPath: solution.implementation.steps.map(step => step.description),
       riskMitigation: combinedRiskMitigation,
     };
   }

  private calculateValidationConfidence(objectivesMet: boolean, feasibilityScore: number, riskCount: number, qualityMetrics: any): number {
    return 0.85;
  }

  private async generateActionableSteps(solution: SolutionProposal, validation: ValidationReport): Promise<string[]> {
    return [];
  }

  private async identifyAssumptions(solution: SolutionProposal, research: ResearchResult): Promise<string[]> {
    return [];
  }

  private calculateSynthesisConfidence(validation: ValidationReport, solution: SolutionProposal, research: ResearchResult): number {
    return 0.9;
  }

  private async storeInsights(result: SynthesisResult, decomposition: ProblemDecompositionResult): Promise<void> {
    // Store insights in knowledge base
  }

  private async updatePerformanceMetrics(decomposition: ProblemDecompositionResult, result: SynthesisResult): Promise<void> {
    // Update performance tracking
  }

  // Reasoning strategy implementations
  private async executeDefaultReasoning(decomposition: ProblemDecompositionResult, research: ResearchResult): Promise<SolutionProposal> {
    // This method will be dynamically driven by the LLM or knowledge base.
    // For now, it returns a basic solution proposal based on the problem decomposition and research.
    const prompt = `Given the following problem decomposition and research results, propose a solution:\n\nDecomposition: ${JSON.stringify(decomposition)}\n\nResearch: ${JSON.stringify(research)}\n\nProvide a detailed solution proposal in JSON format, including 'approach', 'design', 'implementation' (with steps, tools, expected outcomes, risk levels, dependencies, estimated times), 'alternatives', 'tradeoffs', and 'successProbability'.`;
    const llmResponse = await this.llm.generateText(prompt);
    try {
      const solution = JSON.parse(llmResponse) as SolutionProposal;
      // Ensure required fields are present, and provide defaults if missing
      solution.approach = solution.approach || `LLM-generated approach for ${decomposition.objectives[0] || 'problem'}`;
      solution.design = solution.design || {};
      solution.implementation = solution.implementation || { steps: [] };
      solution.alternatives = solution.alternatives || [];
      solution.tradeoffs = solution.tradeoffs || [];
      solution.successProbability = solution.successProbability || 0.7;
      return solution;
    } catch (e) {
      this.logger.error('Failed to parse LLM solution proposal', { error: e, response: llmResponse });
      // Fallback to a default structure if LLM response is not valid JSON
      return {
        approach: `Fallback approach for ${decomposition.objectives[0] || 'problem'}`,
        design: { summary: 'Basic fallback design.' },
        implementation: { steps: decomposition.objectives.map(obj => ({
          description: `Implement ${obj}`,
          tools: ['manual_coding'],
          expectedOutcome: `Successfully addressed ${obj}`,
          riskLevel: 'medium',
          dependencies: [],
          estimatedTime: 120
        }))},
        alternatives: [],
        tradeoffs: ['LLM parse error, using fallback'],
        successProbability: 0.5
      };
    }
  }

  private async validateDefaultResult(solution: SolutionProposal): Promise<ValidationReport> {
    // This method will be dynamically driven by the LLM or knowledge base.
    // For now, it returns a validation report based on the proposed solution.
    const prompt = `Given the following solution proposal, provide a validation report in JSON format, including 'objectivesMet', 'feasibilityScore', 'risks', 'assumptions', 'recommendations', 'confidenceLevel', and 'qualityMetrics'.\n\nSolution: ${JSON.stringify(solution)}`;
    const llmResponse = await this.llm.generateText(prompt);
    try {
      const validation = JSON.parse(llmResponse) as ValidationReport;
      // Ensure required fields are present, and provide defaults if missing
      validation.objectivesMet = typeof validation.objectivesMet === 'boolean' ? validation.objectivesMet : true;
      validation.feasibilityScore = validation.feasibilityScore || 0.7;
      validation.risks = validation.risks || [];
      validation.assumptions = validation.assumptions || [];
      validation.recommendations = validation.recommendations || [];
      validation.confidenceLevel = validation.confidenceLevel || 0.7;
      validation.qualityMetrics = validation.qualityMetrics || { completeness: 0.7, accuracy: 0.7, efficiency: 0.7, maintainability: 0.7 };
      return validation;
    } catch (e) {
      this.logger.error('Failed to parse LLM validation report', { error: e, response: llmResponse });
      // Fallback to a default structure if LLM response is not valid JSON
      return {
        objectivesMet: true,
        feasibilityScore: 0.6,
        risks: ['LLM parse error, using fallback validation'],
        assumptions: [],
        recommendations: [],
        confidenceLevel: 0.6,
        qualityMetrics: { completeness: 0.6, accuracy: 0.6, efficiency: 0.6, maintainability: 0.6 }
      };
    }
  }

  // Tool orchestrator implementations (placeholders)

  // Tool orchestrator implementations (placeholders)
  private async selectOptimalToolsImpl(requirements: string[], context: any): Promise<string[]> {
    // Basic implementation: return all tools that match the requirements by name
    // In a more advanced scenario, this would involve semantic matching, cost analysis, etc.
    const selectedTools: string[] = [];
    
    // Ensure requirements is an array and filter out invalid entries
    const validRequirements = Array.isArray(requirements) ? requirements.filter(req => req && typeof req === 'string' && req.trim().length > 0) : [];
    
    for (const req of validRequirements) {
      try {
        // Check if any available tool name contains the requirement string (case-insensitive)
        const matchingTools = Array.from(this.registeredTools.keys()).filter(toolName => {
          this.logger.debug(`ToolName: ${toolName}, Type: ${typeof toolName}`);
          this.logger.debug(`Requirement: ${req}, Type: ${typeof req}`);
          
          // More robust null/undefined checks
          if (!toolName || typeof toolName !== 'string' || toolName.trim().length === 0) {
            return false;
          }
          if (!req || typeof req !== 'string' || req.trim().length === 0) {
            return false;
          }
          
          try {
            return toolName.toLowerCase().includes(req.toLowerCase());
          } catch (error) {
            this.logger.error(`Error in toLowerCase comparison: ${error}`);
            return false;
          }
        });
        selectedTools.push(...matchingTools);
      } catch (error) {
        this.logger.error(`Error processing requirement "${req}": ${error}`);
        continue;
      }
    }
    // Remove duplicates
    return [...new Set(selectedTools)];
  }

  private async executeToolChainImpl(tools: Array<{ name: string; args: any }>, enableRealTools: boolean): Promise<Array<{ tool_name: string; result: any; error?: any }>> {
    // This method is now handled by the toolOrchestrator.executeToolChain directly.
    // This placeholder is kept to satisfy the private method signature but should ideally not be called.
    this.logger.warn("executeToolChainImpl should not be called directly; use toolOrchestrator.executeToolChain.");
    // Fallback in case it's called directly
    const results: Array<{ tool_name: string; result: any; error?: any }> = [];
    for (const tool of tools) {
      try {
        // Using the injected toolExecutor to run the tool
        const toolResult = await this.toolExecutor(tool.name, tool.args, enableRealTools);
        results.push({ tool_name: tool.name, result: toolResult });
      } catch (error) {
        this.logger.error(`Error executing tool ${tool.name} in executeToolChainImpl fallback: ${error}`);
        results.push({ tool_name: tool.name, result: null, error: error });
      }
    }
    return results;
  }

  private async validateToolResultsImpl(results: Array<{ tool_name: string; result: any; error?: any }>): Promise<boolean> {
    // Basic validation: check if any tool in the chain reported an error
    const hasErrors = results.some(res => res.error !== undefined && res.error !== null);
    if (hasErrors) {
      this.logger.warn("Tool chain validation failed: some tools reported errors.");
      return false;
    }
    // More advanced validation could involve:
    // - Checking expected output formats/schemas
    // - Semantic validation of results against problem statement/objectives
    // - Confidence scoring of individual tool results
    return true;
  }

  private async adaptStrategyImpl(feedback: any): Promise<void> {
    // Adapt strategy based on feedback
  }

  // Adaptive learning implementations (placeholders)
  private async learnFromExecutionImpl(problem: string, solution: any, outcome: any): Promise<void> {
    // Learn from execution
  }

  private async updateStrategiesImpl(performance: any): Promise<void> {
    // Update strategies
  }

  private async predictOutcomeImpl(problem: string, approach: string): Promise<number> {
    // This can be enhanced with an LLM call or a predictive model
    const prompt = `Predict the success probability (0.0 to 1.0) of implementing a solution for the problem "${problem}" using the approach "${approach}". Provide only the number.`;
    const predictionText = await this.llm.generateText(prompt);
    const probability = parseFloat(predictionText.trim());
    return isNaN(probability) ? 0.7 : Math.max(0, Math.min(1, probability)); // Ensure it's between 0 and 1
  }

  private async recommendOptimizationsImpl(currentApproach: any): Promise<string[]> {
    // This can be enhanced with an LLM call
    const prompt = `Given the current approach: ${JSON.stringify(currentApproach)}, recommend potential optimizations. Provide a comma-separated list of recommendations.`;
    const recommendationsText = await this.llm.generateText(prompt);
    return recommendationsText.split(',').map(rec => rec.trim()).filter(rec => rec.length > 0);
  }

  private calculateAlignmentScore(decomposition: ProblemDecompositionResult, problem: string): number {
    // This logic can remain as is, or be enhanced with LLM-based semantic similarity
    if (!problem || typeof problem !== 'string') {
      return 0.0;
    }
    const problemWords = (problem && typeof problem === 'string') ? problem.toLowerCase().split(' ') : [];
    const objectiveWords = ((decomposition.objectives || []).join(' ') || '').toLowerCase().split(' ');
    const overlap = problemWords.filter(word => objectiveWords.includes(word)).length;
    return Math.min(overlap / problemWords.length, 1.0);
  }

  private extractAndParseJSON(text: string): any {
    try {
      // First try to parse as-is
      return JSON.parse(text);
    } catch {
      // Try to extract JSON from markdown code blocks or other formats
      const patterns = [
        // Match ```json code blocks
        /```json\s*([\s\S]*?)\s*```/i,
        // Match any ``` code blocks
        /```\s*([\s\S]*?)\s*```/,
        // Match JSON objects
        /\{[\s\S]*\}/
      ];
      
      for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) {
          try {
            const jsonText = match[1] || match[0];
            return JSON.parse(jsonText.trim());
          } catch {
            continue;
          }
        }
      }
      
      throw new Error(`Failed to parse JSON from LLM response. Raw text: ${text.substring(0, 200)}...`);
    }
  }
}

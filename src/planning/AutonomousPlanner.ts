import path from 'path';
import { KnowledgeEntry, globalKnowledgeBase } from '../../knowledge/KnowledgeBase.js';
import * as fs from 'fs';
// Phase 2: Autonomous Planner
export interface PlanStep {
  id: string;
  name: string;
  action: string;
  tool: string;
  arguments: any;
  dependencies: string[];
  estimatedDuration: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped';
  result?: any;
  error?: string;
  startTime?: string;
  endTime?: string;
  description?: string;
  type?: string;
  resources?: string[];
  successCriteria?: string[];
  rollbackPlan?: string;
}

export interface ExecutionPlan {
  id: string;
  goal: string;
  steps: PlanStep[];
  metadata: {
    created: string;
    estimatedTotalDuration: number;
    actualDuration?: number;
    confidence: number;
    strategy: string;
    parallelGroups?: number;
    optimizations?: string[];
    insights?: string[];
    optimizationTimestamp?: string;
  };
  estimatedDuration: number;
  optimizations?: string[];
  status: 'draft' | 'approved' | 'executing' | 'completed' | 'failed' | 'cancelled';
}

export interface PlanningContext {
  availableTools: string[];
  constraints: {
    maxSteps?: number;
    maxDuration?: number;
    allowedTools?: string[];
    deniedTools?: string[];
    resourceLimits?: {
      memory?: number;
      cpu?: number;
      network?: number;
    };
  };
  preferences: {
    strategy: 'conservative' | 'aggressive' | 'balanced';
    parallelization: boolean;
    riskTolerance: 'low' | 'medium' | 'high';
    adaptiveLearning: boolean;
    predictiveOptimization: boolean;
  };
}

export interface PredictiveMetrics {
  successProbability: number;
  estimatedDuration: number;
  resourceRequirements: {
    memory: number;
    cpu: number;
    network: number;
  };
  riskFactors: {
    complexity: number;
    dependencies: number;
    novelty: number;
  };
  confidenceInterval: {
    lower: number;
    upper: number;
  };
}

export interface OptimizationResult {
  originalPlan: ExecutionPlan;
  optimizedPlan: ExecutionPlan;
  improvements: {
    durationReduction: number;
    riskReduction: number;
    resourceEfficiency: number;
  };
  reasoning: string[];
}

export interface LearningData {
  planId: string;
  goal: string;
  predictedMetrics: PredictiveMetrics;
  actualMetrics: {
    duration: number;
    success: boolean;
    resourceUsage: {
      memory: number;
      cpu: number;
      network: number;
    };
    errors: string[];
  };
  timestamp: string;
}

export class AutonomousPlanner {
  private plans: Map<string, ExecutionPlan> = new Map();
  private executionQueue: string[] = [];
  private isExecuting = false;
  // Simple checkpoint store per plan
  private checkpoints: Map<string, ExecutionPlan[]> = new Map();
  // Optional executor to run tools (injected to avoid circular deps)
  private executor?: (toolName: string, args: any) => Promise<any>;
  // Learning and optimization data
  private learningData: LearningData[] = [];
  private performanceHistory: Map<string, number[]> = new Map();
  private optimizationCache: Map<string, OptimizationResult> = new Map();
  private predictiveModels: Map<string, any> = new Map();

  constructor(private context: PlanningContext) {
    this.loadLearningData();
    this.initializePredictiveModels();
  }

  async createPlan(goal: string, additionalContext?: any): Promise<ExecutionPlan> {
    const planId = `plan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Analyze goal and break it down
    const analysis = await this.analyzeGoal(goal, additionalContext);
    
    // Generate steps based on analysis
    const steps = await this.generateSteps(analysis);
    
    // Optimize step order and dependencies
    const optimizedSteps = this.optimizeSteps(steps);
    
    // Calculate estimates
    const estimatedTotalDuration = optimizedSteps.reduce((sum, step) => sum + step.estimatedDuration, 0);
    
    const plan: ExecutionPlan = {
      id: planId,
      goal,
      steps: optimizedSteps,
      metadata: {
        created: new Date().toISOString(),
        estimatedTotalDuration,
        confidence: analysis.confidence,
        strategy: this.context.preferences.strategy
      },
      estimatedDuration: estimatedTotalDuration,
      optimizations: [],
      status: 'draft'
    };
    
    this.plans.set(planId, plan);
    
    // Store plan in knowledge base
    globalKnowledgeBase.addEntry({
      type: 'solution',
      content: {
        planType: 'execution_plan',
        goal,
        steps: optimizedSteps.length,
        strategy: this.context.preferences.strategy
      },
      metadata: {
        timestamp: new Date().toISOString(),
        source: 'autonomous_planner',
        confidence: analysis.confidence,
        tags: ['plan', 'autonomous', analysis.domain || 'general'],
        relationships: []
      }
    });
    
    return plan;
  }

  async createPlanFromPrd(prd: string): Promise<ExecutionPlan> {
    const goal = "Implement the project as described in the PRD.";
    const planId = `plan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const steps: PlanStep[] = [];
    const lines = prd.split('\n');
    let currentSection = '';

    for (const line of lines) {
      if (line.startsWith('##')) {
        currentSection = line.substring(3).trim();
      } else if (line.startsWith('- ') && currentSection === 'Features and Functionality') {
        const feature = line.substring(2).trim();
        steps.push({
          id: `step_${steps.length + 1}`,
          name: feature,
          action: `Implement feature: ${feature}`,
          tool: 'cognitive_thinking',
          arguments: { problem_statement: `How to implement the feature: ${feature}` },
          dependencies: [],
          estimatedDuration: 10000,
          priority: 'medium',
          status: 'pending',
        });
      }
    }

    const plan: ExecutionPlan = {
      id: planId,
      goal,
      steps,
      metadata: {
        created: new Date().toISOString(),
        estimatedTotalDuration: steps.reduce((sum, step) => sum + step.estimatedDuration, 0),
        confidence: 0.8,
        strategy: this.context.preferences.strategy,
      },
      estimatedDuration: steps.reduce((sum, step) => sum + step.estimatedDuration, 0),
      optimizations: [],
      status: 'draft',
    };

    this.plans.set(planId, plan);
    return plan;
  }

  private async analyzeGoal(goal: string, additionalContext?: any): Promise<{
    domain: string;
    complexity: 'low' | 'medium' | 'high';
    requiredCapabilities: string[];
    risks: string[];
    confidence: number;
    subgoals: string[];
  }> {
    // Query knowledge base for similar goals
    const similarPlans = globalKnowledgeBase.query({
      text: goal,
      type: 'solution',
      tags: ['plan'],
      limit: 5
    });
    
    // Analyze goal text for domain and complexity
    const goalLower = (goal || '').toString().toLowerCase();
    let domain = 'general';
    let complexity: 'low' | 'medium' | 'high' = 'medium';
    
    // Domain detection
    if (goalLower.includes('file') || goalLower.includes('code') || goalLower.includes('implement')) {
      domain = 'development';
    } else if (goalLower.includes('web') || goalLower.includes('browser') || goalLower.includes('fetch')) {
      domain = 'web';
    } else if (goalLower.includes('analyze') || goalLower.includes('think') || goalLower.includes('reason')) {
      domain = 'cognitive';
    }
    
    // Complexity detection
    const complexityIndicators = {
      high: ['multiple', 'complex', 'advanced', 'integrate', 'orchestrate', 'coordinate'],
      low: ['simple', 'basic', 'single', 'quick', 'easy']
    };
    
    if (complexityIndicators.high.some(word => goalLower.includes(word))) {
      complexity = 'high';
    } else if (complexityIndicators.low.some(word => goalLower.includes(word))) {
      complexity = 'low';
    }
    
    // Required capabilities based on domain
    const requiredCapabilities = this.inferRequiredCapabilities(domain, goal);
    
    // Risk assessment
    const risks = this.assessRisks(goal, complexity, requiredCapabilities);
    
    // Confidence based on similar plans and complexity
    let confidence = 0.7; // Base confidence
    if (similarPlans.entries.length > 0) {
      confidence += 0.2; // Boost if we have similar examples
    }
    if (complexity === 'low') {
      confidence += 0.1;
    } else if (complexity === 'high') {
      confidence -= 0.2;
    }
    
    // Break down into subgoals
    const subgoals = this.decomposeGoal(goal, domain);
    
    return {
      domain,
      complexity,
      requiredCapabilities,
      risks,
      confidence: Math.max(0.1, Math.min(1.0, confidence)),
      subgoals
    };
  }

  private inferRequiredCapabilities(domain: string, goal: string): string[] {
    const capabilities: string[] = [];
    const goalLower = (goal || '').toString().toLowerCase();
    
    // File operations
    if (goalLower.includes('read') || goalLower.includes('write') || goalLower.includes('file')) {
      capabilities.push('file_operations');
    }
    
    // Web operations
    if (goalLower.includes('web') || goalLower.includes('fetch') || goalLower.includes('browser')) {
      capabilities.push('web_operations');
    }
    
    // Code operations
    if (goalLower.includes('code') || goalLower.includes('implement') || goalLower.includes('function')) {
      capabilities.push('code_operations');
    }
    
    // Cognitive operations
    if (goalLower.includes('analyze') || goalLower.includes('think') || goalLower.includes('reason')) {
      capabilities.push('cognitive_operations');
    }
    
    // System operations
    if (goalLower.includes('execute') || goalLower.includes('command') || goalLower.includes('run')) {
      capabilities.push('system_operations');
    }
    
    return capabilities;
  }

  private assessRisks(goal: string, complexity: 'low' | 'medium' | 'high', capabilities: string[]): string[] {
    const risks: string[] = [];
    
    if (complexity === 'high') {
      risks.push('High complexity may lead to unexpected failures');
    }
    
    if (capabilities.includes('system_operations')) {
      risks.push('System operations may have security implications');
    }
    
    if (capabilities.includes('file_operations')) {
      risks.push('File operations may affect system state');
    }
    
    if (capabilities.length > 3) {
      risks.push('Multiple capability requirements increase coordination complexity');
    }
    
    return risks;
  }

  private decomposeGoal(goal: string, domain: string): string[] {
    const subgoals: string[] = [];
    const goalLower = (goal || '').toString().toLowerCase();
    
    // Common decomposition patterns
    if (goalLower.includes('implement') || goalLower.includes('create')) {
      subgoals.push('Analyze requirements');
      subgoals.push('Design solution');
      subgoals.push('Implement core functionality');
      subgoals.push('Test and validate');
    } else if (goalLower.includes('analyze') || goalLower.includes('investigate')) {
      subgoals.push('Gather relevant data');
      subgoals.push('Process and analyze data');
      subgoals.push('Generate insights');
      subgoals.push('Present findings');
    } else if (goalLower.includes('fix') || goalLower.includes('debug')) {
      subgoals.push('Identify the problem');
      subgoals.push('Analyze root cause');
      subgoals.push('Develop solution');
      subgoals.push('Apply fix and verify');
    } else {
      // Generic decomposition
      subgoals.push('Understand the goal');
      subgoals.push('Plan approach');
      subgoals.push('Execute plan');
      subgoals.push('Verify results');
    }
    
    return subgoals;
  }

  private async generateSteps(analysis: any): Promise<PlanStep[]> {
    const steps: PlanStep[] = [];
    
    for (let i = 0; i < analysis.subgoals.length; i++) {
      const subgoal = analysis.subgoals[i];
      const stepId = `step_${i + 1}`;
      
      // Map subgoals to tools and actions
      const { tool, action, args, duration } = this.mapSubgoalToAction(subgoal, analysis);
      
      const step: PlanStep = {
        id: stepId,
        name: subgoal,
        action: action,
        tool: tool,
        arguments: args,
        dependencies: i > 0 ? [`step_${i}`] : [],
        estimatedDuration: duration,
        priority: this.determinePriority(subgoal, i, analysis.subgoals.length),
        status: 'pending'
      };
      
      steps.push(step);
    }
    
    return steps;
  }

  private mapSubgoalToAction(subgoal: string, analysis: any): {
    tool: string;
    action: string;
    args: any;
    duration: number;
  } {
    const subgoalLower = (subgoal || '').toString().toLowerCase();
    
    // Map common subgoals to tools
    if (subgoalLower.includes('analyze') || subgoalLower.includes('understand')) {
      return {
        tool: 'start_thinking',
        action: 'Cognitive analysis of the problem',
        args: { problem_statement: subgoal, output_detail_level: 'detailed' },
        duration: 5000
      };
    } else if (subgoalLower.includes('read') || subgoalLower.includes('gather')) {
      return {
        tool: 'read_file',
        action: 'Read relevant files or data',
        args: { path: 'to_be_determined' },
        duration: 2000
      };
    } else if (subgoalLower.includes('implement') || subgoalLower.includes('create')) {
      return {
        tool: 'write_to_file',
        action: 'Create or modify files',
        args: { path: 'to_be_determined', content: 'to_be_determined' },
        duration: 8000
      };
    } else if (subgoalLower.includes('test') || subgoalLower.includes('verify')) {
      return {
        tool: 'execute_command',
        action: 'Run tests or verification',
        args: { command: 'to_be_determined' },
        duration: 3000
      };
    } else {
      return {
        tool: 'start_thinking',
        action: 'General problem solving',
        args: { problem_statement: subgoal },
        duration: 4000
      };
    }
  }

  private determinePriority(subgoal: string, index: number, total: number): 'low' | 'medium' | 'high' | 'critical' {
    const subgoalLower = (subgoal || '').toString().toLowerCase();
    
    // Critical steps
    if (subgoalLower.includes('security') || subgoalLower.includes('critical')) {
      return 'critical';
    }
    
    // High priority steps
    if (index === 0 || index === total - 1 || subgoalLower.includes('core') || subgoalLower.includes('essential')) {
      return 'high';
    }
    
    // Medium priority (default)
    if (subgoalLower.includes('implement') || subgoalLower.includes('analyze')) {
      return 'medium';
    }
    
    return 'low';
  }

  private optimizeSteps(steps: PlanStep[]): PlanStep[] {
    // Sort by priority and dependencies
    const optimized = [...steps];
    
    // If parallelization is enabled, identify steps that can run in parallel
    if (this.context.preferences.parallelization) {
      // Mark independent steps that can run in parallel
      for (let i = 0; i < optimized.length; i++) {
        const step = optimized[i];
        const hasNoDependencies = step.dependencies.length === 0;
        const isIndependent = !optimized.some(otherStep => 
          otherStep.dependencies.includes(step.id)
        );
        
        if (hasNoDependencies && isIndependent && step.priority !== 'critical') {
          // This step can potentially run in parallel
          step.arguments._parallel_eligible = true;
        }
      }
    }
    
    return optimized;
  }

  async executePlan(planId: string, options?: {
    dryRun?: boolean;
    stepCallback?: (step: PlanStep, result: any) => void;
    checkpointEveryStep?: boolean;
    onRollback?: (plan: ExecutionPlan, failedStep: PlanStep, errors: string[]) => void;
    approveEachStep?: boolean;
  }): Promise<{ success: boolean; results: any[]; errors: string[] }> {
    const plan = this.plans.get(planId);
    if (!plan) {
      throw new Error(`Plan ${planId} not found`);
    }
    
    if (this.isExecuting) {
      throw new Error('Another plan is currently executing');
    }
    
    this.isExecuting = true;
    plan.status = 'executing';
    
    const results: any[] = [];
    const errors: string[] = [];
    let lastSuccessfulCheckpoint: ExecutionPlan | null = null;
    
    try {
      const startTime = Date.now();
      
      // Load last successful checkpoint if available
      if (this.checkpoints.has(planId) && this.checkpoints.get(planId)!.length > 0) {
        lastSuccessfulCheckpoint = JSON.parse(JSON.stringify(this.checkpoints.get(planId)![this.checkpoints.get(planId)!.length - 1]));
        // Optionally, reset plan state to last checkpoint
        // For now, we just record it, actual rollback happens on failure
      }

      for (const step of plan.steps) {
        // Skip if already completed in a previous run (e.g., after a rollback)
        if (step.status === 'completed') {
          results.push({ id: step.id, tool: step.tool, action: step.action, status: 'skipped', message: 'Step already completed' });
          continue;
        }

        try {
          step.status = 'in_progress';
          step.startTime = new Date().toISOString();
          
          let result;
          if (options?.dryRun) {
            result = { dryRun: true, step: step.action, tool: step.tool, arguments: step.arguments };
          } else {
            // Approval system integration
            if (options?.approveEachStep) {
              // In a real system, this would pause and wait for external approval
              // For now, we simulate automatic approval
              const approvalRequired = true; // Replace with actual logic
              if (approvalRequired) {
                // Simulate approval process
                console.log(`Approval required for step ${step.id}: ${step.action}. Simulating approval...`);
                // In a real scenario, this would involve a user prompt or external system call
                const approved = true; // Assume approved for now
                if (!approved) {
                  throw new Error('Step approval denied by user/system.');
                }
              }
            }

            // Execute the actual tool using the injected executor
            if (this.executor) {
              try {
                result = await this.executor(step.tool, step.arguments);
                // Check for tool-reported errors
                if (result && result.success === false) {
                  throw new Error(result.error || `Tool ${step.tool} reported failure.`);
                }
              } catch (err: any) {
                // Normalize executor errors into a result object
                result = { success: false, error: err?.message || String(err) };
                throw new Error(result.error); // Re-throw to be caught by outer try-catch
              }
            } else {
              // Fallback for testing or if no executor is injected
              result = await this.executeStep(step);
            }
          }
          
          step.result = result;
          step.status = 'completed';
          step.endTime = new Date().toISOString();
          
          results.push(result);

          // Checkpoint after each successful step
          if (options?.checkpointEveryStep) {
            const currentPlanSnapshot = JSON.parse(JSON.stringify(plan));
            let existingCheckpoints = this.checkpoints.get(planId) || [];
            existingCheckpoints.push(currentPlanSnapshot);
            this.checkpoints.set(planId, existingCheckpoints);
            
            // Persist snapshot to knowledge base
            const environment = {
              nodeVersion: process.version,
              platform: process.platform,
              dependencies: this.getProjectDependencies(),
            };
            globalKnowledgeBase.snapshot(
              `checkpoint_${planId}_${step.id}`,
              { planId, stepId: step.id, status: 'checkpoint', planSnapshot: currentPlanSnapshot },
              environment
            );
            lastSuccessfulCheckpoint = currentPlanSnapshot; // Update last successful checkpoint
          }
          
          if (options?.stepCallback) {
            options.stepCallback(step, result);
          }
          
        } catch (error: any) {
          step.error = error.message;
          step.status = 'failed';
          step.endTime = new Date().toISOString();
          errors.push(`Step ${step.id}: ${error.message}`);
          
          // Rollback on failure if a checkpoint exists
          if (lastSuccessfulCheckpoint) {
            console.warn(`Critical failure in step ${step.id}. Attempting rollback to last successful checkpoint.`);
            this.plans.set(planId, JSON.parse(JSON.stringify(lastSuccessfulCheckpoint)));
            globalKnowledgeBase.addEntry({
              type: 'event',
              content: { planId, stepId: step.id, status: 'rollback_initiated', error: error.message },
              metadata: { timestamp: new Date().toISOString(), source: 'autonomous_planner', confidence: 0.1, tags: ['rollback', 'failure'], relationships: [] }
            });
            // Call rollback hook if provided
            if (options?.onRollback) options.onRollback(plan, step, errors);
            break; // Abort further execution after rollback
          } else {
            console.error(`Critical failure in step ${step.id}. No checkpoint available for rollback.`);
            globalKnowledgeBase.addEntry({
              type: 'event',
              content: { planId, stepId: step.id, status: 'failure_no_rollback', error: error.message },
              metadata: { timestamp: new Date().toISOString(), source: 'autonomous_planner', confidence: 0.1, tags: ['failure'], relationships: [] }
            });
            break; // Abort if no rollback possible
          }
        }
      }
      
      const endTime = Date.now();
      plan.metadata.actualDuration = endTime - startTime;
      plan.status = errors.length === 0 ? 'completed' : 'failed';
      
      // Persist final plan status to knowledge base
      globalKnowledgeBase.addEntry({
        type: 'event',
        content: { planId, status: plan.status, totalSteps: plan.steps.length, errors: errors.length },
        metadata: { timestamp: new Date().toISOString(), source: 'autonomous_planner', confidence: plan.status === 'completed' ? 0.9 : 0.5, tags: ['plan_completion', plan.status], relationships: [] }
      });

      return {
        success: errors.length === 0,
        results,
        errors
      };
      
    } finally {
      this.isExecuting = false;
    }
  }

  private async executeStep(step: PlanStep): Promise<any> {
    // This is a placeholder - in a real implementation, this would integrate
    // with the actual tool execution system
    return {
      stepId: step.id,
      tool: step.tool,
      action: step.action,
      simulated: true,
      timestamp: new Date().toISOString()
    };
  }

  getPlan(planId: string): ExecutionPlan | undefined {
    return this.plans.get(planId);
  }

  getAllPlans(): ExecutionPlan[] {
    return Array.from(this.plans.values());
  }

  deletePlan(planId: string): boolean {
    return this.plans.delete(planId);
  }

  getExecutionQueue(): string[] {
    return [...this.executionQueue];
  }

  queuePlan(planId: string): void {
    if (!this.executionQueue.includes(planId)) {
      this.executionQueue.push(planId);
    }
  }

  async executeQueue(): Promise<void> {
    while (this.executionQueue.length > 0 && !this.isExecuting) {
      const planId = this.executionQueue.shift()!;
      try {
        await this.executePlan(planId);
      } catch (error) {
        console.error(`Failed to execute plan ${planId}:`, error);
      }
    }
  }

  private getProjectDependencies(): any {
    try {
      const packageJson = fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8');
      const { dependencies, devDependencies } = JSON.parse(packageJson);
      return { dependencies, devDependencies };
    } catch (error) {
      return { error: 'Could not read package.json' };
    }
  }

  /**
   * Load historical learning data for predictive analytics
   */
  private loadLearningData(): void {
    try {
      const learningDataPath = path.join(process.cwd(), 'data', 'planning', 'learning_data.json');
      if (fs.existsSync(learningDataPath)) {
        const data = JSON.parse(fs.readFileSync(learningDataPath, 'utf8'));
        this.learningData = data.learningData || [];
        
        // Build performance history
        for (const entry of this.learningData) {
          const goalKey = this.normalizeGoal(entry.goal);
          if (!this.performanceHistory.has(goalKey)) {
            this.performanceHistory.set(goalKey, []);
          }
          this.performanceHistory.get(goalKey)!.push(
            entry.actualMetrics.success ? entry.actualMetrics.duration : -1
          );
        }
      }
    } catch (error) {
      console.warn('Failed to load learning data:', error);
    }
  }

  /**
   * Save learning data for future use
   */
  private saveLearningData(): void {
    try {
      const learningDataPath = path.join(process.cwd(), 'data', 'planning', 'learning_data.json');
      const dir = path.dirname(learningDataPath);
      
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      fs.writeFileSync(learningDataPath, JSON.stringify({
        learningData: this.learningData,
        lastUpdated: new Date().toISOString()
      }, null, 2));
    } catch (error) {
      console.warn('Failed to save learning data:', error);
    }
  }

  /**
   * Initialize predictive models based on historical data
   */
  private initializePredictiveModels(): void {
    // Simple linear regression models for different goal types
    const goalTypes = ['development', 'analysis', 'optimization', 'debugging', 'research'];
    
    for (const goalType of goalTypes) {
      const relevantData = this.learningData.filter(entry => 
        this.categorizeGoal(entry.goal) === goalType
      );
      
      if (relevantData.length >= 3) {
        const model = this.trainPredictiveModel(relevantData);
        this.predictiveModels.set(goalType, model);
      }
    }
  }

  /**
   * Train a simple predictive model for duration and success probability
   */
  private trainPredictiveModel(data: LearningData[]): any {
    const features = data.map(entry => ({
      complexity: entry.predictedMetrics.riskFactors.complexity,
      dependencies: entry.predictedMetrics.riskFactors.dependencies,
      novelty: entry.predictedMetrics.riskFactors.novelty,
      estimatedDuration: entry.predictedMetrics.estimatedDuration
    }));
    
    const targets = data.map(entry => ({
      actualDuration: entry.actualMetrics.duration,
      success: entry.actualMetrics.success ? 1 : 0
    }));
    
    // Simple linear regression coefficients
    const durationCoeffs = this.calculateLinearRegression(
      features.map(f => [f.complexity, f.dependencies, f.novelty, f.estimatedDuration]),
      targets.map(t => t.actualDuration)
    );
    
    const successCoeffs = this.calculateLinearRegression(
      features.map(f => [f.complexity, f.dependencies, f.novelty]),
      targets.map(t => t.success)
    );
    
    return {
      durationCoeffs,
      successCoeffs,
      trainingSize: data.length,
      lastTrained: new Date().toISOString()
    };
  }

  /**
   * Simple linear regression calculation
   */
  private calculateLinearRegression(X: number[][], y: number[]): number[] {
    const n = X.length;
    const m = X[0].length;
    
    // Add bias term
    const XWithBias = X.map(row => [1, ...row]);
    
    // Normal equation: (X^T * X)^-1 * X^T * y
    const XT = this.transpose(XWithBias);
    const XTX = this.matrixMultiply(XT, XWithBias);
    const XTXInv = this.matrixInverse(XTX);
    const XTy = this.matrixVectorMultiply(XT, y);
    
    return this.matrixVectorMultiply(XTXInv, XTy);
  }

  /**
   * Generate predictive metrics for a plan
   */
  async generatePredictiveMetrics(goal: string, steps: PlanStep[]): Promise<PredictiveMetrics> {
    const goalType = this.categorizeGoal(goal);
    const model = this.predictiveModels.get(goalType);
    
    // Calculate base metrics
    const complexity = this.calculateComplexity(steps);
    const dependencies = this.calculateDependencies(steps);
    const novelty = this.calculateNovelty(goal);
    
    let estimatedDuration = steps.reduce((sum, step) => sum + step.estimatedDuration, 0);
    let successProbability = 0.8; // Default
    
    // Use predictive model if available
    if (model) {
      const features = [complexity, dependencies, novelty, estimatedDuration];
      
      if (model.durationCoeffs) {
        const predictedDuration = this.applyLinearModel(model.durationCoeffs, features);
        estimatedDuration = Math.max(predictedDuration, estimatedDuration * 0.5);
      }
      
      if (model.successCoeffs) {
        const rawProbability = this.applyLinearModel(model.successCoeffs, [complexity, dependencies, novelty]);
        successProbability = Math.max(0.1, Math.min(0.99, rawProbability));
      }
    }
    
    // Calculate confidence interval
    const variance = this.calculatePredictionVariance(goalType, complexity, dependencies, novelty);
    const confidenceInterval = {
      lower: estimatedDuration * (1 - variance),
      upper: estimatedDuration * (1 + variance)
    };
    
    return {
      successProbability,
      estimatedDuration,
      resourceRequirements: {
        memory: this.estimateMemoryUsage(steps),
        cpu: this.estimateCpuUsage(steps),
        network: this.estimateNetworkUsage(steps)
      },
      riskFactors: {
        complexity,
        dependencies,
        novelty
      },
      confidenceInterval
    };
  }

  /**
   * Optimize a plan using predictive analytics and historical data
   */
  async optimizePlan(planId: string): Promise<OptimizationResult> {
    const plan = this.plans.get(planId);
    if (!plan) {
      throw new Error(`Plan ${planId} not found`);
    }
    
    // Check cache first
    const cacheKey = this.generateOptimizationCacheKey(plan);
    if (this.optimizationCache.has(cacheKey)) {
      return this.optimizationCache.get(cacheKey)!;
    }
    
    const originalMetrics = await this.generatePredictiveMetrics(plan.goal, plan.steps);
    
    // Apply various optimization strategies
    const optimizedSteps = [...plan.steps];
    const reasoning: string[] = [];
    
    // 1. Reorder steps for better parallelization
    if (this.context.preferences.parallelization) {
      this.optimizeStepOrder(optimizedSteps);
      reasoning.push('Reordered steps for better parallelization');
    }
    
    // 2. Merge similar steps
    const mergedSteps = this.mergeSimilarSteps(optimizedSteps);
    if (mergedSteps.length < optimizedSteps.length) {
      optimizedSteps.splice(0, optimizedSteps.length, ...mergedSteps);
      reasoning.push(`Merged ${optimizedSteps.length - mergedSteps.length} similar steps`);
    }
    
    // 3. Replace inefficient tools with better alternatives
    this.optimizeToolSelection(optimizedSteps);
    reasoning.push('Optimized tool selection based on historical performance');
    
    // 4. Adjust resource allocation
    this.optimizeResourceAllocation(optimizedSteps);
    reasoning.push('Optimized resource allocation');
    
    const optimizedPlan: ExecutionPlan = {
      ...plan,
      id: `${plan.id}_optimized`,
      steps: optimizedSteps,
      metadata: {
        ...plan.metadata,
        estimatedTotalDuration: optimizedSteps.reduce((sum, step) => sum + step.estimatedDuration, 0)
      }
    };
    
    const optimizedMetrics = await this.generatePredictiveMetrics(optimizedPlan.goal, optimizedPlan.steps);
    
    const result: OptimizationResult = {
      originalPlan: plan,
      optimizedPlan,
      improvements: {
        durationReduction: (originalMetrics.estimatedDuration - optimizedMetrics.estimatedDuration) / originalMetrics.estimatedDuration,
        riskReduction: this.calculateRiskReduction(originalMetrics, optimizedMetrics),
        resourceEfficiency: this.calculateResourceEfficiency(originalMetrics, optimizedMetrics)
      },
      reasoning
    };
    
    // Cache the result
    this.optimizationCache.set(cacheKey, result);
    
    return result;
  }

  /**
   * Record execution results for learning
   */
  async recordExecutionResults(
    planId: string,
    predictedMetrics: PredictiveMetrics,
    actualResults: {
      duration: number;
      success: boolean;
      resourceUsage: { memory: number; cpu: number; network: number };
      errors: string[];
    }
  ): Promise<void> {
    const plan = this.plans.get(planId);
    if (!plan) return;
    
    const learningEntry: LearningData = {
      planId,
      goal: plan.goal,
      predictedMetrics,
      actualMetrics: actualResults,
      timestamp: new Date().toISOString()
    };
    
    this.learningData.push(learningEntry);
    
    // Update performance history
    const goalKey = this.normalizeGoal(plan.goal);
    if (!this.performanceHistory.has(goalKey)) {
      this.performanceHistory.set(goalKey, []);
    }
    this.performanceHistory.get(goalKey)!.push(
      actualResults.success ? actualResults.duration : -1
    );
    
    // Retrain models if we have enough new data
    if (this.learningData.length % 10 === 0) {
      this.initializePredictiveModels();
    }
    
    // Save learning data
    this.saveLearningData();
    
    // Store in knowledge base
    await globalKnowledgeBase.addEntry({
      type: 'pattern',
      content: {
        planType: 'execution_result',
        goal: plan.goal,
        predicted: predictedMetrics,
        actual: actualResults,
        accuracy: this.calculatePredictionAccuracy(predictedMetrics, actualResults)
      },
      metadata: {
        timestamp: new Date().toISOString(),
        source: 'autonomous_planner_learning',
        confidence: 0.9,
        tags: ['learning', 'prediction', 'execution', this.categorizeGoal(plan.goal)],
        relationships: []
      }
    });
  }

  // Helper methods for optimization and prediction
  private normalizeGoal(goal: string): string {
    return (goal || '').toString().toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
  }

  private categorizeGoal(goal: string): string {
    const goalLower = (goal || '').toString().toLowerCase();
    if (goalLower.includes('develop') || goalLower.includes('implement') || goalLower.includes('create')) {
      return 'development';
    } else if (goalLower.includes('analyze') || goalLower.includes('research') || goalLower.includes('investigate')) {
      return 'analysis';
    } else if (goalLower.includes('optimize') || goalLower.includes('improve') || goalLower.includes('enhance')) {
      return 'optimization';
    } else if (goalLower.includes('debug') || goalLower.includes('fix') || goalLower.includes('resolve')) {
      return 'debugging';
    } else {
      return 'general';
    }
  }

  private calculateComplexity(steps: PlanStep[]): number {
    let complexity = 0;
    for (const step of steps) {
      complexity += step.dependencies.length * 0.2;
      complexity += step.estimatedDuration / 10000; // Normalize duration
      if (step.priority === 'critical') complexity += 0.5;
      else if (step.priority === 'high') complexity += 0.3;
    }
    return Math.min(1.0, complexity / steps.length);
  }

  private calculateDependencies(steps: PlanStep[]): number {
    const totalDeps = steps.reduce((sum, step) => sum + step.dependencies.length, 0);
    return Math.min(1.0, totalDeps / (steps.length * 2)); // Normalize
  }

  private calculateNovelty(goal: string): number {
    const goalKey = this.normalizeGoal(goal);
    const history = this.performanceHistory.get(goalKey);
    if (!history || history.length === 0) {
      return 1.0; // Completely novel
    }
    return Math.max(0.1, 1.0 - (history.length / 10)); // Decrease novelty with experience
  }

  private calculatePredictionVariance(goalType: string, complexity: number, dependencies: number, novelty: number): number {
    const baseVariance = 0.2;
    const complexityFactor = complexity * 0.3;
    const dependencyFactor = dependencies * 0.2;
    const noveltyFactor = novelty * 0.4;
    
    return Math.min(0.8, baseVariance + complexityFactor + dependencyFactor + noveltyFactor);
  }

  private estimateMemoryUsage(steps: PlanStep[]): number {
    return steps.length * 50 + steps.filter(s => s.tool.includes('cognitive')).length * 200;
  }

  private estimateCpuUsage(steps: PlanStep[]): number {
    return steps.length * 10 + steps.filter(s => s.tool.includes('execute')).length * 50;
  }

  private estimateNetworkUsage(steps: PlanStep[]): number {
    return steps.filter(s => s.tool.includes('web') || s.tool.includes('fetch')).length * 100;
  }

  private applyLinearModel(coefficients: number[], features: number[]): number {
    let result = coefficients[0]; // Bias term
    for (let i = 0; i < features.length; i++) {
      result += coefficients[i + 1] * features[i];
    }
    return result;
  }

  private generateOptimizationCacheKey(plan: ExecutionPlan): string {
    const stepSignature = plan.steps.map(s => `${s.tool}:${s.action.length}`).join('|');
    return `${this.normalizeGoal(plan.goal)}:${stepSignature}`;
  }

  private optimizeStepOrder(steps: PlanStep[]): void {
    // Sort by dependencies first, then by priority
    steps.sort((a, b) => {
      if (a.dependencies.length !== b.dependencies.length) {
        return a.dependencies.length - b.dependencies.length;
      }
      const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  private mergeSimilarSteps(steps: PlanStep[]): PlanStep[] {
    const merged: PlanStep[] = [];
    const processed = new Set<string>();
    
    for (const step of steps) {
      if (processed.has(step.id)) continue;
      
      const similar = steps.filter(s => 
        !processed.has(s.id) && 
        s.tool === step.tool && 
        this.calculateStepSimilarity(step, s) > 0.8
      );
      
      if (similar.length > 1) {
        const mergedStep: PlanStep = {
          ...step,
          id: `merged_${step.id}`,
          action: `Batch: ${similar.map(s => s.action).join('; ')}`,
          estimatedDuration: similar.reduce((sum, s) => sum + s.estimatedDuration, 0) * 0.8, // 20% efficiency gain
          dependencies: [...new Set(similar.flatMap(s => s.dependencies))]
        };
        merged.push(mergedStep);
        similar.forEach(s => processed.add(s.id));
      } else {
        merged.push(step);
        processed.add(step.id);
      }
    }
    
    return merged;
  }

  private calculateStepSimilarity(step1: PlanStep, step2: PlanStep): number {
    if (step1.tool !== step2.tool) return 0;
    
    const actionSimilarity = this.calculateStringSimilarity(step1.action, step2.action);
    const argsSimilarity = this.calculateObjectSimilarity(step1.arguments, step2.arguments);
    
    return (actionSimilarity + argsSimilarity) / 2;
  }

  private calculateStringSimilarity(str1: string, str2: string): number {
    const words1 = (str1 || '').toString().toLowerCase().split(/\s+/);
    const words2 = (str2 || '').toString().toLowerCase().split(/\s+/);
    const intersection = words1.filter(w => words2.includes(w));
    const union = [...new Set([...words1, ...words2])];
    return intersection.length / union.length;
  }

  private calculateObjectSimilarity(obj1: any, obj2: any): number {
    const keys1 = Object.keys(obj1 || {});
    const keys2 = Object.keys(obj2 || {});
    const commonKeys = keys1.filter(k => keys2.includes(k));
    const totalKeys = [...new Set([...keys1, ...keys2])];
    return commonKeys.length / totalKeys.length;
  }

  private optimizeToolSelection(steps: PlanStep[]): void {
    for (const step of steps) {
      const betterTool = this.findBetterTool(step.tool, step.action);
      if (betterTool && betterTool !== step.tool) {
        step.tool = betterTool;
        step.estimatedDuration *= 0.9; // Assume 10% improvement
      }
    }
  }

  private findBetterTool(currentTool: string, action: string): string | null {
    // Simple heuristics for tool optimization
    const actionLower = (action || '').toString().toLowerCase();
    
    if (currentTool === 'cognitive_thinking' && actionLower.includes('simple')) {
      return 'start_thinking'; // Use lighter tool for simple tasks
    }
    
    if (currentTool === 'execute_command' && actionLower.includes('read')) {
      return 'read_file'; // Use specialized tool for reading
    }
    
    return null;
  }

  private optimizeResourceAllocation(steps: PlanStep[]): void {
    // Adjust estimated durations based on resource constraints
    const resourceLimits = this.context.constraints.resourceLimits;
    if (!resourceLimits) return;
    
    for (const step of steps) {
      const memoryUsage = this.estimateMemoryUsage([step]);
      const cpuUsage = this.estimateCpuUsage([step]);
      
      if (resourceLimits.memory && memoryUsage > resourceLimits.memory * 0.8) {
        step.estimatedDuration *= 1.5; // Increase duration for memory-constrained tasks
      }
      
      if (resourceLimits.cpu && cpuUsage > resourceLimits.cpu * 0.8) {
        step.estimatedDuration *= 1.3; // Increase duration for CPU-constrained tasks
      }
    }
  }

  private calculateRiskReduction(original: PredictiveMetrics, optimized: PredictiveMetrics): number {
    const originalRisk = (original.riskFactors.complexity + original.riskFactors.dependencies + original.riskFactors.novelty) / 3;
    const optimizedRisk = (optimized.riskFactors.complexity + optimized.riskFactors.dependencies + optimized.riskFactors.novelty) / 3;
    return (originalRisk - optimizedRisk) / originalRisk;
  }

  private calculateResourceEfficiency(original: PredictiveMetrics, optimized: PredictiveMetrics): number {
    const originalResources = original.resourceRequirements.memory + original.resourceRequirements.cpu + original.resourceRequirements.network;
    const optimizedResources = optimized.resourceRequirements.memory + optimized.resourceRequirements.cpu + optimized.resourceRequirements.network;
    return (originalResources - optimizedResources) / originalResources;
  }

  private calculatePredictionAccuracy(predicted: PredictiveMetrics, actual: any): number {
    const durationAccuracy = 1 - Math.abs(predicted.estimatedDuration - actual.duration) / predicted.estimatedDuration;
    const successAccuracy = predicted.successProbability === (actual.success ? 1 : 0) ? 1 : 0;
    return (durationAccuracy + successAccuracy) / 2;
  }

  // Matrix operations for linear regression
  private transpose(matrix: number[][]): number[][] {
    return matrix[0].map((_, colIndex) => matrix.map(row => row[colIndex]));
  }

  private matrixMultiply(a: number[][], b: number[][]): number[][] {
    const result: number[][] = [];
    for (let i = 0; i < a.length; i++) {
      result[i] = [];
      for (let j = 0; j < b[0].length; j++) {
        let sum = 0;
        for (let k = 0; k < b.length; k++) {
          sum += a[i][k] * b[k][j];
        }
        result[i][j] = sum;
      }
    }
    return result;
  }

  private matrixVectorMultiply(matrix: number[][], vector: number[]): number[] {
    return matrix.map(row => row.reduce((sum, val, i) => sum + val * vector[i], 0));
  }

  private matrixInverse(matrix: number[][]): number[][] {
    // Simple 2x2 matrix inverse for demonstration
    // In practice, you'd use a more robust library like ml-matrix
    const n = matrix.length;
    if (n === 2) {
      const det = matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
      if (Math.abs(det) < 1e-10) {
        // Return identity matrix if singular
        return [[1, 0], [0, 1]];
      }
      return [
        [matrix[1][1] / det, -matrix[0][1] / det],
        [-matrix[1][0] / det, matrix[0][0] / det]
      ];
    }
    // For larger matrices, return identity (simplified)
    const identity: number[][] = [];
    for (let i = 0; i < n; i++) {
      identity[i] = new Array(n).fill(0);
      identity[i][i] = 1;
    }
    return identity;
  }

  /**
   * Get learning analytics and insights
   */
  getLearningAnalytics(): {
    totalExecutions: number;
    averageAccuracy: number;
    improvementTrend: number;
    topPerformingGoalTypes: string[];
    recommendations: string[];
  } {
    const totalExecutions = this.learningData.length;
    
    if (totalExecutions === 0) {
      return {
        totalExecutions: 0,
        averageAccuracy: 0,
        improvementTrend: 0,
        topPerformingGoalTypes: [],
        recommendations: ['Insufficient data for analysis']
      };
    }
    
    // Calculate average accuracy
    const accuracies = this.learningData.map(entry => 
      this.calculatePredictionAccuracy(entry.predictedMetrics, entry.actualMetrics)
    );
    const averageAccuracy = accuracies.reduce((sum, acc) => sum + acc, 0) / accuracies.length;
    
    // Calculate improvement trend (last 10 vs first 10)
    const recentAccuracies = accuracies.slice(-10);
    const earlyAccuracies = accuracies.slice(0, 10);
    const recentAvg = recentAccuracies.reduce((sum, acc) => sum + acc, 0) / recentAccuracies.length;
    const earlyAvg = earlyAccuracies.reduce((sum, acc) => sum + acc, 0) / earlyAccuracies.length;
    const improvementTrend = recentAvg - earlyAvg;
    
    // Find top performing goal types
    const goalTypePerformance = new Map<string, number[]>();
    for (const entry of this.learningData) {
      const goalType = this.categorizeGoal(entry.goal);
      if (!goalTypePerformance.has(goalType)) {
        goalTypePerformance.set(goalType, []);
      }
      goalTypePerformance.get(goalType)!.push(
        this.calculatePredictionAccuracy(entry.predictedMetrics, entry.actualMetrics)
      );
    }
    
    const topPerformingGoalTypes = Array.from(goalTypePerformance.entries())
      .map(([type, accs]) => ({ type, avg: accs.reduce((sum, acc) => sum + acc, 0) / accs.length }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 3)
      .map(item => item.type);
    
    // Generate recommendations
    const recommendations: string[] = [];
    if (averageAccuracy < 0.7) {
      recommendations.push('Consider collecting more training data to improve prediction accuracy');
    }
    if (improvementTrend < 0) {
      recommendations.push('Model performance is declining - consider retraining with recent data');
    }
    if (totalExecutions < 50) {
      recommendations.push('Increase execution volume to improve learning effectiveness');
    }
    
    return {
      totalExecutions,
      averageAccuracy,
      improvementTrend,
      topPerformingGoalTypes,
      recommendations
    };
  }
}

// Global instance
export const globalPlanner = new AutonomousPlanner({
  availableTools: ['start_thinking', 'read_file', 'write_to_file', 'execute_command', 'web_fetch'],
  constraints: {
    maxSteps: 20,
    maxDuration: 300000, // 5 minutes
  },
  preferences: {
    strategy: 'balanced',
    parallelization: true,
    riskTolerance: 'medium',
    adaptiveLearning: true,
    predictiveOptimization: true
  }
});

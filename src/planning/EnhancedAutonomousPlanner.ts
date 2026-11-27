import { EventEmitter } from 'events';
import { AutonomousPlanner, ExecutionPlan, PlanStep, PlanningContext, PredictiveMetrics, OptimizationResult, LearningData } from './AutonomousPlanner.js';
import { globalRealTimeMonitoring } from '../observability/RealTimeMonitoringSystem.js';
import { globalObservability } from '../observability/ObservabilitySystem.js';
import { Logger } from '../utils/Logger.js';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Enhanced Autonomous Planning System with Advanced Predictive Analytics
 * Integrates with real-time monitoring and self-optimization
 */

export interface AdvancedPlanningContext extends PlanningContext {
  objective?: string;
  systemHealth: {
    score: number;
    status: string;
    activeAlerts: number;
    predictiveAlerts: number;
  };
  resourceConstraints: {
    memory: number;
    cpu: number;
    network: number;
    storage: number;
  };
  historicalPerformance: {
    averageExecutionTime: number;
    successRate: number;
    errorPatterns: string[];
  };
  environmentFactors: {
    timeOfDay: string;
    systemLoad: number;
    concurrentTasks: number;
  };
  requirements?: string[];
  timestamp?: string;
}

export interface PlanOptimizationStrategy {
  id: string;
  name: string;
  description: string;
  applicableConditions: string[];
  optimizationFunction: (plan: ExecutionPlan, context: AdvancedPlanningContext) => ExecutionPlan;
  expectedImprovement: number;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface PredictiveInsight {
  id: string;
  type: 'performance' | 'resource' | 'failure' | 'optimization';
  confidence: number;
  timeHorizon: number; // milliseconds
  description: string;
  impact: 'low' | 'medium' | 'high' | 'critical';
  recommendations: string[];
  preventiveActions: PlanStep[];
  timestamp: string;
}

export interface AdaptiveLearning {
  planId: string;
  executionMetrics: {
    actualDuration: number;
    predictedDuration: number;
    successRate: number;
    resourceUtilization: Record<string, number>;
    errorCount: number;
    qualityScore: number;
  };
  environmentContext: AdvancedPlanningContext;
  optimizationApplied: string[];
  lessons: {
    whatWorked: string[];
    whatFailed: string[];
    improvements: string[];
  };
  timestamp: string;
}

export interface SelfOptimizationResult {
  planId: string;
  originalPlan: ExecutionPlan;
  optimizedPlan: ExecutionPlan;
  optimizationStrategies: string[];
  predictedImprovement: {
    executionTime: number;
    resourceEfficiency: number;
    successProbability: number;
    qualityScore: number;
  };
  confidence: number;
  timestamp: string;
}

export interface PlanningMetrics {
  totalPlansCreated: number;
  totalPlansExecuted: number;
  averageExecutionTime: number;
  successRate: number;
  optimizationRate: number;
  learningAccuracy: number;
  resourceEfficiency: number;
  qualityScore: number;
  adaptationSpeed: number;
  predictionAccuracy: number;
}

export class EnhancedAutonomousPlanner extends EventEmitter {
  private basePlanner: AutonomousPlanner;
  private logger: Logger;
  private optimizationStrategies: Map<string, PlanOptimizationStrategy> = new Map();
  private learningHistory: Map<string, AdaptiveLearning[]> = new Map();
  private predictiveInsights: Map<string, PredictiveInsight> = new Map();
  private planningMetrics: PlanningMetrics;
  private dataDir: string;
  private isLearningEnabled = true;
  private optimizationThreshold = 0.7;
  private predictionHorizon = 3600000; // 1 hour

  constructor(
    basePlanner?: AutonomousPlanner,
    logger: Logger = new Logger({}, 'EnhancedAutonomousPlanner'),
    dataDir: string = './data/planning'
  ) {
    super();
    this.basePlanner = basePlanner || new AutonomousPlanner({
      availableTools: [],
      constraints: {},
      preferences: {
        strategy: 'balanced',
        parallelization: true,
        riskTolerance: 'medium',
        adaptiveLearning: true,
        predictiveOptimization: true,
      },
    });
    this.logger = logger;
    this.dataDir = dataDir;
    
    this.planningMetrics = {
      totalPlansCreated: 0,
      totalPlansExecuted: 0,
      averageExecutionTime: 0,
      successRate: 0,
      optimizationRate: 0,
      learningAccuracy: 0,
      resourceEfficiency: 0,
      qualityScore: 0,
      adaptationSpeed: 0,
      predictionAccuracy: 0
    };

    this.initializeOptimizationStrategies();
    this.loadPersistedData();
    this.startPredictiveAnalytics();
  }

  /**
   * Create enhanced execution plan with predictive analytics and optimization
   */
  async createEnhancedPlan(
    goal: string,
    context: Partial<AdvancedPlanningContext> = {},
    requirements: string[] = []
  ): Promise<ExecutionPlan> {
    try {
      this.logger.info(`Creating enhanced plan for goal: ${goal}`);
      
      // Gather enhanced context
      const enhancedContext = await this.gatherEnhancedContext(context);
      
      // Generate predictive insights
      const insights = await this.generatePredictiveInsights(goal, enhancedContext);
      
      // Create base plan
      const basePlan = await this.basePlanner.createPlan(goal, enhancedContext);
      
      // Apply self-optimization
      const optimizedPlan = await this.applySelfOptimization(basePlan, enhancedContext, insights);
      
      // Update metrics
      this.planningMetrics.totalPlansCreated++;
      
      // Persist learning data
      this.persistPlanningData(optimizedPlan, enhancedContext, insights);
      
      this.emit('plan_created', {
        planId: optimizedPlan.id,
        goal,
        context: enhancedContext,
        insights,
        optimizations: optimizedPlan.metadata?.optimizations || []
      });
      
      return optimizedPlan;
    } catch (error) {
      this.logger.error('Error creating enhanced plan:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      throw error;
    }
  }
 
  /**
   * Create a plan
   */
  async createPlan(context: AdvancedPlanningContext): Promise<ExecutionPlan> {
    const goal = context.objective || 'Default goal';
    return this.createEnhancedPlan(goal, context);
  }

  /**
   * Execute plan with real-time monitoring and adaptive learning
   */
  async executeEnhancedPlan(
    plan: ExecutionPlan,
    context: Partial<AdvancedPlanningContext> = {}
  ): Promise<any> {
    const startTime = Date.now();
    const enhancedContext = await this.gatherEnhancedContext(context);
    
    try {
      this.logger.info(`Executing enhanced plan: ${plan.id}`);
      
      // Start real-time monitoring for this execution
      this.startExecutionMonitoring(plan.id);
      
      // Execute with adaptive adjustments
      const result = await this.executeWithAdaptation(plan, enhancedContext);
      
      // Capture execution metrics
      const executionTime = Date.now() - startTime;
      const executionMetrics = await this.captureExecutionMetrics(plan, executionTime, result);
      
      // Learn from execution
      await this.learnFromExecution(plan, enhancedContext, executionMetrics, result);
      
      // Update planning metrics
      this.updatePlanningMetrics(executionMetrics);
      
      this.emit('plan_executed', {
        planId: plan.id,
        executionTime,
        success: result.success,
        metrics: executionMetrics
      });
      
      return result;
    } catch (error) {
      this.logger.error(`Error executing plan ${plan.id}:`, { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      
      // Learn from failure
      const executionTime = Date.now() - startTime;
      await this.learnFromFailure(plan, enhancedContext, error, executionTime);
      
      throw error;
    } finally {
      this.stopExecutionMonitoring(plan.id);
    }
  }

  /**
   * Gather enhanced planning context
   */
  private async gatherEnhancedContext(
    baseContext: Partial<AdvancedPlanningContext>
  ): Promise<AdvancedPlanningContext> {
    const dashboard = globalRealTimeMonitoring.getDashboard();
    const systemHealth = globalObservability.getSystemHealth();
    
    return {
      availableTools: baseContext.availableTools || ['start_thinking', 'read_file', 'write_to_file', 'execute_command'],
      constraints: baseContext.constraints || {
        maxSteps: 20,
        maxDuration: 300000,
        allowedTools: [],
        deniedTools: [],
        resourceLimits: {
          memory: 1024,
          cpu: 80,
          network: 100
        }
      },
      preferences: baseContext.preferences || {
        strategy: 'balanced',
        parallelization: true,
        riskTolerance: 'medium',
        adaptiveLearning: true,
        predictiveOptimization: true
      },
      timestamp: new Date().toISOString(),
      systemHealth: {
        score: globalRealTimeMonitoring.getHealthScore(),
        status: systemHealth.status,
        activeAlerts: globalRealTimeMonitoring.getActiveAlerts().length,
        predictiveAlerts: globalRealTimeMonitoring.getPredictiveAlerts().length
      },
      resourceConstraints: {
        memory: process.memoryUsage().heapUsed / 1024 / 1024, // MB
        cpu: 0, // Would be gathered from system metrics
        network: 0,
        storage: 0
      },
      historicalPerformance: await this.getHistoricalPerformance(),
      environmentFactors: {
        timeOfDay: new Date().toISOString(),
        systemLoad: dashboard?.performance.resourceUtilization.cpu || 0,
        concurrentTasks: this.planningMetrics.totalPlansExecuted
      },
      requirements: baseContext.requirements || []
    };
  }

  /**
   * Generate predictive insights for planning
   */
  private async generatePredictiveInsights(
    goal: string,
    context: AdvancedPlanningContext
  ): Promise<PredictiveInsight[]> {
    const insights: PredictiveInsight[] = [];
    
    try {
      // Performance prediction
      const performanceInsight = await this.predictPerformance(goal, context);
      if (performanceInsight) insights.push(performanceInsight);
      
      // Resource prediction
      const resourceInsight = await this.predictResourceUsage(goal, context);
      if (resourceInsight) insights.push(resourceInsight);
      
      // Failure prediction
      const failureInsight = await this.predictPotentialFailures(goal, context);
      if (failureInsight) insights.push(failureInsight);
      
      // Optimization opportunities
      const optimizationInsight = await this.predictOptimizationOpportunities(goal, context);
      if (optimizationInsight) insights.push(optimizationInsight);
      
      // Store insights
      for (const insight of insights) {
        this.predictiveInsights.set(insight.id, insight);
      }
      
      return insights;
    } catch (error) {
      this.logger.error('Error generating predictive insights:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return [];
    }
  }

  /**
   * Predict performance based on historical data
   */
  private async predictPerformance(
    goal: string,
    context: AdvancedPlanningContext
  ): Promise<PredictiveInsight | null> {
    try {
      const historicalData = await this.getHistoricalDataForGoal(goal);
      if (historicalData.length < 3) {
        return null;
      }

      const avgExecutionTime = historicalData.reduce((sum, data) => sum + data.executionMetrics.actualDuration, 0) / historicalData.length;
      const successRate = historicalData.filter((data) => data.executionMetrics.successRate > 0.8).length / historicalData.length;

      return {
        id: `perf_${Date.now()}`,
        type: 'performance',
        confidence: 0.8,
        timeHorizon: avgExecutionTime,
        description: `Predicted execution time: ${avgExecutionTime.toFixed(2)}ms, Success rate: ${(successRate * 100).toFixed(2)}%`,
        impact: 'medium',
        recommendations: ['Monitor performance closely'],
        preventiveActions: [],
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error('Error predicting performance:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return null;
    }
  }

  /**
   * Predict resource usage
   */
  private async predictResourceUsage(
    goal: string,
    context: AdvancedPlanningContext
  ): Promise<PredictiveInsight | null> {
    try {
      const historicalData = await this.getHistoricalDataForGoal(goal);
      if (historicalData.length < 3) {
        return null;
      }

      const avgMemoryUsage = historicalData.reduce((sum, data) => sum + (data.executionMetrics.resourceUtilization.memory || 0), 0) / historicalData.length;

      return {
        id: `resource_${Date.now()}`,
        type: 'resource',
        confidence: 0.7,
        timeHorizon: 3600000,
        description: `Predicted memory usage: ${avgMemoryUsage.toFixed(2)}MB`,
        impact: 'medium',
        recommendations: ['Monitor memory usage during execution'],
        preventiveActions: [],
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error('Error predicting resource usage:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return null;
    }
  }

  /**
   * Predict potential failures
   */
  private async predictPotentialFailures(
    goal: string,
    context: AdvancedPlanningContext
  ): Promise<PredictiveInsight | null> {
    try {
      const historicalData = await this.getHistoricalDataForGoal(goal);
      if (historicalData.length < 3) {
        return null;
      }

      const failureRate = 1 - historicalData.reduce((sum, data) => sum + data.executionMetrics.successRate, 0) / historicalData.length;

      if (failureRate < 0.1) {
        return null;
      }

      return {
        id: `failure_${Date.now()}`,
        type: 'failure',
        confidence: failureRate * 0.8,
        timeHorizon: 3600000,
        description: `Predicted failure rate: ${(failureRate * 100).toFixed(2)}%`,
        impact: 'high',
        recommendations: ['Implement robust error handling and retry mechanisms'],
        preventiveActions: [],
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error('Error predicting failures:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return null;
    }
  }

  /**
   * Predict optimization opportunities
   */
  private async predictOptimizationOpportunities(
    goal: string,
    context: AdvancedPlanningContext
  ): Promise<PredictiveInsight | null> {
    try {
      const historicalData = await this.getHistoricalDataForGoal(goal);
      
      if (historicalData.length < 2) {
        return null;
      }
      
      const avgQuality = historicalData.reduce((sum, data) => 
        sum + data.executionMetrics.qualityScore, 0) / historicalData.length;
      
      const avgEfficiency = historicalData.reduce((sum, data) => 
        sum + (data.executionMetrics.resourceUtilization.memory || 0), 0) / historicalData.length;
      
      let confidence = 0.6;
      let impact: 'low' | 'medium' | 'high' | 'critical' = 'medium';
      
      if (avgQuality < 0.8 || avgEfficiency > 400) {
        confidence = 0.8;
        impact = 'high';
      }
      
      return {
        id: `optimization_${Date.now()}`,
        type: 'optimization',
        confidence,
        timeHorizon: this.predictionHorizon,
        description: `Average quality: ${Math.round(avgQuality * 100)}%, Average efficiency: ${Math.round(avgEfficiency)}MB`,
        impact,
        recommendations: [
          avgQuality < 0.8 ? 'Apply quality optimization strategies' : 'Quality within acceptable range',
          avgEfficiency > 300 ? 'Apply resource optimization strategies' : 'Resource efficiency acceptable'
        ],
        preventiveActions: [],
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      this.logger.error('Error predicting optimization opportunities:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return null;
    }
  }

  /**
   * Apply self-optimization to plan
   */
  private async applySelfOptimization(
    plan: ExecutionPlan,
    context: AdvancedPlanningContext,
    insights: PredictiveInsight[]
  ): Promise<ExecutionPlan> {
    let optimizedPlan = { ...plan };
    const appliedOptimizations: string[] = [];

    for (const insight of insights) {
      if (insight.type === 'optimization') {
        // This is a placeholder. In a real implementation, this would
        // select and apply a specific optimization strategy.
        this.logger.info(`Applying optimization based on insight: ${insight.description}`);
        appliedOptimizations.push(insight.id);
      }
    }

    if (appliedOptimizations.length > 0) {
      optimizedPlan.metadata.optimizations = appliedOptimizations;
      this.emit('plan_optimized', { planId: plan.id, optimizations: appliedOptimizations });
    }

    return optimizedPlan;
  }

  /**
   * Determine if optimization strategy should be applied
   */
  private shouldApplyOptimization(
    strategy: PlanOptimizationStrategy,
    context: AdvancedPlanningContext,
    insights: PredictiveInsight[]
  ): boolean {
    try {
      // Check applicable conditions
      for (const condition of strategy.applicableConditions) {
        if (!this.evaluateOptimizationCondition(condition, context, insights)) {
          return false;
        }
      }
      
      // Check risk tolerance
      if (strategy.riskLevel === 'high' && context.systemHealth.score < 80) {
        return false;
      }
      
      // Check expected improvement threshold
      return strategy.expectedImprovement >= this.optimizationThreshold;
    } catch (error) {
      this.logger.error('Error evaluating optimization strategy:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return false;
    }
  }

  /**
   * Evaluate optimization condition
   */
  private evaluateOptimizationCondition(
    condition: string,
    context: AdvancedPlanningContext,
    insights: PredictiveInsight[]
  ): boolean {
    try {
      // Simple condition evaluation - in production, use a proper expression parser
      const evaluationContext = {
        healthScore: context.systemHealth.score,
        activeAlerts: context.systemHealth.activeAlerts,
        memoryUsage: context.resourceConstraints.memory,
        systemLoad: context.environmentFactors.systemLoad,
        hasPerformanceInsight: insights.some(i => i.type === 'performance'),
        hasResourceInsight: insights.some(i => i.type === 'resource'),
        hasFailureInsight: insights.some(i => i.type === 'failure'),
        hasOptimizationInsight: insights.some(i => i.type === 'optimization')
      };
      
      // Replace variables in condition
      let evaluableCondition = condition;
      for (const [key, value] of Object.entries(evaluationContext)) {
        evaluableCondition = evaluableCondition.replace(
          new RegExp(`\\b${key}\\b`, 'g'),
          String(value)
        );
      }
      
      return eval(evaluableCondition);
    } catch (error) {
      this.logger.error(`Error evaluating condition "${condition}":`, { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return false;
    }
  }

  /**
   * Execute plan with adaptive adjustments
   */
  private async executeWithAdaptation(
    plan: ExecutionPlan,
    context: AdvancedPlanningContext
  ): Promise<any> {
    const adaptivePlan = { ...plan };
    const results: any[] = [];
    
    for (let i = 0; i < adaptivePlan.steps.length; i++) {
      const step = adaptivePlan.steps[i];
      
      try {
        // Check system health before each step
        const currentHealth = globalRealTimeMonitoring.getHealthScore();
        if (currentHealth < 50) {
          this.logger.warn(`System health critical (${currentHealth}%), pausing execution`);
          await this.waitForHealthImprovement();
        }
        
        // Execute step
        const stepResult = await this.executeStep(step, context);
        results.push(stepResult);
        
        // Adaptive adjustment based on step result
        if (!stepResult.success && i < adaptivePlan.steps.length - 1) {
          const adjustment = await this.generateAdaptiveAdjustment(step, stepResult, context);
          if (adjustment) {
            adaptivePlan.steps.splice(i + 1, 0, adjustment);
            this.logger.info(`Added adaptive adjustment step: ${adjustment.name}`);
          }
        }
      } catch (error) {
        this.logger.error(`Error executing step ${step.name}:`, { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
        results.push({ success: false, error: error instanceof Error ? error.message : String(error) });
      }
    }
    
    return {
      success: results.every(r => r.success),
      results,
      adaptations: adaptivePlan.steps.length - plan.steps.length
    };
  }

  /**
   * Execute individual step
   */
  private async executeStep(step: PlanStep, context: AdvancedPlanningContext): Promise<any> {
    const startTime = Date.now();
    
    try {
      // Simulate step execution - in production, this would call actual implementation
      await new Promise(resolve => setTimeout(resolve, step.estimatedDuration || 1000));
      
      const duration = Date.now() - startTime;
      
      return {
        success: true,
        duration,
        stepId: step.id,
        stepName: step.name
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
        duration: Date.now() - startTime,
        stepId: step.id,
        stepName: step.name
      };
    }
  }

  /**
   * Generate adaptive adjustment for failed step
   */
  private async generateAdaptiveAdjustment(
    failedStep: PlanStep,
    stepResult: any,
    context: AdvancedPlanningContext
  ): Promise<PlanStep | null> {
    try {
      // Generate recovery step based on failure type
      const adjustmentStep: PlanStep = {
        id: `adaptive_${failedStep.id}_${Date.now()}`,
        name: `Recovery for ${failedStep.name}`,
        description: `Adaptive recovery step for failed step: ${failedStep.name}`,
        type: 'recovery',
        estimatedDuration: failedStep.estimatedDuration || 1000,
        dependencies: [],
        resources: [],
        successCriteria: [`Recover from ${failedStep.name} failure`],
        rollbackPlan: 'Continue with next step if recovery fails',
        action: 'execute_command',
        tool: 'recovery_tool',
        arguments: { failedStep: failedStep.id },
        priority: 'critical',
        status: 'pending'
      };
      
      return adjustmentStep;
    } catch (error) {
      this.logger.error('Error generating adaptive adjustment:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return null;
    }
  }

  /**
   * Wait for system health improvement
   */
  private async waitForHealthImprovement(): Promise<void> {
    return new Promise((resolve) => {
      const checkHealth = () => {
        const currentHealth = globalRealTimeMonitoring.getHealthScore();
        if (currentHealth >= 60) {
          resolve();
        } else {
          setTimeout(checkHealth, 5000); // Check every 5 seconds
        }
      };
      checkHealth();
    });
  }

  /**
   * Start execution monitoring
   */
  private startExecutionMonitoring(planId: string): void {
    // Add monitoring rule for this execution
    globalRealTimeMonitoring.addRule({
      id: `execution_${planId}`,
      name: `Plan Execution Monitor - ${planId}`,
      triggerConditions: ['healthScore < 50'],
      actions: [],
      maxAttempts: 3,
      cooldownPeriod: 60000,
      successRate: 0,
      description: `Monitor health during plan ${planId} execution`,
      enabled: true
    });
  }

  /**
   * Stop execution monitoring
   */
  private stopExecutionMonitoring(planId: string): void {
    globalRealTimeMonitoring.removeRule(`execution_${planId}`);
  }

  /**
   * Capture execution metrics
   */
  private async captureExecutionMetrics(
    plan: ExecutionPlan,
    executionTime: number,
    result: any
  ): Promise<any> {
    return {
      actualDuration: executionTime,
      predictedDuration: plan.estimatedDuration || 0,
      successRate: result.success ? 1 : 0,
      resourceUtilization: {
        memory: process.memoryUsage().heapUsed / 1024 / 1024
      },
      errorCount: result.success ? 0 : 1,
      qualityScore: result.success ? 0.9 : 0.3,
      adaptations: result.adaptations || 0
    };
  }

  /**
   * Learn from successful execution
   */
  private async learnFromExecution(
    plan: ExecutionPlan,
    context: AdvancedPlanningContext,
    metrics: any,
    result: any
  ): Promise<void> {
    try {
      const learning: AdaptiveLearning = {
        planId: plan.id,
        executionMetrics: metrics,
        environmentContext: context,
        optimizationApplied: plan.metadata?.optimizations || [],
        lessons: {
          whatWorked: result.success ? ['Plan executed successfully'] : [],
          whatFailed: result.success ? [] : ['Plan execution failed'],
          improvements: this.generateImprovementSuggestions(metrics, context)
        },
        timestamp: new Date().toISOString()
      };
      
      if (!this.learningHistory.has(plan.goal || 'unknown')) {
        this.learningHistory.set(plan.goal || 'unknown', []);
      }
      
      this.learningHistory.get(plan.goal || 'unknown')!.push(learning);
      
      // Update learning accuracy
      this.updateLearningAccuracy(plan, metrics);
      
      this.emit('learning_captured', learning);
    } catch (error) {
      this.logger.error('Error learning from execution:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Learn from execution failure
   */
  private async learnFromFailure(
    plan: ExecutionPlan,
    context: AdvancedPlanningContext,
    error: any,
    executionTime: number
  ): Promise<void> {
    try {
      const learning: AdaptiveLearning = {
        planId: plan.id,
        executionMetrics: {
          actualDuration: executionTime,
          predictedDuration: plan.estimatedDuration || 0,
          successRate: 0,
          resourceUtilization: {
            memory: process.memoryUsage().heapUsed / 1024 / 1024
          },
          errorCount: 1,
          qualityScore: 0
        },
        environmentContext: context,
        optimizationApplied: plan.metadata?.optimizations || [],
        lessons: {
          whatWorked: [],
          whatFailed: [`Plan execution failed: ${error.message}`],
          improvements: [
            'Add more robust error handling',
            'Implement better validation',
            'Consider alternative approaches'
          ]
        },
        timestamp: new Date().toISOString()
      };
      
      if (!this.learningHistory.has(plan.goal || 'unknown')) {
        this.learningHistory.set(plan.goal || 'unknown', []);
      }
      
      this.learningHistory.get(plan.goal || 'unknown')!.push(learning);
      
      this.emit('failure_learned', learning);
    } catch (learningError) {
      this.logger.error('Error learning from failure:', { message: learningError instanceof Error ? learningError.message : String(learningError), stack: learningError instanceof Error ? learningError.stack : undefined });
    }
  }

  /**
   * Generate improvement suggestions
   */
  private generateImprovementSuggestions(
    metrics: any,
    context: AdvancedPlanningContext
  ): string[] {
    const suggestions: string[] = [];
    
    if (metrics.actualDuration > metrics.predictedDuration * 1.5) {
      suggestions.push('Improve duration estimation accuracy');
    }
    
    if (metrics.resourceUtilization.memory > 400) {
      suggestions.push('Optimize memory usage');
    }
    
    if (context.systemHealth.score < 80) {
      suggestions.push('Consider system health in planning');
    }
    
    if (metrics.qualityScore < 0.8) {
      suggestions.push('Implement quality improvement measures');
    }
    
    return suggestions;
  }

  /**
   * Update learning accuracy metrics
   */
  private updateLearningAccuracy(plan: ExecutionPlan, metrics: any): void {
    const predicted = plan.estimatedDuration || 0;
    const actual = metrics.actualDuration;
    
    const accuracy = predicted > 0 ? Math.max(0, 1 - Math.abs(predicted - actual) / predicted) : 0;
    
    this.planningMetrics.learningAccuracy = 
      (this.planningMetrics.learningAccuracy * this.planningMetrics.totalPlansExecuted + accuracy) / 
      (this.planningMetrics.totalPlansExecuted + 1);
  }

  /**
   * Update planning metrics
   */
  private updatePlanningMetrics(executionMetrics: any): void {
    this.planningMetrics.totalPlansExecuted++;
    
    // Update average execution time
    this.planningMetrics.averageExecutionTime = 
      (this.planningMetrics.averageExecutionTime * (this.planningMetrics.totalPlansExecuted - 1) + 
       executionMetrics.actualDuration) / this.planningMetrics.totalPlansExecuted;
    
    // Update success rate
    this.planningMetrics.successRate = 
      (this.planningMetrics.successRate * (this.planningMetrics.totalPlansExecuted - 1) + 
       executionMetrics.successRate) / this.planningMetrics.totalPlansExecuted;
    
    // Update quality score
    this.planningMetrics.qualityScore = 
      (this.planningMetrics.qualityScore * (this.planningMetrics.totalPlansExecuted - 1) + 
       executionMetrics.qualityScore) / this.planningMetrics.totalPlansExecuted;
    
    // Update resource efficiency
    const efficiency = 1 / (1 + executionMetrics.resourceUtilization.memory / 100);
    this.planningMetrics.resourceEfficiency = 
      (this.planningMetrics.resourceEfficiency * (this.planningMetrics.totalPlansExecuted - 1) + 
       efficiency) / this.planningMetrics.totalPlansExecuted;
  }

  /**
   * Get historical performance data
   */
  private async getHistoricalPerformance(): Promise<any> {
    const allLearning = Array.from(this.learningHistory.values()).flat();
    
    if (allLearning.length === 0) {
      return {
        averageExecutionTime: 0,
        successRate: 0,
        errorPatterns: []
      };
    }
    
    const avgExecutionTime = allLearning.reduce((sum, learning) => 
      sum + learning.executionMetrics.actualDuration, 0) / allLearning.length;
    
    const successRate = allLearning.reduce((sum, learning) => 
      sum + learning.executionMetrics.successRate, 0) / allLearning.length;
    
    const errorPatterns = allLearning
      .filter(learning => learning.lessons.whatFailed.length > 0)
      .map(learning => learning.lessons.whatFailed)
      .flat()
      .filter((error, index, array) => array.indexOf(error) === index)
      .slice(0, 5); // Top 5 error patterns
    
    return {
      avgExecutionTime,
      successRate,
      errorPatterns
    };
  }

  /**
   * Get historical data for specific goal
   */
  private async getHistoricalDataForGoal(goal: string): Promise<AdaptiveLearning[]> {
    return this.learningHistory.get(goal) || [];
  }

  /**
   * Start predictive analytics
   */
  private startPredictiveAnalytics(): void {
    // Run predictive analysis every 5 minutes
    setInterval(() => {
      this.runPredictiveAnalysis();
    }, 300000);
  }

  /**
   * Run predictive analysis
   */
  private async runPredictiveAnalysis(): Promise<void> {
    try {
      // Analyze trends in planning metrics
      const trends = this.analyzePlanningTrends();
      
      // Generate predictions
      const predictions = this.generatePredictions(trends);
      
      // Update optimization strategies based on predictions
      this.updateOptimizationStrategies(predictions);
      
      this.emit('predictive_analysis_complete', { trends, predictions });
    } catch (error) {
      this.logger.error('Error in predictive analysis:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Analyze planning trends
   */
  private analyzePlanningTrends(): any {
    return {
      successRateTrend: this.planningMetrics.successRate,
      executionTimeTrend: this.planningMetrics.averageExecutionTime,
      qualityTrend: this.planningMetrics.qualityScore,
      optimizationEffectiveness: this.planningMetrics.optimizationRate
    };
  }

  /**
   * Generate predictions based on trends
   */
  private generatePredictions(trends: any): any {
    return {
      expectedSuccessRate: Math.max(0.5, trends.successRateTrend),
      expectedExecutionTime: trends.executionTimeTrend * 1.1, // 10% buffer
      expectedQuality: Math.max(0.7, trends.qualityTrend),
      recommendedOptimizations: trends.optimizationEffectiveness < 0.5 ? 
        ['Review optimization strategies'] : ['Continue current approach']
    };
  }

  /**
   * Update optimization strategies based on predictions
   */
  private updateOptimizationStrategies(predictions: any): void {
    // Adjust optimization threshold based on predictions
    if (predictions.expectedSuccessRate < 0.7) {
      this.optimizationThreshold = Math.max(0.5, this.optimizationThreshold - 0.1);
    } else if (predictions.expectedSuccessRate > 0.9) {
      this.optimizationThreshold = Math.min(0.9, this.optimizationThreshold + 0.1);
    }
  }

  /**
   * Initialize optimization strategies
   */
  private initializeOptimizationStrategies(): void {
    const strategies: PlanOptimizationStrategy[] = [
      {
        id: 'parallel_execution',
        name: 'Parallel Execution Optimization',
        description: 'Optimize plan by executing independent steps in parallel',
        applicableConditions: ['healthScore > 70', 'memoryUsage < 400'],
        optimizationFunction: this.optimizeParallelExecution.bind(this),
        expectedImprovement: 0.8,
        riskLevel: 'medium'
      },
      {
        id: 'resource_optimization',
        name: 'Resource Usage Optimization',
        description: 'Optimize resource allocation and usage',
        applicableConditions: ['memoryUsage > 300', 'hasResourceInsight'],
        optimizationFunction: this.optimizeResourceUsage.bind(this),
        expectedImprovement: 0.7,
        riskLevel: 'low'
      },
      {
        id: 'error_prevention',
        name: 'Error Prevention Optimization',
        description: 'Add preventive measures based on failure predictions',
        applicableConditions: ['hasFailureInsight', 'healthScore < 80'],
        optimizationFunction: this.optimizeErrorPrevention.bind(this),
        expectedImprovement: 0.9,
        riskLevel: 'low'
      },
      {
        id: 'quality_enhancement',
        name: 'Quality Enhancement Optimization',
        description: 'Enhance plan quality based on historical data',
        applicableConditions: ['hasOptimizationInsight'],
        optimizationFunction: this.optimizeQuality.bind(this),
        expectedImprovement: 0.75,
        riskLevel: 'low'
      }
    ];

    for (const strategy of strategies) {
      this.optimizationStrategies.set(strategy.id, strategy);
    }
  }

  /**
   * Optimize for parallel execution
   */
  private optimizeParallelExecution(
    plan: ExecutionPlan,
    context: AdvancedPlanningContext
  ): ExecutionPlan {
    const optimizedPlan = { ...plan };
    
    // Group independent steps for parallel execution
    const parallelGroups: PlanStep[][] = [];
    const processed = new Set<string>();
    
    for (const step of plan.steps) {
      if (processed.has(step.id)) continue;
      
      const parallelSteps = [step];
      processed.add(step.id);
      
      // Find steps that can run in parallel
      for (const otherStep of plan.steps) {
        if (processed.has(otherStep.id)) continue;
        
        const hasConflict = step.dependencies.some(dep => 
          otherStep.dependencies.includes(dep) || otherStep.id === dep
        );
        
        if (!hasConflict) {
          parallelSteps.push(otherStep);
          processed.add(otherStep.id);
        }
      }
      
      parallelGroups.push(parallelSteps);
    }
    
    // Update plan with parallel execution metadata
    optimizedPlan.metadata = {
      ...optimizedPlan.metadata,
      parallelGroups: parallelGroups.length
    };
    
    return optimizedPlan;
  }

  /**
   * Optimize resource usage
   */
  private optimizeResourceUsage(
    plan: ExecutionPlan,
    context: AdvancedPlanningContext
  ): ExecutionPlan {
    const optimizedPlan = { ...plan };
    
    // Add resource cleanup steps
    const cleanupStep: PlanStep = {
      id: `cleanup_${Date.now()}`,
      name: 'Resource Cleanup',
      description: 'Clean up resources to optimize memory usage',
      type: 'optimization',
      estimatedDuration: 2000,
      dependencies: [],
      resources: [],
      successCriteria: ['Memory usage reduced'],
      rollbackPlan: 'Continue without cleanup if fails',
      action: 'execute_command',
      tool: 'cleanup_tool',
      arguments: {},
      priority: 'low',
      status: 'pending'
    };
    
    // Insert cleanup step at strategic points
    const midPoint = Math.floor(plan.steps.length / 2);
    optimizedPlan.steps.splice(midPoint, 0, cleanupStep);
    
    return optimizedPlan;
  }

  /**
   * Optimize error prevention
   */
  private optimizeErrorPrevention(
    plan: ExecutionPlan,
    context: AdvancedPlanningContext
  ): ExecutionPlan {
    const optimizedPlan = { ...plan };
    
    // Add validation steps before critical operations
    const validationStep: PlanStep = {
      id: `validation_${Date.now()}`,
      name: 'System Validation',
      description: 'Validate system state before critical operations',
      type: 'validation',
      estimatedDuration: 3000,
      dependencies: [],
      resources: [],
      successCriteria: ['System health validated', 'Resources available'],
      rollbackPlan: 'Abort execution if validation fails',
      action: 'execute_command',
      tool: 'validation_tool',
      arguments: {},
      priority: 'high',
      status: 'pending'
    };
    
    // Insert validation at the beginning
    optimizedPlan.steps.unshift(validationStep);
    
    return optimizedPlan;
  }

  /**
   * Optimize quality
   */
  private optimizeQuality(
    plan: ExecutionPlan,
    context: AdvancedPlanningContext
  ): ExecutionPlan {
    const optimizedPlan = { ...plan };
    
    // Add quality assurance steps
    const qaStep: PlanStep = {
      id: `qa_${Date.now()}`,
      name: 'Quality Assurance',
      description: 'Verify quality standards are met',
      type: 'validation',
      estimatedDuration: 5000,
      dependencies: [],
      resources: [],
      successCriteria: ['Quality standards met', 'All tests passed'],
      rollbackPlan: 'Report quality issues and continue',
      action: 'execute_command',
      tool: 'qa_tool',
      arguments: {},
      priority: 'medium',
      status: 'pending'
    };
    
    // Add QA step at the end
    optimizedPlan.steps.push(qaStep);
    
    return optimizedPlan;
  }

  /**
   * Persist planning data
   */
  private persistPlanningData(
    plan: ExecutionPlan,
    context: AdvancedPlanningContext,
    insights: PredictiveInsight[]
  ): void {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }

      const planData = {
        plan,
        context,
        insights,
        timestamp: new Date().toISOString()
      };

      fs.writeFileSync(
        path.join(this.dataDir, `plan_${plan.id}.json`),
        JSON.stringify(planData, null, 2)
      );
    } catch (error) {
      this.logger.error('Error persisting planning data:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Load persisted data
   */
  private loadPersistedData(): void {
    try {
      const metricsFile = path.join(this.dataDir, 'planning_metrics.json');
      if (fs.existsSync(metricsFile)) {
        const data = JSON.parse(fs.readFileSync(metricsFile, 'utf8'));
        this.planningMetrics = { ...this.planningMetrics, ...data.metrics };
      }

      const learningFile = path.join(this.dataDir, 'learning_history.json');
      if (fs.existsSync(learningFile)) {
        const data = JSON.parse(fs.readFileSync(learningFile, 'utf8'));
        this.learningHistory = new Map(data.history || []);
      }
    } catch (error) {
      this.logger.warn('Failed to load persisted planning data:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  // Public API methods

  /**
   * Get planning metrics
   */
  getPlanningMetrics(): PlanningMetrics {
    return { ...this.planningMetrics };
  }

  /**
   * Get predictive insights
   */
  getPredictiveInsights(): PredictiveInsight[] {
    return Array.from(this.predictiveInsights.values());
  }

  /**
   * Get learning history
   */
  getLearningHistory(goal?: string): AdaptiveLearning[] {
    if (goal) {
      return this.learningHistory.get(goal) || [];
    }
    return Array.from(this.learningHistory.values()).flat();
  }

  /**
   * Get optimization strategies
   */
  getOptimizationStrategies(): PlanOptimizationStrategy[] {
    return Array.from(this.optimizationStrategies.values());
  }

  /**
   * Add custom optimization strategy
   */
  addOptimizationStrategy(strategy: PlanOptimizationStrategy): void {
    this.optimizationStrategies.set(strategy.id, strategy);
    this.emit('optimization_strategy_added', strategy);
  }

  /**
   * Enable/disable learning
   */
  setLearningEnabled(enabled: boolean): void {
    this.isLearningEnabled = enabled;
    this.emit('learning_toggled', enabled);
  }

  /**
   * Set optimization threshold
   */
  setOptimizationThreshold(threshold: number): void {
    this.optimizationThreshold = Math.max(0, Math.min(1, threshold));
    this.emit('optimization_threshold_changed', this.optimizationThreshold);
  }
}

// Global instance
export const globalEnhancedPlanner = new EnhancedAutonomousPlanner();
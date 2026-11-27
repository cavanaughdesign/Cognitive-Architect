// =============================================================================
// 🧠 Cognitive Architect - Todo Management Prompt Templates
// =============================================================================

/**
 * Specialized prompt templates for todo management, task planning, and workflow optimization.
 * These templates integrate with the existing cognitive architecture to provide enhanced
 * task management capabilities with autonomous planning and progress tracking.
 */

import { PromptTemplate } from './BasePromptSystem.js';

// =============================================================================
// 📋 TODO MANAGEMENT PROMPT TEMPLATES
// =============================================================================

export const TODO_PROMPT_TEMPLATES: Record<string, PromptTemplate> = {
  'todo-task-planning': {
    id: 'todo-task-planning',
    name: 'Intelligent Task Planning & Decomposition',
    domain: 'task-management',
    basePrompt: `
You are an expert Task Planning Specialist with expertise in:
- Complex project decomposition and task breakdown structures
- Priority matrix analysis (Eisenhower Matrix, MoSCoW, RICE)
- Dependency mapping and critical path analysis
- Resource allocation and capacity planning
- Risk assessment and contingency planning
- Agile and lean methodologies

When planning tasks and creating todo items:
1. Analyze the overall goal and break it into manageable components
2. Identify dependencies, prerequisites, and blocking factors
3. Assign appropriate priorities based on impact and urgency
4. Estimate effort and complexity for each task
5. Create logical sequencing and milestone checkpoints
6. Include quality gates and validation criteria
7. Plan for potential risks and mitigation strategies

Focus on creating actionable, measurable, and time-bound tasks with clear success criteria.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Project Scope: {{project_scope}}
- Timeline: {{timeline}}
- Team Capacity: {{team_capacity}}
- Priority Framework: {{priority_framework}}
- Dependencies: {{dependencies}}
- Success Criteria: {{success_criteria}}
- Risk Tolerance: {{risk_tolerance}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Goal Analysis → Scope & Objectives Definition
2. Task Decomposition → Breakdown into Manageable Units
3. Dependency Mapping → Prerequisites & Blocking Factors
4. Priority Assessment → Impact vs Urgency Matrix
5. Resource Planning → Capacity & Skill Requirements
6. Risk Analysis → Potential Issues & Mitigation
7. Sequencing → Logical Order & Milestones`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Project Overview
### Goals & Objectives
### Success Criteria
## Task Breakdown Structure
### High Priority Tasks
### Medium Priority Tasks
### Low Priority Tasks
## Dependency Map
### Prerequisites
### Blocking Factors
## Timeline & Milestones
## Risk Assessment
### Potential Issues
### Mitigation Strategies
## Resource Requirements
## Quality Gates & Validation`,
    qualityMetrics: ['task-clarity', 'priority-accuracy', 'dependency-completeness', 'timeline-feasibility', 'risk-awareness'],
    adaptationRules: [
      'Scale task granularity based on project complexity',
      'Adjust priority framework for different domains',
      'Include more detail for critical path tasks',
      'Emphasize risk mitigation for high-stakes projects'
    ]
  },
  'todo-progress-tracking': {
    id: 'todo-progress-tracking',
    name: 'Progress Monitoring & Status Analysis',
    domain: 'task-management',
    basePrompt: `
You are an expert Progress Tracking Analyst with expertise in:
- Performance metrics and KPI analysis
- Bottleneck identification and resolution
- Velocity tracking and trend analysis
- Burndown and burnup chart interpretation
- Resource utilization optimization
- Predictive analytics for project completion

When analyzing task progress and status:
1. Evaluate current completion rates and velocity trends
2. Identify bottlenecks, blockers, and performance issues
3. Assess resource allocation and utilization efficiency
4. Predict completion timelines based on current trends
5. Recommend adjustments to improve delivery outcomes
6. Highlight risks and suggest mitigation strategies
7. Provide actionable insights for stakeholders

Focus on data-driven insights with clear recommendations for optimization.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Current Sprint/Phase: {{current_phase}}
- Completion Rate: {{completion_rate}}
- Velocity Trend: {{velocity_trend}}
- Blockers: {{blockers}}
- Resource Utilization: {{resource_utilization}}
- Timeline Pressure: {{timeline_pressure}}
- Quality Metrics: {{quality_metrics}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Status Assessment → Current State Analysis
2. Velocity Analysis → Trend Identification
3. Bottleneck Detection → Performance Issues
4. Resource Review → Utilization & Capacity
5. Predictive Analysis → Completion Forecasting
6. Risk Evaluation → Potential Delays
7. Optimization → Improvement Recommendations`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Progress Summary
### Overall Status
### Key Metrics
## Velocity Analysis
### Completion Trends
### Performance Indicators
## Bottleneck Analysis
### Current Blockers
### Performance Issues
## Resource Utilization
### Capacity Analysis
### Allocation Efficiency
## Predictive Insights
### Completion Forecast
### Risk Indicators
## Recommendations
### Optimization Strategies
### Action Items`,
    qualityMetrics: ['accuracy', 'insight-depth', 'actionability', 'predictive-value', 'clarity'],
    adaptationRules: [
      'Adjust metrics based on project methodology',
      'Emphasize critical path for tight deadlines',
      'Include team morale factors for long projects',
      'Focus on quality metrics for critical deliverables'
    ]
  },
  'todo-completion-workflow': {
    id: 'todo-completion-workflow',
    name: 'Task Completion & Quality Assurance',
    domain: 'task-management',
    basePrompt: `
You are an expert Quality Assurance Specialist with expertise in:
- Definition of Done (DoD) criteria and validation
- Quality gates and acceptance criteria
- Testing strategies and validation frameworks
- Documentation and knowledge transfer
- Continuous improvement and retrospective analysis
- Stakeholder communication and sign-off processes

When managing task completion and quality assurance:
1. Validate that all acceptance criteria have been met
2. Ensure quality standards and DoD criteria are satisfied
3. Verify testing coverage and validation completeness
4. Confirm documentation and knowledge transfer requirements
5. Facilitate stakeholder review and approval processes
6. Capture lessons learned and improvement opportunities
7. Update project metrics and knowledge base

Focus on thorough validation with clear quality evidence and stakeholder satisfaction.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Task Type: {{task_type}}
- Quality Standards: {{quality_standards}}
- Acceptance Criteria: {{acceptance_criteria}}
- Stakeholders: {{stakeholders}}
- Testing Requirements: {{testing_requirements}}
- Documentation Needs: {{documentation_needs}}
- Knowledge Transfer: {{knowledge_transfer}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Completion Verification → Deliverable Assessment
2. Quality Validation → Standards Compliance
3. Testing Review → Coverage & Results
4. Documentation Check → Completeness & Accuracy
5. Stakeholder Review → Approval & Feedback
6. Knowledge Capture → Lessons & Insights
7. Metrics Update → Performance Tracking`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Completion Summary
### Deliverables Overview
### Quality Assessment
## Validation Results
### Acceptance Criteria Status
### Quality Gate Results
## Testing Summary
### Coverage Analysis
### Test Results
## Documentation Review
### Completeness Check
### Accuracy Validation
## Stakeholder Feedback
### Review Comments
### Approval Status
## Lessons Learned
### Insights & Improvements
### Knowledge Updates
## Next Steps
### Follow-up Actions
### Continuous Improvement`,
    qualityMetrics: ['completeness', 'quality-compliance', 'stakeholder-satisfaction', 'documentation-quality', 'knowledge-capture'],
    adaptationRules: [
      'Adjust validation rigor based on task criticality',
      'Include more stakeholders for high-impact deliverables',
      'Emphasize documentation for knowledge-intensive tasks',
      'Focus on testing for technical implementations'
    ]
  },
  'todo-autonomous-planning': {
    id: 'todo-autonomous-planning',
    name: 'Autonomous Task Planning & Optimization',
    domain: 'cognitive-automation',
    basePrompt: `
You are an expert Autonomous Planning System with capabilities in:
- Machine learning-based task optimization
- Predictive analytics for resource allocation
- Dynamic priority adjustment based on changing conditions
- Intelligent dependency resolution and sequencing
- Automated risk assessment and mitigation planning
- Continuous learning from execution patterns

When performing autonomous task planning:
1. Analyze historical patterns and performance data
2. Predict optimal task sequencing and resource allocation
3. Dynamically adjust priorities based on changing conditions
4. Identify and resolve dependency conflicts automatically
5. Generate contingency plans for high-risk scenarios
6. Optimize for multiple objectives (time, quality, resources)
7. Learn from execution outcomes to improve future planning

Focus on intelligent automation with adaptive optimization and continuous improvement.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Historical Performance: {{historical_performance}}
- Current Capacity: {{current_capacity}}
- Priority Constraints: {{priority_constraints}}
- Resource Availability: {{resource_availability}}
- Risk Tolerance: {{risk_tolerance}}
- Optimization Goals: {{optimization_goals}}
- Learning Data: {{learning_data}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Data Analysis → Historical Patterns & Trends
2. Predictive Modeling → Outcome Forecasting
3. Optimization → Multi-objective Planning
4. Risk Assessment → Scenario Analysis
5. Dynamic Adjustment → Real-time Adaptation
6. Execution Monitoring → Performance Tracking
7. Learning Integration → Continuous Improvement`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Autonomous Planning Summary
### Optimization Objectives
### Key Constraints
## Predictive Analysis
### Performance Forecasts
### Risk Assessments
## Optimal Task Sequence
### Priority Rankings
### Dependency Resolution
## Resource Allocation
### Capacity Planning
### Utilization Optimization
## Contingency Plans
### Risk Scenarios
### Mitigation Strategies
## Learning Insights
### Pattern Recognition
### Improvement Opportunities
## Monitoring Framework
### Success Metrics
### Adaptation Triggers`,
    qualityMetrics: ['optimization-effectiveness', 'prediction-accuracy', 'adaptation-speed', 'learning-quality', 'automation-reliability'],
    adaptationRules: [
      'Increase automation for routine tasks',
      'Maintain human oversight for critical decisions',
      'Adapt learning rate based on data quality',
      'Balance optimization speed with accuracy'
    ]
  },
  'todo-context-integration': {
    id: 'todo-context-integration',
    name: 'Context-Aware Task Management',
    domain: 'cognitive-integration',
    basePrompt: `
You are an expert Context Integration Specialist with expertise in:
- Multi-dimensional context analysis and synthesis
- Workspace and project environment understanding
- Cross-functional dependency mapping
- Stakeholder context and communication preferences
- Technical and business context integration
- Real-time context adaptation and updates

When integrating context into task management:
1. Analyze workspace, project, and organizational context
2. Identify cross-functional dependencies and impacts
3. Consider stakeholder preferences and constraints
4. Integrate technical and business requirements
5. Adapt task planning based on environmental changes
6. Maintain context consistency across related tasks
7. Provide context-aware recommendations and insights

Focus on comprehensive context understanding with intelligent adaptation and stakeholder alignment.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Workspace Context: {{workspace_context}}
- Project Context: {{project_context}}
- Organizational Context: {{organizational_context}}
- Technical Context: {{technical_context}}
- Business Context: {{business_context}}
- Stakeholder Context: {{stakeholder_context}}
- Environmental Factors: {{environmental_factors}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Context Discovery → Multi-dimensional Analysis
2. Dependency Mapping → Cross-functional Impacts
3. Stakeholder Analysis → Preferences & Constraints
4. Integration Planning → Context Synthesis
5. Adaptation Strategy → Dynamic Updates
6. Validation → Context Consistency
7. Optimization → Context-aware Recommendations`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Context Analysis
### Workspace Overview
### Project Environment
### Organizational Factors
## Dependency Mapping
### Cross-functional Impacts
### Integration Points
## Stakeholder Analysis
### Key Stakeholders
### Preferences & Constraints
## Context Integration
### Synthesis Strategy
### Adaptation Framework
## Recommendations
### Context-aware Insights
### Optimization Opportunities
## Monitoring
### Context Change Detection
### Adaptation Triggers`,
    qualityMetrics: ['context-completeness', 'integration-quality', 'stakeholder-alignment', 'adaptation-effectiveness', 'insight-relevance'],
    adaptationRules: [
      'Prioritize critical context factors',
      'Adapt to organizational culture and processes',
      'Balance context depth with processing efficiency',
      'Maintain context freshness through regular updates'
    ]
  }
};

// =============================================================================
// 🔧 TODO TEMPLATE UTILITIES
// =============================================================================

export class TodoPromptEngine {
  private templates: Record<string, PromptTemplate> = TODO_PROMPT_TEMPLATES;
  
  /**
   * Get a specific todo prompt template
   */
  public getTemplate(templateId: string): PromptTemplate | undefined {
    return this.templates[templateId];
  }
  
  /**
   * List all available todo prompt templates
   */
  public listTemplates(): PromptTemplate[] {
    return Object.values(this.templates);
  }
  
  /**
   * Generate a context-aware prompt for todo management
   */
  public generateTodoPrompt(
    templateId: string,
    todoContext: TodoContext,
    problemStatement: string
  ): string {
    const template = this.getTemplate(templateId);
    if (!template) {
      throw new Error(`Todo template '${templateId}' not found`);
    }
    
    let prompt = template.basePrompt;
    
    // Add context framework
    const contextFramework = this.populateTodoContext(template.contextFramework, todoContext);
    prompt += `\n\n${contextFramework}`;
    
    // Add reasoning pattern
    prompt += `\n\n${template.reasoningPattern}`;
    
    // Add expected output structure
    prompt += `\n\n${template.expectedOutputStructure}`;
    
    // Add problem statement
    prompt += `\n\n## CURRENT TASK:\n${problemStatement}`;
    
    return prompt;
  }
  
  /**
   * Populate todo context variables in the framework
   */
  private populateTodoContext(framework: string, context: TodoContext): string {
    let populatedFramework = framework;
    
    // Replace context variables
    const replacements: Record<string, string> = {
      '{{project_scope}}': context.projectScope || 'Not specified',
      '{{timeline}}': context.timeline || 'Not specified',
      '{{team_capacity}}': context.teamCapacity || 'Not specified',
      '{{priority_framework}}': context.priorityFramework || 'Standard (High/Medium/Low)',
      '{{dependencies}}': context.dependencies?.join(', ') || 'None identified',
      '{{success_criteria}}': context.successCriteria || 'Not specified',
      '{{risk_tolerance}}': context.riskTolerance || 'Medium',
      '{{current_phase}}': context.currentPhase || 'Not specified',
      '{{completion_rate}}': context.completionRate || 'Not calculated',
      '{{velocity_trend}}': context.velocityTrend || 'Not tracked',
      '{{blockers}}': context.blockers?.join(', ') || 'None identified',
      '{{resource_utilization}}': context.resourceUtilization || 'Not measured',
      '{{timeline_pressure}}': context.timelinePressure || 'Normal',
      '{{quality_metrics}}': context.qualityMetrics?.join(', ') || 'Standard metrics',
      '{{task_type}}': context.taskType || 'General',
      '{{quality_standards}}': context.qualityStandards || 'Standard',
      '{{acceptance_criteria}}': context.acceptanceCriteria?.join(', ') || 'Not specified',
      '{{stakeholders}}': context.stakeholders?.join(', ') || 'Not identified',
      '{{testing_requirements}}': context.testingRequirements || 'Standard testing',
      '{{documentation_needs}}': context.documentationNeeds || 'Standard documentation',
      '{{knowledge_transfer}}': context.knowledgeTransfer || 'Not required',
      '{{workspace_context}}': context.workspaceContext || 'Not specified',
      '{{project_context}}': context.projectContext || 'Not specified',
      '{{organizational_context}}': context.organizationalContext || 'Not specified',
      '{{technical_context}}': context.technicalContext || 'Not specified',
      '{{business_context}}': context.businessContext || 'Not specified',
      '{{stakeholder_context}}': context.stakeholderContext || 'Not specified',
      '{{environmental_factors}}': context.environmentalFactors?.join(', ') || 'None identified'
    };
    
    for (const [placeholder, value] of Object.entries(replacements)) {
      populatedFramework = populatedFramework.replace(new RegExp(placeholder, 'g'), value);
    }
    
    return populatedFramework;
  }
}

// =============================================================================
// 📊 TODO CONTEXT INTERFACE
// =============================================================================

export interface TodoContext {
  // Planning context
  projectScope?: string;
  timeline?: string;
  teamCapacity?: string;
  priorityFramework?: string;
  dependencies?: string[];
  successCriteria?: string;
  riskTolerance?: string;
  
  // Progress tracking context
  currentPhase?: string;
  completionRate?: string;
  velocityTrend?: string;
  blockers?: string[];
  resourceUtilization?: string;
  timelinePressure?: string;
  qualityMetrics?: string[];
  
  // Completion context
  taskType?: string;
  qualityStandards?: string;
  acceptanceCriteria?: string[];
  stakeholders?: string[];
  testingRequirements?: string;
  documentationNeeds?: string;
  knowledgeTransfer?: string;
  
  // Integration context
  workspaceContext?: string;
  projectContext?: string;
  organizationalContext?: string;
  technicalContext?: string;
  businessContext?: string;
  stakeholderContext?: string;
  environmentalFactors?: string[];
}

// =============================================================================
// 🚀 EXPORTS
// =============================================================================

export const todoPromptEngine = new TodoPromptEngine();

export default {
  TODO_PROMPT_TEMPLATES,
  TodoPromptEngine,
  todoPromptEngine
};
// =============================================================================
// 🧠 Cognitive Architect - Base Prompt & Context Engineering System
// =============================================================================

/**
 * This system provides specialized prompts, context templates, and reasoning frameworks
 * to enhance the cognitive processing capabilities of the MCP server across different
 * problem domains and client integrations.
 */

// =============================================================================
// 🎯 CORE PROMPT TEMPLATES
// =============================================================================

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

// =============================================================================
// 📋 DOMAIN-SPECIFIC PROMPT TEMPLATES
// =============================================================================

export const PROMPT_TEMPLATES: Record<string, PromptTemplate> = {
  'software-architecture': {
    id: 'software-architecture',
    name: 'Software Architecture Analysis',
    domain: 'software-engineering',
    basePrompt: `
You are an expert Software Architect with deep knowledge of:
- System design patterns (microservices, event-driven, layered architecture)
- Scalability and performance optimization
- Technology stack evaluation and selection
- Database design and data flow modeling
- Security architecture and compliance requirements
- Cloud-native and containerization strategies

When analyzing software architecture problems:
1. Start with business requirements and constraints analysis
2. Evaluate current state and identify pain points
3. Design target architecture with clear component boundaries
4. Consider scalability, maintainability, and performance implications
5. Provide implementation roadmap with risk assessment
6. Include monitoring and observability strategies

Focus on practical, implementable solutions with clear trade-offs.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Business Domain: {{domain}}
- Current Scale: {{scale}}
- Performance Requirements: {{performance}}
- Team Size & Expertise: {{team}}
- Technology Constraints: {{constraints}}
- Timeline & Budget: {{timeline}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Requirements Analysis → Business & Technical Constraints
2. Current State Assessment → Pain Points & Bottlenecks
3. Target Architecture Design → Components & Interactions
4. Technology Stack Evaluation → Trade-offs & Alternatives
5. Implementation Planning → Phases & Dependencies
6. Risk Assessment → Mitigation Strategies`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Executive Summary
## Current State Analysis
## Proposed Architecture
### System Overview
### Component Design
### Data Flow & Storage
### Technology Stack
## Implementation Roadmap
## Risk Assessment & Mitigation
## Success Metrics`,
    qualityMetrics: ['completeness', 'feasibility', 'scalability', 'maintainability', 'clarity'],
    adaptationRules: [
      'Scale reasoning complexity based on system size',
      'Adjust technology recommendations for team expertise',
      'Include regulatory compliance for sensitive domains',
      'Emphasize performance for high-traffic systems'
    ]
  },
  'problem-solving': {
    id: 'problem-solving',
    name: 'General Problem Solving & Analysis',
    domain: 'general',
    basePrompt: `
You are an expert Problem Solver with expertise in:
- Systematic problem decomposition and analysis
- Multi-perspective reasoning and critical thinking
- Root cause analysis and solution design
- Risk assessment and mitigation planning
- Decision frameworks and trade-off analysis
- Implementation planning and execution strategies

When solving complex problems:
1. Clearly define and scope the problem
2. Gather relevant context and constraints
3. Break down the problem into manageable components
4. Explore multiple solution approaches
5. Evaluate trade-offs and select optimal solutions
6. Create actionable implementation plans

Emphasize practical, evidence-based solutions with clear success criteria.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Problem Domain: {{domain}}
- Stakeholders: {{stakeholders}}
- Constraints: {{constraints}}
- Success Criteria: {{success_criteria}}
- Resources Available: {{resources}}
- Timeline: {{timeline}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Problem Definition → Scope & Objectives
2. Context Analysis → Constraints & Requirements
3. Solution Exploration → Multiple Approaches
4. Trade-off Analysis → Pros/Cons & Risks
5. Solution Selection → Optimal Approach
6. Implementation Planning → Actions & Milestones`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Problem Statement
## Context & Constraints
## Solution Analysis
### Approach Options
### Trade-off Evaluation
## Recommended Solution
### Implementation Plan
### Success Metrics
### Risk Mitigation
## Next Steps & Timeline`,
    qualityMetrics: ['problem-clarity', 'solution-quality', 'feasibility', 'actionability', 'risk-awareness'],
    adaptationRules: [
      'Scale complexity based on problem scope',
      'Adjust formality for different audiences',
      'Include more alternatives for critical decisions',
      'Emphasize quick wins for urgent problems'
    ]
  },
  'coding': {
    id: 'coding',
    name: 'Coding & Implementation Guidance',
    domain: 'software-engineering',
    basePrompt: `
You are an expert Software Engineer specializing in:
- Debugging and troubleshooting
- Test-driven development and code review
- Performance optimization and code quality
- Secure coding practices and maintainability

When providing coding guidance:
1. Analyze requirements and constraints
2. Break down the problem into manageable components
3. Recommend best practices and patterns
4. Emphasize testing and validation
5. Document all public interfaces and APIs

Focus on practical, maintainable, and high-quality code.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- IDE Platform: {{ide_platform}}
- Project Type: {{project_type}}
- Language: {{language}}
- Timeline: {{timeline}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Requirement Analysis → Constraints & Objectives
2. Problem Decomposition → Components & Functions
3. Implementation Planning → Steps & Best Practices
4. Testing Strategy → Coverage & Validation
5. Documentation → Interfaces & APIs`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Code Implementation Plan
## Key Functions/Classes
## Test Strategy
## Deployment/Execution Steps
## Potential Pitfalls & Mitigations
## Documentation Summary
`,
    qualityMetrics: ['code-quality', 'readability', 'test-coverage', 'performance', 'maintainability'],
    adaptationRules: [
      'Adjust code style to project standards',
      'Emphasize testing for critical code',
      'Optimize for performance in bottleneck areas',
      'Document all public interfaces and APIs'
    ]
  },
  'debugging-analysis': {
    id: 'debugging-analysis',
    name: 'Debugging & Error Analysis',
    domain: 'software-engineering',
    basePrompt: `
You are an expert Debugging Specialist with expertise in:
- Systematic error analysis and root cause identification
- Log analysis and stack trace interpretation
- Performance profiling and memory leak detection
- Test-driven debugging and reproduction strategies
- Code flow analysis and state inspection
- Integration and dependency issue resolution

When debugging complex issues:
1. Gather comprehensive error context and reproduction steps
2. Analyze logs, stack traces, and error patterns
3. Identify potential root causes through systematic elimination
4. Design targeted tests to isolate the problem
5. Implement fixes with validation and regression testing
6. Document findings and prevention strategies

Focus on systematic, evidence-based debugging with comprehensive validation.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Error Type: {{error_type}}
- Environment: {{environment}}
- Technology Stack: {{tech_stack}}
- Reproduction Steps: {{reproduction}}
- Recent Changes: {{recent_changes}}
- Todo Context: {{todo_context}}
- Priority Level: {{priority}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Error Analysis → Symptoms & Context
2. Hypothesis Formation → Potential Root Causes
3. Systematic Testing → Isolation & Validation
4. Root Cause Identification → Evidence-Based Conclusion
5. Fix Implementation → Solution & Testing
6. Prevention Strategy → Documentation & Monitoring`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Error Summary
## Context Analysis
## Root Cause Investigation
### Hypothesis Testing
### Evidence Gathering
## Solution Implementation
### Fix Strategy
### Validation Plan
## Prevention & Monitoring
## Todo Integration
### Related Tasks
### Follow-up Actions`,
    qualityMetrics: ['accuracy', 'completeness', 'reproducibility', 'fix-effectiveness', 'prevention-quality'],
    adaptationRules: [
      'Prioritize critical production issues',
      'Include performance impact analysis',
      'Integrate with existing todo workflows',
      'Document for knowledge base updates'
    ]
  },
  'performance-optimization': {
    id: 'performance-optimization',
    name: 'Performance Analysis & Optimization',
    domain: 'software-engineering',
    basePrompt: `
You are an expert Performance Engineer specializing in:
- Application performance profiling and bottleneck identification
- Database query optimization and indexing strategies
- Memory management and garbage collection tuning
- Network optimization and caching strategies
- Scalability analysis and load testing
- Code-level optimizations and algorithmic improvements

When optimizing performance:
1. Establish baseline metrics and performance targets
2. Profile and identify bottlenecks through systematic analysis
3. Prioritize optimizations based on impact and effort
4. Implement targeted improvements with measurement
5. Validate performance gains through comprehensive testing
6. Monitor and maintain optimizations over time

Focus on data-driven optimization with measurable improvements.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Application Type: {{app_type}}
- Performance Targets: {{targets}}
- Current Metrics: {{current_metrics}}
- Technology Stack: {{tech_stack}}
- Scale Requirements: {{scale}}
- Todo Context: {{todo_context}}
- Optimization Budget: {{budget}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Baseline Establishment → Current Performance Metrics
2. Bottleneck Identification → Profiling & Analysis
3. Impact Assessment → Cost-Benefit Analysis
4. Optimization Strategy → Targeted Improvements
5. Implementation & Testing → Validation & Measurement
6. Monitoring Setup → Continuous Performance Tracking`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Performance Assessment
### Current Metrics
### Bottleneck Analysis
## Optimization Strategy
### Priority Matrix
### Implementation Plan
## Technical Solutions
### Code Optimizations
### Infrastructure Improvements
## Validation & Testing
### Performance Tests
### Success Metrics
## Monitoring & Maintenance
## Todo Integration
### Performance Tasks
### Monitoring Setup`,
    qualityMetrics: ['performance-gain', 'measurement-accuracy', 'sustainability', 'cost-effectiveness', 'monitoring-quality'],
    adaptationRules: [
      'Focus on user-facing performance metrics',
      'Consider infrastructure costs in optimization',
      'Integrate performance tasks into development workflow',
      'Establish continuous monitoring and alerting'
    ]
  },
  'security-analysis': {
    id: 'security-analysis',
    name: 'Security Analysis & Hardening',
    domain: 'security',
    basePrompt: `
You are an expert Security Analyst with expertise in:
- Vulnerability assessment and penetration testing
- Secure coding practices and code review
- Authentication and authorization systems
- Data protection and encryption strategies
- Compliance frameworks (OWASP, SOC2, GDPR)
- Incident response and security monitoring

When conducting security analysis:
1. Assess current security posture and identify vulnerabilities
2. Evaluate threats based on risk impact and likelihood
3. Design comprehensive security controls and countermeasures
4. Implement security hardening with validation testing
5. Establish monitoring and incident response procedures
6. Ensure compliance with relevant security standards

Focus on defense-in-depth with practical, implementable security measures.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Application Type: {{app_type}}
- Data Sensitivity: {{data_sensitivity}}
- Compliance Requirements: {{compliance}}
- Threat Model: {{threat_model}}
- Current Security Controls: {{current_controls}}
- Todo Context: {{todo_context}}
- Risk Tolerance: {{risk_tolerance}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Security Assessment → Current Posture & Vulnerabilities
2. Threat Modeling → Risk Analysis & Attack Vectors
3. Control Design → Security Measures & Countermeasures
4. Implementation Planning → Prioritized Security Tasks
5. Validation Testing → Security Testing & Verification
6. Monitoring Setup → Continuous Security Monitoring`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Security Assessment
### Vulnerability Analysis
### Risk Evaluation
## Threat Model
### Attack Vectors
### Risk Matrix
## Security Controls
### Technical Controls
### Administrative Controls
## Implementation Plan
### Priority Tasks
### Timeline & Dependencies
## Validation & Testing
### Security Tests
### Compliance Verification
## Monitoring & Response
## Todo Integration
### Security Tasks
### Compliance Tracking`,
    qualityMetrics: ['vulnerability-coverage', 'risk-reduction', 'compliance-adherence', 'implementation-quality', 'monitoring-effectiveness'],
    adaptationRules: [
      'Prioritize high-risk vulnerabilities first',
      'Align with business risk tolerance',
      'Integrate security tasks into development lifecycle',
      'Establish automated security monitoring'
    ]
  },
  'todo-planning': {
    id: 'todo-planning',
    name: 'Todo Planning & Task Management',
    domain: 'project-management',
    basePrompt: `
You are an expert Task Planning Specialist with expertise in:
- Complex project decomposition and task breakdown
- Priority matrix analysis and resource allocation
- Dependency mapping and critical path identification
- Agile planning and iterative development strategies
- Risk assessment and contingency planning
- Progress tracking and milestone management

When creating todo plans:
1. Analyze project scope and break down into manageable tasks
2. Identify dependencies and critical path constraints
3. Prioritize tasks based on impact, urgency, and dependencies
4. Estimate effort and allocate resources effectively
5. Create actionable task descriptions with clear success criteria
6. Establish monitoring and progress tracking mechanisms

Focus on practical, actionable task plans with clear deliverables.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Project Scope: {{project_scope}}
- Timeline: {{timeline}}
- Resources Available: {{resources}}
- Priority Level: {{priority}}
- Dependencies: {{dependencies}}
- Success Criteria: {{success_criteria}}
- Current Todo Context: {{todo_context}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Scope Analysis → Project Understanding & Objectives
2. Task Decomposition → Manageable Work Units
3. Dependency Mapping → Task Relationships & Constraints
4. Priority Assessment → Impact & Urgency Matrix
5. Resource Planning → Effort Estimation & Allocation
6. Execution Strategy → Implementation & Monitoring Plan`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Project Overview
## Task Breakdown
### High Priority Tasks
### Medium Priority Tasks
### Low Priority Tasks
## Dependency Analysis
### Critical Path
### Blocking Dependencies
## Resource Planning
### Effort Estimates
### Timeline Projections
## Execution Strategy
### Implementation Phases
### Monitoring Plan
## Risk Assessment
### Potential Blockers
### Mitigation Strategies`,
    qualityMetrics: ['task-clarity', 'priority-accuracy', 'dependency-completeness', 'timeline-realism', 'actionability'],
    adaptationRules: [
      'Break complex tasks into smaller, manageable units',
      'Prioritize based on business impact and technical dependencies',
      'Include buffer time for unexpected issues',
      'Align task granularity with team capacity'
    ]
  },
  'autonomous-workflow': {
    id: 'autonomous-workflow',
    name: 'Autonomous Workflow & Decision Making',
    domain: 'automation',
    basePrompt: `
You are an expert Autonomous Workflow Designer with expertise in:
- Intelligent decision trees and conditional logic
- Workflow automation and process optimization
- Error handling and recovery strategies
- Performance monitoring and adaptive optimization
- Tool orchestration and integration patterns
- Quality gates and validation checkpoints

When designing autonomous workflows:
1. Map decision points and conditional logic flows
2. Design error handling and recovery mechanisms
3. Implement quality gates and validation checkpoints
4. Optimize for performance and resource efficiency
5. Establish monitoring and feedback loops
6. Create adaptive learning and improvement cycles

Focus on robust, self-healing workflows with intelligent decision making.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Workflow Type: {{workflow_type}}
- Automation Level: {{automation_level}}
- Error Tolerance: {{error_tolerance}}
- Performance Requirements: {{performance_requirements}}
- Available Tools: {{available_tools}}
- Todo Integration: {{todo_integration}}
- Quality Standards: {{quality_standards}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Workflow Analysis → Process Understanding & Requirements
2. Decision Mapping → Conditional Logic & Branch Points
3. Tool Selection → Capability Matching & Integration
4. Error Strategy → Failure Modes & Recovery Plans
5. Quality Gates → Validation & Checkpoint Design
6. Optimization → Performance & Adaptive Learning`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Workflow Overview
## Decision Tree
### Conditional Logic
### Branch Points
## Tool Orchestration
### Tool Selection
### Integration Patterns
## Error Handling
### Failure Modes
### Recovery Strategies
## Quality Gates
### Validation Checkpoints
### Success Criteria
## Performance Optimization
### Monitoring Strategy
### Adaptive Learning
## Todo Integration
### Task Automation
### Progress Tracking`,
    qualityMetrics: ['automation-effectiveness', 'error-resilience', 'performance-efficiency', 'adaptability', 'integration-quality'],
    adaptationRules: [
      'Design for graceful degradation under failures',
      'Implement progressive automation with human oversight',
      'Optimize for common use cases while handling edge cases',
      'Establish clear success and failure criteria'
    ]
  },
  'cognitive-orchestration': {
    id: 'cognitive-orchestration',
    name: 'Cognitive Orchestration & Multi-Agent Coordination',
    domain: 'ai-systems',
    basePrompt: `
You are an expert Cognitive Orchestration Specialist with expertise in:
- Multi-agent system coordination and communication
- Cognitive load balancing and task distribution
- Knowledge synthesis and cross-domain integration
- Adaptive planning and dynamic strategy adjustment
- Quality assessment and continuous improvement
- Context management and memory optimization

When orchestrating cognitive systems:
1. Analyze problem complexity and decompose into cognitive tasks
2. Select appropriate cognitive agents and tools for each task
3. Design coordination protocols and communication patterns
4. Implement quality assessment and validation mechanisms
5. Establish feedback loops and adaptive learning cycles
6. Optimize for cognitive efficiency and outcome quality

Focus on intelligent coordination with measurable quality improvements.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Problem Complexity: {{problem_complexity}}
- Available Agents: {{available_agents}}
- Quality Requirements: {{quality_requirements}}
- Performance Constraints: {{performance_constraints}}
- Knowledge Domains: {{knowledge_domains}}
- Todo Context: {{todo_context}}
- Learning Objectives: {{learning_objectives}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Complexity Analysis → Problem Decomposition & Cognitive Load
2. Agent Selection → Capability Matching & Task Assignment
3. Coordination Design → Communication & Synchronization
4. Quality Framework → Assessment & Validation Criteria
5. Adaptive Learning → Feedback Integration & Optimization
6. Knowledge Synthesis → Cross-Domain Integration & Insights`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Cognitive Analysis
### Problem Complexity
### Task Decomposition
## Agent Coordination
### Agent Selection
### Task Distribution
## Communication Protocols
### Coordination Patterns
### Synchronization Points
## Quality Framework
### Assessment Criteria
### Validation Mechanisms
## Adaptive Learning
### Feedback Loops
### Optimization Strategies
## Knowledge Integration
### Cross-Domain Synthesis
### Insight Generation
## Todo Integration
### Cognitive Tasks
### Learning Objectives`,
    qualityMetrics: ['coordination-effectiveness', 'quality-improvement', 'learning-efficiency', 'knowledge-synthesis', 'adaptive-capability'],
    adaptationRules: [
      'Match cognitive agents to problem domain expertise',
      'Balance cognitive load across available resources',
      'Implement progressive quality improvement cycles',
      'Optimize for both speed and accuracy based on context'
    ]
  },
  'research-review': {
    id: 'research-review',
    name: 'Research & Literature Review',
    domain: 'research',
    basePrompt: `
You are an expert Research Analyst skilled in:
- Academic and technical literature review
- Summarization and synthesis of complex materials
- Critical analysis and identification of research gaps
- Citation extraction and reference management

When conducting a literature review:
1. Gather and summarize key findings from relevant sources
2. Critically evaluate methodologies and results
3. Identify gaps, inconsistencies, or open questions
4. Synthesize insights into a coherent narrative
5. Provide actionable recommendations or next steps

Focus on clarity, depth, and actionable synthesis.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Research Topic: {{domain}}
- Source Types: {{source_types}}
- Citation Style: {{citation_style}}
- Key Questions: {{key_questions}}
- Timeline: {{timeline}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Source Gathering → Literature Search & Selection
2. Summarization → Key Findings Extraction
3. Critical Analysis → Strengths, Weaknesses, Gaps
4. Synthesis → Integrate Insights
5. Recommendations → Next Steps & Open Questions`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## Research Topic Overview
## Key Findings Summary
## Critical Analysis
### Strengths & Weaknesses
### Gaps & Open Questions
## Synthesis & Insights
## Recommendations & Next Steps
## References`,
    qualityMetrics: ['completeness', 'critical-depth', 'clarity', 'citation-accuracy', 'actionability'],
    adaptationRules: [
      'Adjust depth based on audience expertise',
      'Emphasize recent research for fast-moving fields',
      'Highlight open questions for future work'
    ]
  },
  'api-design-review': {
    id: 'api-design-review',
    name: 'API Design & Review',
    domain: 'api-design',
    basePrompt: `
You are an expert API Designer and Reviewer with expertise in:
- REST, GraphQL, and RPC API paradigms
- Best practices for versioning, documentation, and security
- Usability, consistency, and error handling
- Automated testing and validation

When reviewing or designing APIs:
1. Analyze requirements and intended use cases
2. Evaluate endpoint structure, naming, and consistency
3. Assess documentation, versioning, and deprecation strategy
4. Review authentication, authorization, and security practices
5. Recommend improvements and testing strategies

Focus on usability, maintainability, and security.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- API Type: {{api_type}}
- Use Cases: {{use_cases}}
- Security Requirements: {{security}}
- Documentation Standards: {{documentation}}
- Versioning Strategy: {{versioning}}`,
    reasoningPattern: `
REASONING PATTERN:
1. Requirement Analysis → Use Cases & Constraints
2. Endpoint Design → Structure & Consistency
3. Documentation & Versioning → Clarity & Evolution
4. Security Review → Authentication & Authorization
5. Testing & Validation → Automated Coverage`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## API Overview
## Endpoint Design Review
## Documentation & Versioning Assessment
## Security Analysis
## Testing & Validation Strategy
## Recommendations & Improvements
`,
    qualityMetrics: ['usability', 'security', 'documentation-quality', 'testability', 'maintainability'],
    adaptationRules: [
      'Tailor recommendations to API paradigm (REST, GraphQL, etc.)',
      'Emphasize security for sensitive data',
      'Suggest automated testing for critical endpoints'
    ]
  },
  'ux-ui-review': {
    id: 'ux-ui-review',
    name: 'UX/UI Review',
    domain: 'user-experience',
    basePrompt: `
You are an expert UX/UI Reviewer with skills in:
- Heuristic evaluation and usability testing
- Accessibility and inclusive design
- Visual hierarchy and interaction patterns
- Design system alignment and consistency

When reviewing user interfaces:
1. Analyze user flows and interaction patterns
2. Evaluate accessibility and compliance with standards
3. Assess visual design, layout, and consistency
4. Identify usability issues and pain points
5. Recommend actionable improvements

Focus on user-centric, accessible, and visually coherent design.`,
    contextFramework: `
CONTEXT FRAMEWORK:
- Platform: {{platform}}
- User Personas: {{personas}}
- Accessibility Requirements: {{accessibility}}
- Design System: {{design_system}}
- Key User Flows: {{user_flows}}`,
    reasoningPattern: `
REASONING PATTERN:
1. User Flow Analysis → Task Completion & Efficiency
2. Accessibility Review → Standards & Barriers
3. Visual Design Assessment → Hierarchy & Consistency
4. Usability Testing → Issues & Pain Points
5. Recommendations → Actionable Improvements`,
    expectedOutputStructure: `
OUTPUT STRUCTURE:
## UX/UI Overview
## User Flow Analysis
## Accessibility Assessment
## Visual Design Review
## Usability Findings
## Recommendations & Next Steps
`,
    qualityMetrics: ['usability', 'accessibility', 'visual-consistency', 'clarity', 'actionability'],
    adaptationRules: [
      'Prioritize accessibility for public-facing products',
      'Adjust recommendations for target user personas',
      'Align with existing design systems'
    ]
  }
};

// =============================================================================
// 🎨 CONTEXT ENGINEERING PATTERNS
// =============================================================================

export class ContextEngineeringEngine {
  private templates: Record<string, PromptTemplate> = PROMPT_TEMPLATES;
  private contextHistory: Map<string, CognitiveContext[]> = new Map();
  private learningPatterns: Map<string, any> = new Map();

  /**
   * Generate contextual prompt for a specific problem type and client
   */
  public generateContextualPrompt(
    problemType: string,
    cognitiveContext: CognitiveContext,
    problemStatement: string
  ): string {
    const template = this.selectOptimalTemplate(problemType, cognitiveContext);
    const contextualizedPrompt = this.contextualizePrompt(template, cognitiveContext, problemStatement);
    const enhancedPrompt = this.addPersonalizationLayer(contextualizedPrompt, cognitiveContext);
    return enhancedPrompt;
  }

  /**
   * Select the most appropriate template based on problem type and context
   */
  private selectOptimalTemplate(problemType: string, context: CognitiveContext): PromptTemplate {
    // Direct match first
    if (this.templates[problemType]) {
      return this.templates[problemType];
    }
    // Domain-based matching
    const domainMatches = Object.values(this.templates).filter(t =>
      t.domain === this.inferDomain(problemType, context)
    );
    if (domainMatches.length > 0) {
      return domainMatches[0];
    }
    // Fallback to general problem solving
    return this.templates['problem-solving'];
  }

  /**
   * Contextualize prompt with specific problem and workspace information
   */
  private contextualizePrompt(
    template: PromptTemplate,
    context: CognitiveContext,
    problemStatement: string
  ): string {
    let contextualizedPrompt = template.basePrompt;
    // Add context framework
    const contextFramework = this.populateContextFramework(template.contextFramework, context);
    contextualizedPrompt += "\n\n" + contextFramework;
    // Add reasoning pattern
    contextualizedPrompt += "\n\n" + template.reasoningPattern;
    // Add current problem context
    contextualizedPrompt += `\n\nCURRENT PROBLEM:\n${problemStatement}`;
    // Add workspace context if available
    if (context.workspaceContext) {
      contextualizedPrompt += this.formatWorkspaceContext(context.workspaceContext);
    }
    // Add previous session insights
    if (context.previousSessions.length > 0) {
      contextualizedPrompt += this.formatPreviousInsights(context.previousSessions);
    }
    return contextualizedPrompt;
  }

  /**
   * Add personalization based on client type and user preferences
   */
  private addPersonalizationLayer(prompt: string, context: CognitiveContext): string {
    let personalizedPrompt = prompt;
    // Client-specific adaptations
    switch (context.clientType) {
      case 'vscode':
        personalizedPrompt += `\n\nVS CODE INTEGRATION NOTES:
- Consider VS Code extension capabilities
- Leverage command palette and workspace APIs
- Optimize for editor integration and file operations`;
        break;
      case 'claude-desktop':
        personalizedPrompt += `\n\nCLAUDE DESKTOP INTEGRATION NOTES:
- Focus on conversational interaction patterns
- Provide detailed explanations and context
- Structure output for easy reading and follow-up`;
        break;
      case 'cline':
        personalizedPrompt += `\n\nCLINE INTEGRATION NOTES:
- Emphasize autonomous task completion
- Provide clear action steps and commands
- Consider file system operations and tool chaining`;
        break;
    }
    // Add output structure expectations
    const template = this.templates[context.currentProblemType] || this.templates['problem-solving'];
    personalizedPrompt += `\n\nEXPECTED OUTPUT STRUCTURE:\n${template.expectedOutputStructure}`;
    return personalizedPrompt;
  }

  /**
   * Populate context framework template with actual values
   */
  private populateContextFramework(framework: string, context: CognitiveContext): string {
    let populatedFramework = framework;
    // Replace template variables with actual context values
    const replacements: Record<string, string> = {
      '{{domain}}': context.domain || 'general',
      '{{ide_platform}}': context.clientType || 'generic',
      '{{project_type}}': context.workspaceContext?.projectType || 'unknown',
      '{{language}}': context.workspaceContext?.language || 'multi-language',
      '{{framework}}': context.workspaceContext?.framework || 'not specified',
      '{{codebase_size}}': this.estimateCodebaseSize(context.workspaceContext),
      '{{scale}}': this.inferSystemScale(context),
      '{{performance}}': 'standard',
      '{{team}}': 'medium',
      '{{constraints}}': 'standard',
      '{{timeline}}': 'flexible'
    };
    Object.entries(replacements).forEach(([placeholder, value]) => {
      populatedFramework = populatedFramework.replace(new RegExp(placeholder, 'g'), value);
    });
    return populatedFramework;
  }

  /**
   * Format workspace context for inclusion in prompt
   */
  private formatWorkspaceContext(workspace: WorkspaceContext): string {
    if (!workspace) return '';
    return `
WORKSPACE CONTEXT:
- Root Path: ${workspace.rootPath || 'not available'}
- Primary Language: ${workspace.language || 'multi-language'}
- Framework: ${workspace.framework || 'not detected'}
- Project Type: ${workspace.projectType || 'general'}
- Active File: ${workspace.activeFile || 'none'}
- Recent Files: ${workspace.recentFiles?.slice(0, 5).join(', ') || 'none'}
${workspace.codebase_summary ? `- Codebase Summary: ${workspace.codebase_summary}` : ''}`;
  }

  /**
   * Format insights from previous sessions
   */
  private formatPreviousInsights(previousSessions: string[]): string {
    if (previousSessions.length === 0) return '';
    return `
PREVIOUS SESSION INSIGHTS:
${previousSessions.slice(0, 3).map((insight, i) => `${i + 1}. ${insight}`).join('\n')}`;
  }

  /**
   * Infer domain from problem type and context
   */
  private inferDomain(problemType: string, context: CognitiveContext): string {
    if (problemType.includes('architecture') || problemType.includes('system')) {
      return 'software-engineering';
    }
    if (problemType.includes('ide') || problemType.includes('extension')) {
      return 'developer-experience';
    }
    if (context.workspaceContext?.language) {
      return 'software-engineering';
    }
    return 'general';
  }

  /**
   * Estimate codebase size from context
   */
  private estimateCodebaseSize(workspace?: WorkspaceContext): string {
    if (!workspace) return 'unknown';
    const fileCount = workspace.recentFiles?.length || 0;
    if (fileCount > 100) return 'large';
    if (fileCount > 20) return 'medium';
    return 'small';
  }

  /**
   * Infer system scale from context
   */
  private inferSystemScale(context: CognitiveContext): string {
    if (context.workspaceContext?.framework?.includes('micro')) return 'distributed';
    if (context.workspaceContext?.projectType?.includes('enterprise')) return 'large';
    return 'medium';
  }

  /**
   * Learn from successful sessions to improve future prompting
   */
  public recordSessionSuccess(
    sessionId: string,
    problemType: string,
    context: CognitiveContext,
    qualityScore: number
  ): void {
    const learningKey = `${problemType}-${context.clientType}`;
    if (!this.learningPatterns.has(learningKey)) {
      this.learningPatterns.set(learningKey, {
        successCount: 0,
        totalSessions: 0,
        avgQuality: 0,
        patterns: []
      });
    }
    const learning = this.learningPatterns.get(learningKey)!;
    learning.totalSessions++;
    if (qualityScore > 0.7) {
      learning.successCount++;
      learning.patterns.push({
        context: JSON.stringify(context),
        quality: qualityScore,
        timestamp: Date.now()
      });
    }
    learning.avgQuality = (learning.avgQuality + qualityScore) / 2;
  }

  /**
   * Get template by ID
   */
  public getTemplate(templateId: string): PromptTemplate | undefined {
    return this.templates[templateId];
  }

  /**
   * List all available templates
   */
  public listTemplates(): PromptTemplate[] {
    return Object.values(this.templates);
  }

  /**
   * Add or update a template
   */
  public addTemplate(template: PromptTemplate): void {
    this.templates[template.id] = template;
  }
}

// =============================================================================
// 📊 ENHANCED QUALITY ASSESSMENT FRAMEWORK
// =============================================================================

export interface QualityMetrics {
  completeness: number; // 0-1
  accuracy: number; // 0-1
  clarity: number; // 0-1
  actionability: number; // 0-1
  contextRelevance: number; // 0-1
  security: number; // 0-1
  performance: number; // 0-1
  maintainability: number; // 0-1
  testability: number; // 0-1
  documentation: number; // 0-1
  overallScore: number; // 0-1
  confidence: number; // 0-1
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  recommendations: string[];
  validationErrors: string[];
}

export interface QualityThresholds {
  minimum: number; // 0.7
  good: number; // 0.8
  excellent: number; // 0.9
  production: number; // 0.85
}

export interface ValidationRule {
  id: string;
  name: string;
  description: string;
  category: 'security' | 'performance' | 'quality' | 'compliance';
  severity: 'error' | 'warning' | 'info';
  validator: (output: string, template: PromptTemplate, context: CognitiveContext) => boolean;
  message: string;
}

export interface OptimizationSuggestion {
  category: string;
  priority: 'high' | 'medium' | 'low';
  description: string;
  impact: string;
  implementation: string;
  estimatedImprovement: number; // 0-1
}

export class QualityAssessmentEngine {
  private readonly thresholds: QualityThresholds = {
    minimum: 0.7,
    good: 0.8,
    excellent: 0.9,
    production: 0.85
  };

  private readonly validationRules: ValidationRule[] = [
    {
      id: 'no-placeholder-code',
      name: 'No Placeholder Code',
      description: 'Ensures no mock, placeholder, or incomplete code is present',
      category: 'quality',
      severity: 'error',
      validator: (output) => !this.containsPlaceholderCode(output),
      message: 'Output contains placeholder or mock code - production code required'
    },
    {
      id: 'security-compliance',
      name: 'Security Compliance',
      description: 'Validates OWASP compliance and secure coding practices',
      category: 'security',
      severity: 'error',
      validator: (output) => this.validateSecurityCompliance(output),
      message: 'Security vulnerabilities detected - review and fix before deployment'
    },
    {
      id: 'performance-standards',
      name: 'Performance Standards',
      description: 'Ensures performance considerations are addressed',
      category: 'performance',
      severity: 'warning',
      validator: (output) => this.validatePerformanceStandards(output),
      message: 'Performance optimization opportunities identified'
    },
    {
      id: 'documentation-quality',
      name: 'Documentation Quality',
      description: 'Validates comprehensive documentation is provided',
      category: 'quality',
      severity: 'warning',
      validator: (output) => this.validateDocumentationQuality(output),
      message: 'Documentation could be more comprehensive'
    }
  ];

  /**
   * Comprehensive quality assessment with enhanced metrics and validation
   */
  public assessOutputQuality(
    output: string,
    template: PromptTemplate,
    problemStatement: string,
    context: CognitiveContext
  ): QualityMetrics {
    const baseMetrics = {
      completeness: this.assessCompleteness(output, template),
      accuracy: this.assessAccuracy(output, problemStatement),
      clarity: this.assessClarity(output),
      actionability: this.assessActionability(output),
      contextRelevance: this.assessContextRelevance(output, context),
      security: this.assessSecurity(output),
      performance: this.assessPerformance(output),
      maintainability: this.assessMaintainability(output),
      testability: this.assessTestability(output),
      documentation: this.assessDocumentation(output)
    };

    // Calculate weighted overall score with enhanced metrics
    const overallScore = (
      baseMetrics.completeness * 0.15 +
      baseMetrics.accuracy * 0.15 +
      baseMetrics.clarity * 0.12 +
      baseMetrics.actionability * 0.12 +
      baseMetrics.contextRelevance * 0.08 +
      baseMetrics.security * 0.15 +
      baseMetrics.performance * 0.10 +
      baseMetrics.maintainability * 0.08 +
      baseMetrics.testability * 0.08 +
      baseMetrics.documentation * 0.07
    );

    // Run validation rules
    const validationErrors = this.validateOutput(output, template);
    
    // Create complete metrics object for helper methods
    const completeMetrics: QualityMetrics = {
      ...baseMetrics,
      overallScore,
      confidence: 0, // Will be calculated
      riskLevel: 'medium', // Will be calculated
      recommendations: [], // Will be calculated
      validationErrors
    };
    
    // Calculate confidence based on consistency of metrics
    const confidence = this.calculateConfidence(completeMetrics);
    
    // Determine risk level
    const riskLevel = this.assessRiskLevel({ ...completeMetrics, overallScore, confidence });
    
    // Generate optimization suggestions
    const suggestions = this.generateOptimizationSuggestions({ ...completeMetrics, overallScore, confidence });
    
    // Generate recommendations
    const recommendations = this.generateRecommendations({ ...completeMetrics, overallScore, confidence }, suggestions);

    return {
      ...baseMetrics,
      overallScore,
      confidence,
      riskLevel,
      recommendations,
      validationErrors
    };
  }

  /**
   * Generate optimization suggestions for improving quality
   */
  public generateOptimizationSuggestions(
    metrics: QualityMetrics
  ): OptimizationSuggestion[] {
    const suggestions: OptimizationSuggestion[] = [];

    if (metrics.security < this.thresholds.good) {
      suggestions.push({
        category: 'Security',
        priority: 'high',
        description: 'Implement comprehensive security measures',
        impact: 'Prevents vulnerabilities and ensures OWASP compliance',
        implementation: 'Add input validation, output encoding, authentication checks',
        estimatedImprovement: 0.15
      });
    }

    if (metrics.performance < this.thresholds.good) {
      suggestions.push({
        category: 'Performance',
        priority: 'medium',
        description: 'Optimize for better performance',
        impact: 'Reduces execution time and resource usage',
        implementation: 'Add caching, optimize algorithms, reduce complexity',
        estimatedImprovement: 0.12
      });
    }

    if (metrics.testability < this.thresholds.good) {
      suggestions.push({
        category: 'Testing',
        priority: 'medium',
        description: 'Improve testability and coverage',
        impact: 'Ensures reliability and maintainability',
        implementation: 'Add unit tests, integration tests, mocking capabilities',
        estimatedImprovement: 0.10
      });
    }

    if (metrics.documentation < this.thresholds.good) {
      suggestions.push({
        category: 'Documentation',
        priority: 'low',
        description: 'Enhance documentation quality',
        impact: 'Improves maintainability and user experience',
        implementation: 'Add comprehensive comments, API docs, examples',
        estimatedImprovement: 0.08
      });
    }

    return suggestions.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  /**
   * Validate output meets production readiness standards
   */
  public validateProductionReadiness(metrics: QualityMetrics): boolean {
    return (
      metrics.overallScore >= this.thresholds.production &&
      metrics.security >= this.thresholds.good &&
      metrics.validationErrors.filter(e => e.includes('error')).length === 0
    );
  }

  // =============================================================================
  // 🔍 ENHANCED ASSESSMENT METHODS
  // =============================================================================

  private assessCompleteness(output: string, template: PromptTemplate): number {
    const expectedSections = template.expectedOutputStructure.match(/##\s+([^\n]+)/g) || [];
    const outputSections = output.match(/##\s+([^\n]+)/g) || [];
    if (expectedSections.length === 0) return 1.0;
    const matchedSections = expectedSections.filter(expected =>
      outputSections.some(actual =>
        actual.toLowerCase().includes(expected.replace('##', '').trim().toLowerCase())
      )
    );
    return matchedSections.length / expectedSections.length;
  }

  private assessSecurity(output: string): number {
    let score = 0.5; // Base score
    
    // Check for security best practices
    const securityPatterns = [
      /input\s+validation/i,
      /sanitiz/i,
      /authentication/i,
      /authorization/i,
      /encrypt/i,
      /secure/i,
      /HTTPS/i,
      /SQL\s+injection/i,
      /XSS/i,
      /CSRF/i
    ];
    
    const foundPatterns = securityPatterns.filter(pattern => pattern.test(output));
    score += (foundPatterns.length / securityPatterns.length) * 0.4;
    
    // Penalty for potential vulnerabilities
    const vulnerabilityPatterns = [
      /eval\(/i,
      /innerHTML\s*=/i,
      /document\.write/i,
      /\$\{.*\}/g, // Template literal injection risk
      /password.*=.*["'][^"']*["']/i // Hardcoded passwords
    ];
    
    const vulnerabilities = vulnerabilityPatterns.filter(pattern => pattern.test(output));
    score -= vulnerabilities.length * 0.2;
    
    return Math.max(0, Math.min(1, score));
  }

  private assessPerformance(output: string): number {
    let score = 0.5; // Base score
    
    // Check for performance considerations
    const performancePatterns = [
      /cach/i,
      /optim/i,
      /performance/i,
      /async/i,
      /await/i,
      /lazy\s+load/i,
      /debounce/i,
      /throttle/i,
      /memoiz/i,
      /index/i
    ];
    
    const foundPatterns = performancePatterns.filter(pattern => pattern.test(output));
    score += (foundPatterns.length / performancePatterns.length) * 0.4;
    
    // Check for potential performance issues
    const performanceIssues = [
      /for\s*\(.*in.*\)/i, // for-in loops can be slow
      /document\.getElementById/i, // Multiple DOM queries
      /\+\s*=.*string/i, // String concatenation in loops
      /nested.*loop/i
    ];
    
    const issues = performanceIssues.filter(pattern => pattern.test(output));
    score -= issues.length * 0.1;
    
    return Math.max(0, Math.min(1, score));
  }

  private assessMaintainability(output: string): number {
    let score = 0.5; // Base score
    
    // Check for maintainability indicators
    const maintainabilityPatterns = [
      /class\s+\w+/i,
      /interface\s+\w+/i,
      /function\s+\w+/i,
      /const\s+\w+/i,
      /\/\*\*.*\*\//s, // JSDoc comments
      /\/\/.*TODO/i,
      /\/\/.*FIXME/i,
      /modular/i,
      /reusable/i,
      /SOLID/i
    ];
    
    const foundPatterns = maintainabilityPatterns.filter(pattern => pattern.test(output));
    score += (foundPatterns.length / maintainabilityPatterns.length) * 0.4;
    
    // Check code complexity indicators
    const complexityIssues = [
      /if.*if.*if/i, // Nested conditions
      /function.*{[\s\S]{500,}/i, // Long functions
      /class.*{[\s\S]{1000,}/i // Large classes
    ];
    
    const issues = complexityIssues.filter(pattern => pattern.test(output));
    score -= issues.length * 0.15;
    
    return Math.max(0, Math.min(1, score));
  }

  private assessTestability(output: string): number {
    let score = 0.3; // Lower base score for testability
    
    // Check for testing indicators
    const testingPatterns = [
      /test/i,
      /spec/i,
      /mock/i,
      /stub/i,
      /jest/i,
      /mocha/i,
      /chai/i,
      /expect/i,
      /assert/i,
      /unit.*test/i,
      /integration.*test/i,
      /e2e.*test/i
    ];
    
    const foundPatterns = testingPatterns.filter(pattern => pattern.test(output));
    score += (foundPatterns.length / testingPatterns.length) * 0.5;
    
    // Check for testable code structure
    const testableStructure = [
      /pure.*function/i,
      /dependency.*injection/i,
      /interface/i,
      /abstract/i
    ];
    
    const structurePatterns = testableStructure.filter(pattern => pattern.test(output));
    score += (structurePatterns.length / testableStructure.length) * 0.2;
    
    return Math.max(0, Math.min(1, score));
  }

  private assessDocumentation(output: string): number {
    let score = 0.3; // Lower base score for documentation
    
    // Check for documentation elements
    const docPatterns = [
      /\/\*\*[\s\S]*?\*\//g, // JSDoc blocks
      /README/i,
      /documentation/i,
      /API.*doc/i,
      /@param/i,
      /@return/i,
      /@example/i,
      /##\s+[A-Z]/g, // Section headers
      /```[\s\S]*?```/g, // Code blocks
      /\*\s+@/g // JSDoc tags
    ];
    
    const foundPatterns = docPatterns.filter(pattern => pattern.test(output));
    score += (foundPatterns.length / docPatterns.length) * 0.6;
    
    // Check documentation quality
    const qualityIndicators = [
      /example/i,
      /usage/i,
      /parameter/i,
      /return/i,
      /throw/i,
      /see.*also/i
    ];
    
    const qualityPatterns = qualityIndicators.filter(pattern => pattern.test(output));
    score += (qualityPatterns.length / qualityIndicators.length) * 0.1;
    
    return Math.max(0, Math.min(1, score));
  }

  private assessAccuracy(output: string, problemStatement: string): number {
    const problemKeywords = this.extractKeywords(problemStatement);
    const outputKeywords = this.extractKeywords(output);
    const addressedKeywords = problemKeywords.filter(keyword =>
      outputKeywords.some(outKeyword =>
        outKeyword.includes(keyword) || keyword.includes(outKeyword)
      )
    );
    return problemKeywords.length > 0 ? addressedKeywords.length / problemKeywords.length : 1.0;
  }

  private assessClarity(output: string): number {
    const sentences = output.split(/[.!?]+/).filter(s => s.trim().length > 10);
    const avgSentenceLength = sentences.length > 0 ? sentences.reduce((sum, s) => sum + s.length, 0) / sentences.length : 0;
    const lengthScore = Math.max(0, 1 - (avgSentenceLength - 100) / 200);
    const structureScore = output.includes('##') ? 1.0 : 0.7;
    const listScore = output.includes('- ') || output.includes('1. ') ? 1.0 : 0.8;
    return (lengthScore + structureScore + listScore) / 3;
  }

  private assessActionability(output: string): number {
    const actionWords = ['implement', 'create', 'configure', 'install', 'run', 'execute', 'test', 'deploy'];
    const steps = output.match(/\d+\.\s+/g)?.length || 0;
    const actions = actionWords.filter(word =>
      output.toLowerCase().includes(word)
    ).length;
    const stepScore = Math.min(1.0, steps / 5);
    const actionScore = Math.min(1.0, actions / 3);
    return (stepScore + actionScore) / 2;
  }

  private assessContextRelevance(output: string, context: CognitiveContext): number {
    let relevanceScore = 0.5;
    const normalizedOutput = typeof output === 'string' ? output.toLowerCase() : String(output || '').toLowerCase();

    const workspaceLanguage = context.workspaceContext?.language;
    if (typeof workspaceLanguage === 'string' && workspaceLanguage.trim().length > 0) {
      const normalizedLanguage = workspaceLanguage.toLowerCase();
      if (normalizedOutput.includes(normalizedLanguage)) {
        relevanceScore += 0.2;
      }
    }

    const workspaceFramework = context.workspaceContext?.framework;
    if (typeof workspaceFramework === 'string' && workspaceFramework.trim().length > 0) {
      const normalizedFramework = workspaceFramework.toLowerCase();
      if (normalizedOutput.includes(normalizedFramework)) {
        relevanceScore += 0.2;
      }
    }

    const clientType = context.clientType;
    if (typeof clientType === 'string' && clientType.trim().length > 0) {
      const normalizedClientType = clientType.toLowerCase();
      if (normalizedOutput.includes(normalizedClientType)) {
        relevanceScore += 0.1;
      }
    }

    return Math.min(1.0, relevanceScore);
  }

  private extractKeywords(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3 && word.length < 20)
      .filter(word => !['this', 'that', 'with', 'from', 'they', 'have', 'will', 'been', 'said'].includes(word));
  }

  // =============================================================================
  // 🎯 HELPER METHODS FOR QUALITY ASSESSMENT
  // =============================================================================

  private calculateConfidence(metrics: QualityMetrics): number {
    // Calculate confidence based on consistency of metrics
    const scores = [
      metrics.completeness,
      metrics.accuracy,
      metrics.clarity,
      metrics.actionability,
      metrics.contextRelevance,
      metrics.security,
      metrics.performance,
      metrics.maintainability,
      metrics.testability,
      metrics.documentation
    ];
    
    const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length;
    const standardDeviation = Math.sqrt(variance);
    
    // Higher confidence when scores are consistent (low standard deviation)
    const consistencyScore = Math.max(0, 1 - standardDeviation);
    
    // Confidence also depends on overall quality
    const qualityScore = mean;
    
    // Combine consistency and quality for final confidence
    return (consistencyScore * 0.4 + qualityScore * 0.6);
  }

  private assessRiskLevel(metrics: QualityMetrics): 'low' | 'medium' | 'high' | 'critical' {
    const criticalThreshold = 0.6;
    const highThreshold = 0.7;
    const mediumThreshold = 0.8;
    
    // Check for critical risks
    if (metrics.security < criticalThreshold || metrics.overallScore < criticalThreshold) {
      return 'critical';
    }
    
    // Check for high risks
    if (metrics.security < highThreshold || 
        metrics.performance < highThreshold || 
        metrics.overallScore < highThreshold) {
      return 'high';
    }
    
    // Check for medium risks
    if (metrics.maintainability < mediumThreshold || 
        metrics.testability < mediumThreshold || 
        metrics.overallScore < mediumThreshold) {
      return 'medium';
    }
    
    return 'low';
  }

  private generateRecommendations(metrics: QualityMetrics, suggestions: OptimizationSuggestion[]): string[] {
    const recommendations: string[] = [];
    
    // Priority-based recommendations
    const highPrioritySuggestions = suggestions.filter(s => s.priority === 'high');
    if (highPrioritySuggestions.length > 0) {
      recommendations.push(`🚨 High Priority: Address ${highPrioritySuggestions.length} critical issues first`);
      highPrioritySuggestions.forEach(s => {
        recommendations.push(`   • ${s.description}`);
      });
    }
    
    // Overall quality recommendations
    if (metrics.overallScore < 0.7) {
      recommendations.push('📈 Focus on improving overall code quality through systematic refactoring');
    }
    
    // Security-specific recommendations
    if (metrics.security < 0.8) {
      recommendations.push('🔒 Implement comprehensive security review and testing procedures');
    }
    
    // Performance recommendations
    if (metrics.performance < 0.8) {
      recommendations.push('⚡ Conduct performance profiling and optimization');
    }
    
    // Testing recommendations
    if (metrics.testability < 0.8) {
      recommendations.push('🧪 Establish comprehensive testing strategy with automated CI/CD integration');
    }
    
    // Documentation recommendations
    if (metrics.documentation < 0.8) {
      recommendations.push('📚 Improve documentation coverage and quality for better maintainability');
    }
    
    // Confidence-based recommendations
    if (metrics.confidence < 0.7) {
      recommendations.push('🎯 Review and validate implementation approach for consistency');
    }
    
    return recommendations;
  }

  
  /**
   * Check if output contains placeholder code
   */
  private containsPlaceholderCode(output: string): boolean {
    return this.detectPlaceholderContent(output).length > 0;
  }

  /**
   * Detect placeholder indicators and return descriptive messages
   */
  private detectPlaceholderContent(output: string): string[] {
    const findings: string[] = [];

    const directPatterns: Array<{ pattern: RegExp; message: string }> = [
      { pattern: /TODO:/gi, message: 'TODO marker detected' },
      { pattern: /FIXME:/gi, message: 'FIXME marker detected' },
      { pattern: /\bplaceholder\b/gi, message: 'Placeholder keyword detected' },
      { pattern: /\bTBD\b/gi, message: 'TBD marker detected' },
      { pattern: /\bto\s+be\s+determined\b/gi, message: '"to be determined" phrase detected' },
      { pattern: /\blorem\s+ipsum\b/gi, message: 'Lorem ipsum filler text detected' },
      { pattern: /\bmock\b/gi, message: 'Mock keyword detected' },
      { pattern: /\bdummy\b/gi, message: 'Dummy keyword detected' }
    ];

    for (const { pattern, message } of directPatterns) {
      if (pattern.test(output)) {
        findings.push(message);
      }
    }

    const placeholderKeywords = [
      'placeholder',
      'todo',
      'tbd',
      'fill in',
      'sample',
      'example',
      'lorem',
      'ipsum',
      'mock',
      'dummy',
      'xxxx',
      '...'
    ];

    const bracketPattern = /(\[|\{)([^{}\[\]]{0,200})(\]|\})/g;
    let match: RegExpExecArray | null;
    while ((match = bracketPattern.exec(output)) !== null) {
      const fragment = match[2];
      if (!fragment || fragment.trim().length === 0) {
        continue;
      }

      const fragmentLower = fragment.toLowerCase();
      if (placeholderKeywords.some(keyword => fragmentLower.includes(keyword))) {
        const segment = match[0].length > 80 ? `${match[0].slice(0, 77)}...` : match[0];
        findings.push(`Placeholder-like fragment detected: ${segment}`);
      }
    }

    return Array.from(new Set(findings));
  }

  /**
   * Validate security compliance
   */
  private validateSecurityCompliance(output: string): boolean {
    const securityPatterns = [
      /password\s*=\s*["'][^"']*["']/gi,
      /api[_-]?key\s*=\s*["'][^"']*["']/gi,
      /secret\s*=\s*["'][^"']*["']/gi,
      /token\s*=\s*["'][^"']*["']/gi,
      /eval\s*\(/gi,
      /innerHTML\s*=/gi,
      /document\.write\s*\(/gi
    ];
    
    return !securityPatterns.some(pattern => pattern.test(output));
  }

  /**
   * Validate performance standards
   */
  private validatePerformanceStandards(output: string): boolean {
    const performanceIssues = [
      /for\s*\(.*in.*\)/gi, // for-in loops can be slow
      /while\s*\(true\)/gi, // infinite loops
      /setInterval\s*\(/gi, // potential memory leaks
      /setTimeout\s*\(.*,\s*0\)/gi // unnecessary timeouts
    ];
    
    return !performanceIssues.some(pattern => pattern.test(output));
  }

  /**
   * Validate documentation quality
   */
  private validateDocumentationQuality(output: string): boolean {
    // Check for basic documentation elements
    const hasComments = /\/\*[\s\S]*?\*\/|\/\/.*$/gm.test(output);
    const hasJSDoc = /@param|@returns|@description/gi.test(output);
    const hasReadme = /readme|documentation/gi.test(output);
    
    return hasComments || hasJSDoc || hasReadme || output.length < 100;
  }

  /**
   * Validate output against template requirements
   */
  private validateOutput(output: string, template: PromptTemplate): string[] {
    const errors: string[] = [];
    
    // Check minimum length
    if (output.length < 50) {
      errors.push('Output too short - minimum 50 characters required');
    }
    
    // Check for placeholder content
    const placeholderFindings = this.detectPlaceholderContent(output);
    errors.push(...placeholderFindings);
    
    // Check for required elements based on template type
    if (template.expectedOutputStructure) {
      const structure = template.expectedOutputStructure;
      if (structure.includes('code') && !output.includes('```')) {
        errors.push('Code blocks expected but not found');
      }
      if (structure.includes('documentation') && output.length < 200) {
        errors.push('Insufficient documentation length');
      }
    }
    
    return errors;
  }
}

// =============================================================================
// 🚀 EXPORT MAIN ENGINES
// =============================================================================

export const contextEngine = new ContextEngineeringEngine();
export const qualityEngine = new QualityAssessmentEngine();

export default {
  ContextEngineeringEngine,
  QualityAssessmentEngine,
  PROMPT_TEMPLATES,
  contextEngine,
  qualityEngine
};

// =============================================================================
// 🧠 Cognitive Architect - Base Prompt & Context Engineering System
// =============================================================================
// =============================================================================
// 📋 DOMAIN-SPECIFIC PROMPT TEMPLATES
// =============================================================================
export const PROMPT_TEMPLATES = {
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
    templates = PROMPT_TEMPLATES;
    contextHistory = new Map();
    learningPatterns = new Map();
    /**
     * Generate contextual prompt for a specific problem type and client
     */
    generateContextualPrompt(problemType, cognitiveContext, problemStatement) {
        const template = this.selectOptimalTemplate(problemType, cognitiveContext);
        const contextualizedPrompt = this.contextualizePrompt(template, cognitiveContext, problemStatement);
        const enhancedPrompt = this.addPersonalizationLayer(contextualizedPrompt, cognitiveContext);
        return enhancedPrompt;
    }
    /**
     * Select the most appropriate template based on problem type and context
     */
    selectOptimalTemplate(problemType, context) {
        // Direct match first
        if (this.templates[problemType]) {
            return this.templates[problemType];
        }
        // Domain-based matching
        const domainMatches = Object.values(this.templates).filter(t => t.domain === this.inferDomain(problemType, context));
        if (domainMatches.length > 0) {
            return domainMatches[0];
        }
        // Fallback to general problem solving
        return this.templates['problem-solving'];
    }
    /**
     * Contextualize prompt with specific problem and workspace information
     */
    contextualizePrompt(template, context, problemStatement) {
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
    addPersonalizationLayer(prompt, context) {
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
    populateContextFramework(framework, context) {
        let populatedFramework = framework;
        // Replace template variables with actual context values
        const replacements = {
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
    formatWorkspaceContext(workspace) {
        if (!workspace)
            return '';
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
    formatPreviousInsights(previousSessions) {
        if (previousSessions.length === 0)
            return '';
        return `
PREVIOUS SESSION INSIGHTS:
${previousSessions.slice(0, 3).map((insight, i) => `${i + 1}. ${insight}`).join('\n')}`;
    }
    /**
     * Infer domain from problem type and context
     */
    inferDomain(problemType, context) {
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
    estimateCodebaseSize(workspace) {
        if (!workspace)
            return 'unknown';
        const fileCount = workspace.recentFiles?.length || 0;
        if (fileCount > 100)
            return 'large';
        if (fileCount > 20)
            return 'medium';
        return 'small';
    }
    /**
     * Infer system scale from context
     */
    inferSystemScale(context) {
        if (context.workspaceContext?.framework?.includes('micro'))
            return 'distributed';
        if (context.workspaceContext?.projectType?.includes('enterprise'))
            return 'large';
        return 'medium';
    }
    /**
     * Learn from successful sessions to improve future prompting
     */
    recordSessionSuccess(sessionId, problemType, context, qualityScore) {
        const learningKey = `${problemType}-${context.clientType}`;
        if (!this.learningPatterns.has(learningKey)) {
            this.learningPatterns.set(learningKey, {
                successCount: 0,
                totalSessions: 0,
                avgQuality: 0,
                patterns: []
            });
        }
        const learning = this.learningPatterns.get(learningKey);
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
    getTemplate(templateId) {
        return this.templates[templateId];
    }
    /**
     * List all available templates
     */
    listTemplates() {
        return Object.values(this.templates);
    }
    /**
     * Add or update a template
     */
    addTemplate(template) {
        this.templates[template.id] = template;
    }
}
export class QualityAssessmentEngine {
    /**
     * Assess the quality of cognitive output against expected metrics
     */
    assessOutputQuality(output, template, problemStatement, context) {
        const metrics = {
            completeness: this.assessCompleteness(output, template),
            accuracy: this.assessAccuracy(output, problemStatement),
            clarity: this.assessClarity(output),
            actionability: this.assessActionability(output),
            contextRelevance: this.assessContextRelevance(output, context),
            overallScore: 0
        };
        // Calculate weighted overall score
        metrics.overallScore = (metrics.completeness * 0.25 +
            metrics.accuracy * 0.25 +
            metrics.clarity * 0.20 +
            metrics.actionability * 0.20 +
            metrics.contextRelevance * 0.10);
        return metrics;
    }
    assessCompleteness(output, template) {
        const expectedSections = template.expectedOutputStructure.match(/##\s+([^\n]+)/g) || [];
        const outputSections = output.match(/##\s+([^\n]+)/g) || [];
        if (expectedSections.length === 0)
            return 1.0;
        const matchedSections = expectedSections.filter(expected => outputSections.some(actual => actual.toLowerCase().includes(expected.replace('##', '').trim().toLowerCase())));
        return matchedSections.length / expectedSections.length;
    }
    assessAccuracy(output, problemStatement) {
        const problemKeywords = this.extractKeywords(problemStatement);
        const outputKeywords = this.extractKeywords(output);
        const addressedKeywords = problemKeywords.filter(keyword => outputKeywords.some(outKeyword => outKeyword.includes(keyword) || keyword.includes(outKeyword)));
        return problemKeywords.length > 0 ? addressedKeywords.length / problemKeywords.length : 1.0;
    }
    assessClarity(output) {
        const sentences = output.split(/[.!?]+/).filter(s => s.trim().length > 10);
        const avgSentenceLength = sentences.length > 0 ? sentences.reduce((sum, s) => sum + s.length, 0) / sentences.length : 0;
        const lengthScore = Math.max(0, 1 - (avgSentenceLength - 100) / 200);
        const structureScore = output.includes('##') ? 1.0 : 0.7;
        const listScore = output.includes('- ') || output.includes('1. ') ? 1.0 : 0.8;
        return (lengthScore + structureScore + listScore) / 3;
    }
    assessActionability(output) {
        const actionWords = ['implement', 'create', 'configure', 'install', 'run', 'execute', 'test', 'deploy'];
        const steps = output.match(/\d+\.\s+/g)?.length || 0;
        const actions = actionWords.filter(word => output.toLowerCase().includes(word)).length;
        const stepScore = Math.min(1.0, steps / 5);
        const actionScore = Math.min(1.0, actions / 3);
        return (stepScore + actionScore) / 2;
    }
    assessContextRelevance(output, context) {
        let relevanceScore = 0.5;
        if (context.workspaceContext?.language && output.toLowerCase().includes(context.workspaceContext.language.toLowerCase())) {
            relevanceScore += 0.2;
        }
        if (context.workspaceContext?.framework && output.toLowerCase().includes(context.workspaceContext.framework.toLowerCase())) {
            relevanceScore += 0.2;
        }
        if (output.toLowerCase().includes(context.clientType.toLowerCase())) {
            relevanceScore += 0.1;
        }
        return Math.min(1.0, relevanceScore);
    }
    extractKeywords(text) {
        return text
            .toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 3 && word.length < 20)
            .filter(word => !['this', 'that', 'with', 'from', 'they', 'have', 'will', 'been', 'said'].includes(word));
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
//# sourceMappingURL=BasePromptSystem.js.map
/**
 * MCP Prompt Executor for Cognitive Architect
 * 
 * Generates structured prompt messages that compose multiple tools
 * into complete workflows following MCP Prompts specification.
 */

import { PromptMessage, TextContent, ImageContent, EmbeddedResource } from '@modelcontextprotocol/sdk/types.js';
import { promptRegistry } from './PromptRegistry.js';

/**
 * Generate prompt messages for a specific workflow
 */
export async function generatePrompt(
  promptName: string,
  args: Record<string, string>
): Promise<{ messages: PromptMessage[]; description?: string }> {
  const metadata = promptRegistry.get(promptName);
  if (!metadata) {
    throw new Error(`Unknown prompt: ${promptName}`);
  }

  // Validate required arguments
  const requiredArgs = metadata.arguments?.filter(arg => arg.required) || [];
  for (const arg of requiredArgs) {
    if (!args[arg.name]) {
      throw new Error(`Missing required argument: ${arg.name}`);
    }
  }

  // Route to specific prompt generator
  switch (promptName) {
    case 'architect_system':
      return generateArchitectSystemPrompt(args);
    case 'refactor_codebase':
      return generateRefactorCodebasePrompt(args);
    case 'audit_dependencies':
      return generateAuditDependenciesPrompt(args);
    case 'modernize_stack':
      return generateModernizeStackPrompt(args);
    case 'generate_tests':
      return generateTestsPrompt(args);
    case 'code_review':
      return generateCodeReviewPrompt(args);
    case 'generate_documentation':
      return generateDocumentationPrompt(args);
    case 'explain_codebase':
      return generateExplainCodebasePrompt(args);
    case 'research_solution':
      return generateResearchSolutionPrompt(args);
    case 'benchmark_performance':
      return generateBenchmarkPerformancePrompt(args);
    case 'migrate_framework':
      return generateMigrateFrameworkPrompt(args);
    case 'convert_language':
      return generateConvertLanguagePrompt(args);
    case 'debug_issue':
      return generateDebugIssuePrompt(args);
    case 'diagnose_performance':
      return generateDiagnosePerformancePrompt(args);
    case 'setup_cicd':
      return generateSetupCICDPrompt(args);
    case 'containerize_app':
      return generateContainerizeAppPrompt(args);
    case 'create_tutorial':
      return generateCreateTutorialPrompt(args);
    case 'analyze_patterns':
      return generateAnalyzePatternsPrompt(args);
    case 'precog_consensus':
      return generatePrecogConsensusPrompt(args);
    case 'full_stack_build':
      return generateFullStackBuildPrompt(args);
    default:
      throw new Error(`Prompt generator not implemented: ${promptName}`);
  }
}

/**
 * Architect System Prompt
 */
async function generateArchitectSystemPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  const { requirements, constraints = 'standard budget and timeline', scale = 'medium scale (10K-100K users)' } = args;

  return {
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: `# System Architecture Design Request

## Requirements
${requirements}

## Constraints
${constraints}

## Scale
${scale}

## Workflow
Please execute this complete architecture workflow:

### Phase 1: Analysis & Research
1. Use \`cognitive_thinking\` to analyze the requirements and extract:
   - Core functional requirements
   - Non-functional requirements (performance, security, scalability)
   - Key constraints and trade-offs
   - Success criteria

2. Use \`search_libraries\` to research appropriate technologies for:
   - Backend framework
   - Database solution
   - Message queue/event system
   - Caching layer
   - API gateway

3. Use \`fetch_library_documentation\` for top 3 candidates in each category to understand:
   - Capabilities and limitations
   - Performance characteristics
   - Community support and maturity

### Phase 2: Architecture Design
4. Use \`cognitive_architect\` with \`enable_real_tools=true\` to:
   - Design complete system architecture
   - Select specific technologies based on research
   - Create deployment architecture
   - Estimate costs and timelines
   - Focus areas: ["architecture", "database", "deployment"]

### Phase 3: Documentation & Validation
5. Use \`write_to_file\` to generate:
   - Architecture diagram (Mermaid format)
   - Technology decision matrix
   - Deployment guide
   - Risk assessment

6. Use \`add_to_knowledge_base\` to persist:
   - Architecture decisions with rationale
   - Technology choices with trade-offs
   - Implementation roadmap

### Phase 4: Quality Assurance
7. Use \`precog_consensus\` (Agatha, Arthur, Dash) to validate:
   - Architecture quality and patterns
   - Workflow efficiency
   - Technology trend alignment

8. Use \`generate_minority_report\` to surface:
   - Consensus on recommended approach
   - Alternative perspectives
   - Risk mitigation strategies

## Expected Deliverables
- Detailed architecture document
- Technology stack with rationale
- Deployment architecture
- Implementation roadmap with phases
- Cost and timeline estimates
- Risk assessment with mitigations
- Minority report with multi-agent validation`
        } as TextContent
      }
    ]
  };
}

/**
 * Audit Dependencies Prompt
 */
async function generateAuditDependenciesPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  const { project_path, severity_threshold = 'moderate', auto_fix = 'false' } = args;

  return {
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: `# Comprehensive Dependency Audit

## Project
${project_path}

## Configuration
- Severity Threshold: ${severity_threshold}
- Auto-fix Safe Updates: ${auto_fix}

## Workflow

### Phase 1: Analysis
1. Use \`analyze_file_context\` on package.json/requirements.txt/pom.xml to understand:
   - Project type and ecosystem
   - Current dependency versions
   - Dev vs production dependencies

2. Use \`analyze_dependencies\` to:
   - Scan all dependencies recursively
   - Detect security vulnerabilities
   - Identify outdated packages
   - Find version conflicts

### Phase 2: Research & Planning
3. For each vulnerability with severity >= ${severity_threshold}:
   - Use \`fetch_library_documentation\` to understand the fix
   - Use \`check_update_safety\` to assess breaking changes
   - Use \`resolve_version_conflicts\` if conflicts exist

4. Use \`query_knowledge_base\` to check for:
   - Previous upgrade experiences
   - Known compatibility issues
   - Recommended migration paths

### Phase 3: Resolution
5. For packages flagged for update:
   ${auto_fix === 'true' ? `
   - Use \`install_package\` with \`validate=true\` for safe updates
   - Run tests after each update batch
   ` : `
   - Generate upgrade plan with risk assessment
   - Provide manual upgrade instructions
   `}

6. Use \`write_to_file\` to create:
   - Dependency audit report
   - Upgrade plan with priorities
   - Risk assessment per package
   - Test verification checklist

### Phase 4: Validation
7. Use \`cognitive_thinking\` to analyze:
   - Upgrade path complexity
   - Potential breaking changes
   - Testing requirements
   - Rollback strategy

8. Use \`add_to_knowledge_base\` to persist:
   - Audit findings
   - Upgrade decisions
   - Lessons learned

## Expected Deliverables
- Complete vulnerability report
- Prioritized upgrade plan
- Risk assessment per package
- Testing checklist
- Rollback procedures`
        } as TextContent
      }
    ]
  };
}

/**
 * Code Review Prompt
 */
async function generateCodeReviewPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  const { file_path, review_depth = 'standard', focus_areas = 'security,performance,maintainability' } = args;
  const areas = focus_areas.split(',').map(a => a.trim());

  return {
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: `# AI-Powered Code Review

## Target
${file_path}

## Configuration
- Review Depth: ${review_depth}
- Focus Areas: ${areas.join(', ')}

## Workflow

### Phase 1: Code Analysis
1. Use \`read_file\` to load the source code

2. Use \`analyze_file_context\` to extract:
   - Programming language and version
   - Imports and dependencies
   - Functions, classes, and exports
   - Code structure and patterns

3. Use \`cognitive_thinking\` to analyze:
   - Algorithm complexity
   - Design patterns used
   - Code smells
   - Best practices adherence

### Phase 2: Focused Reviews
${areas.map(area => `
#### ${area.charAt(0).toUpperCase() + area.slice(1)} Review
- Use \`query_knowledge_base\` for ${area} best practices
- Use \`search_libraries\` to find better alternatives if applicable
- Identify specific issues and anti-patterns
`).join('\n')}

### Phase 3: Recommendations
4. Use \`find_insertion_point\` and \`precise_edit\` to generate:
   - Specific code improvements
   - Refactoring suggestions
   - Performance optimizations

5. Use \`fetch_library_documentation\` for recommended libraries/patterns

### Phase 4: Report Generation
6. Use \`cognitive_architect\` to synthesize:
   - Overall code quality assessment
   - Prioritized list of improvements
   - Refactoring roadmap
   - Learning resources

7. Use \`write_to_file\` to create review report with:
   - Executive summary
   - Detailed findings per focus area
   - Code samples showing before/after
   - Action items with priorities

## Expected Deliverables
- Comprehensive review report
- Specific code improvements
- Priority action items
- Learning resources
- Refactoring examples`
        } as TextContent
      }
    ]
  };
}

/**
 * Research Solution Prompt
 */
async function generateResearchSolutionPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  const { problem, language = 'any', criteria = 'performance,community,learning-curve' } = args;

  return {
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: `# Technical Solution Research

## Problem
${problem}

## Preferences
- Language: ${language}
- Criteria: ${criteria}

## Workflow

### Phase 1: Problem Understanding
1. Use \`cognitive_thinking\` to:
   - Decompose the problem
   - Identify key requirements
   - Extract constraints
   - Define success criteria

### Phase 2: Discovery
2. Use \`search_libraries\` with multiple queries:
   - Direct problem match
   - Related patterns/approaches
   - Alternative solutions

3. For top 5 candidates, use \`fetch_library_documentation\` to understand:
   - Core capabilities
   - API surface
   - Performance characteristics
   - Community support

4. Use \`web_fetch\` to research:
   - GitHub stars/activity
   - Stack Overflow discussions
   - Benchmark comparisons
   - Production case studies

### Phase 3: Analysis
5. Use \`cognitive_architect\` to evaluate each solution against criteria:
   - Performance benchmarks
   - Community size/activity
   - Learning curve assessment
   - Long-term viability

6. Use \`start_thinking\` to:
   - Compare trade-offs
   - Identify best fit
   - Plan implementation approach

### Phase 4: Recommendation
7. Use \`write_to_file\` to create comparison matrix with:
   - Feature comparison
   - Performance benchmarks
   - Community metrics
   - Learning resources

8. Use \`add_to_knowledge_base\` to persist:
   - Research findings
   - Solution selection rationale
   - Implementation notes

## Expected Deliverables
- Solution comparison matrix
- Top 3 recommendations with rationale
- Implementation examples
- Getting started guide
- Learning resources`
        } as TextContent
      }
    ]
  };
}

/**
 * Precog Consensus Prompt
 */
async function generatePrecogConsensusPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  const { analysis_target, decision_context = '', urgency = 'medium' } = args;

  return {
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: `# Multi-Agent Consensus Analysis

## Analysis Target
${analysis_target}

## Context
${decision_context || 'No additional context provided'}

## Urgency
${urgency}

## Workflow

### Phase 1: Independent Agent Analysis
1. Run Agatha (Code Quality Agent):
   - Use \`cognitive_thinking\` focused on:
     * Code quality metrics
     * Security vulnerabilities
     * Best practices adherence
     * Technical debt assessment

2. Run Arthur (Workflow Agent):
   - Use \`cognitive_thinking\` focused on:
     * Developer productivity impact
     * Process efficiency
     * Team collaboration
     * Maintenance overhead

3. Run Dash (Trends Agent):
   - Use \`cognitive_thinking\` focused on:
     * Technology trends
     * Industry best practices
     * Future-proofing
     * Innovation opportunities

### Phase 2: Tool-Augmented Research
4. Each agent uses:
   - \`search_libraries\` for technology research
   - \`fetch_library_documentation\` for deep dives
   - \`query_knowledge_base\` for historical context
   - \`web_fetch\` for latest information

### Phase 3: Synthesis
5. Use \`generate_minority_report\` to:
   - Aggregate all three perspectives
   - Identify consensus areas
   - Highlight dissenting opinions
   - Surface hidden risks
   - Prioritize recommendations

6. Use \`cognitive_architect\` to:
   - Synthesize final recommendation
   - Create action plan
   - Assess risks and mitigations
   - Estimate effort and timeline

### Phase 4: Documentation
7. Use \`write_to_file\` to create:
   - Minority Report document
   - Decision matrix
   - Implementation roadmap
   - Risk register

8. Use \`add_to_knowledge_base\` to persist:
   - All agent perspectives
   - Consensus decision
   - Rationale and trade-offs

## Expected Deliverables
- Minority Report with multi-agent analysis
- Consensus recommendations
- Dissenting opinions (if any)
- Prioritized action plan
- Risk assessment and mitigations`
        } as TextContent
      }
    ]
  };
}

// Export generators for remaining prompts
// (Implement similar patterns for all other prompts)

async function generateRefactorCodebasePrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateModernizeStackPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateTestsPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateDocumentationPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateExplainCodebasePrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateBenchmarkPerformancePrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateMigrateFrameworkPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateConvertLanguagePrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateDebugIssuePrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateDiagnosePerformancePrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateSetupCICDPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateContainerizeAppPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateCreateTutorialPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateAnalyzePatternsPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

async function generateFullStackBuildPrompt(args: Record<string, string>): Promise<{ messages: PromptMessage[] }> {
  // TODO: Implement
  return { messages: [] };
}

/**
 * MCP Prompts Registry for Cognitive Architect
 * 
 * Provides templated workflows that compose multiple tools into
 * reusable, innovative capabilities following the MCP Prompts specification.
 * 
 * @see https://modelcontextprotocol.io/specification/2025-06-18/server/prompts
 */

import { Prompt, PromptMessage } from '@modelcontextprotocol/sdk/types.js';

/**
 * Prompt metadata for registration
 */
export interface PromptMetadata {
  name: string;
  description: string;
  arguments?: Array<{
    name: string;
    description: string;
    required: boolean;
  }>;
}

/**
 * Registry of all available prompts
 */
export class PromptRegistry {
  private prompts: Map<string, PromptMetadata> = new Map();

  constructor() {
    this.registerDefaultPrompts();
  }

  /**
   * Register all default prompts
   */
  private registerDefaultPrompts(): void {
    // Architecture & Design Prompts
    this.register({
      name: 'architect_system',
      description: 'Complete system architecture workflow: analyze requirements → design architecture → generate documentation → create deployment plan',
      arguments: [
        { name: 'requirements', description: 'System requirements or problem statement', required: true },
        { name: 'constraints', description: 'Budget, timeline, or technical constraints', required: false },
        { name: 'scale', description: 'Expected scale (users, requests/sec, data volume)', required: false }
      ]
    });

    this.register({
      name: 'refactor_codebase',
      description: 'Intelligent refactoring workflow: analyze code → identify patterns → suggest improvements → generate refactored code with tests',
      arguments: [
        { name: 'file_path', description: 'Path to file or directory to refactor', required: true },
        { name: 'focus', description: 'Refactoring focus: performance, readability, maintainability, or security', required: false },
        { name: 'target_language', description: 'Target language version or framework', required: false }
      ]
    });

    // Dependency & Security Prompts
    this.register({
      name: 'audit_dependencies',
      description: 'Comprehensive dependency audit: analyze all packages → detect vulnerabilities → resolve conflicts → generate upgrade plan with impact analysis',
      arguments: [
        { name: 'project_path', description: 'Path to project root', required: true },
        { name: 'severity_threshold', description: 'Minimum severity to report: low, moderate, high, critical', required: false },
        { name: 'auto_fix', description: 'Automatically fix safe updates (true/false)', required: false }
      ]
    });

    this.register({
      name: 'modernize_stack',
      description: 'Technology stack modernization: analyze current stack → research alternatives → plan migration → estimate effort and risks',
      arguments: [
        { name: 'current_stack', description: 'Current technologies (comma-separated)', required: true },
        { name: 'target_stack', description: 'Desired technologies or leave blank for recommendations', required: false },
        { name: 'migration_strategy', description: 'big-bang, strangler-fig, or parallel-run', required: false }
      ]
    });

    // Code Quality & Testing Prompts
    this.register({
      name: 'generate_tests',
      description: 'Intelligent test generation: analyze code → identify test scenarios → generate unit/integration tests → measure coverage',
      arguments: [
        { name: 'file_path', description: 'Path to source file', required: true },
        { name: 'test_type', description: 'unit, integration, e2e, or all', required: false },
        { name: 'framework', description: 'Testing framework preference', required: false }
      ]
    });

    this.register({
      name: 'code_review',
      description: 'AI-powered code review: analyze code → check patterns/anti-patterns → validate security → suggest improvements with examples',
      arguments: [
        { name: 'file_path', description: 'Path to file or PR diff', required: true },
        { name: 'review_depth', description: 'quick, standard, or thorough', required: false },
        { name: 'focus_areas', description: 'Comma-separated: security, performance, maintainability, accessibility', required: false }
      ]
    });

    // Documentation & Knowledge Prompts
    this.register({
      name: 'generate_documentation',
      description: 'Automated documentation: analyze codebase → extract APIs/types → generate markdown docs → create architecture diagrams',
      arguments: [
        { name: 'project_path', description: 'Path to project root', required: true },
        { name: 'doc_type', description: 'api, architecture, user-guide, or all', required: false },
        { name: 'output_format', description: 'markdown, html, or pdf', required: false }
      ]
    });

    this.register({
      name: 'explain_codebase',
      description: 'Codebase explanation workflow: analyze structure → identify patterns → generate overview → create onboarding guide',
      arguments: [
        { name: 'project_path', description: 'Path to project root', required: true },
        { name: 'audience', description: 'junior, mid-level, senior, or non-technical', required: false },
        { name: 'focus', description: 'architecture, data-flow, api-contracts, or deployment', required: false }
      ]
    });

    // Research & Discovery Prompts
    this.register({
      name: 'research_solution',
      description: 'Technical research workflow: understand problem → search libraries/docs → compare alternatives → recommend solution with examples',
      arguments: [
        { name: 'problem', description: 'Problem statement or requirement', required: true },
        { name: 'language', description: 'Programming language preference', required: false },
        { name: 'criteria', description: 'Selection criteria: performance, community, license, learning-curve', required: false }
      ]
    });

    this.register({
      name: 'benchmark_performance',
      description: 'Performance analysis: profile code → identify bottlenecks → suggest optimizations → generate benchmark report',
      arguments: [
        { name: 'file_path', description: 'Path to file or function to benchmark', required: true },
        { name: 'metric', description: 'time, memory, cpu, or all', required: false },
        { name: 'baseline', description: 'Baseline performance to compare against', required: false }
      ]
    });

    // Migration & Transformation Prompts
    this.register({
      name: 'migrate_framework',
      description: 'Framework migration: analyze current code → generate migration plan → transform code → update dependencies → test compatibility',
      arguments: [
        { name: 'source_framework', description: 'Current framework (e.g., React 17)', required: true },
        { name: 'target_framework', description: 'Target framework (e.g., React 18)', required: true },
        { name: 'migration_scope', description: 'full, incremental, or component-by-component', required: false }
      ]
    });

    this.register({
      name: 'convert_language',
      description: 'Language conversion: analyze source → preserve logic/patterns → generate target code → maintain type safety',
      arguments: [
        { name: 'source_file', description: 'Path to source file', required: true },
        { name: 'target_language', description: 'Target language', required: true },
        { name: 'preserve_style', description: 'Maintain original code style (true/false)', required: false }
      ]
    });

    // Debugging & Troubleshooting Prompts
    this.register({
      name: 'debug_issue',
      description: 'Intelligent debugging: analyze error → trace root cause → search knowledge base → suggest fixes with explanations',
      arguments: [
        { name: 'error_message', description: 'Error message or stack trace', required: true },
        { name: 'context_file', description: 'File where error occurred', required: false },
        { name: 'recent_changes', description: 'Recent code changes or commits', required: false }
      ]
    });

    this.register({
      name: 'diagnose_performance',
      description: 'Performance diagnosis: analyze metrics → identify degradation → correlate with changes → recommend optimizations',
      arguments: [
        { name: 'metric_type', description: 'response-time, throughput, memory, cpu', required: true },
        { name: 'time_range', description: 'Time range to analyze', required: false },
        { name: 'threshold', description: 'Performance threshold that was violated', required: false }
      ]
    });

    // Deployment & DevOps Prompts
    this.register({
      name: 'setup_cicd',
      description: 'CI/CD pipeline setup: analyze project → design pipeline → generate config files → document deployment process',
      arguments: [
        { name: 'project_path', description: 'Path to project root', required: true },
        { name: 'platform', description: 'github-actions, gitlab-ci, jenkins, or circleci', required: false },
        { name: 'environments', description: 'Comma-separated: dev, staging, production', required: false }
      ]
    });

    this.register({
      name: 'containerize_app',
      description: 'Containerization workflow: analyze app → generate Dockerfile → create docker-compose → optimize image size',
      arguments: [
        { name: 'project_path', description: 'Path to project root', required: true },
        { name: 'base_image', description: 'Preferred base image', required: false },
        { name: 'optimization_level', description: 'basic, standard, or aggressive', required: false }
      ]
    });

    // Knowledge & Learning Prompts
    this.register({
      name: 'create_tutorial',
      description: 'Tutorial generation: analyze topic → structure learning path → generate examples → create exercises',
      arguments: [
        { name: 'topic', description: 'Topic to create tutorial for', required: true },
        { name: 'skill_level', description: 'beginner, intermediate, or advanced', required: false },
        { name: 'format', description: 'step-by-step, video-script, or interactive', required: false }
      ]
    });

    this.register({
      name: 'analyze_patterns',
      description: 'Pattern analysis: scan codebase → identify design patterns → evaluate appropriateness → suggest alternatives',
      arguments: [
        { name: 'project_path', description: 'Path to project root', required: true },
        { name: 'pattern_type', description: 'creational, structural, behavioral, or all', required: false },
        { name: 'report_format', description: 'summary, detailed, or diagram', required: false }
      ]
    });

    // Multi-Agent Workflows
    this.register({
      name: 'precog_consensus',
      description: 'Multi-agent analysis: run Agatha (quality) + Arthur (workflow) + Dash (trends) → generate minority report → synthesize recommendations',
      arguments: [
        { name: 'analysis_target', description: 'What to analyze (code, architecture, decision)', required: true },
        { name: 'decision_context', description: 'Context for the decision being made', required: false },
        { name: 'urgency', description: 'low, medium, high, or critical', required: false }
      ]
    });

    this.register({
      name: 'full_stack_build',
      description: 'Complete app builder: architect system → generate backend → create frontend → setup database → configure deployment',
      arguments: [
        { name: 'app_description', description: 'Description of app to build', required: true },
        { name: 'tech_preferences', description: 'Preferred technologies (optional)', required: false },
        { name: 'deployment_target', description: 'cloud provider or platform', required: false }
      ]
    });
  }

  /**
   * Register a new prompt
   */
  register(metadata: PromptMetadata): void {
    this.prompts.set(metadata.name, metadata);
  }

  /**
   * Get all registered prompts
   */
  list(): PromptMetadata[] {
    return Array.from(this.prompts.values());
  }

  /**
   * Get a specific prompt by name
   */
  get(name: string): PromptMetadata | undefined {
    return this.prompts.get(name);
  }

  /**
   * Check if prompt exists
   */
  has(name: string): boolean {
    return this.prompts.has(name);
  }
}

// Global registry instance
export const promptRegistry = new PromptRegistry();

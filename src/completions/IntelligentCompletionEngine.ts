/**
 * 🎯 Intelligent Completion Engine
 * 
 * Provides AI-powered, context-aware completions for MCP prompts by integrating:
 * - Knowledge Base semantic search for historical successful patterns
 * - Precog Agent suggestions (Agatha, Arthur, Dash)
 * - File system scanning for real workspace paths
 * - Context7 library/framework search
 * - Usage analytics and learning from user selections
 */

import * as fs from 'fs';
import * as path from 'path';
import { PersistentKnowledgeBase } from '../../knowledge/KnowledgeBase.js';
import type { PrecogAgent } from '../../agents/precog-system.js';
import { searchLibraries } from '../../tools/context7-client.js';

// ============================================================================
// INTERFACES
// ============================================================================

export interface CompletionRequest {
  promptName: string;
  argumentName: string;
  currentValue: string;
  contextArgs: Record<string, any>;
  workspaceRoot?: string;
}

export interface CompletionResult {
  value: string;
  type: 'static' | 'knowledge' | 'precog' | 'filesystem' | 'context7' | 'learned';
  confidence: number;
  source: string;
  metadata?: Record<string, any>;
}

export interface UsageAnalytics {
  completionValue: string;
  promptName: string;
  argumentName: string;
  selectionCount: number;
  lastSelected: string;
  averageConfidence: number;
}

export interface PrecogCompletionSuggestion {
  agentId: string;
  agentName: string;
  suggestions: string[];
  confidence: number;
  reasoning: string;
}

// ============================================================================
// INTELLIGENT COMPLETION ENGINE
// ============================================================================

export class IntelligentCompletionEngine {
  private knowledgeBase: PersistentKnowledgeBase;
  private usageAnalytics: Map<string, UsageAnalytics> = new Map();
  private analyticsFile: string;
  private context7ApiKey: string;
  private precogAgents: Map<string, PrecogAgent> = new Map();

  constructor(
    knowledgeBase: PersistentKnowledgeBase,
    analyticsPath: string = './data/knowledge/completion_analytics.json',
    context7ApiKey?: string
  ) {
    this.knowledgeBase = knowledgeBase;
    this.analyticsFile = analyticsPath;
    this.context7ApiKey = context7ApiKey || process.env.CONTEXT7_API_KEY || '';
    this.loadAnalytics();
  }

  // ========================================================================
  // MAIN COMPLETION GENERATION
  // ========================================================================

  /**
   * Generate intelligent completions for a prompt argument
   */
  async generateCompletions(request: CompletionRequest): Promise<string[]> {
    const results: CompletionResult[] = [];

    // 1. Get static completions (baseline)
    const staticCompletions = await this.getStaticCompletions(request);
    results.push(...staticCompletions);

    // 2. Get knowledge-based completions (from historical data)
    const knowledgeCompletions = await this.getKnowledgeBasedCompletions(request);
    results.push(...knowledgeCompletions);

    // 3. Get Precog agent suggestions
    const precogCompletions = await this.getPrecogCompletions(request);
    results.push(...precogCompletions);

    // 4. Get file system completions (for file-related arguments)
    if (this.isFileRelatedArgument(request.argumentName) && request.workspaceRoot) {
      const fsCompletions = await this.getFileSystemCompletions(request);
      results.push(...fsCompletions);
    }

    // 5. Get Context7 library suggestions (for framework/library arguments)
    if (this.isLibraryRelatedArgument(request.argumentName)) {
      const context7Completions = await this.getContext7Completions(request);
      results.push(...context7Completions);
    }

    // 6. Apply usage analytics boost
    const rankedResults = this.applyUsageRanking(results, request);

    // 7. Filter by current value (fuzzy matching)
    const filtered = this.fuzzyFilter(rankedResults, request.currentValue);

    // 8. Deduplicate and sort by confidence
    const unique = this.deduplicateAndSort(filtered);

    return unique.map(r => r.value);
  }

  // ========================================================================
  // KNOWLEDGE BASE INTEGRATION
  // ========================================================================

  /**
   * Query knowledge base for successful patterns and architectures
   */
  private async getKnowledgeBasedCompletions(request: CompletionRequest): Promise<CompletionResult[]> {
    const results: CompletionResult[] = [];

    try {
      // Build semantic query based on prompt and argument
      const query = this.buildKnowledgeQuery(request);
      
      // Search knowledge base with semantic search
      const kbResults = await this.knowledgeBase.semanticSearch({
        query,
        topK: 10,
        threshold: 0.6,
        contextualFilters: {
          types: ['solution', 'pattern', 'fact'],
          confidenceMin: 0.7
        }
      });

      // Extract relevant values from results
      for (const result of kbResults) {
        const extracted = this.extractCompletionValues(result.entry.content, request);
        for (const value of extracted) {
          results.push({
            value,
            type: 'knowledge',
            confidence: result.similarity * 0.9, // Slightly lower than exact matches
            source: `KB Entry ${result.entry.id}`,
            metadata: {
              entryType: result.entry.type,
              tags: result.entry.metadata.tags,
              similarity: result.similarity
            }
          });
        }
      }
    } catch (error) {
      console.warn('Knowledge base completion search failed:', error);
    }

    return results;
  }

  /**
   * Build knowledge query from completion request
   */
  private buildKnowledgeQuery(request: CompletionRequest): string {
    const { promptName, argumentName, currentValue, contextArgs } = request;
    
    const queryParts: string[] = [];
    
    // Add prompt context
    if (promptName === 'architect_system') {
      queryParts.push('successful architecture design patterns');
    } else if (promptName === 'code_review') {
      queryParts.push('code quality standards and best practices');
    } else if (promptName === 'research_solution') {
      queryParts.push('proven technical solutions and approaches');
    }
    
    // Add argument-specific context
    if (argumentName === 'scale') {
      queryParts.push('scalability requirements user load capacity');
    } else if (argumentName === 'constraints') {
      queryParts.push('project constraints budget timeline compliance');
    } else if (argumentName === 'focus') {
      queryParts.push('code review focus areas security performance');
    } else if (argumentName === 'problem') {
      queryParts.push('technical challenges solutions implementations');
    }
    
    // Add current value as hint
    if (currentValue) {
      queryParts.push(currentValue);
    }
    
    // Add context from other arguments
    for (const [key, value] of Object.entries(contextArgs)) {
      if (value && typeof value === 'string') {
        queryParts.push(value);
      }
    }
    
    return queryParts.join(' ');
  }

  /**
   * Extract completion values from knowledge base content
   */
  private extractCompletionValues(content: any, request: CompletionRequest): string[] {
    const values: string[] = [];
    
    try {
      const contentStr = typeof content === 'string' ? content : JSON.stringify(content);
      
      // Extract based on argument type
      if (request.argumentName === 'scale') {
        // Look for user counts, load descriptions
        const scalePatterns = [
          /(\d+[KMB]?\+?\s*(?:users|concurrent|requests|connections))/gi,
          /(small|medium|large|enterprise)\s*scale/gi
        ];
        for (const pattern of scalePatterns) {
          const matches = contentStr.match(pattern);
          if (matches) values.push(...matches);
        }
      } else if (request.argumentName === 'constraints') {
        // Look for budget, timeline, compliance mentions
        const constraintPatterns = [
          /budget[:\s]+\$?[\d,]+(K|M)?/gi,
          /timeline[:\s]+\d+\s*(days|weeks|months|quarters)/gi,
          /(HIPAA|GDPR|SOC\s*2|PCI[\s-]DSS|ISO\s*\d+)\s*complian[ct]/gi
        ];
        for (const pattern of constraintPatterns) {
          const matches = contentStr.match(pattern);
          if (matches) values.push(...matches);
        }
      } else if (request.argumentName === 'focus') {
        // Look for quality attributes
        const focusKeywords = [
          'security', 'performance', 'scalability', 'maintainability',
          'reliability', 'accessibility', 'usability', 'testability'
        ];
        for (const keyword of focusKeywords) {
          if (contentStr.toLowerCase().includes(keyword)) {
            values.push(keyword.charAt(0).toUpperCase() + keyword.slice(1));
          }
        }
      }
    } catch (error) {
      console.warn('Failed to extract completion values:', error);
    }
    
    return [...new Set(values)].slice(0, 5); // Unique, max 5 per entry
  }

  // ========================================================================
  // PRECOG AGENT INTEGRATION
  // ========================================================================

  /**
   * Get completion suggestions from Precog agents
   */
  private async getPrecogCompletions(request: CompletionRequest): Promise<CompletionResult[]> {
    const results: CompletionResult[] = [];

    try {
      // Agatha: Pattern Recognition (architectural patterns, standards)
      if (request.promptName === 'architect_system' || request.promptName === 'code_review') {
        const agathaSuggestions = this.getAgathaSuggestions(request);
        results.push(...agathaSuggestions);
      }

      // Arthur: Workflow Optimization (efficiency, best practices)
      if (request.promptName === 'code_review' || request.argumentName === 'focus') {
        const arthurSuggestions = this.getArthurSuggestions(request);
        results.push(...arthurSuggestions);
      }

      // Dash: Technology Trends (modern frameworks, tools)
      if (request.promptName === 'research_solution' || request.promptName === 'architect_system') {
        const dashSuggestions = this.getDashSuggestions(request);
        results.push(...dashSuggestions);
      }
    } catch (error) {
      console.warn('Precog completion generation failed:', error);
    }

    return results;
  }

  /**
   * Agatha's suggestions: Architectural patterns and quality standards
   */
  private getAgathaSuggestions(request: CompletionRequest): CompletionResult[] {
    const suggestions: CompletionResult[] = [];

    if (request.argumentName === 'constraints') {
      // Agatha suggests quality standards
      const qualityStandards = [
        '99.9% uptime SLA required',
        '< 200ms API response time',
        'Zero-downtime deployment capability',
        'Automated testing coverage > 80%',
        'Security audit compliance required'
      ];
      
      for (const std of qualityStandards) {
        suggestions.push({
          value: std,
          type: 'precog',
          confidence: 0.85,
          source: 'Agatha (Quality Standards)',
          metadata: { agentId: 'agatha', specialty: 'patterns_and_architecture' }
        });
      }
    }

    if (request.argumentName === 'focus') {
      // Agatha suggests code review patterns
      const reviewPatterns = [
        'SOLID principles adherence',
        'Design pattern usage',
        'Code duplication (DRY violations)',
        'Error handling patterns',
        'Logging and observability'
      ];
      
      for (const pattern of reviewPatterns) {
        suggestions.push({
          value: pattern,
          type: 'precog',
          confidence: 0.88,
          source: 'Agatha (Review Patterns)',
          metadata: { agentId: 'agatha' }
        });
      }
    }

    return suggestions;
  }

  /**
   * Arthur's suggestions: Workflow efficiency and best practices
   */
  private getArthurSuggestions(request: CompletionRequest): CompletionResult[] {
    const suggestions: CompletionResult[] = [];

    if (request.argumentName === 'focus') {
      // Arthur suggests efficiency improvements
      const efficiencyFocus = [
        'Build time optimization',
        'CI/CD pipeline efficiency',
        'Development environment setup',
        'Code generation opportunities',
        'Documentation completeness'
      ];
      
      for (const focus of efficiencyFocus) {
        suggestions.push({
          value: focus,
          type: 'precog',
          confidence: 0.82,
          source: 'Arthur (Workflow Efficiency)',
          metadata: { agentId: 'arthur', specialty: 'workflow_optimization' }
        });
      }
    }

    return suggestions;
  }

  /**
   * Dash's suggestions: Modern technology trends
   */
  private getDashSuggestions(request: CompletionRequest): CompletionResult[] {
    const suggestions: CompletionResult[] = [];

    if (request.promptName === 'research_solution') {
      // Dash suggests trending solutions
      const trendingSolutions = [
        'Real-time collaboration with CRDT (Yjs, Automerge)',
        'Edge computing with Cloudflare Workers',
        'AI-powered features with LangChain',
        'Serverless architecture with AWS Lambda',
        'Container orchestration with Kubernetes',
        'GraphQL API with Apollo Server',
        'Micro-frontends with Module Federation'
      ];
      
      for (const solution of trendingSolutions) {
        suggestions.push({
          value: solution,
          type: 'precog',
          confidence: 0.78,
          source: 'Dash (Tech Trends)',
          metadata: { agentId: 'dash', specialty: 'technology_trends' }
        });
      }
    }

    if (request.argumentName === 'scale') {
      // Dash suggests modern scale approaches
      const modernScale = [
        'Serverless auto-scaling (pay-per-use)',
        'Edge CDN for global distribution',
        'Multi-region active-active setup',
        'Kubernetes horizontal pod autoscaling'
      ];
      
      for (const approach of modernScale) {
        suggestions.push({
          value: approach,
          type: 'precog',
          confidence: 0.80,
          source: 'Dash (Modern Scaling)',
          metadata: { agentId: 'dash' }
        });
      }
    }

    return suggestions;
  }

  // ========================================================================
  // FILE SYSTEM INTEGRATION
  // ========================================================================

  /**
   * Scan workspace for actual file paths
   */
  private async getFileSystemCompletions(request: CompletionRequest): Promise<CompletionResult[]> {
    const results: CompletionResult[] = [];

    if (!request.workspaceRoot) return results;

    try {
      let patterns: string[] = [];
      
      // Determine scan patterns based on argument
      if (request.argumentName === 'files' || request.argumentName === 'file_path') {
        // Get file extensions from context or use common ones
        const extensions = this.inferFileExtensions(request);
        patterns = extensions.map(ext => `**/*${ext}`);
      } else if (request.argumentName === 'directory' || request.argumentName === 'project_path') {
        patterns = ['**/'];
      }

      // Scan file system using glob synchronously then convert to array
      for (const pattern of patterns) {
        try {
          // Use glob.sync for synchronous operation
          const globModule = await import('glob');
          const files = globModule.sync(pattern, {
            cwd: request.workspaceRoot,
            ignore: ['**/node_modules/**', '**/dist/**', '**/.git/**', '**/build/**'],
            nodir: request.argumentName.includes('file')
          });

          for (const file of files.slice(0, 20)) { // Limit to 20 per pattern
            results.push({
              value: file,
              type: 'filesystem',
              confidence: 1.0,
              source: 'Workspace Scanner',
              metadata: { pattern, workspaceRoot: request.workspaceRoot }
            });
          }
        } catch (error) {
          console.warn(`File scan failed for pattern ${pattern}:`, error);
        }
      }
    } catch (error) {
      console.warn('File system completion scan failed:', error);
    }

    return results;
  }

  /**
   * Infer file extensions from request context
   */
  private inferFileExtensions(request: CompletionRequest): string[] {
    const extensions: string[] = [];
    const contextStr = JSON.stringify(request.contextArgs).toLowerCase();

    // Language-specific extensions
    if (contextStr.includes('typescript') || contextStr.includes('ts')) {
      extensions.push('.ts', '.tsx');
    }
    if (contextStr.includes('javascript') || contextStr.includes('js')) {
      extensions.push('.js', '.jsx');
    }
    if (contextStr.includes('python') || contextStr.includes('py')) {
      extensions.push('.py');
    }
    if (contextStr.includes('java')) {
      extensions.push('.java');
    }
    if (contextStr.includes('rust')) {
      extensions.push('.rs');
    }
    if (contextStr.includes('go') || contextStr.includes('golang')) {
      extensions.push('.go');
    }

    // Default to common code files if nothing specific
    if (extensions.length === 0) {
      extensions.push('.ts', '.js', '.tsx', '.jsx', '.py', '.java', '.go', '.rs');
    }

    return extensions;
  }

  // ========================================================================
  // CONTEXT7 INTEGRATION
  // ========================================================================

  /**
   * Get library/framework suggestions from Context7 API
   */
  private async getContext7Completions(request: CompletionRequest): Promise<CompletionResult[]> {
    const results: CompletionResult[] = [];

    if (!this.context7ApiKey) return results;

    try {
      const query = this.buildContext7Query(request);
      
      const { results: libraries } = await searchLibraries(query, undefined, this.context7ApiKey);
      for (const library of libraries.slice(0, 10)) {
        results.push({
          value: `${library.title} - ${library.description || 'Library'}`,
          type: 'context7',
          confidence: 0.85,
          source: 'Context7 API',
          metadata: { libraryId: library.id, popularity: library.stars }
        });
      }
    } catch (error) {
      console.warn('Context7 completion fetch failed:', error);
    }

    return results;
  }

  /**
   * Build Context7 search query
   */
  private buildContext7Query(request: CompletionRequest): string {
    const { currentValue, contextArgs, argumentName } = request;
    
    const queryParts: string[] = [];
    
    if (currentValue) {
      queryParts.push(currentValue);
    }
    
    // Add framework/language context
    for (const [key, value] of Object.entries(contextArgs)) {
      if (typeof value === 'string' && value.match(/(react|vue|angular|django|flask|spring|express)/i)) {
        queryParts.push(value);
      }
    }
    
    // Add argument-specific context
    if (argumentName === 'problem') {
      queryParts.push('library framework tool');
    }
    
    return queryParts.join(' ') || 'popular libraries';
  }

  // ========================================================================
  // USAGE ANALYTICS AND LEARNING
  // ========================================================================

  /**
   * Load usage analytics from disk
   */
  private loadAnalytics(): void {
    try {
      if (fs.existsSync(this.analyticsFile)) {
        const data = JSON.parse(fs.readFileSync(this.analyticsFile, 'utf8'));
        for (const [key, value] of Object.entries(data)) {
          this.usageAnalytics.set(key, value as UsageAnalytics);
        }
      }
    } catch (error) {
      console.warn('Failed to load completion analytics:', error);
    }
  }

  /**
   * Save usage analytics to disk
   */
  private saveAnalytics(): void {
    try {
      const dir = path.dirname(this.analyticsFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      const data = Object.fromEntries(this.usageAnalytics.entries());
      fs.writeFileSync(this.analyticsFile, JSON.stringify(data, null, 2));
    } catch (error) {
      console.warn('Failed to save completion analytics:', error);
    }
  }

  /**
   * Record completion selection by user
   */
  recordSelection(promptName: string, argumentName: string, selectedValue: string, confidence: number): void {
    const key = `${promptName}:${argumentName}:${selectedValue}`;
    
    const existing = this.usageAnalytics.get(key);
    if (existing) {
      existing.selectionCount++;
      existing.lastSelected = new Date().toISOString();
      existing.averageConfidence = (existing.averageConfidence + confidence) / 2;
    } else {
      this.usageAnalytics.set(key, {
        completionValue: selectedValue,
        promptName,
        argumentName,
        selectionCount: 1,
        lastSelected: new Date().toISOString(),
        averageConfidence: confidence
      });
    }
    
    this.saveAnalytics();
  }

  /**
   * Apply usage-based ranking boost to completions
   */
  private applyUsageRanking(results: CompletionResult[], request: CompletionRequest): CompletionResult[] {
    return results.map(result => {
      const key = `${request.promptName}:${request.argumentName}:${result.value}`;
      const analytics = this.usageAnalytics.get(key);
      
      if (analytics) {
        // Boost confidence based on usage
        const usageBoost = Math.min(0.15, analytics.selectionCount * 0.03);
        const recencyBoost = this.calculateRecencyBoost(analytics.lastSelected);
        
        return {
          ...result,
          confidence: Math.min(1.0, result.confidence + usageBoost + recencyBoost),
          type: 'learned' as const,
          metadata: {
            ...result.metadata,
            selectionCount: analytics.selectionCount,
            lastSelected: analytics.lastSelected
          }
        };
      }
      
      return result;
    });
  }

  /**
   * Calculate recency boost (more recent = higher boost)
   */
  private calculateRecencyBoost(lastSelected: string): number {
    const now = Date.now();
    const selected = new Date(lastSelected).getTime();
    const daysSince = (now - selected) / (1000 * 60 * 60 * 24);
    
    // Decay over 30 days
    if (daysSince < 1) return 0.05;
    if (daysSince < 7) return 0.03;
    if (daysSince < 30) return 0.01;
    return 0;
  }

  // ========================================================================
  // STATIC COMPLETIONS (Baseline)
  // ========================================================================

  /**
   * Get static baseline completions
   */
  private async getStaticCompletions(request: CompletionRequest): Promise<CompletionResult[]> {
    const { promptName, argumentName } = request;
    const results: CompletionResult[] = [];

    // Architect system completions
    if (promptName === 'architect_system') {
      if (argumentName === 'scale') {
        const scales = [
          '1K-10K users', '10K-100K users', '100K-1M users',
          '1M-10M users', '10M-100M users', '100M+ users',
          'Low latency (<50ms)', 'Medium latency (<200ms)', 'Standard latency (<500ms)',
          '99% uptime', '99.9% uptime', '99.99% uptime', '99.999% uptime'
        ];
        for (const scale of scales) {
          results.push({ value: scale, type: 'static', confidence: 0.7, source: 'Static Baseline' });
        }
      }
      
      if (argumentName === 'constraints') {
        const constraints = [
          'Budget $100K', 'Budget $500K', 'Budget $1M+',
          'Timeline 3 months', 'Timeline 6 months', 'Timeline 12 months',
          'AWS only', 'Azure only', 'GCP only', 'Multi-cloud',
          'HIPAA compliant', 'GDPR compliant', 'SOC 2 compliant',
          'Team size 2-5', 'Team size 5-10', 'Team size 10+'
        ];
        for (const constraint of constraints) {
          results.push({ value: constraint, type: 'static', confidence: 0.7, source: 'Static Baseline' });
        }
      }
    }

    // Code review completions
    if (promptName === 'code_review' && argumentName === 'focus') {
      const focuses = [
        'Security vulnerabilities', 'Performance bottlenecks', 'Code maintainability',
        'Test coverage', 'Error handling', 'Documentation quality'
      ];
      for (const focus of focuses) {
        results.push({ value: focus, type: 'static', confidence: 0.7, source: 'Static Baseline' });
      }
    }

    return results;
  }

  // ========================================================================
  // UTILITY METHODS
  // ========================================================================

  /**
   * Fuzzy filter results by current value
   */
  private fuzzyFilter(results: CompletionResult[], currentValue: string): CompletionResult[] {
    if (!currentValue || currentValue.trim().length === 0) {
      return results;
    }

    const lowerValue = currentValue.toLowerCase();
    return results.filter(result => 
      result.value.toLowerCase().includes(lowerValue)
    );
  }

  /**
   * Deduplicate and sort results by confidence
   */
  private deduplicateAndSort(results: CompletionResult[]): CompletionResult[] {
    const unique = new Map<string, CompletionResult>();
    
    for (const result of results) {
      const existing = unique.get(result.value);
      if (!existing || result.confidence > existing.confidence) {
        unique.set(result.value, result);
      }
    }
    
    return Array.from(unique.values())
      .sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Check if argument is file-related
   */
  private isFileRelatedArgument(argName: string): boolean {
    const fileArgs = ['files', 'file_path', 'directory', 'project_path', 'workspace'];
    return fileArgs.some(arg => argName.toLowerCase().includes(arg));
  }

  /**
   * Check if argument is library-related
   */
  private isLibraryRelatedArgument(argName: string): boolean {
    const libArgs = ['library', 'framework', 'dependency', 'package', 'tool'];
    return libArgs.some(arg => argName.toLowerCase().includes(arg));
  }

  /**
   * Get analytics summary
   */
  getAnalyticsSummary(): {
    totalSelections: number;
    mostPopularCompletions: UsageAnalytics[];
    completionsByPrompt: Record<string, number>;
  } {
    const analytics = Array.from(this.usageAnalytics.values());
    const totalSelections = analytics.reduce((sum, a) => sum + a.selectionCount, 0);
    
    const mostPopular = analytics
      .sort((a, b) => b.selectionCount - a.selectionCount)
      .slice(0, 10);
    
    const byPrompt: Record<string, number> = {};
    for (const a of analytics) {
      byPrompt[a.promptName] = (byPrompt[a.promptName] || 0) + a.selectionCount;
    }
    
    return {
      totalSelections,
      mostPopularCompletions: mostPopular,
      completionsByPrompt: byPrompt
    };
  }
}

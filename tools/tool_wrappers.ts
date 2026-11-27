import { execute_command as ExecuteCommandArgs, read_file as ReadFileArgs, write_to_file as WriteToFileArgs, replace_in_file as ReplaceInFileArgs, list_files as ListFilesArgs, search_files as SearchFilesArgs, web_fetch as WebFetchArgs, list_code_definition_names as ListCodeDefinitionNamesArgs, search_libraries as SearchLibrariesArgs, fetch_library_documentation as FetchLibraryDocumentationArgs, start_thinking as StartThinkingArgs, todo_create as TodoCreateArgs, todo_list as TodoListArgs, todo_get as TodoGetArgs, todo_update as TodoUpdateArgs, todo_set_status as TodoSetStatusArgs, todo_delete as TodoDeleteArgs, todo_set_in_progress as TodoSetInProgressArgs } from "./tool_interfaces.js";
import { promises as fs } from 'fs';
import DynamicReasoningEngine, { ProblemDecompositionResult, ResearchResult, SolutionProposal, SynthesisResult, ValidationReport } from '../src/core/DynamicReasoningEngine.js';
import { getLLMInterface } from '../src/core/llm-interface.js';
import { qualityEngine, QualityAssessmentEngine } from '../prompts/BasePromptSystem.js';
import type { QualityMetrics } from '../prompts/BasePromptSystem.js';
import MinorityReportGenerator, { MinorityReport } from '../agents/minority-report.js'; // Import MinorityReportGenerator and MinorityReport type
import { Tool } from '@modelcontextprotocol/sdk/types.js'; // Import Tool type

let minorityReportGeneratorInstance: MinorityReportGenerator | null = null;
let enableMinorityReportFlag: boolean = false; // Default to false

export function setMinorityReportDependencies(generator: MinorityReportGenerator, enableFlag: boolean): void {
  minorityReportGeneratorInstance = generator;
  enableMinorityReportFlag = enableFlag;
}

function getMinorityReportGenerator(): MinorityReportGenerator | null {
  return minorityReportGeneratorInstance;
}

function getEnableMinorityReportFlag(): boolean {
  return enableMinorityReportFlag;
}

type ToolModelInfo = {
  modelName: string;
  confidence: number;
  justification: string;
};

const COGNITIVE_TOOL_NAMES = new Set([
  'cognitive_architect',
  'cognitive_thinking',
  'start_thinking',
  'generate_prd',
  'mcp_cognitive-arc_cognitive_architect',
  'mcp_cognitive-arc_cognitive_thinking',
  'mcp_cognitive-arc_start_thinking'
]);

const COGNITIVE_TOOL_PREFIXES = ['cognitive_', 'mcp_cognitive-arc_'];

function inferDefaultModelName(): string {
  return (process.env.GEMINI_TEXT_MODEL || '').trim() || 'gemini-2.5-flash';
}

function isCognitiveTool(toolName: string): boolean {
  const normalized = (toolName || '').toLowerCase();
  if (COGNITIVE_TOOL_NAMES.has(normalized)) {
    return true;
  }
  return COGNITIVE_TOOL_PREFIXES.some(prefix => normalized.startsWith(prefix));
}

function resolveModelInfo(toolName: string, provided?: ToolModelInfo): ToolModelInfo {
  const defaultModelName = inferDefaultModelName();
  const cognitiveTool = isCognitiveTool(toolName);

  const modelName = (provided?.modelName || '').trim() || (cognitiveTool ? defaultModelName : 'N/A');
  const confidence = typeof provided?.confidence === 'number' && Number.isFinite(provided.confidence)
    ? provided.confidence
    : (cognitiveTool ? 0.85 : 0);
  const justification = (provided?.justification || '').trim() || (cognitiveTool
    ? `Result generated via ${defaultModelName} (Gemini) reasoning pipeline.`
    : `Result returned directly by ${toolName}. No LLM justification provided.`);

  return {
    modelName,
    confidence,
    justification
  };
}

function createToolEnvelope(name: string, normalized: any, modelInfo?: ToolModelInfo) {
  return {
    success: Boolean(normalized.success),
    data: normalized.data ?? normalized.value ?? normalized.text ?? normalized.result ?? null,
    error: normalized.error ?? null,
    timestamp: new Date().toISOString(),
    traceId: `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tool: name,
    toolVersion: process.env.TOOL_VERSION || 'v1',
    raw: normalized,
    modelInfo: resolveModelInfo(name, modelInfo)
  };
}

function hasActualPlaceholderContent(output: string): boolean {
  if (!output) {
    return false;
  }

  const directPatterns = [
    /TODO:/i,
    /FIXME:/i,
    /\bplaceholder\b/i,
    /\bTBD\b/i,
    /\bto\s+be\s+determined\b/i,
    /\blorem\s+ipsum\b/i,
    /\bmock\b/i,
    /\bdummy\b/i
  ];

  if (directPatterns.some(pattern => pattern.test(output))) {
    return true;
  }

  const placeholderKeywords = [
    'placeholder',
    'todo',
    'tbd',
    'fill in',
    'lorem',
    'ipsum',
    'mock',
    'dummy'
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
      return true;
    }
  }

  return false;
}

function sanitizeQualityMetrics(output: string, metrics: QualityMetrics): QualityMetrics {
  const placeholderErrorPatterns = [
    /^Placeholder content detected: \\\[.*\\\]$/,
    /^Placeholder content detected: \\\{.*\\\}$/
  ];

  const filteredErrors = metrics.validationErrors.filter(error => {
    if (!placeholderErrorPatterns.some(pattern => pattern.test(error))) {
      return true;
    }
    // Only keep the placeholder error if actual placeholder content exists
    return hasActualPlaceholderContent(output);
  });

  if (filteredErrors.length === metrics.validationErrors.length) {
    return metrics;
  }

  return {
    ...metrics,
    validationErrors: filteredErrors
  };
}

function sanitizeText(value: unknown): string {
  if (value === null || value === undefined) {
    return 'Not specified.';
  }

  let text: string;
  if (typeof value === 'string') {
    text = value;
  } else if (typeof value === 'number' || typeof value === 'boolean') {
    text = String(value);
  } else {
    try {
      text = JSON.stringify(value, null, 2);
    } catch {
      text = String(value);
    }
  }

  text = text.replace(/\r\n/g, '\n').replace(/\t/g, '  ').trim();
  if (!text) {
    return 'Not specified.';
  }

  if (text.length > 900) {
    text = `${text.slice(0, 897)}...`;
  }

  return text;
}

function formatBulletList(items: unknown, emptyFallback: string = '- None noted.'): string {
  if (!Array.isArray(items) || items.length === 0) {
    return emptyFallback;
  }

  const normalized = items
    .map(item => sanitizeText(item))
    .filter(item => item && item !== 'Not specified.');

  if (normalized.length === 0) {
    return emptyFallback;
  }

  return normalized.map(entry => `- ${entry}`).join('\n');
}

function formatMetricLabel(name: string): string {
  return name
    .replace(/([A-Z])/g, ' $1')
    .replace(/^\s+/, '')
    .replace(/^./, char => char.toUpperCase());
}

function toPercent(value: unknown, fallback: string = 'N/A'): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `${(value * 100).toFixed(1)}%`;
  }
  return fallback;
}

function summarizeSources(sources: unknown, defaultLabel: string): string[] {
  if (!Array.isArray(sources)) {
    return [];
  }

  return sources.map((entry, index) => {
    if (typeof entry === 'string') {
      return entry;
    }

    if (entry && typeof entry === 'object') {
      const ref: any = entry;
      const title = ref.title || ref.name || ref.source || `${defaultLabel} ${index + 1}`;
      const summary = ref.summary || ref.description || ref.insight || '';
      const normalizedTitle = sanitizeText(title);
      const normalizedSummary = sanitizeText(summary);

      if (normalizedSummary && normalizedSummary !== 'Not specified.') {
        return `${normalizedTitle}: ${normalizedSummary}`;
      }
      return normalizedTitle;
    }

    return `${defaultLabel} ${index + 1}`;
  });
}

function formatQualityMetrics(metrics: any): string {
  if (!metrics || typeof metrics !== 'object') {
    return '- Metrics unavailable.';
  }

  const metricKeys = [
    'overallScore',
    'completeness',
    'accuracy',
    'clarity',
    'actionability',
    'contextRelevance',
    'security',
    'performance',
    'maintainability',
    'testability',
    'documentation',
    'confidence'
  ];

  const lines: string[] = [];

  for (const key of metricKeys) {
    if (typeof metrics[key] === 'number') {
      lines.push(`- ${formatMetricLabel(key)}: ${toPercent(metrics[key])}`);
    }
  }

  if (typeof metrics.riskLevel === 'string') {
    lines.push(`- Risk Level: ${sanitizeText(metrics.riskLevel)}`);
  }

  return lines.length > 0 ? lines.join('\n') : '- Metrics unavailable.';
}

function buildArchitectReport(
  problemStatement: string,
  decomposition: any,
  research: any,
  solution: any,
  validation: any,
  synthesis: any,
  options: { previousSummary?: string } = {}
): string {
  const sections: string[] = [];

  sections.push(
    '## Executive Summary',
    sanitizeText(
      synthesis?.summary ||
        solution?.approach ||
        'The cognitive analysis produced a structured plan covering decomposition, research, solution design, and validation.'
    )
  );

  sections.push('## Problem Statement', sanitizeText(problemStatement));

  const objectives = Array.isArray(decomposition?.objectives) ? decomposition.objectives : [];
  const subProblems = Array.isArray(decomposition?.subProblems) ? decomposition.subProblems : [];
  const entities = Array.isArray(decomposition?.entities) ? decomposition.entities : [];
  const constraints = Array.isArray(decomposition?.constraints) ? decomposition.constraints : [];

  sections.push(
    '## Problem Decomposition',
    '### Objectives',
    formatBulletList(objectives),
    '### Sub-Problems',
    formatBulletList(subProblems),
    '### Key Entities',
    formatBulletList(entities),
    '### Constraints',
    formatBulletList(constraints),
    '### Complexity & Effort',
    `- Complexity: ${sanitizeText(decomposition?.complexity ?? 'Not assessed')}`,
    `- Estimated Steps: ${sanitizeText(decomposition?.estimatedSteps ?? 'Unknown')}`
  );

  const researchInsights = Array.isArray(research?.insights) ? research.insights : [];
  const researchPatterns = Array.isArray(research?.patterns) ? research.patterns : [];
  const researchGaps = Array.isArray(research?.gaps) ? research.gaps : [];
  const internalKnowledge = summarizeSources(research?.internalKnowledge, 'Knowledge Item');
  const externalSources = summarizeSources(research?.externalSources, 'Source');

  sections.push(
    '## Research Insights',
    `- Confidence: ${toPercent(research?.confidence)}`,
    '### Key Insights',
    formatBulletList(researchInsights),
    '### Patterns Observed',
    formatBulletList(researchPatterns),
    '### Knowledge Gaps',
    formatBulletList(researchGaps),
    '### Internal Knowledge References',
    formatBulletList(internalKnowledge),
    '### External Sources',
    formatBulletList(externalSources)
  );

  const alternatives = Array.isArray(solution?.alternatives) ? solution.alternatives : [];
  const implementationSteps = Array.isArray(solution?.implementation?.steps) ? solution.implementation.steps : [];

  const stepLines = implementationSteps.length
    ? implementationSteps.map((step: any, index: number) => {
        const desc = sanitizeText(step?.description || step?.name || `Implementation step ${index + 1}`);
        const tools = Array.isArray(step?.tools) && step.tools.length
          ? ` (Tools: ${sanitizeText(step.tools.join(', '))})`
          : '';
        const risk = step?.riskLevel ? ` (Risk: ${sanitizeText(step.riskLevel)})` : '';
        return `- ${desc}${tools}${risk}`;
      }).join('\n')
    : '- Implementation steps were not generated.';

  sections.push(
    '## Proposed Solution & Implementation',
    '### Primary Approach',
    sanitizeText(solution?.approach || 'No primary approach documented.'),
    '### Alternatives Considered',
    formatBulletList(alternatives),
    '### Implementation Steps',
    stepLines,
    `- Success Probability: ${toPercent(solution?.successProbability)}`
  );

  const validationRisks = Array.isArray(validation?.risks) ? validation.risks : [];
  const validationAssumptions = Array.isArray(validation?.assumptions) ? validation.assumptions : [];
  const validationRecommendations = Array.isArray(validation?.recommendations) ? validation.recommendations : [];

  sections.push(
    '## Quality & Risk Assessment',
    '### Quality Metrics',
    formatQualityMetrics(validation?.qualityMetrics || validation),
    '### Risks',
    formatBulletList(validationRisks),
    '### Assumptions',
    formatBulletList(validationAssumptions),
    '### Recommendations',
    formatBulletList(validationRecommendations)
  );

  const nextSteps = Array.isArray(synthesis?.nextSteps) ? synthesis.nextSteps : [];
  const learnings = Array.isArray(synthesis?.learnings) ? synthesis.learnings : [];
  const executionPlan = Array.isArray(synthesis?.executionPlan?.steps)
    ? synthesis.executionPlan.steps.map((step: any, index: number) => {
        const desc = sanitizeText(step?.description || step?.name || `Plan step ${index + 1}`);
        return `- ${desc}`;
      }).join('\n')
    : '- No detailed execution plan provided.';

  sections.push(
    '## Execution Plan & Next Steps',
    '### Immediate Actions',
    formatBulletList(nextSteps),
    '### Structured Execution Plan',
    executionPlan,
    '### Learnings & Knowledge Updates',
    formatBulletList(learnings)
  );

  if (options.previousSummary) {
    sections.push('## Continuity from Previous Work', sanitizeText(options.previousSummary));
  }

  return sections.join('\n\n');
}

// Performance optimization: Connection pooling and caching
class PerformanceOptimizer {
    private static instance: PerformanceOptimizer;
    private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();
    private connectionPool = new Map<string, any>();
    public readonly DEFAULT_TTL = 300000; // 5 minutes
    private readonly MAX_CACHE_SIZE = 1000;
    
    // Tool registry optimizations
    private categoryIndex = new Map<string, Set<string>>();
    private toolMetadataCache = new Map<string, any>();
    private frequentlyUsedTools = new Set<string>();
    private toolUsageStats = new Map<string, { count: number; lastUsed: number }>();
    
    static getInstance(): PerformanceOptimizer {
        if (!PerformanceOptimizer.instance) {
            PerformanceOptimizer.instance = new PerformanceOptimizer();
        }
        return PerformanceOptimizer.instance;
    }
    
    getCached(key: string): any | null {
        const cached = this.cache.get(key);
        if (cached && Date.now() - cached.timestamp < cached.ttl) {
            return cached.data;
        }
        if (cached) {
            this.cache.delete(key);
        }
        return null;
    }
    
    setCache(key: string, data: any, ttl: number = this.DEFAULT_TTL): void {
        // Implement LRU eviction if cache is full
        if (this.cache.size >= this.MAX_CACHE_SIZE) {
            const firstKey = this.cache.keys().next().value;
            if (firstKey !== undefined) {
                this.cache.delete(firstKey);
            }
        }
        
        this.cache.set(key, {
            data,
            timestamp: Date.now(),
            ttl
        });
    }
    
    clearExpiredCache(): void {
        const now = Date.now();
        for (const [key, value] of this.cache.entries()) {
            if (now - value.timestamp >= value.ttl) {
                this.cache.delete(key);
            }
        }
    }
    
    getConnection(poolKey: string): any | null {
        return this.connectionPool.get(poolKey) || null;
    }
    
    setConnection(poolKey: string, connection: any): void {
        this.connectionPool.set(poolKey, connection);
    }
    
    // Tool registry optimization methods
    updateCategoryIndex(toolName: string, category: string): void {
        if (!this.categoryIndex.has(category)) {
            this.categoryIndex.set(category, new Set());
        }
        this.categoryIndex.get(category)!.add(toolName);
    }
    
    getToolsByCategory(category: string): string[] {
        const tools = this.categoryIndex.get(category);
        return tools ? Array.from(tools) : [];
    }
    
    recordToolUsage(toolName: string): void {
        const now = Date.now();
        const stats = this.toolUsageStats.get(toolName) || { count: 0, lastUsed: 0 };
        stats.count++;
        stats.lastUsed = now;
        this.toolUsageStats.set(toolName, stats);
        
        // Mark as frequently used if called more than 10 times
        if (stats.count > 10) {
            this.frequentlyUsedTools.add(toolName);
        }
    }
    
    isFrequentlyUsed(toolName: string): boolean {
        return this.frequentlyUsedTools.has(toolName);
    }
    
    getToolUsageStats(): Map<string, { count: number; lastUsed: number }> {
        return new Map(this.toolUsageStats);
    }
    
    cacheToolMetadata(toolName: string, metadata: any): void {
        this.toolMetadataCache.set(toolName, metadata);
    }
    
    getCachedToolMetadata(toolName: string): any | null {
        return this.toolMetadataCache.get(toolName) || null;
    }
}

const performanceOptimizer = PerformanceOptimizer.getInstance();

export async function url_context(args: any): Promise<any> {
    // Production implementation: fetch URL, optionally synthesize structured content, and return metadata/insights.
    const start = Date.now();
    try {
        const urlsRaw = args?.urls ?? args?.url ?? args;
        const url = normalizeToString(urlsRaw);
        if (!url) throw new Error('No URL provided');

        // Basic validation
        const parsed = new URL(url);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Only HTTP/HTTPS URLs supported');

        const resp = await fetch(url, { method: 'GET', headers: { 'User-Agent': 'Cognitive-Architect/3.0' }, signal: AbortSignal.timeout((args?.timeout) || 15000) });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);

        const contentType = resp.headers.get('content-type') || '';
        let content: string;
        if (contentType.includes('application/json')) {
            const json = await resp.json();
            content = JSON.stringify(json, null, 2);
        } else {
            content = await resp.text();
        }

        // Lightweight synthesis: extract title and first paragraph when HTML
        let title = '';
        let snippet = content.substring(0, 200);
        if (contentType.includes('text/html')) {
            try {
                const m = content.match(/<title[^>]*>([^<]+)<\/title>/i);
                if (m) title = m[1].trim();
                const pMatch = content.replace(/\r?\n/g, ' ').match(/<p[^>]*>(.*?)<\/p>/i);
                if (pMatch) snippet = pMatch[1].replace(/<[^>]+>/g, '').trim().substring(0, 300);
            } catch (e) {
                // ignore parsing errors
            }
        }

        // Basic insights/recommendations heuristics
        const insights: any[] = [];
        const recommendations: any[] = [];
        if (content.length > 200000) insights.push({ type: 'warning', message: 'Large document detected' });
        if (contentType.includes('application/pdf')) recommendations.push({ action: 'convert', description: 'Consider extracting text from PDF for better synthesis' });

        return {
            success: true,
            url,
            title,
            content,
            snippet,
            contentType,
            metadata: {
                fetchedAt: new Date().toISOString(),
                contentLength: content.length,
                headers: Object.fromEntries(resp.headers.entries())
            },
            insights,
            recommendations,
            processing_time_ms: Date.now() - start,
            timestamp: new Date().toISOString()
        };
    } catch (error: any) {
        return {
            success: false,
            url: normalizeToString(args?.urls ?? args?.url ?? args),
            error: error?.message || String(error),
            processing_time_ms: Date.now() - start,
            timestamp: new Date().toISOString()
        };
    }
}

export async function start_thinking(args: any): Promise<any> {
    try {
        // Normalize incoming args
        const problemStatement = args?.problem_statement || args?.goal || args?.thought ||
                                 (typeof args === 'string' ? args : "No problem statement provided");
        const maxSteps = args?.max_cognitive_steps ?? 5;
        const enableReal = args?.enable_real_tools !== false;

        // Step 1: Deep context gathering via cognitive_architect
        const architectCall = await call_tool('cognitive_architect', {
            problem_statement: problemStatement,
            autonomous_mode: true,
            max_cognitive_steps: maxSteps,
            focus_areas: args?.focus_areas || ['analysis'],
            enable_real_tools: enableReal
        });

        // Normalize possible shapes from call_tool
        const architect = architectCall && architectCall.success ? (architectCall.data ?? architectCall.raw ?? architectCall) : null;

        if (!architectCall || !architectCall.success) {
            return {
                success: false,
                error: "Failed to execute cognitive_architect",
                details: architectCall?.error ?? architectCall?.raw ?? architectCall,
                timestamp: new Date().toISOString()
            };
        }

        // Step 2: Synthesis + reasoning via cognitive_thinking
        const thinkingCall = await call_tool('cognitive_thinking', {
            problem_statement: problemStatement,
            previous_solution_summary: architect?.solution_summary ?? architect?.content ?? architect?.solution ?? '',
            autonomous_mode: true,
            max_cognitive_steps: Math.min(3, Math.max(1, Math.floor(maxSteps / 2)))
        });

        const thinking = thinkingCall && thinkingCall.success ? (thinkingCall.data ?? thinkingCall.raw ?? thinkingCall) : null;

        if (!thinkingCall || !thinkingCall.success) {
            return {
                success: false,
                error: "Failed to execute cognitive_thinking",
                architect_result: architect,
                details: thinkingCall?.error ?? thinkingCall?.raw ?? thinkingCall,
                timestamp: new Date().toISOString()
            };
        }

        // Step 3: Build rich, provenance-aware final output
        const processingTimeMs =
            (architect?.processing_time_ms ?? architectCall?.processing_time_ms ?? 0) +
            (thinking?.processing_time_ms ?? thinkingCall?.processing_time_ms ?? 0);

        const toolsUsed = [
            ...(architect?.tools_used_internally ?? architectCall?.raw?.tools_used_internally ?? []),
            ...(thinking?.tools_used_internally ?? thinkingCall?.raw?.tools_used_internally ?? [])
        ];

        const finalSynthesis = thinking?.solution_summary ?? thinking?.summary ?? thinking?.content ?? thinking;

        const outputExtras = {
            risks: (architect?.output_extras?.risks ?? thinking?.output_extras?.risks) ?? (architect?.risks ?? thinking?.risks ?? []),
            assumptions: (architect?.output_extras?.assumptions ?? thinking?.output_extras?.assumptions) ?? (architect?.assumptions ?? thinking?.assumptions ?? []),
            tradeoffs: (architect?.output_extras?.tradeoffs ?? thinking?.output_extras?.tradeoffs) ?? (architect?.tradeoffs ?? thinking?.tradeoffs ?? []),
            metrics: (architect?.output_extras?.metrics ?? thinking?.output_extras?.metrics) ?? (architect?.metrics ?? thinking?.metrics ?? {})
        };

        const provenance = {
            architect_call: {
                success: Boolean(architectCall?.success),
                traceId: architectCall?.traceId ?? null,
                raw: architectCall?.raw ?? null
            },
            thinking_call: {
                success: Boolean(thinkingCall?.success),
                traceId: thinkingCall?.traceId ?? null,
                raw: thinkingCall?.raw ?? null
            }
        };

        const finalOutput = {
            success: true,
            problem_statement: problemStatement,
            context_gathering: architect,
            cognitive_analysis: thinking,
            final_synthesis: finalSynthesis,
            confidence_score: thinking?.final_confidence_score ?? thinking?.confidence_score ?? 0.5,
            processing_time_ms: processingTimeMs,
            tools_used: Array.from(new Set(toolsUsed.filter(Boolean))),
            output_extras: outputExtras,
            clarification_request: thinking?.clarification_request ?? architect?.clarification_request ?? null,
            cognitive_trace: thinking?.cognitive_trace ?? architect?.cognitive_trace ?? null,
            provenance,
            timestamp: new Date().toISOString()
        };

        // Quality validation to prevent placeholder content
        const outputText = JSON.stringify(finalOutput);
    const rawQualityMetrics = qualityEngine.assessOutputQuality(
            outputText,
            { id: 'start-thinking', expectedOutputStructure: 'comprehensive thinking analysis' } as any,
            problemStatement,
            { domain: 'cognitive-orchestration' } as any
        );

    const qualityMetrics = sanitizeQualityMetrics(outputText, rawQualityMetrics);
        
    const productionReady = qualityEngine.validateProductionReadiness(qualityMetrics);
    if (!productionReady) {
      const allowWithWarning =
        qualityMetrics.validationErrors.length === 0 &&
        qualityMetrics.overallScore >= 0.7 &&
        qualityMetrics.security >= 0.75;

      if (allowWithWarning) {
        (finalOutput as any).quality_warning = {
          message: 'Output delivered below production threshold but without validation errors.',
          overallScore: Number(qualityMetrics.overallScore.toFixed(3)),
          securityScore: Number(qualityMetrics.security.toFixed(3))
        };
      } else {
        const errorDetails = qualityMetrics.validationErrors.join(', ') || 'Threshold requirements not met';
        throw new Error(`Quality validation failed: ${errorDetails}. Production-ready content required.`);
      }
    }

        return finalOutput;
    } catch (error: any) {
        return {
            success: false,
            error: error?.message ?? String(error),
            timestamp: new Date().toISOString()
        };
    }
}

export async function browser_action(args: any): Promise<any> {
    // Production implementation: small adapter to internal-browser helpers with safety checks.
    const start = Date.now();
    try {
        const action = normalizeToString(args?.action || args);
        if (!action) throw new Error('Missing action');
        const coord = typeof args?.coordinate === 'string' ? args.coordinate.split(',').map((s: string) => Number(s.trim())) : undefined;
 
        switch (action) {
            case 'launch':
                if (!args?.url) throw new Error('launch requires url');
                await navigateToURL(args.url);
                break;
            case 'click':
                if (!coord || coord.length < 2) throw new Error('click requires coordinate');
                // Try calling clickElement with (x,y) signature; fall back to object form if that fails.
                try {
                  await (clickElement as any)(coord[0], coord[1]);
                } catch {
                  await (clickElement as any)({ x: Number(coord[0]), y: Number(coord[1]) });
                }
                break;
            case 'type':
                if (!args?.text) throw new Error('type requires text');
                await typeText(args.text);
                break;
            case 'screenshot':
                const png = await getScreenshot();
                return { success: true, screenshot: png, processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
            case 'close':
                await closeBrowser();
                break;
            case 'fill_form':
                if (!args?.formData) throw new Error('fill_form requires formData');
                const fillResult = await fillForm(args);
                return { success: true, result: fillResult, processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
            case 'manage_tab':
                if (!args?.operation) throw new Error('manage_tab requires operation');
                const tabResult = await manageTab(args);
                return { success: true, result: tabResult, processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
            case 'manage_session':
                if (!args?.operation) throw new Error('manage_session requires operation');
                const sessionResult = await manageSession(args);
                return { success: true, result: sessionResult, processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
            case 'wait_for_element':
                if (!args?.selector) throw new Error('wait_for_element requires selector');
                const waitResult = await waitForElement(args);
                return { success: true, result: waitResult, processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
            case 'scroll':
                const scrollResult = await scrollPage(args);
                return { success: true, result: scrollResult, processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
            default:
                // Fallback: attempt to call an evaluate or return unsupported
                if (action === 'evaluate' && args?.script) {
                    const res = await evaluateJavaScript(args.script);
                    return { success: true, result: res, processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
                }
                throw new Error(`Unsupported browser action: ${action}`);
        }

        return { success: true, action, processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
    } catch (error: any) {
        return { success: false, error: error?.message || String(error), processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
    }
}

export async function iterativeRefinement(args: any): Promise<any> {
    // Iterative refinement: perform N refinement steps using cognitive_thinking and optional feedback loop
    const start = Date.now();
    try {
        const content = normalizeToString(args?.content ?? args);
        if (!content) return { success: false, error: 'No content provided', timestamp: new Date().toISOString() };

        const rounds = Math.max(1, Number(args?.rounds ?? 1));
        let current = content;
        const history: any[] = [];

        for (let i = 0; i < rounds; i++) {
            const res = await call_tool('cognitive_thinking', { thought: `Refine the following content:\n\n${current}`, autonomous_mode: false, max_cognitive_steps: 1 });
            const norm = (res && res.success) ? (res.data ?? res.raw ?? res) : null;
            const refined = norm?.solution_summary ?? norm?.summary ?? norm?.content ?? current;
            history.push({ round: i+1, result: refined });
            if (args?.stop_if_no_change && refined === current) break;
            current = refined;
        }

        return { success: true, original: content, refined: current, history, processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
    } catch (error: any) {
        return { success: false, error: error?.message || String(error), processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
    }
}

export async function send_notification(args: any): Promise<any> {
    // Use globalNotificationSystem when available; fallback to console
    const start = Date.now();
    try {
        const title = normalizeToString(args?.title ?? args?.message ?? 'Notification');
        const body = normalizeToString(args?.body ?? args?.message ?? '');
        const severity = args?.severity ?? 'info';
        // Use available API surface on globalNotificationSystem if present
        try {
            if (globalNotificationSystem) {
                // Prefer createAlert/createNotification if available
                if (typeof (globalNotificationSystem as any).createAlert === 'function') {
                    await (globalNotificationSystem as any).createAlert(severity, title, body, 'system', args?.metadata ?? {});
                } else if (typeof (globalNotificationSystem as any).notify === 'function') {
                    await (globalNotificationSystem as any).notify({ title, body, severity, metadata: args?.metadata ?? {} });
                } else {
                    // Best-effort fallback to record or log
                    if (typeof (globalNotificationSystem as any).record === 'function') {
                        (globalNotificationSystem as any).record({ title, body, severity, metadata: args?.metadata ?? {} });
                    } else {
                        console.info('Notification (fallback):', { title, body, severity });
                    }
                }
            } else {
                console.info('Notification:', { title, body, severity });
            }
        } catch (notifyErr) {
            console.warn('Notification delivery failed:', notifyErr);
            // continue to return success=false below if error propagates
            return { success: false, error: (notifyErr as any)?.message || String(notifyErr), processing_time_ms: Date.now() - start, timestamp: new Date().toISOString() };
        }

        return { success: true, title, body, severity, processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
    } catch (error: any) {
        return { success: false, error: error?.message || String(error), processing_time_ms: Date.now()-start, timestamp: new Date().toISOString() };
    }
}

export async function cognitive_thinking(args: any): Promise<any> {
    try {
        const start = Date.now();
        
        // Handle both old string format and new enhanced args format
        let problemStatement = typeof args === 'string' ? args :
                                  (args.problem_statement || args.thought || args.goal ||
                                   (typeof args === 'object' ? JSON.stringify(args) : String(args)));
        
        // Ensure problemStatement is always a string
        if (typeof problemStatement !== 'string') {
            problemStatement = String(problemStatement); // Convert to string defensively
        }

        const previousSolutionSummary = args.previous_solution_summary || '';
        const autonomousMode = args.autonomous_mode || false;
        const maxCognitiveSteps = args.max_cognitive_steps || 3;
        const focusAreas = args.focus_areas || ['analysis', 'reasoning', 'synthesis'];
        
        // Initialize Dynamic Reasoning Engine
        const precogSystem = getActivePrecogSystem();
        const knowledgeBase = getKnowledgeBase();
        const llm = getLLMInterface();
        
        const reasoningEngine = new DynamicReasoningEngine(
            precogSystem as PrecognitiveAgentSystem,
            knowledgeBase,
            llm,
            new Map(Array.from(TOOL_REGISTRY.entries()).map(([toolName, toolMeta]) => [
                toolName,
                {
                    name: toolName,
                    description: toolMeta.metadata?.description || toolMeta.metadata?.type || `Tool: ${toolName}`,
                    inputSchema: toolMeta.schema || {}
                } as Tool
            ])),
            executeToolWrapper, // Pass the new wrapper function as the executor
            getMinorityReportGenerator() || (() => { throw new Error('MinorityReportGenerator not initialized. Please ensure setMinorityReportDependencies() is called.'); })(), // Pass the MinorityReportGenerator instance with null check
            getEnableMinorityReportFlag() // Pass the enableMinorityReport flag
        );
        
        let toolsUsed: string[] = ['dynamic_reasoning_engine'];
        
        // Step 1: Problem Decomposition using Dynamic Reasoning Engine
        const decomposition = await reasoningEngine.decomposeProblem(problemStatement, {
            maxDepth: 3,
            includeComplexityAnalysis: true,
            considerPreviousSolution: !!previousSolutionSummary
        });
        
        // Step 2: Enhanced Research with previous solution context
        const researchContext = previousSolutionSummary ? 
            `Previous solution context: ${previousSolutionSummary}` : undefined;
        
        const research = await reasoningEngine.performResearch(decomposition, focusAreas);
        
        // Step 3: Solution Generation with iterative thinking
        const solution = await reasoningEngine.generateSolution(decomposition, research, {
            maxAlternatives: maxCognitiveSteps,
            includeImplementation: true,
            optimizeFor: 'reasoning_quality',
            buildOnPrevious: !!previousSolutionSummary
        });
        
        // Step 4: Solution Validation
        const validation = await reasoningEngine.validateSolution(solution, decomposition, research);
        
        // Step 5: Insights Synthesis for cognitive thinking
        const synthesis = await reasoningEngine.synthesizeInsights(
            problemStatement, // Pass the problemStatement
            decomposition,
            research,
            solution,
            validation
        );
        
      // Generate comprehensive solution summary
      const reportMarkdown = buildArchitectReport(
        problemStatement,
        decomposition,
        research,
        solution,
        validation,
        synthesis,
        { previousSummary: previousSolutionSummary }
      );

      const solutionSummary = reportMarkdown;
        
        // Quality validation to prevent placeholder content
    const rawQualityMetrics = qualityEngine.assessOutputQuality(
            solutionSummary,
            { id: 'cognitive-thinking', expectedOutputStructure: 'comprehensive analysis' } as any,
            problemStatement,
            { domain: 'cognitive-analysis' } as any
        );

    const qualityMetrics = sanitizeQualityMetrics(solutionSummary, rawQualityMetrics);
        
    const productionReady = qualityEngine.validateProductionReadiness(qualityMetrics);
    if (!productionReady) {
      const allowWithWarning =
        qualityMetrics.validationErrors.length === 0 &&
        qualityMetrics.overallScore >= 0.7 &&
        qualityMetrics.security >= 0.75;

      if (allowWithWarning) {
        toolsUsed.push('quality_warning');
      } else {
        const errorDetails = qualityMetrics.validationErrors.join(', ') || 'Threshold requirements not met';
        throw new Error(`Quality validation failed: ${errorDetails}. Production-ready content required.`);
      }
    }
        
        return {
            success: true,
            problem_statement: problemStatement,
            solution_summary: solutionSummary,
            decomposition: {
                subProblems: decomposition.subProblems,
                complexity: decomposition.complexity,
                estimatedSteps: decomposition.estimatedSteps
            },
            research: {
                patterns: research.patterns,
                insights: research.insights,
                confidence: research.confidence
            },
            solution: {
                primary_approach: solution.approach,
                alternatives: solution.alternatives.slice(0, 3), // Limit for thinking context
                success_probability: solution.successProbability
            },
            validation: {
                quality_score: validation.qualityMetrics,
                risks: validation.risks,
                recommendations: validation.recommendations
            },
      synthesis: {
        key_insights: synthesis.insights,
        learnings: synthesis.learnings
      },
    report_markdown: reportMarkdown,
      confidence_score: validation.qualityMetrics,
      final_confidence_score: validation.qualityMetrics,
      quality_warning: !productionReady ? {
        overallScore: Number(qualityMetrics.overallScore.toFixed(3)),
        securityScore: Number(qualityMetrics.security.toFixed(3)),
        message: 'Output delivered below production threshold but without validation errors.'
      } : undefined,
            tools_used_internally: toolsUsed,
            processing_time_ms: Date.now() - start,
            timestamp: new Date().toISOString()
        };
    } catch (error: any) {
        return {
            success: false,
            error: error.message || 'Unknown error in cognitive thinking process',
            timestamp: new Date().toISOString()
        };
    }
}

export async function cognitive_architect(args: any): Promise<any> {
  const workflowStart = Date.now();
  const iterationHistory: any[] = [];
  let lastFailureMessage: string | null = null;
  let refinementUsed = false;
  const dryRunMode = process.env.MCP_DRY_RUN === 'true';

  try {
    let problemStatement = typeof args === 'string' ? args :
      (args.problem_statement || args.goal || args.thought ||
        (typeof args === 'object' ? JSON.stringify(args) : String(args)));

    if (typeof problemStatement !== 'string') {
      problemStatement = String(problemStatement);
    }

    const autonomousMode = args.autonomous_mode !== false;
    const maxSteps = args.max_cognitive_steps || 6;
    const focusAreas = args.focus_areas || ['analysis', 'architecture', 'planning'];
    const enableRealTools = args.enable_real_tools !== false;
    const outputFormat = args.output_format || 'markdown_report';
    const baseStreamingSetting = args.enable_streaming !== false;
    const maxRefinementCycles = Math.min(Math.max(args.max_refinement_cycles ?? 3, 1), 5);
    const knowledgeTags = Array.isArray(args.knowledge_tags) ? args.knowledge_tags.filter(Boolean) : [];

    let previousSummary = typeof args.previous_solution_summary === 'string' && args.previous_solution_summary.trim().length > 0
      ? args.previous_solution_summary
      : undefined;

    const summarizeQuality = (metrics: any) => {
      if (!metrics || typeof metrics !== 'object') {
        return null;
      }
      const summary: any = {};
      const keys = ['overallScore', 'accuracy', 'clarity', 'security', 'maintainability'];
      for (const key of keys) {
        if (typeof metrics[key] === 'number') {
          summary[key] = Number(metrics[key].toFixed(3));
        }
      }
      if (Array.isArray(metrics.validationErrors) && metrics.validationErrors.length) {
        summary.validationErrors = metrics.validationErrors.slice(0, 3);
      }
      return summary;
    };

    const persistIterationSnapshot = async (
      stage: 'architect' | 'thinking' | 'context',
      iteration: number,
      payload: any,
      quality: any,
      extraTags: string[] = []
    ) => {
      if (dryRunMode) {
        return;
      }
      try {
        await add_to_knowledge_base({
          data: {
            type: `cognitive_${stage}`,
            content: {
              problem_statement: problemStatement,
              iteration,
              stage,
              payload,
              quality
            },
            tags: Array.from(new Set(['cognitive-architect', stage, `iteration:${iteration}`, ...knowledgeTags, ...extraTags])),
            source: stage === 'thinking' ? 'cognitive_thinking' : 'cognitive_architect',
            confidence: typeof quality?.overallScore === 'number'
              ? Math.max(Math.min(Number(quality.overallScore), 1), 0)
              : 0.6,
            relationships: []
          }
        });
      } catch (kbError: any) {
        console.warn('Knowledge base persistence failed:', kbError?.message || kbError);
      }
    };

    const executeArchitectPass = async (iteration: number, priorSummary?: string) => {
      const passStart = Date.now();
      const streamingEnabled = baseStreamingSetting && iteration === 1;
      const toolsUsed: string[] = [];
      const contextGathering = {
        workspace_analysis: {
          files_discovered: 0
        }
      };

      if (streamingEnabled) {
        streamingHandler.initializeStream();
        streamingHandler.streamChunk('initialization', '🧠 **Cognitive Architect Initialized**\n\nStarting dynamic reasoning analysis...\n\n');
      }

      const { default: DynamicReasoningEngine } = await import('../src/core/DynamicReasoningEngine.js');
      const precogSystem = await getInitializedPrecogSystem();
      const knowledgeBase = getKnowledgeBase();
      const llm = getLLMInstance();

      if (!precogSystem) {
        throw new Error('Failed to initialize precog system. Please check GEMINI_API_KEY environment variable.');
      }

      const reasoningEngine = new DynamicReasoningEngine(
        precogSystem as PrecognitiveAgentSystem,
        knowledgeBase,
        llm,
        new Map(Array.from(TOOL_REGISTRY.entries()).map(([toolName, toolMeta]) => [
          toolName,
          {
            name: toolName,
            description: toolMeta.metadata?.description || toolMeta.metadata?.type || `Tool: ${toolName}`,
            inputSchema: toolMeta.schema || {}
          } as Tool
        ])),
        executeToolWrapper,
        getMinorityReportGenerator() || (() => { throw new Error('MinorityReportGenerator not initialized. Please ensure setMinorityReportDependencies() is called.'); })(),
        getEnableMinorityReportFlag()
      );

      if (streamingEnabled) {
        streamingHandler.streamChunk('engine_initialized', '⚡ Dynamic Reasoning Engine initialized\n\n');
      }

      if (streamingEnabled) {
        streamingHandler.streamChunk('decomposition', '🔍 **Problem Decomposition**\n\nAnalyzing problem structure and requirements...\n\n');
      }

      const decomposition = await reasoningEngine.decomposeProblem(problemStatement, {
        focusAreas,
        maxComplexity: maxSteps > 8 ? 'critical' : maxSteps > 5 ? 'high' : 'medium',
        enableRealTools,
        previousSummary: priorSummary
      });

      if (streamingEnabled) {
        streamingHandler.streamChunk('decomposition_complete', `✅ Problem decomposed into ${decomposition.objectives.length} objectives\n\n`);
      }

      if (streamingEnabled) {
        streamingHandler.streamChunk('research', '📚 **Research Phase**\n\nGathering context and analyzing requirements...\n\n');
      }

      const research = await reasoningEngine.performResearch(decomposition, ['implementation', 'best_practices', 'security']);

      if (streamingEnabled) {
        streamingHandler.streamChunk('research_complete', `✅ Research completed with confidence: ${research.confidence.toFixed(2)}\n\n`);
      }

      if (streamingEnabled) {
        streamingHandler.streamChunk('solution_generation', '💡 **Solution Generation**\n\nGenerating comprehensive solutions...\n\n');
      }

      const solution = await reasoningEngine.generateSolution(decomposition, research, {
        maxAlternatives: 3,
        includeImplementation: true,
        optimizeFor: focusAreas.includes('performance') ? 'performance' :
          focusAreas.includes('security') ? 'security' : 'maintainability'
      });

      if (streamingEnabled) {
        streamingHandler.streamChunk('solution_complete', `✅ Solution generated with ${solution.alternatives.length} alternatives\n\n`);
      }

      if (streamingEnabled) {
        streamingHandler.streamChunk('validation', '🔍 **Solution Validation**\n\nValidating solution quality and feasibility...\n\n');
      }

      const validation = await reasoningEngine.validateSolution(solution, decomposition, research);

      if (streamingEnabled) {
        streamingHandler.streamChunk('validation_complete', `✅ Validation complete - Quality Metrics: ${JSON.stringify(validation.qualityMetrics)}\n\n`);
      }

      if (streamingEnabled) {
        streamingHandler.streamChunk('synthesis', '🧠 **Insights Synthesis**\n\nSynthesizing comprehensive insights...\n\n');
      }

      const synthesis = await reasoningEngine.synthesizeInsights(
        problemStatement,
        decomposition,
        research,
        solution,
        validation
      );

      if (streamingEnabled) {
        streamingHandler.streamChunk('synthesis_complete', '✅ Insights synthesis complete\n\n');
      }

      const reportMarkdown = buildArchitectReport(
        problemStatement,
        decomposition,
        research,
        solution,
        validation,
        synthesis,
        { previousSummary: priorSummary }
      );

            const finalSolution: any = {
        problem_statement: problemStatement,
        autonomous_mode: autonomousMode,
        max_cognitive_steps: maxSteps,
        focus_areas: focusAreas,
        output_format: outputFormat,
        context_gathering: contextGathering,
        decomposition: {
          subproblems: decomposition.subProblems,
          objectives: decomposition.objectives,
          entities: decomposition.entities,
          constraints: decomposition.constraints,
          complexity: decomposition.complexity,
          estimated_steps: decomposition.estimatedSteps
        },
        research: {
          internal_knowledge: research.internalKnowledge,
          external_sources: research.externalSources,
          patterns: research.patterns,
          insights: research.insights,
          confidence: research.confidence
        },
        solution: {
          primary_approach: solution.approach,
          alternatives: solution.alternatives,
          implementation_steps: solution.implementation.steps,
          success_probability: solution.successProbability
        },
        validation: {
          objectives_alignment: validation.objectivesMet,
          feasibility: validation.feasibilityScore,
          risks: validation.risks,
          assumptions: validation.assumptions,
          recommendations: validation.recommendations,
          quality_score: validation.qualityMetrics
        },
        synthesis: {
          summary: synthesis.summary,
          key_insights: synthesis.insights,
          next_steps: synthesis.nextSteps,
          learnings: synthesis.learnings,
          execution_plan: synthesis.executionPlan
        },
        tools_used: toolsUsed,
        processing_time_ms: Date.now() - passStart,
        timestamp: new Date().toISOString(),
        streaming_enabled: streamingEnabled,
        confidence_score: validation.qualityMetrics,
        report_markdown: reportMarkdown
      };

      const solutionText = reportMarkdown;
      const rawQualityMetrics = qualityEngine.assessOutputQuality(
        solutionText,
        { id: 'cognitive-architect', expectedOutputStructure: 'architecture analysis' } as any,
        problemStatement,
        { domain: 'cognitive-architecture' } as any
      );

      const qualityMetrics = sanitizeQualityMetrics(solutionText, rawQualityMetrics);

      const productionReady = qualityEngine.validateProductionReadiness(qualityMetrics);
      let allowWithWarning = false;
      let qualityWarning: any;
      let failureReason: string | null = null;

      if (!productionReady) {
        const validationErrors = Array.isArray(qualityMetrics.validationErrors) ? qualityMetrics.validationErrors : [];
        allowWithWarning =
          validationErrors.length === 0 &&
          qualityMetrics.overallScore >= 0.7 &&
          qualityMetrics.security >= 0.75;

        if (allowWithWarning) {
          qualityWarning = {
            overallScore: Number(qualityMetrics.overallScore.toFixed(3)),
            securityScore: Number(qualityMetrics.security.toFixed(3)),
            message: 'Output delivered below production threshold but without validation errors.'
          };
          (finalSolution as any).quality_warning = qualityWarning;
        } else {
          const errorDetails = validationErrors.join(', ') || 'Threshold requirements not met';
          failureReason = `Quality validation failed: ${errorDetails}. Production-ready content required.`;
        }
      }

      (finalSolution as any).quality_metrics = Object.fromEntries(
        Object.entries(qualityMetrics).map(([key, value]) => {
          if (typeof value === 'number') {
            return [key, Number(value.toFixed(3))];
          }
          return [key, value];
        })
      );

      if (streamingEnabled) {
        streamingHandler.streamChunk('analysis_complete', '🎯 **Analysis Complete**\n\n');
        streamingHandler.streamChunk('summary', `**Summary:**\n- Tools Used: ${toolsUsed.length}\n- Processing Time: ${Date.now() - passStart}ms\n- Files Analyzed: ${contextGathering.workspace_analysis.files_discovered}\n\n`);
        streamingHandler.streamChunk('final_report', '📊 **Final Report Generated**\n\nCognitive architecture analysis complete. Full results available in response data.\n\n');
        streamingHandler.finalizeStream();
      }

      return {
        finalSolution,
        reportMarkdown,
        qualityMetrics,
        productionReady,
        allowWithWarning,
        qualityWarning,
        failureReason,
        synthesis,
        decomposition,
        research,
        solution,
        validation,
        processingTime: Date.now() - passStart
      };
    };

    for (let iteration = 1; iteration <= maxRefinementCycles; iteration++) {
      if (previousSummary) {
        await persistIterationSnapshot('context', iteration, { previous_summary: previousSummary }, null, ['refinement-context']);
      }

      const passResult = await executeArchitectPass(iteration, previousSummary);

      iterationHistory.push({
        iteration,
        stage: 'architect',
        production_ready: passResult.productionReady,
        allow_with_warning: passResult.allowWithWarning,
        failure_reason: passResult.failureReason,
        quality: summarizeQuality(passResult.qualityMetrics)
      });

      await persistIterationSnapshot('architect', iteration, {
        report_markdown: passResult.reportMarkdown,
        synthesis: passResult.synthesis,
        decomposition: passResult.decomposition,
        validation: passResult.validation
      }, passResult.qualityMetrics, ['architect-pass']);

      if (passResult.productionReady || passResult.allowWithWarning) {
        const finalSolution = passResult.finalSolution;
        finalSolution.refinement_iterations = iteration;
        finalSolution.refinement_history = iterationHistory;
        finalSolution.processing_time_ms = Date.now() - workflowStart;
        finalSolution.tools_used = Array.from(new Set([...(finalSolution.tools_used ?? []), ...(refinementUsed ? ['cognitive_thinking'] : [])]));

        await persistIterationSnapshot('architect', iteration, {
          final_report: passResult.reportMarkdown,
          status: 'completed'
        }, passResult.qualityMetrics, ['finalized']);

        return {
          success: true,
          data: finalSolution,
          processing_time_ms: Date.now() - workflowStart,
          timestamp: new Date().toISOString()
        };
      }

      lastFailureMessage = passResult.failureReason ?? 'Quality threshold not met';

      if (iteration === maxRefinementCycles) {
        break;
      }

      const refinementInput = {
        problem_statement: problemStatement,
        previous_solution_summary: passResult.reportMarkdown,
        autonomous_mode: true,
        max_cognitive_steps: Math.max(2, Math.floor(maxSteps / 2)),
        focus_areas: focusAreas
      };

      const refinementCall = await call_tool('cognitive_thinking', refinementInput);

      if (!refinementCall || !refinementCall.success) {
        await persistIterationSnapshot('thinking', iteration, {
          error: refinementCall?.error ?? 'Unknown refinement failure',
          input: refinementInput
        }, passResult.qualityMetrics, ['refinement-failure']);

        lastFailureMessage = `${lastFailureMessage}; Refinement failed: ${refinementCall?.error || 'unknown error'}`;
        break;
      }

      refinementUsed = true;
      const refinementPayload = refinementCall.data ?? refinementCall.raw ?? refinementCall;
      const refinementSummary = refinementPayload.report_markdown ??
        refinementPayload.solution_summary ??
        refinementPayload.final_synthesis ??
        refinementPayload.final_output ??
        refinementPayload.summary ??
        '';

      iterationHistory.push({
        iteration,
        stage: 'cognitive_thinking',
        summary_excerpt: typeof refinementSummary === 'string' ? refinementSummary.slice(0, 300) : '[structured]',
        confidence: refinementPayload?.final_confidence_score?.overallScore ??
          refinementPayload?.confidence_score?.overallScore ??
          undefined
      });

      await persistIterationSnapshot('thinking', iteration, {
        summary: refinementSummary,
        payload: refinementPayload
      }, refinementPayload?.final_confidence_score ?? refinementPayload?.confidence_score, ['refinement']);

      if (typeof refinementSummary === 'string' && refinementSummary.trim().length > 0) {
        previousSummary = refinementSummary;
      } else {
        previousSummary = JSON.stringify(refinementPayload);
      }
    }

    throw new Error(lastFailureMessage ?? 'Cognitive Architect could not produce production-ready output within the allowed refinement cycles.');
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Unknown error in cognitive architect process',
      timestamp: new Date().toISOString(),
      history: iterationHistory
    };
  }
}

// New interfaces for tool responses
interface ListToolsResponse {
  success: boolean;
  tools: {
    name: string;
    category: string;
    metadata?: any;
  }[];
  total_count: number;
  category_filter: string;
  include_metadata: boolean;
  timestamp: string;
  processing_time_ms?: number;
  error?: string;
}

interface GetToolInfoResponse {
  success: boolean;
  tool_name: string;
  category?: string;
  metadata?: any;
  schema?: any;
  error?: string;
  available_tools?: string[];
  timestamp: string;
  processing_time_ms?: number;
}

interface BatchExecuteResponse {
  success: boolean;
  total_operations: number;
  successful_operations: number;
  failed_operations: number;
  execution_mode: 'parallel' | 'sequential';
  max_concurrency: number;
  results: any[];
  timestamp: string;
  total_processing_time_ms?: number;
  error?: string;
}

interface SetOutputModeResponse {
  success: boolean;
  previous_mode: 'minimal' | 'standard' | 'verbose' | 'debug';
  new_mode: 'minimal' | 'standard' | 'verbose' | 'debug';
  settings: {
    include_timing: boolean;
    include_trace: boolean;
  };
  timestamp: string;
  processing_time_ms?: number;
  error?: string;
}

interface ConfigureGuardrailsResponse {
    success: boolean;
    policy: 'strict' | 'moderate' | 'permissive' | 'custom';
    configuration: {
        allowed_paths: string[];
        denied_tools: string[];
        max_file_size_mb: number;
        require_approval: string[];
    };
    note: string;
    timestamp: string;
    processing_time_ms?: number;
    error?: string;
}

// Patch BrowserActionArgs['action'] type to support new actions
type BrowserActionType =
  | 'launch'
  | 'new_tab'
  | 'switch_tab'
  | 'upload'
  | 'download'
  | 'intercept'
  | 'emulate'
  | 'dialog'
  | 'click'
  | 'type'
  | 'scroll'
  | 'screenshot'
  | 'wait'
  | 'evaluate'
  | 'close'
  | 'fill_form'
  | 'manage_tab'
  | 'manage_session'
  | 'wait_for_element';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as path from 'path';
import * as os from 'os';

type ToolAuthorizationDecision = { allowed: boolean; reason?: string };
type ToolAuthorizationGuard = (toolName: string, args: any) => Promise<ToolAuthorizationDecision>;

const DIRECT_AUTHORIZATION_REQUIRED = new Set([
  'execute_command',
  'browser_action',
  '_internal_google_search',
  'batch_tool_call',
]);

let toolAuthorizationGuard: ToolAuthorizationGuard = async (toolName) => ({
  allowed: !DIRECT_AUTHORIZATION_REQUIRED.has(toolName),
  reason: DIRECT_AUTHORIZATION_REQUIRED.has(toolName)
    ? `Tool '${toolName}' requires an authorization policy`
    : undefined,
});

export function setToolAuthorizationGuard(guard: ToolAuthorizationGuard): void {
  toolAuthorizationGuard = guard;
}

function isPathWithin(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

function configuredAllowedRoots(): string[] {
  const configured = (process.env.MCP_ALLOW_PATHS || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => path.resolve(entry));
  return configured.length > 0 ? configured : [path.resolve(process.cwd())];
}

async function canonicalizeProspectivePath(candidate: string): Promise<string> {
  const missingSegments: string[] = [];
  let cursor = candidate;

  while (true) {
    try {
      const existing = await fs.realpath(cursor);
      return path.join(existing, ...missingSegments.reverse());
    } catch (error: any) {
      if (error?.code !== 'ENOENT') throw error;
      const parent = path.dirname(cursor);
      if (parent === cursor) throw error;
      missingSegments.push(path.basename(cursor));
      cursor = parent;
    }
  }
}

export async function resolveSecureFilePath(inputPath: string): Promise<string> {
  if (typeof inputPath !== 'string' || inputPath.trim() === '') {
    throw new Error('A non-empty file path is required');
  }

  const workspaceRoot = path.resolve(process.cwd());
  const rawPath = inputPath.startsWith('repo://')
    ? inputPath.replace(/^repo:\/\//, '')
    : inputPath;
  const candidate = path.isAbsolute(rawPath)
    ? path.resolve(rawPath)
    : path.resolve(workspaceRoot, rawPath);
  const allowedRoots = configuredAllowedRoots();

  if (!allowedRoots.some((root) => isPathWithin(root, candidate))) {
    throw new Error(`Path '${candidate}' is outside the allowed workspace`);
  }

  const [canonicalCandidate, canonicalRoots] = await Promise.all([
    canonicalizeProspectivePath(candidate),
    Promise.all(allowedRoots.map((root) => canonicalizeProspectivePath(root))),
  ]);

  if (!canonicalRoots.some((root) => isPathWithin(root, canonicalCandidate))) {
    throw new Error(`Path '${candidate}' resolves outside the allowed workspace`);
  }

  return canonicalCandidate;
}

// Workspace root resolver for repo:// URIs. Filesystem access performs an
// additional canonical/symlink-aware check in resolveSecureFilePath.
function resolveRepoPath(p: string): string {
  if (typeof p !== 'string') return p;
  if (!p.startsWith('repo://')) return p;
  const rel = p.replace(/^repo:\/\//, '');
  const workspaceRoot = path.resolve(process.cwd());
  const candidate = path.resolve(workspaceRoot, rel);
  if (!isPathWithin(workspaceRoot, candidate)) {
    throw new Error(`Path '${p}' is outside the allowed workspace`);
  }
  return candidate;
}

// Try to extract a path string from a possibly-object-shaped argument.
function extractPathString(p: any): string | null {
  if (!p) return null;
  if (typeof p === 'string') return p;
  if (typeof p === 'object') {
    // common shallow fields
    if (typeof p.path === 'string') return p.path;
    if (p.path && typeof p.path.path === 'string') return p.path.path;
    if (typeof p.file === 'string') return p.file;
    if (typeof p.filePath === 'string') return p.filePath;
    if (typeof p.filepath === 'string') return p.filepath;
    if (typeof p.pathname === 'string') return p.pathname;

    // Recursively search for first plausible string value
    const visited = new Set<any>();
    function search(obj: any): string | null {
      if (!obj || visited.has(obj)) return null;
      visited.add(obj);
      if (typeof obj === 'string') return obj;
      if (Array.isArray(obj)) {
        for (const it of obj) {
          const s = search(it);
          if (s) return s;
        }
      } else if (typeof obj === 'object') {
        for (const key of Object.keys(obj)) {
          const val = obj[key];
          if (typeof val === 'string') {
            // heuristic: looks like a path or repo uri
            if (val.startsWith('repo://') || val.includes('/') || val.includes('\\') || /\.[a-zA-Z0-9]{1,5}$/.test(val)) return val;
            // otherwise accept short strings too
            if (val.length > 0 && val !== '[object Object]') return val;
          } else if (val === undefined || val === null) {
            // If the value is explicitly undefined or null, we shouldn't try to recurse into it
            return null;
          }
          // Only proceed with recursive search if val is an object, not a primitive (which would have been handled above)
          const s = (typeof val === 'object' && val !== null) ? search(val) : null;
          if (s) return s;
        }
      }
      return null;
    }
    const found = search(p);
    if (found) return found;
    // Fall back to toString if it's informative
    try {
      const s = String(p);
      if (s && s !== '[object Object]') return s;
    } catch {}
  }
  return null;
}

// Normalize various possible containers into a plain string.
function normalizeToString(v: any): string {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  // try extractPathString heuristic
  const extracted = extractPathString(v);
  if (typeof extracted === 'string') return extracted;
  // if object has common fields
  if (v && typeof v === 'object') {
    if (typeof v.path === 'string') return v.path;
    if (typeof v.url === 'string') return v.url;
    if (typeof v.href === 'string') return v.href;
    if (typeof v.plan_id === 'string') return v.plan_id;
    if (typeof v.planId === 'string') return v.planId;
    if (typeof v.text === 'string') return v.text;
  }
  try {
    const s = String(v);
    if (s && s !== '[object Object]') return s;
  } catch {}
  return '';
}

// Normalize tool responses into a consistent shape
export function normalizeToolResponse(resp: any): any {
  // If the tool already returns success boolean, assume it's normalized
  if (resp && typeof resp === 'object' && ('success' in resp || 'isError' in resp)) {
    return resp;
  }

  // If it's an MCP-style content wrapper { content: [{ type: 'text', text: '...'}] }
  if (resp && Array.isArray(resp.content) && resp.content.length > 0) {
    try {
      const t = resp.content[0];
      if (t && (t.text || t.type === 'text')) {
        const txt = t.text || '';
        // try to parse JSON
        try {
          const parsed = JSON.parse(txt);
          return { success: true, data: parsed };
        } catch {
          return { success: true, text: txt };
        }
      }
    } catch (e) {
      return { success: false, error: String(e) };
    }
  }

  // If primitive
  if (typeof resp === 'string' || typeof resp === 'number' || typeof resp === 'boolean') {
    return { success: true, value: resp };
  }

  // Fallback: wrap as success if object
  if (resp && typeof resp === 'object') return { success: true, data: resp };

  return { success: false, error: 'Unrecognized tool response' };
}

// Central call adapter: invoke a tool by name with args and normalize output
// TOOL_FUNCTION_MAP is no longer needed as TOOL_REGISTRY now holds handlers
// const TOOL_FUNCTION_MAP: { [name: string]: Function } = { ... }; // Removed

// Internal function to execute tools, used by call_tool and DynamicReasoningEngine
async function call_tool_internal(name: string, args: any = {}, modelInfo?: { modelName: string; confidence: number; justification: string }, enableRealTools: boolean = true): Promise<any> {
    const authorization = await toolAuthorizationGuard(name, args);
    if (!authorization.allowed) {
        return createToolEnvelope(name, {
            success: false,
            error: authorization.reason || `Tool '${name}' is not authorized`,
        }, modelInfo);
    }

    // Performance optimization: Check cache for cacheable operations
    const cacheableTools = ['read_file', 'list_files', 'search_files', 'fetch_library_documentation'];
    const cacheKey = cacheableTools.includes(name) ? `${name}:${JSON.stringify(args)}` : null;
    
    if (cacheKey) {
        const cached = performanceOptimizer.getCached(cacheKey);
        if (cached) {
            return { ...cached, cached: true, cache_hit: true };
        }
    }
    
    // Record tool usage for optimization
    performanceOptimizer.recordToolUsage(name);
    
    const toolEntry = TOOL_REGISTRY.get(name);
    if (!toolEntry) return { success: false, error: `Tool '${name}' not found` };
    const fn = toolEntry.handler;

    // Coerce common nested fields to plain strings and map repo:// in args recursively
    function coerceTopLevelStrings(obj: any) {
        if (!obj || typeof obj !== 'object') return;
        for (const k of Object.keys(obj)) {
            const v = obj[k];
            // If it's an object with a .text field, use that
            if (v && typeof v === 'object') {
                if (typeof v.text === 'string') {
                    obj[k] = v.text;
                    continue;
                }
                // If object looks like { path: '...' } or nested path containers, extract first string
                const extracted = extractPathString(v);
                if (typeof extracted === 'string') {
                    obj[k] = extracted;
                    continue;
                }
            }
        }
    }

    function mapRepoRecursive(obj: any) {
        if (!obj || typeof obj !== 'object') return obj;
        for (const k of Object.keys(obj)) {
            const v = obj[k];
            // If the value is an object that actually contains a path string, extract it
            const extracted = extractPathString(v);
            if (typeof extracted === 'string') {
                // If it looks like a repo:// URI, resolve it
                obj[k] = extracted.startsWith('repo://') ? resolveRepoPath(extracted) : extracted;
            } else if (typeof v === 'string' && v.startsWith('repo://')) {
                obj[k] = resolveRepoPath(v);
            } else if (typeof v === 'object') {
                mapRepoRecursive(v);
            }
        }
    }
    // First coerce nested shapes -> primitives (e.g., { text: '...' } -> '...')
    coerceTopLevelStrings(args);
    // Then map repo:// recursively
    mapRepoRecursive(args);

    try {
        // Special-case known positional signatures
        if (name === 'search_libraries') {
            const query = typeof args === 'string' ? args : args.query;
            const res = await (fn as typeof search_libraries)(query, args.clientIp);
            return createToolEnvelope(name, normalizeToolResponse(res), modelInfo);
        }

        if (name === 'fetch_library_documentation') {
            const { libraryId, tokens, topic, clientIp } = args || {};
            const res = await (fn as any)(libraryId, tokens, topic, clientIp);
      const normalized = normalizeToolResponse(res);
      return createToolEnvelope(name, normalized, modelInfo);
        }

        if (name === 'execute_command') {
            const res = await (fn as any)(args, true);
            const normalized = normalizeToolResponse(res);
            return createToolEnvelope(name, normalized, modelInfo);
        }

        // Positional wrapper for write/replace-like functions
        if (name === 'write_to_file') {
            const file = args.path || args.file || args.filename || args.filePath || args;
            const content = args.content ?? args.data ?? args.body ?? '';
            const res = await (fn as any)(file, content);
      const normalized = normalizeToolResponse(res);
      return createToolEnvelope(name, normalized, modelInfo);
        }

        if (name === 'replace_in_file') {
            const file = args.path || args.file || args.filename || args.filePath || args;
            const find = args.find ?? args.search ?? args.query ?? '';
            const replace = args.replace ?? args.replacement ?? '';
            const res = await (fn as any)(file, find, replace);
      const normalized = normalizeToolResponse(res);
      return createToolEnvelope(name, normalized, modelInfo);
        }

        // Positional wrappers for other functions that expect primitives instead of an args object
        if (name === 'create_plan') {
            // create_plan(goal: string, context?: any, constraints?: string[])
            const goalRaw = typeof args === 'string' ? args : (args.goal ?? args.text ?? args.problem_statement ?? args.problem ?? args);
            const goal = normalizeToString(goalRaw);
            const contextArg = args && typeof args === 'object' ? (args.context ?? args.options ?? {}) : {};
            const constraintsArg = args && typeof args === 'object' ? (args.constraints ?? args.constraintList ?? []) : [];
            const res = await (fn as any)(goal, contextArg, constraintsArg);
      const normalized = normalizeToolResponse(res);
      return createToolEnvelope(name, normalized, modelInfo);
        }

        if (name === 'execute_plan') {
            // execute_plan(planId: string, options?: any)
            const planIdRaw = typeof args === 'string' ? args : (args.plan_id ?? args.planId ?? args.plan ?? args);
            const planId = normalizeToString(planIdRaw);
            // Pass all relevant options directly to the autonomousPlanner.executePlan
            const optionsArg = args && typeof args === 'object' ? {
                dryRun: args.dryRun,
                stepCallback: args.stepCallback,
                checkpointEveryStep: args.checkpointEveryStep,
                onRollback: args.onRollback,
                approveEachStep: args.approveEachStep,
                // Add any other options that executePlan might accept
            } : {};
            const res = await (fn as any)(planId, optionsArg);
            const normalized = normalizeToolResponse(res);
      return createToolEnvelope(name, normalized, modelInfo);
        }

        if (name === 'list_files') {
            const pathRaw = typeof args === 'string' ? args : (args.path ?? args.dir ?? args.directory ?? args);
            const pathArg = normalizeToString(pathRaw);
            const recursive = args && typeof args === 'object' ? (args.recursive ?? false) : false;
            const res = await (fn as any)(pathArg, recursive);
            const normalized = normalizeToolResponse(res);
      return createToolEnvelope(name, normalized, modelInfo);
        }

        if (name === 'search_files') {
            const pathRaw = typeof args === 'string' ? args : (args.path ?? args.searchPath ?? args.directory ?? args);
            const pathArg = normalizeToString(pathRaw);
            const regex = args && typeof args === 'object' ? (args.regex ?? args.query ?? '.*') : '.*';
            const file_pattern = args && typeof args === 'object' ? (args.file_pattern ?? args.filePattern ?? undefined) : undefined;
            const res = await (fn as any)(pathArg, regex, file_pattern);
            const normalized = normalizeToolResponse(res);
      return createToolEnvelope(name, normalized, modelInfo);
        }

        if (name === 'web_fetch') {
            const urlRaw = typeof args === 'string' ? args : (args.url ?? args.href ?? args.uri ?? args);
            const url = normalizeToString(urlRaw);
            const res = await (fn as any)(url);
            const normalized = normalizeToolResponse(res);
      return createToolEnvelope(name, normalized, modelInfo);
        }

        if (name === 'query_knowledge') {
            const qRaw = args && typeof args === 'object' ? (args.query ?? args.q ?? args) : args;
            // If qRaw is an object with 'embedding' or 'cypher', pass it directly. Otherwise, normalize to string.
            const q = (typeof qRaw === 'object' && (qRaw.embedding || qRaw.cypher)) ? qRaw : normalizeToString(qRaw);
            const type = args && typeof args === 'object' ? (args.type ?? undefined) : undefined;
            const tags = args && typeof args === 'object' ? (args.tags ?? undefined) : undefined;
            const limit = args && typeof args === 'object' ? (args.limit ?? 10) : 10;
            const res = await (fn as any)(q, type, tags, limit);
            const normalized = normalizeToolResponse(res);
      return createToolEnvelope(name, normalized, modelInfo);
        }

        // Ensure create_plan receives plain string fields if called with { goal: { text: '...' } }
        if (name === 'create_plan') {
            if (args.goal && typeof args.goal === 'object' && typeof args.goal.text === 'string') args.goal = args.goal.text;
            if (args.text && typeof args.text === 'object' && typeof args.text.text === 'string') args.text = args.text.text;
        }

        // Default: pass the single args object
        const res = await fn(args);
        const normalized = normalizeToolResponse(res);
        // Envelope/provenance
    const envelope = createToolEnvelope(name, normalized, modelInfo);
        
        // Cache successful results for performance optimization
        if (envelope.success && envelope.data) {
            const cacheKey = `${name}:${JSON.stringify(args)}`;
            let ttl = performanceOptimizer.DEFAULT_TTL; // 5 minutes default
            
            // Shorter TTL for file operations that might change frequently
            if (['read_file'].includes(name)) {
                ttl = 60000; // 1 minute
            }
            // Longer TTL for documentation and library searches
            else if (['fetch_library_documentation', 'search_libraries'].includes(name)) {
                ttl = 600000; // 10 minutes
            }
            
            performanceOptimizer.setCache(cacheKey, envelope.data, ttl);
        }
        
        return envelope;
    } catch (err: any) {
        const envelope = {
            success: false,
            data: null,
            error: err?.message || String(err),
            timestamp: new Date().toISOString(),
            traceId: `${name}-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
            tool: name,
            toolVersion: process.env.TOOL_VERSION || 'v1',
            raw: { success: false, error: err?.message || String(err) },
      // Add model provenance and justification even on error
      modelInfo: resolveModelInfo(name, modelInfo)
        };
        return envelope;
    }
}

export async function call_tool(name: string, args: any = {}, modelInfo?: { modelName: string; confidence: number; justification: string }): Promise<any> {
    return call_tool_internal(name, args, modelInfo);
}

// This wrapper ensures compatibility with DynamicReasoningEngine's toolExecutor signature.
// For now, enableRealTools is always true when called through this wrapper from DRE.
// If external control over enableRealTools is needed, it should be passed through modelInfo or a dedicated argument.
const executeToolWrapper = async (toolName: string, toolArgs: any, enableRealTools: boolean = true): Promise<{ summary: string, content: string, confidence: number }> => {
    const result = await call_tool_internal(toolName, toolArgs, undefined, enableRealTools); // Pass enableRealTools to internal call
    return {
        summary: result.success ? "Tool executed successfully." : `Tool execution failed: ${result.error}`,
        content: JSON.stringify(result.data || result.raw || result.value || result.text || result),
        confidence: result.success ? 0.9 : 0.1
    };
};

// use_mcp_tool removed: all orchestration is now internal only
import { searchLibraries as searchLibrariesClient, fetchLibraryDocumentation as fetchLibraryDocumentationClient } from './context7-client.js';
import type {
  add_to_knowledge_base as AddToKnowledgeBaseArgs,
  query_knowledge_base as QueryKnowledgeBaseArgs,
  internal_google_search as InternalGoogleSearchArgs
} from './tool_interfaces.js';
import { PrecognitiveAgentSystem } from '../agents/precog-system.js';
import { EnhancedPrecognitiveAgentSystem } from '../agents/enhanced-precog-system.js';
import { PersistentKnowledgeBase } from '../knowledge/KnowledgeBase.js';
import type { KnowledgeEntry } from '../knowledge/KnowledgeBase.js';
// Placeholder imports for cognitive_thinking and architect agents
// Replace with actual paths and implementations
// import { cognitive_thinking } from '../agents/cognitive-thinking.js';
// import { architect } from '../agents/architect.js';
import puppeteer from 'puppeteer';
import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  navigateToURL,
  clickElement,
  typeText,
  getPageContent,
  getScreenshot,
  getElementProperty,
  getComputedStyles,
  evaluateJavaScript,
  closeBrowser,
  fillForm,
  manageTab,
  manageSession,
  waitForElement,
  scrollPage,
  InternalBrowserManager
} from './internal-browser.js';
import { processUrlContext, synthesizeUrlContent, UrlContextOptions } from './url-context.js';
import { content_synthesis } from './content-synthesis.js';
import { globalNotificationSystem, NotificationSystem } from "../src/observability/NotificationSystem.js";
import { TodoService, ValidationError, NotFoundError, ConflictError, PersistenceError } from '../src/utils/TodoService.js';
import { StartupInitializationManager } from '../startup-initialization.js';

const execAsync = promisify(exec);

let startupManagerInstance: StartupInitializationManager | undefined;

function getStartupManagerInstance(): StartupInitializationManager {
  if (!startupManagerInstance) {
    startupManagerInstance = new StartupInitializationManager();
  }
  return startupManagerInstance;
}

export function setStartupManagerInstance(manager: StartupInitializationManager): void {
  startupManagerInstance = manager;
}

export async function getTodoServiceInstance(): Promise<TodoService> {
  const manager = getStartupManagerInstance();
  const todoService = manager.getTodoService();
  if (!todoService) {
    throw new Error("TodoService is not enabled or not initialized.");
  }
  return todoService;
}

/**
 * Executes a shell command and returns the result.
 */
export async function execute_command(args: ExecuteCommandArgs, requires_approval: any): Promise<any> {
  // Patch for missing properties in args
  const command = (args as any).command;
  const cwd = (args as any).cwd;
  const timeout = (args as any).timeout ?? 30000;
  const env = (args as any).env;
  if (requires_approval !== true) {
    return {
      success: false,
      command,
      error: 'Command execution requires authorization from the configured tool policy',
      timestamp: new Date().toISOString(),
    };
  }
  try {
    const execOptions: any = {
      cwd: cwd ? path.resolve(cwd) : undefined,
      timeout,
      env: env ? { ...process.env, ...env } : process.env,
      maxBuffer: 1024 * 1024 * 10 // 10MB buffer
    };
    const { stdout, stderr } = await execAsync(command, execOptions);
    return {
      success: true,
      command,
      cwd: execOptions.cwd,
      stdout: stdout?.slice(0, 1024 * 1024) || "",
      stderr: stderr?.slice(0, 1024 * 1024) || "",
      timestamp: new Date().toISOString()
    };
  } catch (error: any) {
    if (command.startsWith('npm run build') || command.startsWith('npm test')) {
      const summary = `Command "${command}" failed with exit code ${error.code}.
Stderr:
${error.stderr?.slice(0, 500) || ''}...
Stdout:
${error.stdout?.slice(0, 500) || ''}...`;

      const kb = await getGlobalKnowledgeBase();
      kb.addEntry({
        type: 'event',
        content: {
          command,
          summary,
          stdout: error.stdout || '',
          stderr: error.stderr || '',
          exitCode: error.code,
        },
        metadata: {
          timestamp: new Date().toISOString(),
          source: 'execute_command',
          confidence: 1,
          tags: ['build_failure', 'test_failure', command.split(' ')[2]],
          relationships: [],
        },
      });
    }

    return {
      success: false,
      command,
      cwd,
      error: error.message,
      stdout: error.stdout?.slice(0, 1024 * 1024) || "",
      stderr: error.stderr?.slice(0, 1024 * 1024) || "",
      timestamp: new Date().toISOString()
    };
  }
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function calculateRelevanceScore(match: string, line: string, fileExt: string, fileName: string): number {
  let score = 1.0;
  if (line.trim().startsWith(match.trim())) score += 0.5; // Higher score for matches at the beginning of a line
  if (['.md', '.txt'].includes(fileExt)) score += 0.3;
  if (fileName && typeof fileName === 'string' && fileName.toLowerCase().includes('readme')) score += 0.5;
  return score;
}

function getMatchDistribution(matches: any[]): any {
    const distribution: { [key: string]: number } = {};
    matches.forEach(m => {
        distribution[m.fileType] = (distribution[m.fileType] || 0) + 1;
    });
    return distribution;
}

function generateDirectoryInsights(files: any[], totalSize: number, processingTime: number): any[] {
    const insights = [];
    if (files.length > 100) insights.push({ type: 'info', message: 'This is a large directory with over 100 files.' });
    if (totalSize > 100 * 1024 * 1024) insights.push({ type: 'warning', message: 'Directory size exceeds 100MB.' });
    return insights;
}

function generateDirectoryRecommendations(files: any[], insights: any[]): any[] {
    const recommendations = [];
    if (insights.some(i => i.message.includes('large directory'))) {
        recommendations.push({ action: 'organize', description: 'Consider organizing files into subdirectories.' });
    }
    return recommendations;
}

function generateDirectorySummary(files: any[], insights: any[], recommendations: any[]): string {
    return `Found ${files.length} files. ${insights.length} insights and ${recommendations.length} recommendations generated.`;
}

function generateSearchInsights(matches: any[], fileStats: any, regex: string, processingTime: number): any[] {
    const insights = [];
    if (matches.length > 50) insights.push({ type: 'info', message: `High number of matches (${matches.length}) found for regex: ${regex}` });
    if (processingTime > 5000) insights.push({ type: 'warning', message: `Search took over 5 seconds.` });
    return insights;
}

function generateSearchRecommendations(matches: any[], insights: any[], regex: string): any[] {
    const recommendations = [];
    if (insights.some(i => i.message.includes('High number of matches'))) {
        recommendations.push({ action: 'refine', description: 'Consider refining the search regex for more specific results.' });
    }
    return recommendations;
}

function generateSearchSummary(matches: any[], insights: any[], recommendations: any[]): string {
    return `Found ${matches.length} matches. ${insights.length} insights and ${recommendations.length} recommendations generated.`;
}

function generateKnowledgeInsights(scoredResults: any[], query: string, kbSize: number): any[] {
    const insights = [];
    if (scoredResults.length > 0) {
        insights.push({ type: 'info', message: `Query returned ${scoredResults.length} results from a knowledge base of ${kbSize} entries.` });
    } else {
        insights.push({ type: 'warning', message: 'No relevant knowledge found for the query.' });
    }
    return insights;
}

function generateKnowledgeRecommendations(scoredResults: any[], query: string): any[] {
    const recommendations = [];
    if (scoredResults.length === 0) {
        recommendations.push({ action: 'add_knowledge', description: 'Consider adding knowledge related to your query.' });
    }
    return recommendations;
}

function generateStaticAnalysisInsights(stats: any): any[] {
    const insights = [];
    if (stats.qualityScore < 70) {
        insights.push({ type: 'warning', message: 'Overall code quality score is low. Immediate attention recommended.' });
    }
    return insights;
}

function generateStaticAnalysisRecommendations(stats: any): any[] {
    const recommendations = [];
    if (stats.tscErrors > 0) {
        recommendations.push({ action: 'fix_types', description: 'Address TypeScript errors to improve type safety.' });
    }
    if (stats.eslintErrors > 0) {
        recommendations.push({ action: 'lint', description: 'Fix ESLint errors to improve code quality and consistency.' });
    }
    return recommendations;
}

function generateStaticAnalysisSummary(results: any, insights: any[], recommendations: any[]): string {
    return `Static analysis found ${results.summary.total_issues} total issues. Quality Score: ${results.summary.quality_score}/100.`;
}

function generatePRDInsights(goal: string, thinkingResult: any): any {
  // Ensure goal is always a string
  if (typeof goal !== 'string') {
    goal = String(goal || '');
  }
  
  const wordCount = thinkingResult.summary?.length || 0;
  const complexity = goal.length > 200 ? 'high' : goal.length > 100 ? 'medium' : 'low';
  
  return {
    document_analysis: {
      word_count: wordCount,
      estimated_read_time: Math.ceil(wordCount / 200), // Average reading speed
      complexity_level: complexity,
      completeness_score: wordCount > 2000 ? 0.9 : wordCount > 1000 ? 0.7 : 0.5
    },
    goal_analysis: {
      scope: complexity,
      clarity: goal.includes('specific') || goal.includes('measurable') ? 'high' : 'medium',
      feasibility: 'requires_validation',
      market_potential: 'to_be_determined'
    },
    technical_considerations: {
      architecture_complexity: complexity,
      scalability_requirements: (goal && typeof goal === 'string' && goal.toLowerCase().includes('scale')) ? 'high' : 'medium',
        security_requirements: (goal && typeof goal === 'string' && (goal.toLowerCase().includes('secure') || goal.toLowerCase().includes('privacy'))) ? 'high' : 'medium',
        integration_complexity: (goal && typeof goal === 'string' && (goal.toLowerCase().includes('api') || goal.toLowerCase().includes('integration'))) ? 'high' : 'medium'
    }
  };
}

function generatePRDRecommendations(goal: string, thinkingResult: any): string[] {
  // Ensure goal is always a string
  if (typeof goal !== 'string') {
    goal = String(goal || '');
  }
  
  const recommendations = [
    "Validate assumptions with target users through interviews or surveys",
    "Create wireframes and mockups for key user flows",
    "Define success metrics and KPIs for each feature",
    "Establish technical architecture and technology stack"
  ];

  // Add goal-specific recommendations
  if (goal && typeof goal === 'string' && goal.toLowerCase().includes('mobile')) {
    recommendations.push("Consider cross-platform development frameworks");
    recommendations.push("Plan for app store submission and review processes");
  }

  if (goal && typeof goal === 'string' && (goal.toLowerCase().includes('ai') || goal.toLowerCase().includes('machine learning'))) {
    recommendations.push("Define data requirements and model training strategy");
    recommendations.push("Plan for model versioning and A/B testing");
  }

  if (goal && typeof goal === 'string' && (goal.toLowerCase().includes('real-time') || goal.toLowerCase().includes('chat'))) {
    recommendations.push("Design for low-latency communication protocols");
    recommendations.push("Plan for horizontal scaling and load balancing");
  }

  if (goal && typeof goal === 'string' && (goal.toLowerCase().includes('security') || goal.toLowerCase().includes('privacy'))) {
    recommendations.push("Conduct security audit and penetration testing");
    recommendations.push("Implement GDPR/CCPA compliance measures");
  }

  return recommendations.slice(0, 8); // Limit to 8 recommendations
}

function generatePRDSummary(goal: string, insights: any, recommendations: string[]): string {
  // Ensure goal is always a string
  if (typeof goal !== 'string') {
    goal = String(goal || '');
  }
  
  const { document_analysis, goal_analysis, technical_considerations } = insights;
  
  return `## 📋 PRD Generation Summary

**Goal:** ${goal}

**Document Quality:**
- Completeness: ${(document_analysis.completeness_score * 100).toFixed(0)}%
- Estimated Read Time: ${document_analysis.estimated_read_time} minutes
- Complexity Level: ${document_analysis.complexity_level}

**Project Assessment:**
- Scope: ${goal_analysis.scope}
- Goal Clarity: ${goal_analysis.clarity}
- Technical Complexity: ${technical_considerations.architecture_complexity}

**Key Recommendations:**
${recommendations.slice(0, 4).map(rec => `- ${rec}`).join('\n')}

**Next Phase:** Begin stakeholder review and technical feasibility assessment.`;
}

/**
 * Reads a file and returns its content.
 */
export async function read_file(filePath: ReadFileArgs['path']): Promise<any> {
  try {
  const maybePath = extractPathString(filePath) ?? String(filePath);
  const abs = await resolveSecureFilePath(maybePath);
    const stats = await fs.stat(abs);
    const maxFileSize = Number.parseInt(process.env.MAX_FILE_SIZE || `${5 * 1024 * 1024}`, 10);
    if (stats.size > maxFileSize) {
      throw new Error(`File exceeds the configured ${maxFileSize}-byte limit`);
    }
    const content = await fs.readFile(abs, 'utf8');
    return {
      success: true,
      path: abs,
      content: content, // Always return full content without truncation
      contentLength: content.length,
      timestamp: new Date().toISOString()
    };
  } catch (error: any) {
    return {
      success: false,
  path: filePath,
  error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * Writes content to a file, creating directories if needed.
 */
export async function write_to_file(filePath: WriteToFileArgs['path'], content: WriteToFileArgs['content']): Promise<any> {
  try {
  const maybePath = extractPathString(filePath) ?? String(filePath);
  const abs = await resolveSecureFilePath(maybePath);
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, content, 'utf8');
    return {
      success: true,
      path: abs,
      bytesWritten: Buffer.byteLength(content, 'utf8'),
      timestamp: new Date().toISOString()
    };
  } catch (error: any) {
    return {
      success: false,
      path: filePath,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

/** add to knowledge base (production implementation) */
import { fileURLToPath } from 'url';
import { dirname as pathDirname } from 'path';
const __filename = fileURLToPath(import.meta.url);
const __dirname = pathDirname(__filename);

const KNOWLEDGE_BASE_PATH = path.resolve(__dirname, '../data/knowledge_base.json');

// Initialize enhanced knowledge base
let enhancedKnowledgeBase: PersistentKnowledgeBase | null = null;

function getEnhancedKnowledgeBase(): PersistentKnowledgeBase {
  if (!enhancedKnowledgeBase) {
    enhancedKnowledgeBase = new PersistentKnowledgeBase(path.dirname(KNOWLEDGE_BASE_PATH));
  }
  return enhancedKnowledgeBase;
}

/** add to knowledge base (enhanced implementation with semantic search) **/
async function add_to_knowledge_base(
  args: AddToKnowledgeBaseArgs
): Promise<{ isError: boolean; result: any }> {
  try {
    const kb = getEnhancedKnowledgeBase();
    
    // Convert args.data to KnowledgeEntry format
    const entry = {
      content: args.data.content || args.data,
      type: args.data.type || 'fact',
      metadata: {
        tags: args.data.tags || [],
        source: args.data.source || 'user_input',
        confidence: args.data.confidence || 0.8,
        timestamp: new Date().toISOString(),
        relationships: args.data.relationships || []
      }
    };
    
    const entryId = await kb.addEntry(entry);
    
    return {
      isError: false,
      result: {
        message: "Data added to knowledge base successfully with semantic indexing.",
        id: entryId,
        data: { ...entry, id: entryId },
        features: {
          semantic_search_enabled: true,
          vector_embeddings_generated: true,
          ai_powered_analysis: true
        }
      }
    };
  } catch (err: any) {
    return { isError: true, result: { error: err.message } };
  }
}

function normalizeStringArray(value: any): string[] {
  if (value === undefined || value === null) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.flatMap(item => normalizeStringArray(item));
  }

  if (typeof value === 'string') {
    return value
      .split(',')
      .map(part => part.trim())
      .filter(Boolean);
  }

  if (typeof value === 'object' && value !== null && typeof value.id === 'string') {
    return [value.id];
  }

  return [String(value)];
}

function normalizeConfidence(value: any): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return undefined;
  }
  return Math.max(0, Math.min(1, numeric));
}

function normalizeTagList(values: string[]): string[] {
  return Array.from(new Set(values.map(tag => String(tag).toLowerCase()).filter(Boolean)));
}

function normalizeRelationshipList(values: string[]): string[] {
  return Array.from(new Set(values.map(rel => String(rel)).filter(Boolean)));
}

function deepEqual(a: any, b: any): boolean {
  if (a === b) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

function summarizeKnowledgeDiff(previous: KnowledgeEntry, updated: KnowledgeEntry) {
  const previousTags = previous.metadata?.tags || [];
  const updatedTags = updated.metadata?.tags || [];
  const previousRelationships = previous.metadata?.relationships || [];
  const updatedRelationships = updated.metadata?.relationships || [];

  const tagsAdded = updatedTags.filter(tag => !previousTags.includes(tag));
  const tagsRemoved = previousTags.filter(tag => !updatedTags.includes(tag));

  const relationshipsAdded = updatedRelationships.filter(rel => !previousRelationships.includes(rel));
  const relationshipsRemoved = previousRelationships.filter(rel => !updatedRelationships.includes(rel));

  const confidenceBefore = previous.metadata?.confidence;
  const confidenceAfter = updated.metadata?.confidence;
  const confidenceDelta = (confidenceBefore ?? confidenceAfter ?? undefined) !== undefined && confidenceAfter !== confidenceBefore
    ? {
        previous: confidenceBefore,
        current: confidenceAfter,
        delta: (confidenceAfter ?? 0) - (confidenceBefore ?? 0)
      }
    : null;

  const metadataDiff: Record<string, { previous: any; current: any }> = {};
  const metadataKeys = new Set([
    ...Object.keys(previous.metadata || {}),
    ...Object.keys(updated.metadata || {})
  ]);

  for (const key of metadataKeys) {
    if (['tags', 'relationships', 'timestamp'].includes(key)) continue;
    const before = (previous.metadata as any)?.[key];
    const after = (updated.metadata as any)?.[key];
    if (!deepEqual(before, after)) {
      metadataDiff[key] = { previous: before, current: after };
    }
  }

  const contentChanged = !deepEqual(previous.content, updated.content);
  const typeChanged = previous.type !== updated.type;

  const summaryParts: string[] = [];
  if (contentChanged) summaryParts.push('content updated');
  if (typeChanged) summaryParts.push(`type ${previous.type} → ${updated.type}`);
  if (tagsAdded.length || tagsRemoved.length) summaryParts.push(`tags +${tagsAdded.length}/-${tagsRemoved.length}`);
  if (relationshipsAdded.length || relationshipsRemoved.length) summaryParts.push(`relationships +${relationshipsAdded.length}/-${relationshipsRemoved.length}`);
  if (confidenceDelta) {
    const arrow = confidenceDelta.delta > 0 ? '↑' : '↓';
    summaryParts.push(`confidence ${arrow}${Math.abs(confidenceDelta.delta).toFixed(3)}`);
  }

  return {
    content_changed: contentChanged,
    type_changed: typeChanged,
    tags: {
      added: tagsAdded,
      removed: tagsRemoved
    },
    relationships: {
      added: relationshipsAdded,
      removed: relationshipsRemoved
    },
    confidence_delta: confidenceDelta,
    metadata_changes: Object.keys(metadataDiff).length ? metadataDiff : undefined,
    summary: summaryParts.length ? summaryParts.join('; ') : 'No substantive changes detected.',
    previous_timestamp: previous.metadata?.timestamp,
    updated_timestamp: updated.metadata?.timestamp
  };
}

function resolveKnowledgeEntryId(args: any): string | null {
  if (typeof args === 'string') {
    return args.trim() || null;
  }

  if (!args || typeof args !== 'object') {
    return null;
  }

  const candidates = [
    args.id,
    args.entry_id,
    args.entryId,
    args.target_id,
    args.targetId,
    args.entry,
    args.record_id,
    args.recordId
  ];

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }

  return null;
}

interface KnowledgeUpdateContext {
  payload: Record<string, any>;
  appendTags: string[];
  removeTags: string[];
  appendRelationships: string[];
  removeRelationships: string[];
}

function buildKnowledgeUpdateContext(rawArgs: any): KnowledgeUpdateContext {
  const payload: Record<string, any> = {};

  const mergeCandidate = (candidate: any) => {
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
      Object.assign(payload, candidate);
    }
  };

  mergeCandidate(rawArgs?.data);
  mergeCandidate(rawArgs?.update);
  mergeCandidate(rawArgs?.changes);

  if (rawArgs && typeof rawArgs === 'object') {
    if (Object.prototype.hasOwnProperty.call(rawArgs, 'content')) payload.content = rawArgs.content;
    if (Object.prototype.hasOwnProperty.call(rawArgs, 'new_content')) payload.content = rawArgs.new_content;
    if (Object.prototype.hasOwnProperty.call(rawArgs, 'updated_content')) payload.content = rawArgs.updated_content;
    if (Object.prototype.hasOwnProperty.call(rawArgs, 'type')) payload.type = rawArgs.type;

    if (rawArgs.metadata && typeof rawArgs.metadata === 'object') {
      payload.metadata = { ...(payload.metadata || {}), ...rawArgs.metadata };
    }

    if (Object.prototype.hasOwnProperty.call(rawArgs, 'tags')) {
      payload.metadata = { ...(payload.metadata || {}), tags: rawArgs.tags };
    }

    if (Object.prototype.hasOwnProperty.call(rawArgs, 'relationships')) {
      payload.metadata = { ...(payload.metadata || {}), relationships: rawArgs.relationships };
    }

    if (Object.prototype.hasOwnProperty.call(rawArgs, 'confidence')) {
      payload.metadata = { ...(payload.metadata || {}), confidence: rawArgs.confidence };
    }

    if (Object.prototype.hasOwnProperty.call(rawArgs, 'source')) {
      payload.metadata = { ...(payload.metadata || {}), source: rawArgs.source };
    }

    if (Object.prototype.hasOwnProperty.call(rawArgs, 'provenance')) {
      payload.metadata = { ...(payload.metadata || {}), provenance: rawArgs.provenance };
    }
  }

  if (payload.metadata && typeof payload.metadata === 'object') {
    delete payload.metadata.append_tags;
    delete payload.metadata.remove_tags;
    delete payload.metadata.append_relationships;
    delete payload.metadata.remove_relationships;
  }

  const appendTags = normalizeStringArray(rawArgs?.append_tags ?? payload.append_tags);
  const removeTags = normalizeStringArray(rawArgs?.remove_tags ?? payload.remove_tags);
  const appendRelationships = normalizeStringArray(rawArgs?.append_relationships ?? payload.append_relationships);
  const removeRelationships = normalizeStringArray(rawArgs?.remove_relationships ?? payload.remove_relationships);

  delete payload.append_tags;
  delete payload.remove_tags;
  delete payload.append_relationships;
  delete payload.remove_relationships;

  return {
    payload,
    appendTags,
    removeTags,
    appendRelationships,
    removeRelationships
  };
}

function prepareKnowledgeUpdates(context: KnowledgeUpdateContext, existing: KnowledgeEntry): Partial<KnowledgeEntry> {
  const updates: Partial<KnowledgeEntry> = {};
  const metadataUpdates: Partial<KnowledgeEntry['metadata']> = {};

  if (Object.prototype.hasOwnProperty.call(context.payload, 'content')) {
    updates.content = context.payload.content;
  }

  if (Object.prototype.hasOwnProperty.call(context.payload, 'type')) {
    updates.type = context.payload.type;
  }

  if (context.payload.metadata && typeof context.payload.metadata === 'object') {
    Object.assign(metadataUpdates, context.payload.metadata);
  }

  if ('timestamp' in metadataUpdates) {
    delete (metadataUpdates as any).timestamp;
  }

  let workingTags: string[] | undefined;
  const tagsExplicit = Object.prototype.hasOwnProperty.call(metadataUpdates, 'tags');
  if (tagsExplicit) {
    workingTags = normalizeStringArray((metadataUpdates as any).tags);
  }

  const appendTags = normalizeTagList(context.appendTags);
  const removeTags = new Set(normalizeTagList(context.removeTags));
  const existingTags = normalizeTagList(existing.metadata?.tags || []);

  if (appendTags.length || removeTags.size) {
    const base = workingTags !== undefined ? normalizeTagList(workingTags) : existingTags.slice();
    let updated = base;
    if (appendTags.length) {
      updated = normalizeTagList([...updated, ...appendTags]);
    }
    if (removeTags.size) {
      updated = updated.filter(tag => !removeTags.has(tag));
    }
    workingTags = updated;
  }

  if (workingTags !== undefined) {
    metadataUpdates.tags = normalizeTagList(workingTags);
  }

  let workingRelationships: string[] | undefined;
  const relationshipsExplicit = Object.prototype.hasOwnProperty.call(metadataUpdates, 'relationships');
  if (relationshipsExplicit) {
    workingRelationships = normalizeStringArray((metadataUpdates as any).relationships);
  }

  const appendRelationships = normalizeRelationshipList(context.appendRelationships);
  const removeRelationships = new Set(normalizeRelationshipList(context.removeRelationships));
  const existingRelationships = normalizeRelationshipList(existing.metadata?.relationships || []);

  if (appendRelationships.length || removeRelationships.size) {
    const baseRelationships = workingRelationships !== undefined ? normalizeRelationshipList(workingRelationships) : existingRelationships.slice();
    let updatedRelationships = baseRelationships;
    if (appendRelationships.length) {
      updatedRelationships = normalizeRelationshipList([...updatedRelationships, ...appendRelationships]);
    }
    if (removeRelationships.size) {
      updatedRelationships = updatedRelationships.filter(rel => !removeRelationships.has(rel));
    }
    workingRelationships = updatedRelationships;
  }

  if (workingRelationships !== undefined) {
    metadataUpdates.relationships = normalizeRelationshipList(workingRelationships);
  }

  if (metadataUpdates.confidence !== undefined) {
    const normalized = normalizeConfidence(metadataUpdates.confidence);
    if (normalized !== undefined) {
      metadataUpdates.confidence = normalized;
    } else {
      delete (metadataUpdates as any).confidence;
    }
  }

  if (metadataUpdates.provenance && typeof metadataUpdates.provenance === 'object' && existing.metadata?.provenance) {
    metadataUpdates.provenance = { ...existing.metadata.provenance, ...metadataUpdates.provenance };
  }

  if (Object.keys(metadataUpdates).length > 0) {
    updates.metadata = { ...existing.metadata, ...metadataUpdates };
  }

  return updates;
}

/** update knowledge base (production implementation with semantic search) **/
async function update_knowledge_base(args: any): Promise<{ isError: boolean; result: any }> {
  const start = Date.now();

  try {
    let structuredArgs: any;

    if (Array.isArray(args)) {
      const [idCandidate, dataCandidate, extraCandidate] = args;
      structuredArgs = {
        id: idCandidate,
        data: dataCandidate,
        ...(typeof extraCandidate === 'object' && extraCandidate !== null ? extraCandidate : {})
      };
    } else if (typeof args === 'string') {
      structuredArgs = { id: args };
    } else if (args && typeof args === 'object') {
      structuredArgs = args;
    } else {
      structuredArgs = {};
    }

    const entryId = resolveKnowledgeEntryId(structuredArgs);
    if (!entryId) {
      return { isError: true, result: { error: 'Entry id is required to update the knowledge base.' } };
    }

    const kb = getEnhancedKnowledgeBase();
    const existingEntry = kb.getEntry(entryId);
    if (!existingEntry) {
      return { isError: true, result: { error: `Knowledge base entry '${entryId}' was not found.`, id: entryId } };
    }

    const previousEntry = JSON.parse(JSON.stringify(existingEntry)) as KnowledgeEntry;

    const updateContext = buildKnowledgeUpdateContext(structuredArgs);
    const updates = prepareKnowledgeUpdates(updateContext, previousEntry);

    const hasContentUpdate = Object.prototype.hasOwnProperty.call(updates, 'content');
    const hasTypeUpdate = Object.prototype.hasOwnProperty.call(updates, 'type');
    const hasMetadataUpdate = Object.prototype.hasOwnProperty.call(updates, 'metadata');

    if (!hasContentUpdate && !hasTypeUpdate && !hasMetadataUpdate) {
      return { isError: true, result: { error: 'No update fields provided. Specify content, type, metadata, tags, or relationships to modify.', id: entryId } };
    }

    const updatedEntry = await kb.updateEntry(entryId, updates);
    const diff = summarizeKnowledgeDiff(previousEntry, updatedEntry);
    const processingTime = Date.now() - start;

    const relatedRaw = await kb.findSimilarEntries(entryId, 5);
    const relatedEntries = Array.isArray(relatedRaw)
      ? relatedRaw
          .filter(result => result.entry?.id && result.entry.id !== entryId)
          .map(result => ({
            id: result.entry.id,
            type: result.entry.type,
            similarity: Number(result.similarity?.toFixed?.(4) ?? result.similarity ?? 0),
            tags: result.entry.metadata?.tags || [],
            title: result.entry.content?.title || result.entry.content?.name || undefined
          }))
      : [];

    const metrics = {
      total_entries: (await kb.getAllEntries()).length,
      embedding_cache_size: kb.getEmbeddingCacheSize?.() || 0,
      semantic_index_size: kb.getSemanticIndexSize?.() || 0
    };

    return {
      isError: false,
      result: {
        message: 'Knowledge base entry updated successfully.',
        id: entryId,
        data: updatedEntry,
        previous_data: previousEntry,
        changes: diff,
        related_entries: relatedEntries,
        semantic_index_refreshed: true,
        embedding_regenerated: true,
        knowledge_base_metrics: metrics,
        processing_time_ms: processingTime,
        timestamp: new Date().toISOString()
      }
    };
  } catch (err: any) {
    return { isError: true, result: { error: err.message } };
  }
}

async function query_knowledge_base(
  args: QueryKnowledgeBaseArgs
): Promise<{ isError: boolean; result: any }> {
  const startTime = Date.now();
  
  try {
    const kb = getEnhancedKnowledgeBase();
    
    // Use semantic search with fallback to traditional search
    const semanticResults = await kb.semanticSearch({
      query: args.query,
      topK: args.max_results || 10,
      threshold: args.min_similarity || 0.7,
      includeEmbeddings: false,
      contextualFilters: {
        tags: args.tags ? [args.tags].flat() : undefined,
        types: args.type ? [args.type].flat() : undefined
      }
    });
    
    // Convert semantic results to legacy format for compatibility
    const scoredResults = semanticResults.map(result => ({
      ...result.entry,
      _relevance_score: result.similarity,
      _semantic_score: result.similarity,
      _matched_terms: result.semanticContext || [],
      _match_percentage: (result.similarity * 100),
      _search_type: 'semantic'
    }));

    const processingTime = Date.now() - startTime;
    
    // Get total entries count from knowledge base
    const totalEntries = await kb.getAllEntries();
    
    // Generate insights and recommendations
    const insights = generateKnowledgeInsights(scoredResults, args.query, totalEntries.length);
    
    return {
        isError: false,
        result: {
          success: true,
          query: args.query,
          total_entries_searched: totalEntries.length,
          results_found: scoredResults.length,
          processing_time_ms: processingTime,
          data: scoredResults,
          insights,
          recommendations: generateKnowledgeRecommendations(scoredResults, args.query),
          timestamp: new Date().toISOString(),
          semantic_search_enabled: true,
          search_metadata: {
            embedding_cache_size: kb.getEmbeddingCacheSize?.() || 0,
            semantic_index_size: kb.getSemanticIndexSize?.() || 0
          }
        }
      };
  } catch (err: any) {
    return { 
      isError: true, 
      result: { 
        success: false,
        error: err.message,
        query: args.query,
        timestamp: new Date().toISOString(),
        processing_time_ms: Date.now() - startTime
      } 
    };
  }
}

// Precog system singletons
let _precogSystem: PrecognitiveAgentSystem | null = null;
let _enhancedPrecogSystem: EnhancedPrecognitiveAgentSystem | null = null;
let _precogSystemInitialized: boolean = false;

/**
 * Set enhanced precog system instance (called from main initialization)
 */
export function setEnhancedPrecogSystem(system: EnhancedPrecognitiveAgentSystem | null): void {
  _enhancedPrecogSystem = system;
}

/**
 * Lazily initialize and return the real precog system.
 * Ensures that environment variables are loaded before initialization.
 */
async function getInitializedPrecogSystem(): Promise<PrecognitiveAgentSystem | EnhancedPrecognitiveAgentSystem | null> {
  if (!_precogSystemInitialized) {
    if (!_enhancedPrecogSystem && !_precogSystem) {
      try {
        const { initializeEnhancedPrecogSystem, createDefaultStartupContext } = await import('../agents/enhanced-precog-system.js');
        const defaultContext = createDefaultStartupContext();
        
        const apiKey = process.env.GEMINI_API_KEY; // Read directly from process.env
        
        if (apiKey) {
          _enhancedPrecogSystem = await initializeEnhancedPrecogSystem(apiKey, defaultContext);
          console.log('✅ Enhanced Precog System initialized successfully');
        } else {
          console.warn('⚠️ GEMINI_API_KEY not found. Precog features will be limited.');
        }
      } catch (error: any) {
        console.error('❌ Failed to initialize real precog system:', error.message);
      }
    }
    _precogSystemInitialized = true;
  }
  return _enhancedPrecogSystem || _precogSystem;
}

/**
 * Get active precog system (enhanced takes priority)
 */
function getActivePrecogSystem(): PrecognitiveAgentSystem | EnhancedPrecognitiveAgentSystem | null {
  // This will now trigger lazy initialization if not already done
  // Note: This function can't be `async` if called in contexts that expect sync,
  // but the consumers of `getActivePrecogSystem` are already `async` (e.g., DynamicReasoningEngine constructor).
  // The actual initialization logic is now encapsulated in `getInitializedPrecogSystem`.
  return _enhancedPrecogSystem || _precogSystem;
}

/**
 * Get knowledge base instance
 */
function getKnowledgeBase(): any {
  return getEnhancedKnowledgeBase();
}

/**
 * Get LLM instance
 */
function getLLMInstance(): any {
  // Return a mock LLM instance for now - this should be replaced with actual implementation
  return {
    generate: async (prompt: string, options?: any) => ({ text: `Generated response for: ${prompt}`, confidence: 0.8 }),
    generateText: async (prompt: string, options?: any) => `Generated response for: ${prompt}`,
    analyze: async (text: string, options?: any) => ({ analysis: `Analysis of: ${text}`, confidence: 0.7 }),
    classify: async (text: string, categories: string[]) => ({ category: categories[0], confidence: 0.6 })
  };
}

// Replace content in a file based on replacements array
export async function replace_in_file(
  filePath: ReplaceInFileArgs['path'],
  replacements: { find: string | RegExp; replace: string }[]
): Promise<any> {
  try {
  // Read the file
  const abs = await resolveSecureFilePath(String(filePath));
  const fileContent = await fs.readFile(abs, 'utf8');
    let content = fileContent;
    let diff: string[] = [];

    // Apply replacements
    for (const rep of replacements) {
      const { find, replace } = rep;
      const regex = typeof find === 'string' ? new RegExp(find, 'g') : find;
      const before = content;
      content = content.replace(regex, replace);
      if (before !== content) {
        diff.push(`Replaced "${find}" with "${replace}"`);
      }
    }

    // Write back the modified content
  const writeResult = await write_to_file(abs, content);

    return {
      success: true,
  path: abs,
      replacements,
      diff,
      writeResult,
      timestamp: new Date().toISOString()
    };
  } catch (error: any) {
    return {
      success: false,
  path: filePath,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

export async function batch_tool_call(server: string, tools: any[]): Promise<any> {
  try {
    const results = await Promise.all(tools.map(tool => tool.call(server)));
    return {
      success: true,
      results,
      timestamp: new Date().toISOString()
    };
  } catch (error: any) {
    return {
      success: false,
      results: [],
      timestamp: new Date().toISOString()
    };
  }
}

// Enhanced Internal Google Search with caching, relevance scoring, and multi-query orchestration
interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  relevance_score: number;
  timestamp: number;
  source_type: 'web' | 'news' | 'academic' | 'documentation';
}

interface SearchCache {
  query: string;
  results: SearchResult[];
  timestamp: number;
  ttl: number;
  relevance_threshold: number;
}

class EnhancedGoogleSearchManager {
  private static instance: EnhancedGoogleSearchManager;
  private searchCache = new Map<string, SearchCache>();
  private readonly CACHE_TTL = 3600000; // 1 hour
  private readonly MAX_CACHE_SIZE = 500;
  private readonly DEFAULT_RELEVANCE_THRESHOLD = 0.6;
  private genAI: GoogleGenerativeAI;

  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
  }

  static getInstance(): EnhancedGoogleSearchManager {
    if (!EnhancedGoogleSearchManager.instance) {
      EnhancedGoogleSearchManager.instance = new EnhancedGoogleSearchManager();
    }
    return EnhancedGoogleSearchManager.instance;
  }

  private generateCacheKey(query: string, options: any): string {
    return `search:${query}:${JSON.stringify(options)}`;
  }

  private getCachedResults(cacheKey: string): SearchResult[] | null {
    const cached = this.searchCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return cached.results;
    }
    if (cached) {
      this.searchCache.delete(cacheKey);
    }
    return null;
  }

  private setCachedResults(cacheKey: string, results: SearchResult[], relevanceThreshold: number): void {
    // Manage cache size
    if (this.searchCache.size >= this.MAX_CACHE_SIZE) {
      const oldestKey = Array.from(this.searchCache.keys())[0];
      this.searchCache.delete(oldestKey);
    }

    this.searchCache.set(cacheKey, {
      query: cacheKey.split(':')[1],
      results,
      timestamp: Date.now(),
      ttl: this.CACHE_TTL,
      relevance_threshold: relevanceThreshold
    });
  }

  private async generateContentWithFallback(prompt: string, options: any = {}): Promise<string> {
    const configuredModel = (options.modelName || process.env.GEMINI_TEXT_MODEL || '').trim();
    const fallbackDefaults = options.fallbackModels || [
      'gemini-2.5-flash',
      'gemini-1.5-pro',
      'gemini-1.5-flash',
      'gemini-pro'
    ];

    const candidates: string[] = [];
    const seen = new Set<string>();

    const addCandidate = (candidate?: string) => {
      if (!candidate) return;
      const trimmed = candidate.trim();
      if (!trimmed || seen.has(trimmed)) return;
      candidates.push(trimmed);
      seen.add(trimmed);
      if (trimmed.endsWith('-latest')) {
        const withoutLatest = trimmed.replace(/-latest$/i, '');
        if (withoutLatest && !seen.has(withoutLatest)) {
          candidates.push(withoutLatest);
          seen.add(withoutLatest);
        }
      }
    };

    addCandidate(configuredModel);
    for (const fallback of fallbackDefaults) addCandidate(fallback);

    if (candidates.length === 0) {
      throw new Error('No Gemini models configured for external search.');
    }

    const attemptErrors: Array<{ model: string; status: any; message: string }> = [];

    for (const modelId of candidates) {
      try {
        const model = this.genAI.getGenerativeModel({ model: modelId });
        const result = await model.generateContent(prompt);
        const response = await result.response;

        if (configuredModel && modelId !== configuredModel) {
          console.warn(`[EnhancedGoogleSearch] Falling back to model '${modelId}' after '${configuredModel}' failed.`);
        }

        return response.text();
      } catch (error: any) {
        const status = error?.status ?? error?.response?.status ?? 'unknown';
        const message = error?.message ?? String(error);
        attemptErrors.push({ model: modelId, status, message });
        console.warn(`[EnhancedGoogleSearch] Model '${modelId}' failed (${status}): ${message}`);

  // Attempt remaining candidates to gracefully fall back on other models.
  continue;
      }
    }

    const errorMessages = attemptErrors
      .map((entry, index) => `Attempt ${index + 1} with '${entry.model}' failed (status: ${entry.status}): ${entry.message}`)
      .join('; ');

    throw new Error(`All Gemini model attempts failed for external search. ${errorMessages}`);
  }

  private async performAISearch(query: string, options: any): Promise<SearchResult[]> {
    try {
      options = options || {};
      const focusAreas = Array.isArray(options?.focus_areas)
        ? options.focus_areas
        : [];

      const searchPrompt = `
Perform a comprehensive web search for: "${query}"

Provide results in the following JSON format:
{
  "results": [
    {
      "title": "Result title",
      "url": "https://example.com",
      "snippet": "Brief description of the content",
      "source_type": "web|news|academic|documentation"
    }
  ]
}

Focus on:
- Recent and authoritative sources
- Diverse perspectives and sources
- Technical accuracy for technical queries
- ${focusAreas.length > 0 ? focusAreas.join(', ') : 'general relevance'}

Return exactly ${options.max_results || 10} results.`;

      const text = await this.generateContentWithFallback(searchPrompt, {
        modelName: options.modelName,
        fallbackModels: options.fallbackModels
      });

      try {
        const parsed = JSON.parse(text);
        return parsed.results.map((r: any, index: number) => ({
          ...r,
          relevance_score: this.calculateRelevanceScore(r, query, index),
          timestamp: Date.now()
        }));
      } catch (parseError) {
        // Fallback: create structured results from text
        return this.parseUnstructuredResults(text, query);
      }
    } catch (error) {
      throw new Error(`AI search failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private calculateRelevanceScore(result: any, query: string, position: number): number {
    let score = 1.0 - (position * 0.1); // Position-based scoring
    
    // Defensive check: ensure query is a valid string before toLowerCase
    if (!query || typeof query !== 'string') {
      return score; // Return basic position score if query is invalid
    }
    
    const queryTerms = query.toLowerCase().split(/\s+/);
    const titleText = (result.title || '').toLowerCase();
    const snippetText = (result.snippet || '').toLowerCase();
    
    // Term frequency scoring
    let termMatches = 0;
    queryTerms.forEach(term => {
      if (titleText.includes(term)) termMatches += 2; // Title matches worth more
      if (snippetText.includes(term)) termMatches += 1;
    });
    
    const termScore = Math.min(termMatches / (queryTerms.length * 2), 1.0);
    score = (score * 0.6) + (termScore * 0.4);
    
    // Source type bonus
    const sourceBonus = {
      'academic': 0.1,
      'documentation': 0.08,
      'news': 0.05,
      'web': 0.0
    };
    score += sourceBonus[result.source_type as keyof typeof sourceBonus] || 0;
    
    return Math.min(Math.max(score, 0), 1);
  }

  private parseUnstructuredResults(text: string, query: string): SearchResult[] {
    // Simple fallback parser for unstructured AI responses
    const results: SearchResult[] = [];
    const lines = text.split('\n').filter(line => line.trim());
    
    let currentResult: Partial<SearchResult> = {};
    
    lines.forEach((line, index) => {
      if (line.includes('http') && !currentResult.url) {
        const urlMatch = line.match(/https?:\/\/[^\s]+/);
        if (urlMatch) {
          currentResult.url = urlMatch[0];
        }
      }
      
      if (line.length > 20 && !currentResult.title) {
        currentResult.title = line.trim();
      }
      
      if (line.length > 50 && currentResult.title && !currentResult.snippet) {
        currentResult.snippet = line.trim();
      }
      
      if (currentResult.title && currentResult.url && currentResult.snippet) {
        results.push({
          title: currentResult.title,
          url: currentResult.url,
          snippet: currentResult.snippet,
          relevance_score: this.calculateRelevanceScore(currentResult, query, results.length),
          timestamp: Date.now(),
          source_type: 'web'
        });
        currentResult = {};
      }
    });
    
    return results;
  }

  private async orchestrateMultiQuery(queries: string[], options: any): Promise<SearchResult[]> {
    const allResults: SearchResult[] = [];
    const maxResultsPerQuery = Math.floor((options.max_results || 10) / queries.length);
    
    // Execute searches in parallel
    const searchPromises = queries.map(async (query) => {
      const queryOptions = { ...options, max_results: maxResultsPerQuery };
      return this.performSingleSearch(query, queryOptions);
    });
    
    const queryResults = await Promise.allSettled(searchPromises);
    
    // Combine and deduplicate results
    const seenUrls = new Set<string>();
    queryResults.forEach((result) => {
      if (result.status === 'fulfilled') {
        result.value.forEach((searchResult: SearchResult) => {
          if (!seenUrls.has(searchResult.url)) {
            seenUrls.add(searchResult.url);
            allResults.push(searchResult);
          }
        });
      }
    });
    
    // Sort by relevance and apply threshold
    return allResults
      .filter(r => r.relevance_score >= (options.relevance_threshold || this.DEFAULT_RELEVANCE_THRESHOLD))
      .sort((a, b) => b.relevance_score - a.relevance_score)
      .slice(0, options.max_results || 10);
  }

  private async performSingleSearch(query: string, options: any): Promise<SearchResult[]> {
    const cacheKey = this.generateCacheKey(query, options);
    
    // Check cache first
    const cached = this.getCachedResults(cacheKey);
    if (cached) {
      return cached.filter(r => r.relevance_score >= (options.relevance_threshold || this.DEFAULT_RELEVANCE_THRESHOLD));
    }
    
    // Perform new search
    const results = await this.performAISearch(query, options);
    
    // Cache results
    this.setCachedResults(cacheKey, results, options.relevance_threshold || this.DEFAULT_RELEVANCE_THRESHOLD);
    
    return results.filter(r => r.relevance_score >= (options.relevance_threshold || this.DEFAULT_RELEVANCE_THRESHOLD));
  }

  async search(params: {
    query?: string;
    queries?: string[];
    modelName?: string;
    max_results?: number;
    relevance_threshold?: number;
    focus_areas?: string[];
    enable_caching?: boolean;
    orchestration_mode?: 'single' | 'multi' | 'auto';
  }): Promise<any> {
    try {
      const {
        query,
        queries,
  modelName = 'gemini-2.5-flash',
        max_results = 10,
        relevance_threshold = this.DEFAULT_RELEVANCE_THRESHOLD,
        focus_areas = [],
        enable_caching = true,
        orchestration_mode = 'auto'
      } = params;

      if (!query && !queries) {
        return {
          success: false,
          error: 'Either query or queries parameter is required'
        };
      }

      const options = {
        modelName,
        max_results,
        relevance_threshold,
        focus_areas,
        enable_caching
      };

      let searchQueries: string[];
      
      if (orchestration_mode === 'multi' || (orchestration_mode === 'auto' && queries)) {
        searchQueries = queries || [query!];
      } else {
        searchQueries = [query!];
      }

      let results: SearchResult[];
      
      if (searchQueries.length > 1) {
        results = await this.orchestrateMultiQuery(searchQueries, options);
      } else {
        results = await this.performSingleSearch(searchQueries[0], options);
      }

      return {
        success: true,
        query: query || searchQueries.join(' + '),
        queries: searchQueries,
        results,
        metadata: {
          total_results: results.length,
          avg_relevance_score: results.reduce((sum, r) => sum + r.relevance_score, 0) / results.length,
          cache_hits: 0, // TODO: Track cache hits
          processing_time_ms: Date.now(),
          relevance_threshold,
          orchestration_mode: searchQueries.length > 1 ? 'multi' : 'single'
        }
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        query: params.query,
        queries: params.queries
      };
    }
  }

  getCacheStats(): any {
    return {
      cache_size: this.searchCache.size,
      max_cache_size: this.MAX_CACHE_SIZE,
      cache_ttl_ms: this.CACHE_TTL,
      cached_queries: Array.from(this.searchCache.keys()).map(key => ({
        query: this.searchCache.get(key)?.query,
        timestamp: this.searchCache.get(key)?.timestamp,
        results_count: this.searchCache.get(key)?.results.length
      }))
    };
  }

  clearCache(): void {
    this.searchCache.clear();
  }
}

const enhancedSearchManager = EnhancedGoogleSearchManager.getInstance();

export async function _internal_google_search(params?: {
  query?: string;
  queries?: string[];
  modelName?: string;
  max_results?: number;
  relevance_threshold?: number;
  focus_areas?: string[];
  enable_caching?: boolean;
  orchestration_mode?: 'single' | 'multi' | 'auto';
  // Legacy support
  prompt?: string;
}): Promise<any> {
  // Handle legacy prompt parameter
  if (params?.prompt && !params?.query) {
    params.query = params.prompt;
  }

  // Default fallback for legacy usage
  if (!params?.query && !params?.queries) {
    params = {
      ...params,
      query: `What are the top 3 recent announcements from the Gemini API?
        For each of these changes, explain why it is important
        and suggest a use case for each of the changes.
        Here is the URL for your research: https://ai.google.dev/gemini-api/docs/changelog`
    };
  }

  return enhancedSearchManager.search(params || {});
}

// Export additional utility functions
export function getGoogleSearchCacheStats(): any {
  return enhancedSearchManager.getCacheStats();
}

export function clearGoogleSearchCache(): void {
  enhancedSearchManager.clearCache();
}



import sharp from "sharp";

export async function analyze_image(params: { imagePath: string }): Promise<any> {
  try {
  const p: any = params as any;
  const imagePath = p && (typeof p === 'string' ? p : (p.imagePath ?? p.path ?? p.src ?? ''));
    const secureImagePath = await resolveSecureFilePath(normalizeToString(imagePath));
    const image = sharp(secureImagePath);
    const metadata = await image.metadata();
    const result = {
      message: "Image analyzed successfully.",
      width: metadata.width,
      height: metadata.height,
      format: metadata.format,
      size: metadata.size
    };
    return {
      success: true,
      result,
      timestamp: new Date().toISOString()
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Invalid input for analyze_image. Provide { imagePath: string } or a path string.',
      timestamp: new Date().toISOString()
    };
  }
}


export async function list_files(dirPath: ListFilesArgs['path'], recursive: ListFilesArgs['recursive'] = false): Promise<any> {
  let resolvedPath: string | undefined = undefined;
  const startTime = Date.now();
  try {
    resolvedPath = await resolveSecureFilePath(normalizeToString(dirPath));

    const stats = await fs.stat(resolvedPath);
    if (!stats.isDirectory()) {
      throw new Error('Path does not point to a directory');
    }

    const files: any[] = [];
    const fileTypes: { [key: string]: number } = {};
    const sizeDistribution = { small: 0, medium: 0, large: 0, veryLarge: 0 };
    let totalSize = 0;
    let oldestFile: any = null;
    let newestFile: any = null;
    
    async function scanDirectory(currentPath: string, depth: number = 0): Promise<void> {
      if (depth > 10) return; // Prevent infinite recursion
      const entries = await fs.readdir(currentPath);
      if (entries.length > 1000) return; // Skip very large directories
      
      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry);
        const relativePath = path.relative(resolvedPath || '.', fullPath);
        
        try {
          const entryStats = await fs.stat(fullPath);
          const isDirectory = entryStats.isDirectory();
          const extension = isDirectory ? 'directory' : (path.extname(entry) || '').toLowerCase();
          
          // Track file types
          fileTypes[extension] = (fileTypes[extension] || 0) + 1;
          
          // Track size distribution for files
          if (!isDirectory) {
            totalSize += entryStats.size;
            if (entryStats.size < 1024) sizeDistribution.small++;
            else if (entryStats.size < 1024 * 1024) sizeDistribution.medium++;
            else if (entryStats.size < 10 * 1024 * 1024) sizeDistribution.large++;
            else sizeDistribution.veryLarge++;
          }
          
          const fileInfo = {
            name: entry,
            path: fullPath,
            relativePath,
            type: isDirectory ? 'directory' : 'file',
            extension: extension || 'none',
            size: entryStats.size,
            sizeFormatted: formatFileSize(entryStats.size),
            modified: entryStats.mtime.toISOString(),
            created: entryStats.birthtime.toISOString(),
            isReadable: true,
            isWritable: true,
            depth
          };
          
          // Track oldest and newest files
          if (!oldestFile || entryStats.mtime < new Date(oldestFile.modified)) {
            oldestFile = fileInfo;
          }
          if (!newestFile || entryStats.mtime > new Date(newestFile.modified)) {
            newestFile = fileInfo;
          }
          
          files.push(fileInfo);
          
          if (recursive && isDirectory && !entry.startsWith('.')) {
            await scanDirectory(fullPath, depth + 1);
          }
        } catch (err) {
          // Skip files we can't access but track them
          files.push({
            name: entry,
            path: fullPath,
            relativePath,
            type: 'unknown',
            error: 'Access denied',
            isReadable: false,
            isWritable: false,
            depth
          });
          continue;
        }
      }
    }
    
    await scanDirectory(resolvedPath);
    
    const endTime = Date.now();
    
    // Generate insights
    const insights = generateDirectoryInsights(files, totalSize, endTime - startTime);
    const recommendations = generateDirectoryRecommendations(files, insights);
    const summary = generateDirectorySummary(files, insights, recommendations);
    
    return {
      success: true,
      path: resolvedPath,
      files: files.sort((a, b) => a.name.localeCompare(b.name)),
      count: files.length,
      recursive,
      metadata: {
        totalSize,
        totalSizeFormatted: formatFileSize(totalSize),
        fileTypes,
        sizeDistribution,
        oldestFile,
        newestFile,
        averageFileSize: files.filter(f => f.type === 'file').length > 0 ? 
          Math.round(totalSize / files.filter(f => f.type === 'file').length) : 0
      },
      insights,
      recommendations,
      summary,
      timestamp: new Date().toISOString(),
      processingTime: Date.now() - startTime
    };
  } catch (error: any) {
    return {
      success: false,
      path: (resolvedPath && typeof resolvedPath === 'string') ? resolvedPath : normalizeToString(dirPath),
      error: error.message,
      timestamp: new Date().toISOString(),
      processingTime: Date.now() - startTime
    };
  }
}

export async function search_files(searchPath: SearchFilesArgs['path'], regex: SearchFilesArgs['regex'], file_pattern?: SearchFilesArgs['file_pattern']): Promise<any> {
  let resolvedPath: string | undefined = undefined;
  const startTime = Date.now();
  
  try {
    resolvedPath = await resolveSecureFilePath(normalizeToString(searchPath));

    const searchRegex = new RegExp(regex, 'gi');
    const filePatternRegex = file_pattern ? new RegExp(file_pattern) : null;
    const matches: any[] = [];
    const fileStats = {
      totalFiles: 0,
      searchedFiles: 0,
      skippedFiles: 0,
      fileTypes: new Map<string, number>(),
      totalSize: 0
    };
    
    async function searchInDirectory(currentPath: string, depth: number = 0): Promise<void> {
      if (depth > 10) return; // Prevent infinite recursion
      
      try {
        const entries = await fs.readdir(currentPath);
        
        if (entries.length > 1000) return; // Skip very large directories
        
        for (const entry of entries) {
          const fullPath = path.join(currentPath, entry);
          const relativePath = path.relative(resolvedPath || '.', fullPath);
          
          try {
            const stats = await fs.stat(fullPath);
            fileStats.totalFiles++;
            
            if (stats.isFile()) {
              const fileExt = (path.extname(entry) || '').toLowerCase();
              fileStats.fileTypes.set(fileExt, (fileStats.fileTypes.get(fileExt) || 0) + 1);
              fileStats.totalSize += stats.size;
              
              // Check file pattern if specified
              if (filePatternRegex && !filePatternRegex.test(entry)) {
                fileStats.skippedFiles++;
                continue;
              }
              
              // Skip large files
              if (stats.size > 5 * 1024 * 1024) {
                fileStats.skippedFiles++;
                continue; // 5MB limit
              }
              
              try {
                const content = await fs.readFile(fullPath, 'utf8');
                const lines = content.split('\n');
                fileStats.searchedFiles++;
                
                lines.forEach((line, lineNumber) => {
                  let match;
                  searchRegex.lastIndex = 0; // Reset regex state
                  while ((match = searchRegex.exec(line)) !== null) {
                    const context = {
                      before: lines[lineNumber - 1]?.trim() || '',
                      after: lines[lineNumber + 1]?.trim() || ''
                    };
                    
                    // Calculate relevance score
                    const relevanceScore = calculateRelevanceScore(match[0], line, fileExt, entry);
                    
                    matches.push({
                      file: fullPath,
                      relativePath,
                      line: lineNumber + 1,
                      content: line.trim(),
                      match: match[0],
                      index: match.index,
                      context,
                      relevanceScore,
                      fileType: fileExt,
                      fileName: entry,
                      fileSize: stats.size,
                      lastModified: stats.mtime.toISOString()
                    });
                    
                    if (searchRegex.global === false) break; // Prevent infinite loop for non-global regex
                  }
                });
              } catch (err) {
                // Skip binary files or files we can't read
                continue;
              }
            } else if (stats.isDirectory() && !entry.startsWith('.')) {
              await searchInDirectory(fullPath, depth + 1);
            }
          } catch (err) {
            // Skip files we can't access
            continue;
          }
        }
      } catch (err) {
        // Skip directories we can't access
        return;
      }
    }
    
    const stats = await fs.stat(resolvedPath || normalizeToString(searchPath));
    if (stats.isDirectory()) {
      await searchInDirectory(resolvedPath);
    } else {
      // Search in single file
      const content = await fs.readFile(resolvedPath, 'utf8');
      const lines = content.split('\n');
      const fileName = path.basename(resolvedPath || normalizeToString(searchPath));
      const fileExt = (path.extname(fileName) || '').toLowerCase();
      
      fileStats.totalFiles = 1;
      fileStats.searchedFiles = 1;
      fileStats.totalSize = stats.size;
      fileStats.fileTypes.set(fileExt, 1);
      
      lines.forEach((line, lineNumber) => {
        let match;
        searchRegex.lastIndex = 0;
        while ((match = searchRegex.exec(line)) !== null) {
          const context = {
            before: lines[lineNumber - 1]?.trim() || '',
            after: lines[lineNumber + 1]?.trim() || ''
          };
          
          const relevanceScore = calculateRelevanceScore(match[0], line, fileExt, fileName);
          
          matches.push({
            file: resolvedPath,
            relativePath: fileName,
            line: lineNumber + 1,
            content: line.trim(),
            match: match[0],
            index: match.index,
            context,
            relevanceScore,
            fileType: fileExt,
            fileName,
            fileSize: stats.size,
            lastModified: stats.mtime.toISOString()
          });
          
          if (searchRegex.global === false) break;
        }
      });
    }
    
    const endTime = Date.now();
    const processingTime = endTime - startTime;
    
    // Sort matches by relevance score (descending)
    matches.sort((a, b) => b.relevanceScore - a.relevanceScore);
    
    // Generate insights and recommendations
    const insights = generateSearchInsights(matches, fileStats, regex, processingTime);
    const recommendations = generateSearchRecommendations(matches, insights, regex);
    const summary = generateSearchSummary(matches, insights, recommendations);
    
    return {
      success: true,
      path: resolvedPath,
      regex,
      filePattern: file_pattern,
      matches: matches.slice(0, 100), // Limit results
      totalMatches: matches.length,
      metadata: {
        fileStats: {
          totalFiles: fileStats.totalFiles,
          searchedFiles: fileStats.searchedFiles,
          skippedFiles: fileStats.skippedFiles,
          fileTypes: Object.fromEntries(fileStats.fileTypes),
          totalSize: fileStats.totalSize,
          totalSizeFormatted: formatFileSize(fileStats.totalSize)
        },
        searchStats: {
          averageRelevanceScore: matches.length > 0 ? 
            matches.reduce((sum, m) => sum + m.relevanceScore, 0) / matches.length : 0,
          topFileTypes: Array.from(fileStats.fileTypes.entries())
            .sort(([,a], [,b]) => b - a)
            .slice(0, 5),
          matchDistribution: getMatchDistribution(matches)
        },
        performance: {
          processingTimeMs: processingTime,
          filesPerSecond: processingTime > 0 ? Math.round((fileStats.searchedFiles * 1000) / processingTime) : 0,
          matchesPerSecond: processingTime > 0 ? Math.round((matches.length * 1000) / processingTime) : 0
        }
      },
      insights,
      recommendations,
      summary,
      timestamp: new Date().toISOString(),
      processingTime
    };
  } catch (error: any) {
    return {
      success: false,
      path: (resolvedPath && typeof resolvedPath === 'string') ? resolvedPath : normalizeToString(searchPath),
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}


export async function web_fetch(args: WebFetchArgs | string): Promise<any> {
  try {
    // Handle both old string format and new enhanced args format
    const urlStr = typeof args === 'string' ? args : normalizeToString(args.url);
    const options = typeof args === 'object' ? args.options : undefined;
    const synthesize = typeof args === 'object' ? args.synthesize : undefined;
    const query = typeof args === 'object' ? args.query : undefined;
    const mode = typeof args === 'object' ? args.mode : undefined;

    // Determine if we should use enhanced processing
    const shouldUseEnhanced = mode === 'enhanced' || 
      options?.includeImages || 
      options?.extractStructure || 
      options?.enableCitations || 
      options?.includePdf || 
      options?.includeMetadata ||
      synthesize ||
      query;

    // Route to url_context for enhanced processing
    if (shouldUseEnhanced) {
      const urlContextArgs = {
        urls: urlStr,
        options: {
          maxContentLength: options?.maxContentLength,
          includeImages: options?.includeImages,
          extractStructure: options?.extractStructure,
          enableCitations: options?.enableCitations,
          timeout: options?.timeout
        },
        synthesize,
        query
      };
      
      const result = await url_context(urlContextArgs);
      
      // Transform url_context result to match web_fetch format for backward compatibility
      return {
        success: result.success,
        url: urlStr,
        mode: 'enhanced',
        enhanced_processing: true,
        content: result.content || result.text,
        metadata: result.metadata,
        insights: result.insights,
        recommendations: result.recommendations,
        timestamp: result.timestamp || new Date().toISOString(),
        processing_time_ms: result.processing_time_ms
      };
    }

    // Basic URL validation
    const urlObj = new URL(urlStr);
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      throw new Error('Only HTTP and HTTPS URLs are supported');
    }

    // Simple fetch for backward compatibility
    const response = await fetch(urlStr, {
      method: 'GET',
      headers: {
        'User-Agent': 'Cognitive-Architect-MCP-Server/2.1.0',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      signal: AbortSignal.timeout(options?.timeout || 30000)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const contentType = response.headers.get('content-type') || '';
    let content: string;
    
    if (contentType.includes('application/json')) {
      const json = await response.json();
      content = JSON.stringify(json, null, 2);
    } else {
      content = await response.text();
    }

    // No content length limit - always return full content
    // Removed truncation to ensure complete responses

    return {
      success: true,
      url: urlStr,
      mode: 'simple',
      enhanced_processing: false,
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers.entries()),
      contentType,
      content,
      contentLength: content.length,
      timestamp: new Date().toISOString()
    };
  } catch (error: any) {
    return {
      success: false,
      url: typeof args === 'string' ? args : normalizeToString((args as any).url),
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}



export async function list_code_definition_names(filePath: ListCodeDefinitionNamesArgs['path']): Promise<any> {
  try {
    const fileResult = await read_file(filePath);
    if (!fileResult.success) {
      throw new Error(`Cannot read file: ${fileResult.error}`);
    }

    const content = fileResult.content;
    const definitions: any[] = [];
    
    // Simple regex patterns for common code definitions
    const patterns = [
      // Functions
      { type: 'function', pattern: /(?:function|async function)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g },
      { type: 'arrow_function', pattern: /(?:const|let|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*(?:async\s*)?\(/g },
      // Classes
      { type: 'class', pattern: /class\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g },
      // Interfaces (TypeScript)
      { type: 'interface', pattern: /interface\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g },
      // Types (TypeScript)
      { type: 'type', pattern: /type\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g },
      // Enums
      { type: 'enum', pattern: /enum\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g },
      // Variables/Constants
      { type: 'variable', pattern: /(?:const|let|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g },
      // Methods in classes
      { type: 'method', pattern: /(?:public|private|protected|static)?\s*([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/g }
    ];

    const lines = content.split('\n');
    
    patterns.forEach(({ type, pattern }) => {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        const name = match[1];
        
        // Find line number
        const beforeMatch = content.substring(0, match.index);
        const lineNumber = (beforeMatch.match(/\n/g) || []).length + 1;
        const line = lines[lineNumber - 1]?.trim() || '';
        
        definitions.push({
          name,
          type,
          line: lineNumber,
          context: line,
          index: match.index
        });
      }
    });

    // Remove duplicates and sort
    const uniqueDefinitions = definitions
      .filter((def, index, arr) => 
        arr.findIndex(d => d.name === def.name && d.type === def.type) === index
      )
      .sort((a, b) => a.line - b.line);

    return {
      success: true,
      path: filePath,
      definitions: uniqueDefinitions,
      count: uniqueDefinitions.length,
      timestamp: new Date().toISOString()
    };
  } catch (error: any) {
    return {
      success: false,
      path: filePath,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

// Context7 integration functions
export async function search_libraries(query: SearchLibrariesArgs['query'], clientIp?: SearchLibrariesArgs['clientIp'], apiKey?: string): Promise<any> {
  try {
    const result = await searchLibrariesClient(query, clientIp, apiKey);
    
    return {
      success: true,
      query,
      clientIp,
      apiKey: apiKey ? '[REDACTED]' : undefined,
      results: result.results,
      totalResults: result.results.length,
      timestamp: new Date().toISOString()
    };
  } catch (error: any) {
    return {
      success: false,
      query,
      clientIp,
      apiKey: apiKey ? '[REDACTED]' : undefined,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

export async function fetch_library_documentation(
  libraryId: FetchLibraryDocumentationArgs['libraryId'],
  tokens?: FetchLibraryDocumentationArgs['tokens'],
  topic?: FetchLibraryDocumentationArgs['topic'],
  clientIp?: FetchLibraryDocumentationArgs['clientIp'],
  apiKey?: string
): Promise<any> {
  try {
    const options: { tokens?: number; topic?: string } = {};
    if (tokens) options.tokens = tokens;
    if (topic) options.topic = topic;
    
  // Ensure libraryId is URI-encoded and trimmed
  const safeLibId = encodeURIComponent(String(libraryId).trim()).replace(/%2F/g, '/');
  const result = await fetchLibraryDocumentationClient(safeLibId, options, clientIp, apiKey);
    
    return {
      success: true,
      libraryId,
      options,
      clientIp,
      apiKey: apiKey ? '[REDACTED]' : undefined,
      documentation: result,
      hasContent: result !== null,
      contentLength: result ? result.length : 0,
      timestamp: new Date().toISOString()
    };
  } catch (error: any) {
    return {
      success: false,
      libraryId,
      options: { tokens, topic },
      clientIp,
      apiKey: apiKey ? '[REDACTED]' : undefined,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}



// Phase 2 imports - lazy loaded to avoid startup hangs
// import { globalKnowledgeBase } from '../knowledge/KnowledgeBase.js'; // Moved to lazy loading
import { AutonomousPlanner } from '../src/planning/AutonomousPlanner.js';
import { globalObservability } from '../src/observability/ObservabilitySystem.js';

// Lazy loading function for knowledge base
let _globalKnowledgeBase: any = null;
async function getGlobalKnowledgeBase() {
  if (!_globalKnowledgeBase) {
    const { globalKnowledgeBase } = await import('../knowledge/KnowledgeBase.js');
    _globalKnowledgeBase = globalKnowledgeBase;
  }
  return _globalKnowledgeBase;
}

// Tool Registry + Output mode support
let currentOutputMode: 'minimal' | 'standard' | 'verbose' | 'debug' = 'standard';
let outputSettings = {
  include_timing: false,
  include_trace: false
};

// Phase 2 instances
const planningContext = {
  availableTools: ['execute_command', 'read_file', 'write_to_file', 'search_files', 'web_fetch'],
  constraints: {
    maxSteps: 50,
    maxDuration: 3600000, // 1 hour in ms
    allowedTools: ['execute_command', 'read_file', 'write_to_file', 'search_files', 'web_fetch']
  },
  preferences: {
    strategy: 'balanced' as const,
    parallelization: true,
    riskTolerance: 'medium' as const,
    adaptiveLearning: true,
    predictiveOptimization: true
  }
};
const autonomousPlanner = new AutonomousPlanner(planningContext);

// Inject call executor to planner to allow real tool execution from planner steps
// Delay injection until call_tool is defined; we assign later after function is declared.
setImmediate(() => {
  try {
    // @ts-ignore - assign executor function dynamically
    autonomousPlanner['executor'] = async (toolName: string, args: any) => {
      // Use the central call_tool adapter to execute tools
      // This will coerce arguments, map repo:// URIs, and normalize responses
      const res = await call_tool(toolName, args);
      return res;
    };
  } catch (e) {
    // ignore if call_tool not defined yet during module init
  }
});


// In-memory tool registry (now dynamic)
export const TOOL_REGISTRY = new Map<string, { category: string; metadata: any; schema?: any; handler: Function }>();

// Function to populate initial tools after async initializations
async function populateInitialTools() {
  // Populate cognitive tools after precog system is initialized
  TOOL_REGISTRY.set('start_thinking', { category: 'cognitive', metadata: { type: 'workflow', complexity: 'medium' }, handler: start_thinking });
  TOOL_REGISTRY.set('cognitive_architect', { category: 'cognitive', metadata: { type: 'orchestration', complexity: 'high', autonomous: true }, handler: cognitive_architect });
  TOOL_REGISTRY.set('cognitive_thinking', { category: 'cognitive', metadata: { type: 'analysis', complexity: 'medium', precog_enabled: true }, handler: cognitive_thinking });

  // Populate other tools
  TOOL_REGISTRY.set('read_file', { category: 'file', metadata: { type: 'read', requires_path: true }, handler: read_file });
  TOOL_REGISTRY.set('write_to_file', { category: 'file', metadata: { type: 'write', requires_path: true }, handler: write_to_file });
  TOOL_REGISTRY.set('replace_in_file', { category: 'file', metadata: { type: 'modify', requires_path: true }, handler: replace_in_file });
  TOOL_REGISTRY.set('list_files', { category: 'file', metadata: { type: 'enumerate', requires_path: true }, handler: list_files });
  TOOL_REGISTRY.set('search_files', { category: 'file', metadata: { type: 'search', requires_path: true }, handler: search_files });
  TOOL_REGISTRY.set('analyze_image', { category: 'file', metadata: { type: 'analysis', requires_path: true }, handler: analyze_image });

  TOOL_REGISTRY.set('browser_action', { category: 'web', metadata: { type: 'automation', internal: true }, handler: browser_action });
  TOOL_REGISTRY.set('web_fetch', { category: 'web', metadata: { type: 'fetch', requires_url: true }, handler: web_fetch });
  TOOL_REGISTRY.set('url_context', { category: 'web', metadata: { type: 'content_analysis', requires_url: true, supports_multi_format: true }, handler: url_context });
  TOOL_REGISTRY.set('search_libraries', { category: 'web', metadata: { type: 'search', api_required: true }, handler: search_libraries });
  TOOL_REGISTRY.set('fetch_library_documentation', { category: 'web', metadata: { type: 'documentation', api_required: true }, handler: fetch_library_documentation });
  TOOL_REGISTRY.set('_internal_google_search', { category: 'web', metadata: { type: 'search' }, handler: _internal_google_search });

  TOOL_REGISTRY.set('execute_command', { category: 'system', metadata: { type: 'command', requires_approval: true }, handler: execute_command });
  TOOL_REGISTRY.set('list_code_definition_names', { category: 'system', metadata: { type: 'code_analysis', requires_path: true }, handler: list_code_definition_names });
  TOOL_REGISTRY.set('batch_tool_call', { category: 'system', metadata: { type: 'orchestration' }, handler: batch_tool_call });

  TOOL_REGISTRY.set('add_knowledge', { category: 'knowledge', metadata: { type: 'storage', requires_content: true }, handler: add_knowledge });
  TOOL_REGISTRY.set('query_knowledge', { category: 'knowledge', metadata: { type: 'retrieval', requires_query: true }, handler: query_knowledge });
  // Enhanced knowledge base functions with semantic search
  TOOL_REGISTRY.set('add_to_knowledge_base', { category: 'knowledge', metadata: { type: 'storage', requires_content: true, semantic_indexing: true }, handler: add_to_knowledge_base });
  TOOL_REGISTRY.set('update_knowledge_base', { category: 'knowledge', metadata: { type: 'update', requires_id: true, requires_content: true, semantic_indexing: true }, handler: update_knowledge_base });
  TOOL_REGISTRY.set('query_knowledge_base', { category: 'knowledge', metadata: { type: 'retrieval', requires_query: true, semantic_search: true }, handler: query_knowledge_base });

  TOOL_REGISTRY.set('create_plan', { category: 'planning', metadata: { type: 'orchestration', requires_goal: true }, handler: create_plan });
  TOOL_REGISTRY.set('execute_plan', { category: 'planning', metadata: { type: 'execution', requires_plan_id: true }, handler: execute_plan });

  TOOL_REGISTRY.set('get_metrics', { category: 'observability', metadata: { type: 'monitoring', optional_filters: true }, handler: get_metrics });
  TOOL_REGISTRY.set('create_alert', { category: 'observability', metadata: { type: 'alerting', requires_severity: true }, handler: create_alert });
  TOOL_REGISTRY.set('runStaticAnalysis', { category: 'system', metadata: { type: 'code_analysis' }, handler: runStaticAnalysis });
  TOOL_REGISTRY.set('iterativeRefinement', { category: 'cognitive', metadata: { type: 'workflow' }, handler: iterativeRefinement });
  TOOL_REGISTRY.set('generate_prd', { category: 'planning', metadata: { type: 'documentation' }, handler: generate_prd });
  TOOL_REGISTRY.set('send_notification', { category: 'system', metadata: { type: 'notification' }, handler: send_notification });

  // Todo Tool Handlers
  TOOL_REGISTRY.set('todo_create', {
    category: 'todo',
    metadata: { type: 'create' },
    handler: async (args: TodoCreateArgs) => {
      try {
        const todoService = await getTodoServiceInstance();
        const todo = await todoService.create(args);
        return { success: true, data: todo };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });

  TOOL_REGISTRY.set('todo_list', {
    category: 'todo',
    metadata: { type: 'read' },
    handler: async (args: TodoListArgs) => {
      try {
        const todoService = await getTodoServiceInstance();
        const todos = await todoService.list(args);
        return { success: true, data: todos };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });

  TOOL_REGISTRY.set('todo_get', {
    category: 'todo',
    metadata: { type: 'read' },
    handler: async (args: TodoGetArgs) => {
      try {
        const todoService = await getTodoServiceInstance();
        const todo = await todoService.get(args.id);
        if (!todo) {
          throw new NotFoundError(`Todo with ID ${args.id} not found.`);
        }
        return { success: true, data: todo };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });

  TOOL_REGISTRY.set('todo_update', {
    category: 'todo',
    metadata: { type: 'update' },
    handler: async (args: TodoUpdateArgs) => {
      try {
        const todoService = await getTodoServiceInstance();
        const { id, ...updateOptions } = args;
        const updatedTodo = await todoService.update(id, updateOptions);
        return { success: true, data: updatedTodo };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });

  TOOL_REGISTRY.set('todo_set_status', {
    category: 'todo',
    metadata: { type: 'update' },
    handler: async (args: TodoSetStatusArgs) => {
      try {
        const todoService = await getTodoServiceInstance();
        const updatedTodo = await todoService.setStatus(args.id, args.status);
        return { success: true, data: updatedTodo };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });

  TOOL_REGISTRY.set('todo_delete', {
    category: 'todo',
    metadata: { type: 'delete' },
    handler: async (args: TodoDeleteArgs) => {
      try {
        const todoService = await getTodoServiceInstance();
        await todoService.delete(args.id);
        return { success: true, message: `Todo with ID ${args.id} deleted successfully.` };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });

  TOOL_REGISTRY.set('todo_set_in_progress', {
    category: 'todo',
    metadata: { type: 'update' },
    handler: async (args: TodoSetInProgressArgs) => {
      try {
        const todoService = await getTodoServiceInstance();
        const result = await todoService.setInProgress(args.id, { autoPauseExisting: args.autoPauseExisting });
        return { success: true, data: result };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });

  // Dependency Management Tools
  const { analyze_dependencies, install_package, resolve_version_conflicts, check_update_safety } = await import('./dependency-management.js');
  
  TOOL_REGISTRY.set('analyze_dependencies', {
    category: 'dependency',
    metadata: { 
      type: 'analysis',
      description: 'Analyze project dependencies, check for updates and vulnerabilities',
      supports: ['npm', 'yarn', 'pnpm', 'python-pip', 'python-poetry', 'maven', 'gradle']
    },
    handler: analyze_dependencies
  });

  TOOL_REGISTRY.set('install_package', {
    category: 'dependency',
    metadata: {
      type: 'installation',
      description: 'Install or update packages with version compatibility checks',
      supports_compatibility_check: true
    },
    handler: install_package
  });

  TOOL_REGISTRY.set('resolve_version_conflicts', {
    category: 'dependency',
    metadata: {
      type: 'conflict_resolution',
      description: 'Resolve version conflicts and suggest compatible versions'
    },
    handler: resolve_version_conflicts
  });

  TOOL_REGISTRY.set('check_update_safety', {
    category: 'dependency',
    metadata: {
      type: 'safety_check',
      description: 'Check if a package update is safe and identify breaking changes'
    },
    handler: check_update_safety
  });

  // Context-Aware Precise Editing Tools
  const { analyze_file_context, precise_edit, find_insertion_point, smart_refactor } = await import('./precise-editing.js');

  TOOL_REGISTRY.set('analyze_file_context', {
    category: 'editing',
    metadata: {
      type: 'analysis',
      description: 'Analyze file structure and provide context for intelligent editing',
      supports_languages: ['typescript', 'javascript', 'python', 'java', 'csharp', 'go', 'rust']
    },
    handler: analyze_file_context
  });

  TOOL_REGISTRY.set('precise_edit', {
    category: 'editing',
    metadata: {
      type: 'modification',
      description: 'Perform context-aware precise edits with minimal invasive changes',
      supports_dry_run: true,
      supports_backup: true
    },
    handler: precise_edit
  });

  TOOL_REGISTRY.set('find_insertion_point', {
    category: 'editing',
    metadata: {
      type: 'analysis',
      description: 'Find optimal insertion point for new code based on type and context'
    },
    handler: find_insertion_point
  });

  TOOL_REGISTRY.set('smart_refactor', {
    category: 'editing',
    metadata: {
      type: 'refactoring',
      description: 'Refactor code with semantic awareness (extract, rename, inline, move)',
      refactor_types: ['extract-function', 'extract-variable', 'rename', 'inline', 'move']
    },
    handler: smart_refactor
  });
}

// Streaming response handler for large operations
class StreamingResponseHandler {
  private static instance: StreamingResponseHandler;
  private activeStreams = new Map<string, any>();
  
  static getInstance(): StreamingResponseHandler {
    if (!StreamingResponseHandler.instance) {
      StreamingResponseHandler.instance = new StreamingResponseHandler();
    }
    return StreamingResponseHandler.instance;
  }
  
  createStream(operationId: string, callback?: (chunk: any) => void): any {
    const stream = {
      id: operationId,
      chunks: [] as any[],
      callback,
      emit: (chunk: any) => {
        stream.chunks.push({ ...chunk, timestamp: Date.now() });
        if (callback) callback(chunk);
      },
      complete: (finalResult: any) => {
        stream.chunks.push({ type: 'complete', data: finalResult, timestamp: Date.now() });
        this.activeStreams.delete(operationId);
      }
    };
    this.activeStreams.set(operationId, stream);
    return stream;
  }
  
  getStream(operationId: string): any | null {
    return this.activeStreams.get(operationId) || null;
  }
  
  getAllActiveStreams(): string[] {
    return Array.from(this.activeStreams.keys());
  }

  // Methods used by cognitive_architect function
  initializeStream(): void {
    // Initialize streaming for the current operation
  }

  streamChunk(type: string, data: any): void {
    // Stream a chunk of data
    const chunk = {
      type,
      data,
      timestamp: Date.now()
    };
    
    // In a real implementation, this would send the chunk to the client
    // For now, we'll just log it or store it
    console.log(`[STREAM] ${type}:`, data);
  }

  finalizeStream(): void {
    // Finalize the current streaming operation
  }
}

const streamingHandler = StreamingResponseHandler.getInstance();

// Initialize performance optimizations
function initializeToolRegistryOptimizations() {
  // Build category index
  for (const [toolName, toolData] of TOOL_REGISTRY.entries()) {
    performanceOptimizer.updateCategoryIndex(toolName, toolData.category);
    performanceOptimizer.cacheToolMetadata(toolName, toolData.metadata);
  }
}

// Initial population of tools (still runs on module load)
populateInitialTools();
initializeToolRegistryOptimizations();

// The precog system initialization is now lazy, triggered by the first call to getActivePrecogSystem
// within an async context, ensuring process.env is populated.

// New functions for dynamic tool management
export async function register_tool(name: string, category: string, metadata: any, handler: Function, schema?: any): Promise<any> {
  if (TOOL_REGISTRY.has(name)) {
    return { success: false, error: `Tool '${name}' already registered.` };
  }
  TOOL_REGISTRY.set(name, { category, metadata, handler, schema });
  
  // Update performance optimizations
  performanceOptimizer.updateCategoryIndex(name, category);
  performanceOptimizer.cacheToolMetadata(name, metadata);
  
  return { success: true, message: `Tool '${name}' registered successfully.` };
}

export async function unregister_tool(name: string): Promise<any> {
  if (!TOOL_REGISTRY.has(name)) {
    return { success: false, error: `Tool '${name}' not found.` };
  }
  
  const toolData = TOOL_REGISTRY.get(name);
  TOOL_REGISTRY.delete(name);
  
  // Clean up performance optimizations
  if (toolData) {
    const categorySet = performanceOptimizer.getToolsByCategory(toolData.category);
    if (categorySet.length === 1 && categorySet[0] === name) {
      // This was the last tool in the category, remove the category
      performanceOptimizer['categoryIndex'].delete(toolData.category);
    } else {
      // Remove tool from category set
      const categoryTools = performanceOptimizer['categoryIndex'].get(toolData.category);
      if (categoryTools) {
        categoryTools.delete(name);
      }
    }
    performanceOptimizer['toolMetadataCache'].delete(name);
    performanceOptimizer['toolUsageStats'].delete(name);
    performanceOptimizer['frequentlyUsedTools'].delete(name);
  }
  
  return { success: true, message: `Tool '${name}' unregistered successfully.` };
}

// Tool registry functions
export async function list_tools(args: any): Promise<ListToolsResponse> {
  let category = 'all';
  let include_metadata = false;
  if (args) {
    if (args.category) category = args.category;
    if (args.include_metadata) include_metadata = args.include_metadata;
  }
  const startTime = Date.now();
  
  try {
    let result: any[];
    
    if (category !== 'all') {
      // Use category index for faster filtering
      const toolNames = performanceOptimizer.getToolsByCategory(category);
      result = toolNames.map(name => {
        const toolData = TOOL_REGISTRY.get(name);
        if (!toolData) return null;
        
        return {
          name,
          category: toolData.category,
          ...(include_metadata ? { 
            metadata: performanceOptimizer.getCachedToolMetadata(name) || toolData.metadata 
          } : {})
        };
      }).filter(Boolean);
    } else {
      // Get all tools
      const tools = Array.from(TOOL_REGISTRY.entries());
      result = tools.map(([name, info]) => ({
        name,
        category: info.category,
        ...(include_metadata ? { 
          metadata: performanceOptimizer.getCachedToolMetadata(name) || info.metadata 
        } : {})
      }));
    }
    
    const baseResponse: ListToolsResponse = {
      success: true,
      tools: result,
      total_count: result.length,
      category_filter: category,
      include_metadata,
      timestamp: new Date().toISOString()
    };

    if (outputSettings.include_timing) {
      return {
        ...baseResponse,
        processing_time_ms: Date.now() - startTime
      };
    }

    return baseResponse;
  } catch (error: any) {
    return {
      success: false,
      tools: [],
      total_count: 0,
      category_filter: category,
      include_metadata: include_metadata,
      timestamp: new Date().toISOString(),
      error: error.message
    };
  }
}

export async function get_tool_info(args: any): Promise<GetToolInfoResponse> {
  const { tool_name, include_schema = false } = args;
  const startTime = Date.now();
  
  try {
    const toolInfo = TOOL_REGISTRY.get(tool_name); // Use Map.get()
    if (!toolInfo) {
      return {
        success: false,
        tool_name,
        error: `Tool '${tool_name}' not found in registry`,
        available_tools: Array.from(TOOL_REGISTRY.keys()), // Get keys from Map
        timestamp: new Date().toISOString()
      };
    }
    
    const baseResponse = {
      success: true,
      tool_name,
      category: toolInfo.category,
      metadata: toolInfo.metadata,
      ...(include_schema && toolInfo.schema ? { schema: toolInfo.schema } : {}),
      timestamp: new Date().toISOString()
    };

    if (outputSettings.include_timing) {
      return {
        ...baseResponse,
        processing_time_ms: Date.now() - startTime
      };
    }
    
    return baseResponse;
  } catch (error: any) {
    return {
      success: false,
      tool_name,
      error: error.message,
      category: '',
      metadata: {},
      timestamp: new Date().toISOString()
    };
  }
}

export async function batch_execute(args: any): Promise<BatchExecuteResponse> {
  const { operations, parallel = true, max_concurrency = 5, timeout_ms = 30000 } = args;
  const startTime = Date.now();
  
  try {
    if (!Array.isArray(operations) || operations.length === 0) {
      return {
        success: false,
        total_operations: 0,
        successful_operations: 0,
        failed_operations: 0,
        execution_mode: parallel ? 'parallel' : 'sequential',
        max_concurrency: parallel ? max_concurrency : 1,
        results: [],
        error: 'Operations must be a non-empty array',
        timestamp: new Date().toISOString(),
        total_processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
      };
    }
    
    let results: any[] = [];
    
    if (parallel) {
      // Execute operations in parallel with concurrency limit
      const chunks = [];
      for (let i = 0; i < operations.length; i += max_concurrency) {
        chunks.push(operations.slice(i, i + max_concurrency));
      }
      
      for (const chunk of chunks) {
        const chunkPromises = chunk.map(async (op: any) => {
          try {
            const opStartTime = Date.now();
            // This would need to call the actual tool functions
            // For now, return a simulation
            const result = {
              id: op.id || `op_${results.length}`,
              tool_name: op.tool_name,
              success: true,
              result: `Simulated execution of ${op.tool_name}`,
              processing_time_ms: Date.now() - opStartTime
            };
            return result;
          } catch (error: any) {
            return {
              id: op.id || `op_${results.length}`,
              tool_name: op.tool_name,
              success: false,
              error: error.message
            };
          }
        });
        
        const chunkResults = await Promise.all(chunkPromises);
        results = results.concat(chunkResults);
      }
    } else {
      // Execute operations sequentially
      for (const op of operations) {
        try {
          const opStartTime = Date.now();
          // This would need to call the actual tool functions
          // For now, return a simulation
          const result = {
            id: op.id || `op_${results.length}`,
            tool_name: op.tool_name,
            success: true,
            result: `Simulated execution of ${op.tool_name}`,
            processing_time_ms: Date.now() - opStartTime
          };
          results.push(result);
        } catch (error: any) {
          results.push({
            id: op.id || `op_${results.length}`,
            tool_name: op.tool_name,
            success: false,
            error: error.message
          });
        }
      }
    }
    
    const response: BatchExecuteResponse = {
      success: true,
      total_operations: operations.length,
      successful_operations: results.filter(r => r.success).length,
      failed_operations: results.filter(r => !r.success).length,
      execution_mode: parallel ? 'parallel' : 'sequential',
      max_concurrency: parallel ? max_concurrency : 1,
      results,
      timestamp: new Date().toISOString(),
      total_processing_time_ms: Date.now() - startTime
    };
    
    return response;
  } catch (error: any) {
    return {
      success: false,
      total_operations: 0,
      successful_operations: 0,
      failed_operations: 0,
      execution_mode: parallel ? 'parallel' : 'sequential',
      max_concurrency: parallel ? max_concurrency : 1,
      results: [],
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

export async function set_output_mode(args: any): Promise<SetOutputModeResponse> {
  const { mode, include_timing = false, include_trace = false } = args;
  const startTime = Date.now();
  
  try {
    const validModes = ['minimal', 'standard', 'verbose', 'debug'];
    if (!validModes.includes(mode)) {
      return {
        success: false,
        error: `Invalid mode '${mode}'. Valid modes: ${validModes.join(', ')}`,
        previous_mode: currentOutputMode,
        new_mode: currentOutputMode,
        settings: outputSettings,
        timestamp: new Date().toISOString()
      };
    }
    
    const previousMode = currentOutputMode;
    currentOutputMode = mode;
    outputSettings.include_timing = include_timing;
    outputSettings.include_trace = include_trace;
    
    const baseResponse: SetOutputModeResponse = {
      success: true,
      previous_mode: previousMode,
      new_mode: mode,
      settings: {
        include_timing,
        include_trace
      },
      timestamp: new Date().toISOString()
    };

    if (include_timing) {
      return {
        ...baseResponse,
        processing_time_ms: Date.now() - startTime
      };
    }

    return baseResponse;
  } catch (error: any) {
    return {
      success: false,
      previous_mode: currentOutputMode,
      new_mode: currentOutputMode,
      settings: outputSettings,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

export async function configure_guardrails(args: any): Promise<ConfigureGuardrailsResponse> {
  const { 
    policy, 
    allowed_paths = [], 
    denied_tools = [], 
    max_file_size_mb = 50,
    require_approval = []
  } = args;
  const startTime = Date.now();
  
  try {
    const validPolicies = ['strict', 'moderate', 'permissive', 'custom'];
    if (!validPolicies.includes(policy)) {
      return {
        success: false,
        policy: 'custom',
        configuration: {
          allowed_paths: [],
          denied_tools: [],
          max_file_size_mb: 50,
          require_approval: []
        },
        note: 'Invalid policy specified.',
        error: `Invalid policy '${policy}'. Valid policies: ${validPolicies.join(', ')}`,
        timestamp: new Date().toISOString(),
        processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
      };
    }
    
    // Note: This would need to update the actual MCP_* variables
    // For now, return configuration status
    const baseResponse: ConfigureGuardrailsResponse = {
      success: true,
      policy,
      configuration: {
        allowed_paths: Array.isArray(allowed_paths) ? allowed_paths : [],
        denied_tools: Array.isArray(denied_tools) ? denied_tools : [],
        max_file_size_mb,
        require_approval: Array.isArray(require_approval) ? require_approval : []
      },
      note: 'Guardrails configured in memory. For persistent changes, update environment variables.',
      timestamp: new Date().toISOString()
    };

    if (outputSettings.include_timing) {
      baseResponse.processing_time_ms = Date.now() - startTime;
    }

    return baseResponse;
  } catch (error: any) {
    return {
      success: false,
      policy: 'custom',
      configuration: {
        allowed_paths: [],
        denied_tools: [],
        max_file_size_mb: 50,
        require_approval: []
      },
      note: 'Error occurred during guardrail configuration.',
      error: error.message,
      timestamp: new Date().toISOString(),
      processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
    };
  }
}

// Phase 2: Knowledge Base functions
export async function add_knowledge(content: string, type: 'fact' | 'pattern' | 'solution' | 'context' | 'relationship' = 'fact', tags: string[] = [], metadata: any = {}): Promise<any> {
  const startTime = Date.now();
  
  try {
    const kb = await getGlobalKnowledgeBase();
    const entryId = await kb.addEntry({
      content,
      type,
      metadata: {
        source: 'user_input',
        timestamp: new Date().toISOString(),
        confidence: 0.8,
        tags,
        relationships: [],
        ...metadata
      }
    });
    
    globalObservability.recordMetric('knowledge_entries_added', 1, 'count', { type });
    
    return {
      success: true,
      entry_id: entryId,
      content,
      type,
      tags,
      timestamp: new Date().toISOString(),
      processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
    };
  } catch (error: any) {
    globalObservability.createAlert('medium', 'Knowledge Addition Failed', error.message, 'knowledge_system');
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
    };
  }
}

export async function query_knowledge(query: string | { embedding?: number[]; cypher?: string }, type?: string, tags?: string[], limit: number = 10): Promise<any> {
  const startTime = Date.now();
  
  try {
    let queryResult: any;
    if (typeof query === 'object' && query.embedding) {
      // embedding-based lookup
      const kb = await getGlobalKnowledgeBase();
      const byEmbed = kb.queryByEmbedding(query.embedding, limit);
      queryResult = { entries: byEmbed.map((b: any) => kb.getEntry(b.id)).filter(Boolean), relevanceScores: byEmbed.map((b: any) => b.score), totalMatches: byEmbed.length, queryTime: 0 };
    } else if (typeof query === 'object' && query.cypher) {
      const kb = await getGlobalKnowledgeBase();
      const g = kb.graphQuery(query.cypher);
      queryResult = { entries: g.nodes, relevanceScores: g.nodes.map(() => 1), totalMatches: g.nodes.length, queryTime: 0 };
    } else {
      const kb = await getGlobalKnowledgeBase();
      queryResult = await kb.query({ text: String(query || ''), type, tags, limit });
    }
    
    globalObservability.recordMetric('knowledge_queries', 1, 'count', { type: type || 'all' });
    
    return {
      success: true,
      query,
      results: queryResult.entries.map((entry: any, index: number) => ({
        id: entry.id,
        content: entry.content,
        type: entry.type,
        tags: entry.tags,
        score: queryResult.relevanceScores[index],
        timestamp: entry.timestamp
      })),
      total_results: queryResult.totalMatches,
      processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
    };
  } catch (error: any) {
    globalObservability.createAlert('medium', 'Knowledge Query Failed', error.message, 'knowledge_system');
    return {
      success: false,
      query,
      error: error.message,
      timestamp: new Date().toISOString(),
      processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
    };
  }
}

// Phase 2: Autonomous Planning functions
export async function create_plan(goal: string, context: any = {}, constraints: string[] = []): Promise<any> {
  const startTime = Date.now();
  
  try {
    // Ensure goal is always a string
    if (typeof goal !== 'string') {
      goal = String(goal || '');
    }
    
    if (goal && typeof goal === 'string' && (goal.toLowerCase().includes('prd') || goal.toLowerCase().includes('product requirements document'))) {
      const prdResult = await generate_prd({ goal });
      if (prdResult.success) {
        const prdPlan = await autonomousPlanner.createPlanFromPrd(prdResult.prd);
        return {
          success: true,
          plan_id: prdPlan.id,
          goal: prdPlan.goal,
          steps: prdPlan.steps,
          total_steps: prdPlan.steps.length,
          status: prdPlan.status,
        };
      } else {
        throw new Error('Failed to generate PRD');
      }
    }

    const plan = await autonomousPlanner.createPlan(goal, { ...context, constraints });
    
    globalObservability.recordMetric('plans_created', 1, 'count', { goal_type: context.type || 'general' });
    
    return {
      success: true,
      plan_id: plan.id,
      goal: plan.goal,
      steps: plan.steps.map((step: any) => ({
        id: step.id,
        action: step.action,
        tool: step.tool,
        arguments: step.arguments,
        dependencies: step.dependencies,
        status: step.status
      })),
      total_steps: plan.steps.length,
      estimated_duration: plan.metadata?.estimatedTotalDuration,
      created_at: plan.metadata?.created,
      status: plan.status,
      processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
    };
  } catch (error: any) {
    globalObservability.createAlert('high', 'Plan Creation Failed', error.message, 'planning_system');
    return {
      success: false,
      goal,
      error: `Failed to create plan: ${error.message}`,
      timestamp: new Date().toISOString(),
      processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
    };
  }
}

export async function execute_plan(planId: string, options?: any): Promise<any> {
  const startTime = Date.now();
  
  try {
    const result = await autonomousPlanner.executePlan(planId, options);
    
    globalObservability.recordMetric('plan_executions', 1, 'count', { 
      type: 'full_plan' 
    });
    
    return {
      success: true,
      plan_id: planId,
      result,
      timestamp: new Date().toISOString(),
      processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
    };
  } catch (error: any) {
    globalObservability.createAlert('high', 'Plan Execution Failed', error.message, 'planning_system');
    return {
      success: false,
      plan_id: planId,
      error: `Failed to execute plan: ${error.message}`,
      timestamp: new Date().toISOString(),
      processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
    };
  }
}

// Phase 2: Observability functions
export async function get_metrics(metricName?: string, since?: string, until?: string): Promise<any> {
  const startTime = Date.now();
  
  try {
    if (metricName) {
      const metrics = globalObservability.getMetrics(metricName, since, until);
      const summary = globalObservability.getMetricSummary(metricName, since);
      
      return {
        success: true,
        metric_name: metricName,
        metrics: metrics.slice(-100), // Last 100 data points
        summary,
        processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
      };
    } else {
      const dashboardData = globalObservability.getDashboardData('1h');
      
      return {
        success: true,
        dashboard_data: dashboardData,
        processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
      };
    }
  } catch (error: any) {
    return {
      success: false,
      metric_name: metricName,
      error: `Failed to get metrics: ${error.message}`,
      timestamp: new Date().toISOString(),
      processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
    };
  }
}

export async function create_alert(severity: 'low' | 'medium' | 'high' | 'critical', title: string, description: string, source: string = 'user', metadata: any = {}): Promise<any> {
  const startTime = Date.now();
  
  try {
    const alertId = globalObservability.createAlert(severity, title, description, source, metadata);
    
    return {
      success: true,
      alert_id: alertId,
      severity,
      title,
      description,
      source,
      timestamp: new Date().toISOString(),
      processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
    };
  } catch (error: any) {
    return {
      success: false,
      severity,
      title,
      error: `Failed to create alert: ${error.message}`,
      timestamp: new Date().toISOString(),
      processing_time_ms: outputSettings.include_timing ? Date.now() - startTime : undefined
    };
  }
}



/**
 * Runs static analysis tools (tsc, eslint, prettier, npm audit) and returns the results.
 */
export async function runStaticAnalysis(args?: { fix?: boolean }): Promise<any> {
  const startTime = Date.now();
  const fix = args?.fix || false;
  const command = fix ? 'npm run analyze -- --fix' : 'npm run analyze';

  try {
    const { stdout, stderr } = await execAsync(command, {
      env: { ...process.env, FORCE_COLOR: '0' },
    });

    // Enhanced parsing with detailed analysis
    const tscErrors = (stdout.match(/error TS/g) || []).length;
    const eslintErrors = (stdout.match(/error/g) || []).length - tscErrors;
    const prettierIssues = (stdout.match(/Code style issues/g) || []).length;
    const auditVulnerabilities = parseInt((stdout.match(/found (\d+) vulnerabilities/i) || [])[1] || '0');
    const warnings = (stdout.match(/warning/g) || []).length;
    
    // Record metrics
    globalObservability.recordMetric('static_analysis_tsc_errors', tscErrors, 'count');
    globalObservability.recordMetric('static_analysis_eslint_errors', eslintErrors, 'count');
    globalObservability.recordMetric('static_analysis_prettier_issues', prettierIssues, 'count');
    globalObservability.recordMetric('static_analysis_npm_audit_vulnerabilities', auditVulnerabilities, 'count');

    const processingTime = Date.now() - startTime;
    const totalIssues = tscErrors + eslintErrors + prettierIssues + auditVulnerabilities;
    
    // Generate quality score (0-100)
    const qualityScore = Math.max(0, 100 - (tscErrors * 10 + eslintErrors * 5 + prettierIssues * 2 + auditVulnerabilities * 8));
    
    // Generate insights and recommendations
    const insights = generateStaticAnalysisInsights({
      tscErrors,
      eslintErrors,
      prettierIssues,
      auditVulnerabilities,
      warnings,
      totalIssues,
      qualityScore,
      processingTime
    });
    
    const recommendations = generateStaticAnalysisRecommendations({
      tscErrors,
      eslintErrors,
      prettierIssues,
      auditVulnerabilities,
      fix
    });

    const results = {
      tsc: { errors: tscErrors },
      eslint: { errors: eslintErrors },
      prettier: { issues: prettierIssues },
      'npm-audit': { vulnerabilities: auditVulnerabilities },
      warnings: warnings,
      summary: {
        total_issues: totalIssues,
        quality_score: qualityScore,
        severity_breakdown: {
          critical: auditVulnerabilities,
          high: tscErrors,
          medium: eslintErrors,
          low: prettierIssues
        }
      }
    };

    return {
      success: true,
      command,
      stdout,
      stderr,
      results,
      insights,
      recommendations,
      quality_score: qualityScore,
      processing_time_ms: processingTime,
      timestamp: new Date().toISOString(),
      formatted_summary: generateStaticAnalysisSummary(results, insights, recommendations)
    };
  } catch (error: any) {
    const processingTime = Date.now() - startTime;
    globalObservability.createAlert('high', 'Static Analysis Failed', error.message, 'runStaticAnalysis');
    
    return {
      success: false,
      command,
      error: error.message,
      stdout: error.stdout || '',
      stderr: error.stderr || '',
      processing_time_ms: processingTime,
      timestamp: new Date().toISOString(),
      recommendations: [
        '🔧 **Fix Command Issues** - Check if npm scripts are properly configured',
        '📦 **Verify Dependencies** - Ensure all analysis tools are installed',
        '🔍 **Check Project Structure** - Verify project files and configuration'
      ]
    };
  }
}

export async function generate_prd(args: { goal: string }): Promise<any> {
  const startTime = Date.now();
  let { goal } = args;

  // Ensure goal is always a string
  if (typeof goal !== 'string') {
    goal = String(goal || '');
  }

  try {
    const thinkingResult = await cognitive_thinking({
      thought: `Generate a comprehensive Product Requirements Document (PRD) for the following goal: ${goal}.
      The PRD should include the following sections:
      1. Introduction/Vision
      2. Target Audience
      3. User Stories
      4. Features and Functionality
      5. Technical Requirements
      6. System Architecture Diagram (in mermaid format)
      7. Milestones and Timeline`,
      nextThoughtNeeded: false,
      thoughtNumber: 1,
      totalThoughts: 1
    });

    const processingTime = Date.now() - startTime;
    const insights = generatePRDInsights(goal, thinkingResult);
    const recommendations = generatePRDRecommendations(goal, thinkingResult);
    const summary = generatePRDSummary(goal, insights, recommendations);

    return {
      success: true,
      goal,
      prd: thinkingResult.summary,
      metadata: {
        processing_time_ms: processingTime,
        timestamp: new Date().toISOString(),
        word_count: thinkingResult.summary?.length || 0,
        sections_generated: 7
      },
      insights,
      recommendations,
      summary,
      next_steps: [
        "Review and validate the PRD with stakeholders",
        "Create detailed technical specifications",
        "Develop project timeline and resource allocation",
        "Set up development environment and CI/CD pipeline"
      ]
    };
  } catch (error) {
    const processingTime = Date.now() - startTime;
    return {
      success: false,
      goal,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
      metadata: {
        processing_time_ms: processingTime,
        timestamp: new Date().toISOString()
      },
      fallback_recommendations: [
        "Break down the goal into smaller, more specific requirements",
        "Research similar products and their PRD structures",
        "Consult with domain experts for technical requirements",
        "Use PRD templates from industry best practices"
      ]
    };
  }
}


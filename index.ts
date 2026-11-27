#!/usr/bin/env node

// Load environment variables from .env file
import './src/mcp/stdio-logs.js';
import 'dotenv/config';
import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { ArchitectureReviews } from './src/workflows/architecture-review.js';
import { stateDatabasePath } from './src/workflows/workspace-state.js';
import { createReviewProvider } from './src/workflows/review-provider.js';
import { callImmediateReview, callReviewJob, reviewJobTool, reviewTool } from './src/workflows/review-tools.js';
import path from "path";
import http from 'http'; // Import http module
import { getPrecogMetrics } from './agents/precog-system.js'; // Import getPrecogMetrics

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
  CompleteRequestSchema,
  ReadResourceRequestSchema,
  ListResourcesRequestSchema,
  Tool,
  CallToolRequest, // Added CallToolRequest
} from "@modelcontextprotocol/sdk/types.js";

// Custom types for Elicitation based on elicitation.md specification
import { z } from "zod"; // Import zod for schema definition

// Custom Zod schema for ElicitationRequest
const ElicitationRequestSchema = z.object({
  jsonrpc: z.literal("2.0"),
  id: z.number(),
  method: z.literal("elicitation/create"),
  params: z.object({
    message: z.string(),
    requestedSchema: z.any(), // Can be more specific later
  }),
});

// Custom interface for ElicitationResponse, matching the JSON-RPC response structure
interface ElicitationResponse {
  jsonrpc: string;
  id: number;
  result: {
    action: "accept" | "decline" | "cancel";
    content?: any;
  };
}
export { Server, StdioServerTransport, CallToolRequest, ListToolsRequestSchema, Tool }; // Re-export for other modules
 // Re-export for other modules
import { execute_command, read_file, write_to_file, replace_in_file, list_files, search_files, web_fetch, list_code_definition_names, search_libraries, fetch_library_documentation, start_thinking, list_tools, get_tool_info, batch_execute, set_output_mode, configure_guardrails, add_knowledge, query_knowledge, create_plan, execute_plan, get_metrics, create_alert, call_tool, TOOL_REGISTRY, batch_tool_call, _internal_google_search, analyze_image, runStaticAnalysis, iterativeRefinement, generate_prd, normalizeToolResponse, resolveSecureFilePath, setToolAuthorizationGuard, setEnhancedPrecogSystem, setMinorityReportDependencies } from "./tools/tool_wrappers.js";
import { COGNITIVE_ARCHITECT_TOOL, COGNITIVE_THINKING_TOOL, START_THINKING_TOOL, SEARCH_LIBRARIES_TOOL, FETCH_LIBRARY_DOCUMENTATION_TOOL, ADD_KNOWLEDGE_TOOL, QUERY_KNOWLEDGE_TOOL, ADD_TO_KNOWLEDGE_BASE_TOOL, UPDATE_KNOWLEDGE_BASE_TOOL, QUERY_KNOWLEDGE_BASE_TOOL, NETWORK_MANAGER_TOOL, NETWORK_ORCHESTRATOR_TOOL } from './tools/featured_tools.js';
import { start_thinking as StartThinkingArgs } from "./tools/tool_interfaces.js";
// Fixed chalk import for ESM
import chalk from 'chalk';


// Import Base Prompt System
import { EnhancedCognitiveProcessor, EnhancedCognitiveInput, EnhancedCognitiveOutput } from "./prompts/CognitiveIntegration.js";

// Import MCP Prompts System
import { PromptRegistry } from './src/prompts/PromptRegistry.js';
import { generatePrompt } from './src/prompts/PromptExecutor.js';

// Initialize Prompt Registry
const promptRegistry = new PromptRegistry();
import { 
  contextEngine, 
  qualityEngine 
} from "./prompts/BasePromptSystem.js";
import MinorityReportGenerator from "./agents/minority-report.js";

// Import Enhanced Precog System and Startup Initialization
import { StartupInitializationManager, initializeCognitiveArchitect, StartupConfig } from "./startup-initialization.js";
import { EnhancedPrecognitiveAgentSystem } from "./agents/enhanced-precog-system.js";
import DynamicReasoningEngine from './src/core/DynamicReasoningEngine.js';
import { getLLMInterface, type LLMInterface } from './src/core/llm-interface.js';
import { IntelligentCompletionEngine } from './src/completions/IntelligentCompletionEngine.js';
import { globalKnowledgeBase } from './knowledge/KnowledgeBase.js';
import { initializeNetworkHub, getNetworkHub } from './src/network/PostcogNetworkHub.js';
import type { PostcogNetworkHubOptions } from './src/network/PostcogNetworkHub.js';
import { network_manager, network_orchestrator } from './src/network/network-tools.js';
import { NETWORK_PROMPTS, getNetworkPrompt } from './src/network/network-prompts.js';

// Environment variables for Phase 1 enhancements
const MCP_DENY_TOOLS = process.env.MCP_DENY_TOOLS?.split(',').map(t => t.trim()) || [];
const MCP_ALLOW_PATHS = process.env.MCP_ALLOW_PATHS?.split(',').map(p => p.trim()) || [];
const MCP_DRY_RUN = process.env.MCP_DRY_RUN === 'true';
const MCP_TOOL_TIMEOUT_MS = parseInt(process.env.MCP_TOOL_TIMEOUT_MS || '10000');
const MCP_TOOL_RETRIES = parseInt(process.env.MCP_TOOL_RETRIES || '3');

// Internal tools permission system
const ENABLE_PERMISSION_SYSTEM = process.env.ENABLE_PERMISSION_SYSTEM !== 'false';
const INTERNAL_TOOLS_REQUIRE_PERMISSION = process.env.INTERNAL_TOOLS_REQUIRE_PERMISSION?.split(',').map(t => t.trim()) || [
  'browser_action',
  '_internal_google_search', 
  'batch_tool_call',
  'execute_command'
];

// Session grants are trusted host-side state and are bound to exact arguments.
type PermissionGrant = {
  toolName: string;
  granted: boolean;
  timestamp: number;
  expiresAt?: number;
  remainingUses?: number;
};
const permissionGrants = new Map<string, PermissionGrant>();
const PERMISSION_EXPIRY_MS = parseInt(process.env.PERMISSION_EXPIRY_MS || '3600000'); // 1 hour default

function stableSerialize(value: any): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(',')}]`;
  return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableSerialize(value[key])}`).join(',')}}`;
}

function permissionKey(toolName: string, args: any): string {
  return `${toolName}:${stableSerialize(args || {})}`;
}

function getPermissionGrant(toolName: string, args: any, consume = false): PermissionGrant | undefined {
  const key = permissionKey(toolName, args);
  const grant = permissionGrants.get(key);
  if (!grant) return undefined;
  if (grant.expiresAt && Date.now() > grant.expiresAt) {
    permissionGrants.delete(key);
    return undefined;
  }
  if (consume && grant.remainingUses !== undefined) {
    grant.remainingUses -= 1;
    if (grant.remainingUses <= 0) permissionGrants.delete(key);
  }
  return grant;
}

// Runtime overlays for guardrails (Phase 1)
let RUNTIME_DENY_TOOLS: string[] = [];
let RUNTIME_ALLOW_PATHS: string[] = [];
let RUNTIME_REQUIRE_APPROVAL: string[] = [];
let RUNTIME_POLICY: 'strict' | 'moderate' | 'permissive' | 'custom' = 'moderate';
let RUNTIME_MAX_FILE_SIZE_MB: number | undefined = undefined;

// Base Prompt System Configuration
const ENABLE_BASE_PROMPT_SYSTEM = process.env.ENABLE_BASE_PROMPT_SYSTEM !== 'false';
const DEFAULT_PROMPT_TEMPLATE = process.env.DEFAULT_PROMPT_TEMPLATE || 'problem-solving';
const QUALITY_IMPROVEMENT_THRESHOLD = parseFloat(process.env.QUALITY_IMPROVEMENT_THRESHOLD || '0.7');
const ENABLE_COGNITIVE_LEARNING = process.env.ENABLE_COGNITIVE_LEARNING !== 'false';
const CONTEXT_PERSISTENCE_HOURS = parseInt(process.env.CONTEXT_PERSISTENCE_HOURS || '24');
const ENABLE_TEMPLATE_ADAPTATION = process.env.ENABLE_TEMPLATE_ADAPTATION !== 'false';

// Enhanced Precog System Configuration
const ENABLE_ENHANCED_PRECOGS = process.env.ENABLE_ENHANCED_PRECOGS !== 'false';
const ENABLE_LEGACY_PRECOGS = process.env.ENABLE_LEGACY_PRECOGS === 'true';
const ENABLE_MINORITY_REPORT = process.env.ENABLE_MINORITY_REPORT !== 'false';
const PRECOG_STARTUP_TIMEOUT = parseInt(process.env.PRECOG_STARTUP_TIMEOUT || '60000');
const PRECOG_HEALTH_CHECK_INTERVAL = parseInt(process.env.PRECOG_HEALTH_CHECK_INTERVAL || '300000');

// Global startup manager instance
let startupManager: StartupInitializationManager | null = null;
let enhancedPrecogSystem: EnhancedPrecognitiveAgentSystem | null = null;
let reasoningEngine: DynamicReasoningEngine | null = null;
let intelligentCompletionEngine: IntelligentCompletionEngine | null = null;

// Postcog Network Hub Configuration
const ENABLE_NETWORK_HUB = process.env.ENABLE_NETWORK_HUB !== 'false';
const NETWORK_DISCOVERY_PORT = parseInt(process.env.NETWORK_DISCOVERY_PORT || '5353');
const NETWORK_HEARTBEAT_INTERVAL = parseInt(process.env.NETWORK_HEARTBEAT_INTERVAL || '30000');
const POSTCOG_ENABLE_DISCOVERY = process.env.POSTCOG_ENABLE_DISCOVERY !== 'false';
const POSTCOG_ENABLE_HEARTBEAT = process.env.POSTCOG_ENABLE_HEARTBEAT !== 'false';
const POSTCOG_REGISTRY_DIR = process.env.POSTCOG_REGISTRY_DIR;

// Helper functions for Phase 1 enhancements

/**
 * Request permission for internal tools via elicitation
 */
async function requestToolPermission(toolName: string, args: any, context?: string): Promise<{ granted: boolean; reason?: string }> {
  if (!ENABLE_PERMISSION_SYSTEM) {
    return { granted: true, reason: 'Permission system disabled' };
  }

  const existingGrant = getPermissionGrant(toolName, args);
  if (existingGrant?.granted) {
    return { granted: true, reason: 'Previously granted for these exact arguments' };
  }

  // Build permission request message
  const toolMetadata = TOOL_REGISTRY.get(toolName);
  const toolDescription = toolMetadata?.metadata?.type || 'internal operation';
  const riskLevel = getRiskLevel(toolName);
  
  const permissionMessage = `
🔐 **Permission Request**

The AI agent is requesting permission to use an internal tool:

**Tool:** \`${toolName}\`
**Type:** ${toolDescription}
**Risk Level:** ${riskLevel}
${context ? `**Context:** ${context}` : ''}

**Tool Arguments:**
\`\`\`json
${JSON.stringify(args, null, 2)}
\`\`\`

**Why this tool requires permission:**
${getToolRationale(toolName)}

**Grant permission for this tool?**
- "yes" - Allow this operation
- "yes-session" - Allow for this entire session (expires in ${Math.round(PERMISSION_EXPIRY_MS / 60000)} minutes)
- "no" - Deny this operation
`;

  // Throw elicitation request
  const elicitationId = Date.now();
  const elicitationRequest = {
    id: elicitationId,
    params: {
      message: permissionMessage,
      requestedSchema: {
        type: "object",
        properties: {
          permission: {
            type: "string",
            enum: ["yes", "yes-session", "no"],
            description: "Permission response"
          }
        },
        required: ["permission"]
      }
    }
  };

  throw new Error(`ELICITATION_REQUIRED:${JSON.stringify(elicitationRequest)}`);
}

/**
 * Get risk level for a tool
 */
function getRiskLevel(toolName: string): string {
  const highRisk = ['execute_command', 'browser_action', 'batch_tool_call'];
  const mediumRisk = ['_internal_google_search', 'write_to_file'];
  
  if (highRisk.includes(toolName)) return '🔴 HIGH';
  if (mediumRisk.includes(toolName)) return '🟡 MEDIUM';
  return '🟢 LOW';
}

/**
 * Get rationale for why a tool requires permission
 */
function getToolRationale(toolName: string): string {
  const rationales: Record<string, string> = {
    'browser_action': 'This tool can automate browser interactions and access external websites, potentially exposing sensitive data or performing actions on your behalf.',
    '_internal_google_search': 'This tool performs external web searches and may reveal your search queries to third-party services.',
    'batch_tool_call': 'This tool can execute multiple operations in parallel, which may have cumulative effects on your system or data.',
    'execute_command': 'This tool executes shell commands on your system, which could modify files, install software, or access sensitive data.'
  };
  
  return rationales[toolName] || 'This is an internal tool that may perform operations requiring explicit user consent.';
}

/**
 * Process permission response from elicitation
 */
function processPermissionResponse(toolName: string, args: any, response: any): { granted: boolean; reason?: string } {
  if (!response || !response.permission) {
    return { granted: false, reason: 'Invalid permission response' };
  }

  const permission = response.permission.toLowerCase();
  
  if (permission === 'yes') {
    grantToolPermission(toolName, args, 'once');
    return { granted: true, reason: 'Permission granted for this operation' };
  } else if (permission === 'yes-session') {
    grantToolPermission(toolName, args, 'session');
    return { granted: true, reason: 'Permission granted for session' };
  } else {
    return { granted: false, reason: 'Permission denied by user' };
  }
}

/**
 * Grant permission for a tool (called after elicitation response)
 */
export function grantToolPermission(toolName: string, args: any, scope: 'once' | 'session' = 'once'): void {
  const key = permissionKey(toolName, args);
  if (scope === 'session') {
    permissionGrants.set(key, {
      toolName,
      granted: true,
      timestamp: Date.now(),
      expiresAt: Date.now() + PERMISSION_EXPIRY_MS
    });
    console.error(chalk.green(`✅ Permission granted for '${toolName}' (session-scoped, expires in ${Math.round(PERMISSION_EXPIRY_MS / 60000)} minutes)`));
  } else {
    permissionGrants.set(key, {
      toolName,
      granted: true,
      timestamp: Date.now(),
      remainingUses: 1,
    });
    console.error(chalk.green(`✅ Permission granted for '${toolName}' (one-time use)`));
  }
}

/**
 * Revoke permission for a tool
 */
export function revokeToolPermission(toolName: string): void {
  for (const [key, grant] of permissionGrants.entries()) {
    if (grant.toolName === toolName) permissionGrants.delete(key);
  }
  console.error(chalk.yellow(`⚠️ Permission revoked for '${toolName}'`));
}

/**
 * List all granted permissions
 */
export function listPermissionGrants(): Array<{ tool: string; granted: boolean; timestamp: number; expiresAt?: number }> {
  return Array.from(permissionGrants.values()).map((grant) => ({
    tool: grant.toolName,
    granted: grant.granted,
    timestamp: grant.timestamp,
    expiresAt: grant.expiresAt,
  }));
}

async function guardToolUse(toolName: string, args: any): Promise<{ allowed: boolean; reason?: string; requiresPermission?: boolean }> {
  // Effective deny list (runtime overlay merged with env)
  const denyList = [...new Set([...(RUNTIME_DENY_TOOLS || []), ...(MCP_DENY_TOOLS || [])])];
  if (denyList.includes(toolName)) {
    return { allowed: false, reason: `Tool '${toolName}' is in deny list` };
  }

  // Check if tool requires permission
  if (ENABLE_PERMISSION_SYSTEM && INTERNAL_TOOLS_REQUIRE_PERMISSION.includes(toolName)) {
    if (getPermissionGrant(toolName, args, true)) return { allowed: true };
    return { allowed: false, requiresPermission: true, reason: `Tool '${toolName}' requires user permission` };
  }

  const fileTools = [
    'read_file', 'write_to_file', 'replace_in_file', 'list_files', 'search_files',
    'list_code_definition_names', 'analyze_image', 'analyze_file_context', 'precise_edit',
    'find_insertion_point', 'smart_refactor',
  ];
  if (fileTools.includes(toolName)) {
    const requestedPath = args?.path || args?.filename || args?.file || args?.filePath || args?.imagePath || '';
    try {
      const securePath = await resolveSecureFilePath(requestedPath);
      if (RUNTIME_ALLOW_PATHS.length > 0) {
        const allowed = RUNTIME_ALLOW_PATHS.some((root) => {
          const relative = path.relative(path.resolve(root), securePath);
          return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
        });
        if (!allowed) return { allowed: false, reason: `Path '${securePath}' not in runtime allowed paths` };
      }
    } catch (error: any) {
      return { allowed: false, reason: error instanceof Error ? error.message : String(error) };
    }
  }

  // Enforce approval requirement for configured tools
  if (['execute_command'].includes(toolName) && RUNTIME_REQUIRE_APPROVAL.includes(toolName)) {
    if (!args || args.requires_approval !== true) {
      return { allowed: false, reason: `Tool '${toolName}' requires explicit approval` };
    }
  }

  return { allowed: true };
}

setToolAuthorizationGuard(async (toolName, args) => {
  const decision = await guardToolUse(toolName, args);
  return { allowed: decision.allowed, reason: decision.reason };
});

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(`Operation timed out after ${timeoutMs}ms`)), timeoutMs);
    })
  ]);
}

async function withRetries<T>(operation: () => Promise<T>, maxRetries: number): Promise<T> {
  let lastError: Error;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt === maxRetries) break;
      await new Promise(resolve => {
        setTimeout(resolve, Math.pow(2, attempt - 1) * 1000);
      }); // Exponential backoff
    }
  }
  throw lastError!;
}

function generateMermaid(architecture: any): string {
  let mermaid = 'graph TD\n';
  
  if (architecture.services) {
    architecture.services.forEach((service: any, index: number) => {
      mermaid += `    S${index}[${service.name || `Service ${index}`}]\n`;
    });
  }
  
  if (architecture.databases) {
    architecture.databases.forEach((db: any, index: number) => {
      mermaid += `    DB${index}[(${db.name || `Database ${index}`})]\n`;
    });
  }
  
  if (architecture.connections) {
    architecture.connections.forEach((conn: any) => {
      mermaid += `    ${conn.from} --> ${conn.to}\n`;
    });
  }
  
  return mermaid;
}

function toComponentJSON(components: any[]): any {
  return {
    version: "1.0",
    generated_at: new Date().toISOString(),
    components: components.map((comp, index) => ({
      id: `comp_${index}`,
      name: comp.name || `Component ${index}`,
      type: comp.type || 'service',
      description: comp.description || '',
      dependencies: comp.dependencies || [],
      technologies: comp.technologies || []
    }))
  };
}

interface ThoughtData {
  thought: string;
  thoughtNumber: number;
  totalThoughts: number;
  isRevision?: boolean;
  revisesThought?: number;
  branchFromThought?: number;
  branchId?: string;
  needsMoreThoughts?: boolean;
  nextThoughtNeeded: boolean;
}

interface ContextData {
  domain: string;
  complexity: 'low' | 'medium' | 'high';
  keywords: string[];
  relatedConcepts: string[];
  confidence: number;
}

interface AbstractionLevel {
  level: number; // 0 = concrete details, 5 = high-level concepts
  description: string;
  parentLevel?: number;
  childLevels: number[];
}

interface EnhancedThoughtData extends ThoughtData {
  abstractionLevel: number;
  abstractions: Record<number, string>;
  dependencies: number[];
  implications: string[];
}

// Add coding-specific interfaces
interface CodeAnalysis {
  language: string;
  complexity: 'linear' | 'logarithmic' | 'quadratic' | 'exponential' | 'unknown';
  patterns: string[];
  codeSmells: string[];
  suggestions: string[];
  architecturalConcepts: string[];
}

interface SoftwareEngineeringInsight {
  designPatterns: string[];
  principles: string[];
  bestPractices: string[];
  antiPatterns: string[];
  refactoringOpportunities: string[];
  testingStrategies: string[];
}

// Add after the existing interfaces
interface ThoughtQuality {
  coherence: number;
  relevance: number;
  novelty: number;
  depth: number;
  clarity: number;
  overallScore: number;
}

interface CognitiveThinkingInput {
  problem_statement: string;
  autonomous_mode?: boolean;
  max_cognitive_steps?: number;
  focus_areas?: Array<'sentiment' | 'key_concepts' | 'summary' | 'urgency' | 'tone' | 'research' | 'analysis' | 'cloud_security' | 'database_optimization' | 'frontend_performance' | 'api_design' | 'cost_efficiency' | 'time_to_market' | 'regulatory_compliance'>;
  enable_real_tools?: boolean;
  summary_role?: string;
  output_format?: 'markdown_report' | 'json_components' | 'mermaid_architecture' | 'prd_markdown' | 'technical_spec_markdown' | 'user_stories_json' | 'test_plan_markdown' | 'presentation_slides_json';
  previous_solution_summary?: string;
}

interface CognitiveTraceStep {
  step: number;
  action: string;
  thought?: string; // Made optional
  decision?: string;
  reasoning?: string;
  tool_suggestion?: string;
  tool_called?: string;
  tool_args?: any;
  tool_result_summary?: string;
}

interface CognitiveThinkingOutput {
  solution_summary: string;
  cognitive_trace: CognitiveTraceStep[];
  tools_used_internally: string[];
  final_confidence_score: number;
  processing_time_ms: number;
  next_action_suggestion?: string; // New field for actionable digests
  clarification_request?: string;
  output_extras?: any; // Phase 1: Additional output data including risks, assumptions, tradeoffs
  output_format?: 'markdown_report' | 'json_components' | 'mermaid_architecture' | 'prd_markdown' | 'technical_spec_markdown' | 'user_stories_json' | 'test_plan_markdown' | 'presentation_slides_json';
}

interface ThoughtSuggestion {
  type: 'explore' | 'clarify' | 'challenge' | 'synthesize' | 'validate';
  suggestion: string;
  priority: number;
  reasoning: string;
}

interface ConceptNode {
  id: string;
  label: string;
  type: 'entity' | 'concept' | 'relationship' | 'hypothesis';
  confidence: number;
  firstMentioned: number; // thought number
  frequency: number;
}

interface ConceptEdge {
  source: string;
  target: string;
  relationship: string;
  strength: number;
  thoughtNumbers: number[];
}

export class SequentialThinkingServer {
  private thoughtHistory: ThoughtData[] = [];
  private branches: Record<string, ThoughtData[]> = {};
  private contextData: ContextData = {
    domain: 'general',
    complexity: 'medium',
    keywords: [],
    relatedConcepts: [],
    confidence: 0.5
  };
  private disableThoughtLogging: boolean;
  private abstractionLevels: Record<number, AbstractionLevel> = {};
  private thoughtAbstractions: Record<number, EnhancedThoughtData> = {};
  private knowledgeGraph: KnowledgeGraph = new KnowledgeGraph();
  private thoughtQualities: Record<number, ThoughtQuality> = {};
  private codeAnalysisCache: Record<number, CodeAnalysis> = {};
  private softwareInsightsCache: Record<number, SoftwareEngineeringInsight> = {};
  private sessionData: any = {};
  private executionTimings: Record<string, number> = {};
  public outputExtras: any = {};
  private toolCache: Map<string, { result: any; timestamp: number; ttl: number }> = new Map();
  private dynamicReasoningEngine: DynamicReasoningEngine;

  constructor(reasoningEngine: DynamicReasoningEngine) {
    this.disableThoughtLogging = (process.env.DISABLE_THOUGHT_LOGGING || "").toLowerCase() === "true";
    this.dynamicReasoningEngine = reasoningEngine;
  }

  // Enhanced cognitive processing method with Base Prompt System integration
  public async processCognitiveThought(input: unknown): Promise<{ content: Array<{ type: string; text: string }>; isError?: boolean }> {
    const startTime = Date.now();
    try {
      // Handle the case where input might be wrapped in arguments
      let processedInput = input;
      if (input && typeof input === 'object' && 'arguments' in input) {
        processedInput = (input as any).arguments;
      }
      
      const validatedInput = processedInput as CognitiveThinkingInput;

      if (!validatedInput || !validatedInput.problem_statement || typeof validatedInput.problem_statement !== 'string') {
        throw new Error('Invalid input: problem_statement must be a string');
      }

      // Check if Base Prompt System is enabled
      if (ENABLE_BASE_PROMPT_SYSTEM && validatedInput.autonomous_mode) {
        // Use enhanced cognitive processor with base prompt system
        const enhancedInput: EnhancedCognitiveInput = {
          ...validatedInput,
          client_context: {
            type: 'kilo-code' as const, // Kilo Code client context
            workspace_root: process.cwd(),
            recent_files: [] // Could be populated from workspace analysis
          },
          session_context: {
            session_id: 'default',
            previous_sessions: [],
            user_preferences: {}
          },
          quality_requirements: {
            min_quality_score: QUALITY_IMPROVEMENT_THRESHOLD,
            priority_metrics: ['completeness', 'actionability', 'clarity'],
            output_style: 'detailed'
          }
        };

        // Define basic enhancedProcessor fallback in case it's needed independently
        const enhancedProcessor = {
          process(input: string) {
            console.log("Processing input with enhancedProcessor:", input);
            return { success: true, result: `Processed: ${input}` };
          }
        };

        // Process with enhanced system
        const enhancedProcessorInstance = new EnhancedCognitiveProcessor();
        const enhancedResult = await enhancedProcessorInstance.processEnhancedCognitive(
          enhancedInput,
          (input: any) => this.orchestrateCognitiveProcess(input)
        );

        // Log quality metrics if enabled
        if (!this.disableThoughtLogging) {
          console.error(chalk.blue(`🎯 Quality Metrics: Overall ${(enhancedResult.quality_metrics.overallScore * 100).toFixed(1)}%`));
          console.error(chalk.blue(`   Completeness: ${(enhancedResult.quality_metrics.completeness * 100).toFixed(1)}%`));
          console.error(chalk.blue(`   Clarity: ${(enhancedResult.quality_metrics.clarity * 100).toFixed(1)}%`));
          console.error(chalk.blue(`   Actionability: ${(enhancedResult.quality_metrics.actionability * 100).toFixed(1)}%`));
          
          if (enhancedResult.optimization_suggestions && enhancedResult.optimization_suggestions.length > 0) {
            console.error(chalk.yellow(`💡 Optimization Suggestions:`));
            enhancedResult.optimization_suggestions.forEach((suggestion: any, i: number) => {
              console.error(chalk.yellow(`   ${i + 1}. ${suggestion}`));
            });
          }
        }

        return {
          content: [{
            type: "text",
            text: JSON.stringify(enhancedResult, null, 2)
          }]
        };
      }

      // Fallback to original processing logic
      // Fallback to original processing logic
      if (validatedInput.autonomous_mode) {
        const result = await this.orchestrateCognitiveProcess(validatedInput);
        return {
          content: [{
            type: "text",
            text: JSON.stringify(result, null, 2)
          }]
        };
      } else {
        // Simplified non-autonomous mode
        const response: CognitiveThinkingOutput = {
            solution_summary: `Analysis of: ${validatedInput.problem_statement}`,
            cognitive_trace: [],
            tools_used_internally: [],
            final_confidence_score: 0.5,
            processing_time_ms: Date.now() - startTime
        };
        return {
            content: [{
                type: "text",
                text: JSON.stringify(response, null, 2)
            }]
        };
      }

    } catch (error: any) {
      const processingTimeMs = Date.now() - startTime;
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            error: error instanceof Error ? error.message : String(error),
            status: 'failed',
            processing_time_ms: processingTimeMs
          }, null, 2)
        }],
        isError: true
      };
    }
  }

  // Autonomous Cognitive Orchestrator
  public async orchestrateCognitiveProcess(input: CognitiveThinkingInput): Promise<CognitiveThinkingOutput> {
    const startTime = Date.now();
    const { problem_statement, max_cognitive_steps = 5, focus_areas = ['analysis'], enable_real_tools = true } = input;
    const cognitiveTrace: CognitiveTraceStep[] = [];
    const toolsUsed: string[] = [];

    // Initialize state for the DynamicReasoningEngine's use
    let currentState: {
      problemStatement: string;
      decomposition?: any;
      researchResult?: any;
      solution?: any;
      validation?: any;
      synthesis?: any;
      currentStep: number;
    } = {
      problemStatement: problem_statement,
      currentStep: 0, // 0 indicates initial state before any steps
    };

    for (let i = 1; i <= max_cognitive_steps; i++) {
      const stepStartTime = Date.now();
      let stepResult: { summary: string, content: string, confidence: number } | undefined;
      let toolNameCalled: string = '';

      try {
        // The DynamicReasoningEngine now orchestrates the steps
        // This is a conceptual call; the DRE would expose a method like `getNextCognitiveStep`
        // which returns the action to take and the arguments for that action.
        // For this refactor, we'll simulate this by directly calling DRE methods
        // and updating `currentState` based on their output.
        // In a fully dynamic system, the DRE would have an internal state machine.

        // Step 1: Decompose Problem
        if (i === 1) {
          cognitiveTrace.push({ step: i, action: "Decompose Problem", thought: "Breaking down the problem into smaller, manageable parts using DynamicReasoningEngine." });
          const decomposition = await this.dynamicReasoningEngine.decomposeProblem(currentState.problemStatement, { focus_areas });
          currentState.decomposition = decomposition;
          stepResult = {
            summary: `Decomposed into ${decomposition.subProblems.length} sub-problems.`,
            content: JSON.stringify(decomposition),
            confidence: 0.9
          };
          toolNameCalled = 'dynamicReasoningEngine.decomposeProblem';
        }
        // Step 2: Research
        else if (i === 2 && currentState.decomposition) {
          cognitiveTrace.push({ step: i, action: "Conduct Research", thought: "Gathering information for each sub-problem using DynamicReasoningEngine." });
          const researchResult = await this.dynamicReasoningEngine.performResearch(currentState.decomposition);
          currentState.researchResult = researchResult;
          stepResult = {
            summary: `Found ${researchResult.internalKnowledge.length} relevant documents.`,
            content: JSON.stringify(researchResult),
            confidence: researchResult.confidence
          };
          toolNameCalled = 'dynamicReasoningEngine.performResearch';
        }
        // Step 3: Generate Solution
        else if (i === 3 && currentState.decomposition && currentState.researchResult) {
          cognitiveTrace.push({ step: i, action: "Generate Solution", thought: "Developing a solution based on the research using DynamicReasoningEngine." });
          const solution = await this.dynamicReasoningEngine.generateSolution(currentState.decomposition, currentState.researchResult, {}, enable_real_tools); // Pass enable_real_tools
          currentState.solution = solution;
          stepResult = {
            summary: `Generated a solution with ${solution.implementation.steps.length} steps.`,
            content: JSON.stringify(solution),
            confidence: solution.successProbability
          };
          toolNameCalled = 'dynamicReasoningEngine.generateSolution';
        }
        // Step 4: Validate Solution
        else if (i === 4 && currentState.solution && currentState.decomposition && currentState.researchResult) {
          cognitiveTrace.push({ step: i, action: "Validate Solution", thought: "Validating the proposed solution using DynamicReasoningEngine." });
          const validation = await this.dynamicReasoningEngine.validateSolution(currentState.solution, currentState.decomposition, currentState.researchResult);
          currentState.validation = validation;
          stepResult = {
            summary: `Validation completed with confidence: ${validation.confidenceLevel}.`,
            content: JSON.stringify(validation),
            confidence: validation.confidenceLevel
          };
          toolNameCalled = 'dynamicReasoningEngine.validateSolution';
        }
        // Step 5: Synthesize Output
        else if (i === 5 && currentState.decomposition && currentState.researchResult && currentState.solution && currentState.validation) {
          cognitiveTrace.push({ step: i, action: "Synthesize Output", thought: "Synthesizing all information into a final report using DynamicReasoningEngine." });
          const synthesis = await this.dynamicReasoningEngine.synthesizeInsights(currentState.problemStatement, currentState.decomposition, currentState.researchResult, currentState.solution, currentState.validation);
          currentState.synthesis = synthesis;
          stepResult = {
            summary: synthesis.summary,
            content: JSON.stringify(synthesis),
            confidence: synthesis.confidence
          };
          toolNameCalled = 'dynamicReasoningEngine.synthesizeInsights';
        } else {
          // If a step is skipped due to missing prerequisites or max_cognitive_steps, log and break
          cognitiveTrace.push({ step: i, action: "Skipped", thought: "Step skipped due to missing prerequisites or exceeding max_cognitive_steps." });
          break;
        }

        if (stepResult) {
          cognitiveTrace.push({ step: i, action: "Act", tool_called: toolNameCalled, tool_result_summary: stepResult.summary });
          toolsUsed.push(toolNameCalled);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        cognitiveTrace.push({ step: i, action: "Error", thought: `Step failed: ${errorMessage}`, tool_called: toolNameCalled });
        console.error(`Error during cognitive process step ${i}:`, error);
        // Decide how to handle errors: rethrow, log and continue, etc.
        throw new Error(`Cognitive process failed at step ${i}: ${errorMessage}`);
      }
    }

    // Ensure all necessary results are available before final return
    if (!currentState.decomposition || !currentState.researchResult || !currentState.solution || !currentState.validation || !currentState.synthesis) {
      throw new Error("One or more cognitive process steps did not complete successfully.");
    }

    const processingTimeMs = Date.now() - startTime;

    return {
      solution_summary: currentState.synthesis.summary,
      cognitive_trace: cognitiveTrace,
      tools_used_internally: toolsUsed,
      final_confidence_score: currentState.validation.confidenceLevel,
      processing_time_ms: processingTimeMs,
      next_action_suggestion: currentState.synthesis.nextSteps.join(' '),
      output_extras: {
        risks: currentState.validation.risks,
        assumptions: currentState.validation.assumptions,
        tradeoffs: currentState.solution.tradeoffs,
      }
    };
  }

  // Phase 1: Helper methods for output extras extraction
  private extractRisks(solution: string, components: string[]): string[] {
    const risks: string[] = [];
    const safeSolution = solution || '';
    const safeComponents = Array.isArray(components) ? components : [];
    const text = String(safeSolution + ' ' + safeComponents.join(' ')).toLowerCase();
    
    // Technical risks
    if (text.includes('scalability') || text.includes('scale')) {
      risks.push('Scalability bottlenecks under extreme load');
    }
    if (text.includes('database') || text.includes('data')) {
      risks.push('Data consistency issues in distributed environment');
    }
    if (text.includes('microservice') || text.includes('distributed')) {
      risks.push('Network partitions affecting service communication');
    }
    if (text.includes('real-time') || text.includes('websocket')) {
      risks.push('Connection management complexity for real-time features');
    }
    if (text.includes('security') || text.includes('authentication')) {
      risks.push('Security vulnerabilities in authentication flow');
    }
    
    // Operational risks
    risks.push('Complexity in deployment and monitoring');
    risks.push('Potential vendor lock-in with cloud services');
    risks.push('Higher operational costs due to distributed architecture');
    
    return risks.slice(0, 5); // Limit to top 5 risks
  }

  private extractAssumptions(solution: string, components: string[]): string[] {
    const assumptions: string[] = [];
    const safeSolution = solution || '';
    const safeComponents = Array.isArray(components) ? components : [];
    const text = (safeSolution + ' ' + safeComponents.join(' ')).toLowerCase();
    
    if (text.includes('cloud') || text.includes('kubernetes')) {
      assumptions.push('Cloud infrastructure availability and reliability');
    }
    if (text.includes('team') || text.includes('engineer')) {
      assumptions.push('Development team has expertise in microservices architecture');
    }
    if (text.includes('budget') || text.includes('cost')) {
      assumptions.push('Sufficient budget allocated for infrastructure and development');
    }
    if (text.includes('timeline') || text.includes('month')) {
      assumptions.push('Timeline estimates based on ideal development conditions');
    }
    if (text.includes('user') || text.includes('concurrent')) {
      assumptions.push('User growth patterns are predictable and gradual');
    }
    
    assumptions.push('Third-party services maintain stable APIs');
    assumptions.push('Regulatory requirements remain consistent');
    
    return assumptions.slice(0, 5); // Limit to top 5 assumptions
  }

  private extractTradeoffs(solution: string, components: string[]): string[] {
    const tradeoffs: string[] = [];
    const safeSolution = solution || '';
    const safeComponents = Array.isArray(components) ? components : [];
    const text = (safeSolution + ' ' + safeComponents.join(' ')).toLowerCase();
    
    if (text.includes('microservice')) {
      tradeoffs.push('Complexity vs Scalability: Microservices increase operational complexity but enable independent scaling');
    }
    if (text.includes('consistency') || text.includes('eventual')) {
      tradeoffs.push('Consistency vs Performance: Eventual consistency improves performance but complicates data management');
    }
    if (text.includes('cache') || text.includes('redis')) {
      tradeoffs.push('Memory vs Speed: Caching improves response times but increases memory usage');
    }
    if (text.includes('real-time')) {
      tradeoffs.push('Features vs Complexity: Real-time features enhance UX but increase system complexity');
    }
    if (text.includes('security')) {
      tradeoffs.push('Security vs Usability: Enhanced security measures may impact user experience');
    }
    
    return tradeoffs.slice(0, 4); // Limit to top 4 tradeoffs
  }

  private generateMetrics(processingTime: number, confidence: number, traceSteps: number, toolsUsed: number): any {
    return {
      processing_time_ms: processingTime,
      confidence_score: confidence,
      cognitive_steps_executed: traceSteps,
      tools_invoked: toolsUsed,
      complexity_score: Math.min(traceSteps / 10, 1.0),
      efficiency_ratio: confidence / (processingTime / 1000),
      timestamp: new Date().toISOString()
    };
  }

  private extractArchitecture(solution: string, components: string[]): any {
    const services: any[] = [];
    const databases: any[] = [];
    const connections: any[] = [];
    
    const text = (solution + ' ' + components.join(' ')).toLowerCase();
    
    // Extract services
    if (text.includes('user service')) services.push({ name: 'User Service', type: 'microservice' });
    if (text.includes('document service')) services.push({ name: 'Document Service', type: 'microservice' });
    if (text.includes('collaboration service')) services.push({ name: 'Collaboration Service', type: 'microservice' });
    if (text.includes('notification service')) services.push({ name: 'Notification Service', type: 'microservice' });
    if (text.includes('api gateway')) services.push({ name: 'API Gateway', type: 'gateway' });
    
    // Extract databases
    if (text.includes('postgresql')) databases.push({ name: 'PostgreSQL', type: 'relational' });
    if (text.includes('mongodb')) databases.push({ name: 'MongoDB', type: 'document' });
    if (text.includes('redis')) databases.push({ name: 'Redis', type: 'cache' });
    if (text.includes('elasticsearch')) databases.push({ name: 'Elasticsearch', type: 'search' });
    
    // Generate basic connections
    if (services.length > 1) {
      connections.push({ from: 'S0', to: 'S1' });
      if (services.length > 2) connections.push({ from: 'S1', to: 'S2' });
    }
    if (databases.length > 0 && services.length > 0) {
      connections.push({ from: 'S0', to: 'DB0' });
    }
    
    return { services, databases, connections };
  }

  private extractComponents(solution: string, components: string[]): any[] {
    const extractedComponents: any[] = [];
    const text = (solution + ' ' + components.join(' ')).toLowerCase();
    
    if (text.includes('user service')) {
      extractedComponents.push({
        name: 'User Service',
        type: 'microservice',
        description: 'Handles user authentication and authorization',
        dependencies: ['Database', 'JWT Library'],
        technologies: ['Node.js', 'Express', 'PostgreSQL']
      });
    }
    
    if (text.includes('document service')) {
      extractedComponents.push({
        name: 'Document Service',
        type: 'microservice',
        description: 'Manages document CRUD operations and versioning',
        dependencies: ['Database', 'Storage'],
        technologies: ['Node.js', 'MongoDB', 'GridFS']
      });
    }
    
    if (text.includes('api gateway')) {
      extractedComponents.push({
        name: 'API Gateway',
        type: 'infrastructure',
        description: 'Routes requests and handles cross-cutting concerns',
        dependencies: ['Load Balancer'],
        technologies: ['Kong', 'NGINX']
      });
    }
    
    if (text.includes('database') && extractedComponents.length === 0) {
      extractedComponents.push({
        name: 'Database Layer',
        type: 'data',
        description: 'Data persistence and retrieval',
        dependencies: [],
        technologies: ['PostgreSQL', 'Redis']
      });
    }
    
    return extractedComponents;
  }


  private validateThoughtData(input: unknown): ThoughtData {
    const data = input as Record<string, unknown>;

    if (!data.thought || typeof data.thought !== 'string') {
      throw new Error('Invalid thought: must be a string');
    }
    if (!data.thoughtNumber || typeof data.thoughtNumber !== 'number') {
      throw new Error('Invalid thoughtNumber: must be a number');
    }
    if (!data.totalThoughts || typeof data.totalThoughts !== 'number') {
      throw new Error('Invalid totalThoughts: must be a number');
    }
    if (typeof data.nextThoughtNeeded !== 'boolean') {
      throw new Error('Invalid nextThoughtNeeded: must be a boolean');
    }

    return {
      thought: data.thought,
      thoughtNumber: data.thoughtNumber,
      totalThoughts: data.totalThoughts,
      nextThoughtNeeded: data.nextThoughtNeeded,
      isRevision: data.isRevision as boolean | undefined,
      revisesThought: data.revisesThought as number | undefined,
      branchFromThought: data.branchFromThought as number | undefined,
      branchId: data.branchId as string | undefined,
      needsMoreThoughts: data.needsMoreThoughts as boolean | undefined,
    };
  }

  private formatThought(thoughtData: ThoughtData): string {
    const { thoughtNumber, totalThoughts, thought, isRevision, revisesThought, branchFromThought, branchId } = thoughtData;

    let prefix = '';
    let context = '';
    if (isRevision) {
      prefix = chalk.yellow('🔄 Revision');
      context = ` (revising thought ${revisesThought})`;
    } else if (branchFromThought) {
      prefix = chalk.green('🌿 Branch');
      context = ` (from thought ${branchFromThought}, ID: ${branchId})`;
    } else {
      prefix = chalk.blue('💭 Thought');
      context = '';
    }

    const header = `${prefix} ${thoughtNumber}/${totalThoughts}${context}`;
    const border = '─'.repeat(Math.max(header.length, thought.length) + 4);

    return `
┌${border}┐
│ ${header} │
├${border}┤
│ ${thought.padEnd(border.length - 2)} │
└${border}┘`;
  }

  private analyzeContext(thought: string): ContextData {
    // Analyze thought content to determine context
    if (!thought || typeof thought !== 'string') {
      return {
        domain: 'general',
        complexity: 'low',
        keywords: [],
        relatedConcepts: [],
        confidence: 0
      };
    }
    const words = String(thought || '').toLowerCase().split(/\s+/);
    const keywords = words.filter(word => word.length > 3);
    
    // Enhanced domain detection logic with coding support
    const domains = {
      'frontend': ['react', 'vue', 'angular', 'javascript', 'typescript', 'html', 'css', 'dom', 'component', 'ui', 'ux'],
      'backend': ['server', 'api', 'database', 'node', 'express', 'django', 'flask', 'spring', 'microservice', 'rest', 'graphql'],
      'mobile': ['ios', 'android', 'react-native', 'flutter', 'swift', 'kotlin', 'mobile', 'app'],
      'devops': ['docker', 'kubernetes', 'aws', 'azure', 'gcp', 'deployment', 'infrastructure', 'pipeline', 'ci/cd'],
      'data-science': ['python', 'pandas', 'numpy', 'tensorflow', 'pytorch', 'machine-learning', 'ai', 'data', 'model'],
      'systems': ['performance', 'scalability', 'concurrency', 'threading', 'memory', 'optimization', 'distributed'],
      'security': ['authentication', 'authorization', 'encryption', 'vulnerability', 'security', 'oauth', 'jwt'],
      'technical': ['algorithm', 'code', 'function', 'class', 'method', 'variable', 'loop', 'condition', 'recursion'],
      'mathematical': ['equation', 'formula', 'calculate', 'proof', 'theorem', 'complexity', 'big-o'],
      'business': ['strategy', 'market', 'revenue', 'customer', 'profit', 'requirements', 'stakeholder'],
      'creative': ['design', 'artistic', 'creative', 'aesthetic', 'visual', 'pattern', 'architecture']
    };
    
    let detectedDomain = 'general';
    let maxMatches = 0;
    
    for (const [domain, domainKeywords] of Object.entries(domains)) {
      const matches = keywords.filter(k => domainKeywords.includes(k)).length;
      if (matches > maxMatches) {
        maxMatches = matches;
        detectedDomain = domain;
      }
    }
    
    return {
      domain: detectedDomain,
      complexity: this.assessComplexity(thought),
      keywords: keywords.slice(0, 10),
      relatedConcepts: this.extractConcepts(thought),
      confidence: Math.min(maxMatches / 3, 1)
    };
  }

  private assessComplexity(thought: string): 'low' | 'medium' | 'high' {
    if (!thought || typeof thought !== 'string') {
      return 'low';
    }
    const complexityIndicators = ['however', 'although', 'furthermore', 'consequently', 'nevertheless'];
    const matches = complexityIndicators.filter(indicator => 
      String(thought || '').toLowerCase().includes(indicator)
    ).length;
    
    if (matches >= 2) return 'high';
    if (matches >= 1) return 'medium';
    return 'low';
  }

  private generateAbstractions(thought: string, thoughtNumber: number): Record<number, string> {
    const abstractions: Record<number, string> = {};
    
    // Level 0: Concrete details
    abstractions[0] = this.extractConcreteDetails(thought);
    
    // Level 1: Immediate implications
    abstractions[1] = this.identifyImplications(thought);
    
    // Level 2: Patterns and relationships
    abstractions[2] = this.identifyPatterns(thought);
    
    // Level 3: Principles and rules
    abstractions[3] = this.extractPrinciples(thought);
    
    // Level 4: Meta-concepts
    abstractions[4] = this.identifyMetaConcepts(thought);
    
    // Level 5: Philosophical/theoretical frameworks
    abstractions[5] = this.identifyFrameworks(thought);
    
    return abstractions;
  }

  private extractConcreteDetails(thought: string): string {
    // Extract specific facts, numbers, names
    const details = thought.match(/\b\d+\b|\b[A-Z][a-z]+\b/g) || [];
    return `Concrete elements: ${details.join(', ')}`;
  }

  private identifyImplications(thought: string): string {
    // Look for cause-effect relationships
    const implications: string[] = []; // Explicitly type as string[]
    if (thought.includes('because') || thought.includes('therefore') || thought.includes('thus')) {
      implications.push('Causal relationship identified');
    }
    if (thought.includes('leads to') || thought.includes('results in')) {
      implications.push('Sequential consequence identified');
    }
    return implications.join('; ') || 'No clear implications identified';
  }

  private extractConcepts(thought: string): string[] {
    // Extract key concepts using simple NLP techniques
    if (!thought || typeof thought !== 'string') {
      return [];
    }
    const concepts: string[] = [];
    const words = String(thought || '').toLowerCase().split(/\s+/);
    
    // Look for noun phrases and important terms
    const importantTerms = words.filter(word => 
      word.length > 4 && 
      !['however', 'therefore', 'because', 'although', 'furthermore'].includes(word)
    );
    
    // Extract capitalized terms (likely proper nouns or concepts)
    const capitalizedTerms = thought.match(/\b[A-Z][a-zA-Z]+\b/g) || [];
    
    concepts.push(...importantTerms.slice(0, 5));
    concepts.push(...capitalizedTerms.map(term => String(term || '').toLowerCase()));
    
    return [...new Set(concepts)]; // Remove duplicates
  }

  private identifyPatterns(thought: string): string {
    const patterns: string[] = [];
    
    // Identify comparison patterns
    if (thought.includes('similar to') || thought.includes('like') || thought.includes('compared to')) {
      patterns.push('Comparison pattern identified');
    }
    
    // Identify sequence patterns
    if (thought.includes('first') || thought.includes('then') || thought.includes('finally')) {
      patterns.push('Sequential pattern identified');
    }
    
    // Identify conditional patterns
    if (thought.includes('if') || thought.includes('when') || thought.includes('unless')) {
      patterns.push('Conditional pattern identified');
    }
    
    // Identify hierarchical patterns
    if (thought.includes('above') || thought.includes('below') || thought.includes('under')) {
      patterns.push('Hierarchical pattern identified');
    }
    
    return patterns.join('; ') || 'No clear patterns identified';
  }

  private extractPrinciples(thought: string): string {
    const principles: string[] = [];
    
    // Look for rule-like statements
    if (thought.includes('always') || thought.includes('never') || thought.includes('must')) {
      principles.push('Absolute rule identified');
    }
    
    // Look for general principles
    if (thought.includes('generally') || thought.includes('typically') || thought.includes('usually')) {
      principles.push('General principle identified');
    }
    
    // Look for best practices
    if (thought.includes('best practice') || thought.includes('recommend') || thought.includes('should')) {
      principles.push('Best practice identified');
    }
    
    return principles.join('; ') || 'No clear principles identified';
  }

  private identifyMetaConcepts(thought: string): string {
    const metaConcepts: string[] = [];
    
    // Identify meta-cognitive concepts
    if (thought.includes('thinking about') || thought.includes('considering') || thought.includes('analyzing')) {
      metaConcepts.push('Meta-cognitive process identified');
    }
    
    // Identify methodological concepts
    if (thought.includes('approach') || thought.includes('method') || thought.includes('strategy')) {
      metaConcepts.push('Methodological concept identified');
    }
    
    // Identify abstraction concepts
    if (thought.includes('concept') || thought.includes('idea') || thought.includes('notion')) {
      metaConcepts.push('Abstract concept identified');
    }
    
    return metaConcepts.join('; ') || 'No clear meta-concepts identified';
  }

  private identifyFrameworks(thought: string): string {
    const frameworks: string[] = [];
    
    // Identify theoretical frameworks
    const theoryKeywords = ['theory', 'model', 'framework', 'paradigm', 'philosophy'];
    const hasTheory = theoryKeywords.some(keyword => String(thought || '').toLowerCase().includes(keyword));
    if (hasTheory) {
      frameworks.push('Theoretical framework identified');
    }
    
    // Identify system thinking
    if (thought.includes('system') || thought.includes('holistic') || thought.includes('interconnected')) {
      frameworks.push('Systems thinking framework identified');
    }
    
    // Identify process frameworks
    if (thought.includes('process') || thought.includes('workflow') || thought.includes('methodology')) {
      frameworks.push('Process framework identified');
    }
    
    return frameworks.join('; ') || 'No clear frameworks identified';
  }

  private assessThoughtQuality(thought: string, thoughtNumber: number): ThoughtQuality {
    const coherence = this.measureCoherence(thought, thoughtNumber);
    const relevance = this.measureRelevance(thought);
    const novelty = this.measureNovelty(thought);
    const depth = this.measureDepth(thought);
    const clarity = this.measureClarity(thought);
    
    const overallScore = (coherence + relevance + novelty + depth + clarity) / 5;
    
    return { coherence, relevance, novelty, depth, clarity, overallScore };
  }

  private measureCoherence(thought: string, thoughtNumber: number): number {
    if (thoughtNumber === 1) return 1.0; // First thought is always coherent with itself
    
    const previousThought = this.thoughtHistory[thoughtNumber - 2]?.thought || '';
    const sharedTerms = this.findSharedTerms(thought, previousThought);
    const logicalConnectors = ['therefore', 'however', 'furthermore', 'consequently'].filter(
      connector => String(thought || '').toLowerCase().includes(connector)
    ).length;
    
    return Math.min((sharedTerms.length * 0.2) + (logicalConnectors * 0.3), 1.0);
  }

  private measureRelevance(thought: string): number {
    const contextKeywords = this.contextData.keywords;
    const thoughtWords = String(thought || '').toLowerCase().split(/\s+/);
    const relevantTerms = thoughtWords.filter(word => 
      contextKeywords.includes(word) && word.length > 3
    );
    
    return Math.min(relevantTerms.length * 0.2, 1.0);
  }

  private measureNovelty(thought: string): number {
    const thoughtWords = new Set(String(thought || '').toLowerCase().split(/\s+/).filter(w => w.length > 3));
    const historicalWords = new Set();
    
    this.thoughtHistory.forEach(t => {
      String(t.thought || '').toLowerCase().split(/\s+/).forEach(word => {
        if (word.length > 3) historicalWords.add(word);
      });
    });
    
    const newWords = Array.from(thoughtWords).filter(word => !historicalWords.has(word));
    return Math.min(newWords.length * 0.1, 1.0);
  }

  private measureDepth(thought: string): number {
    const depthIndicators = [
      'because', 'therefore', 'implies', 'suggests', 'indicates',
      'underlying', 'fundamental', 'root cause', 'deeper'
    ];
    
    const matches = depthIndicators.filter(indicator => 
      String(thought || '').toLowerCase().includes(indicator)
    ).length;
    
    return Math.min(matches * 0.25, 1.0);
  }

  private measureClarity(thought: string): number {
    const sentences = thought.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const avgSentenceLength = sentences.reduce((sum, s) => sum + s.split(/\s+/).length, 0) / sentences.length;
    
    // Optimal sentence length is around 15-20 words
    const clarityScore = 1.0 - Math.abs(avgSentenceLength - 17.5) * 0.02;
    return Math.max(Math.min(clarityScore, 1.0), 0.1);
  }

  private findSharedTerms(thought1: string, thought2: string): string[] {
    const words1 = new Set(String(thought1 || '').toLowerCase().split(/\s+/).filter(w => w.length > 3));
    const words2 = new Set(String(thought2 || '').toLowerCase().split(/\s+/).filter(w => w.length > 3));
    return Array.from(words1).filter(word => words2.has(word));
  }

  private generateThoughtSuggestions(): ThoughtSuggestion[] {
    const suggestions: ThoughtSuggestion[] = [];
    const lastThought = this.thoughtHistory[this.thoughtHistory.length - 1];
    
    if (!lastThought) return suggestions;
    
    // Analyze gaps in reasoning
    const gaps = this.identifyReasoningGaps();
    gaps.forEach(gap => {
      suggestions.push({
        type: 'clarify',
        suggestion: `Consider clarifying: ${gap}`,
        priority: 0.8,
        reasoning: 'Identified gap in reasoning chain'
      });
    });
    
    // Suggest challenging assumptions
    const assumptions = this.identifyAssumptions(lastThought.thought);
    assumptions.forEach(assumption => {
      suggestions.push({
        type: 'challenge',
        suggestion: `Challenge the assumption that: ${assumption}`,
        priority: 0.7,
        reasoning: 'Identified unchallenged assumption'
      });
    });
    
    // Suggest synthesis if multiple concepts present
    if (this.thoughtHistory.length >= 3) {
      suggestions.push({
        type: 'synthesize',
        suggestion: 'Consider synthesizing the key insights from previous thoughts',
        priority: 0.9,
        reasoning: 'Multiple thoughts available for synthesis'
      });
    }
    
    // Suggest exploration of alternative approaches
    if (this.contextData.complexity === 'high') {
      suggestions.push({
        type: 'explore',
        suggestion: 'Consider exploring alternative approaches or perspectives',
        priority: 0.6,
        reasoning: 'High complexity suggests multiple valid approaches'
      });
    }
    
    // Suggest validation if hypothesis present
    const hasHypothesis = String(lastThought.thought || '').toLowerCase().includes('hypothesis') ||
      String(lastThought.thought || '').toLowerCase().includes('theory') ||
      String(lastThought.thought || '').toLowerCase().includes('propose');
    if (hasHypothesis) {
      suggestions.push({
        type: 'validate',
        suggestion: 'Consider validating the hypothesis with evidence or testing',
        priority: 0.85,
        reasoning: 'Hypothesis identified that needs validation'
      });
    }
    
    return suggestions.sort((a, b) => b.priority - a.priority);
  }

  private identifyReasoningGaps(): string[] {
    const gaps: string[] = [];
    
    // Check for missing logical connections
    for (let i = 1; i < this.thoughtHistory.length; i++) {
      const current = this.thoughtHistory[i].thought;
      const previous = this.thoughtHistory[i - 1].thought;
      
      const hasLogicalConnection = ['therefore', 'because', 'thus', 'consequently', 'however', 'but'].some(
        connector => String(current || '').toLowerCase().includes(connector)
      );
      
      if (!hasLogicalConnection && this.findSharedTerms(current, previous).length < 2) {
        gaps.push(`Connection between thought ${i} and ${i + 1}`);
      }
    }
    
    // Check for undefined terms
    const allWords = this.thoughtHistory.flatMap(t => t.thought.toLowerCase().split(/\s+/));
    const technicalTerms = allWords.filter(word => 
      word.length > 6 && 
      !['however', 'therefore', 'because', 'although', 'furthermore'].includes(word)
    );
    
    const undefinedTerms = [...new Set(technicalTerms)].filter(term => {
      const definitionFound = this.thoughtHistory.some(t => 
        t.thought.toLowerCase().includes(`${term} is`) || 
        t.thought.toLowerCase().includes(`${term} means`) ||
        t.thought.toLowerCase().includes(`define ${term}`)
      );
      return !definitionFound;
    });
    
    if (undefinedTerms.length > 0) {
      gaps.push(`Undefined terms: ${undefinedTerms.slice(0, 3).join(', ')}`);
    }
    
    return gaps;
  }

  private identifyAssumptions(thought: string): string[] {
    const assumptions: string[] = [];
    
    // Look for assumption indicators
    const assumptionPatterns = [
      /assuming that (.*?)(?:\.|,|$)/gi,
      /given that (.*?)(?:\.|,|$)/gi,
      /if we assume (.*?)(?:\.|,|$)/gi,
      /presuppose (.*?)(?:\.|,|$)/gi
    ];
    
    assumptionPatterns.forEach(pattern => {
      const matches = thought.match(pattern);
      if (matches) {
        matches.forEach(match => {
          assumptions.push(match.replace(pattern, '$1').trim());
        });
      }
    });
    
    // Look for implicit assumptions (statements presented as facts without evidence)
    const sentences = thought.split(/[.!?]+/).filter(s => s.trim().length > 0);
    sentences.forEach(sentence => {
      const hasEvidence = ['research shows', 'studies indicate', 'data suggests', 'evidence shows'].some(
        phrase => sentence.toLowerCase().includes(phrase)
      );
      
      const isDefinitive = ['always', 'never', 'all', 'every', 'must'].some(
        word => sentence.toLowerCase().includes(word)
      );
      
      if (isDefinitive && !hasEvidence && sentence.trim().length > 20) {
        assumptions.push(sentence.trim().substring(0, 50) + '...');
      }
    });
    
    return assumptions.slice(0, 3); // Limit to top 3 assumptions
  }

  private updateKnowledgeGraph(thought: string, thoughtNumber: number): void {
    // Extract concepts and add to knowledge graph
    const concepts = this.extractConcepts(thought);
    concepts.forEach(concept => {
      this.knowledgeGraph.addConcept(concept, 'concept', thoughtNumber);
    });
    
    // Identify relationships between concepts
    for (let i = 0; i < concepts.length - 1; i++) {
      for (let j = i + 1; j < concepts.length; j++) {
        const relationship = this.identifyRelationship(concepts[i], concepts[j], thought);
        if (relationship) {
          this.knowledgeGraph.addRelationship(concepts[i], concepts[j], relationship, thoughtNumber);
        }
      }
    }
  }

  private identifyRelationship(concept1: string, concept2: string, thought: string): string | null {
    const text = thought.toLowerCase();
    
    // Look for explicit relationship indicators
    if (text.includes(`${concept1.toLowerCase()} causes ${concept2.toLowerCase()}`)) {
      return 'causes';
    }
    if (text.includes(`${concept1.toLowerCase()} leads to ${concept2.toLowerCase()}`)) {
      return 'leads_to';
    }
    if (text.includes(`${concept1.toLowerCase()} is similar to ${concept2.toLowerCase()}`)) {
      return 'similar_to';
    }
    if (text.includes(`${concept1.toLowerCase()} depends on ${concept2.toLowerCase()}`)) {
      return 'depends_on';
    }
    if (text.includes(`${concept1.toLowerCase()} includes ${concept2.toLowerCase()}`)) {
      return 'includes';
    }
    
    // Default relationship if concepts appear together
    return 'related_to';
  }

  private analyzeCode(thought: string): CodeAnalysis {
    const text = thought.toLowerCase();
    
    // Detect programming language
    const languages = {
      'javascript': ['javascript', 'js', 'node', 'npm', 'react', 'vue', 'angular'],
      'typescript': ['typescript', 'ts', 'interface', 'type', 'generic'],
      'python': ['python', 'py', 'pandas', 'numpy', 'django', 'flask', 'def'],
      'java': ['java', 'class', 'public', 'private', 'static', 'spring'],
      'dart': ['dart', 'flutter', 'widget', 'state', 'async'],
      'node': ['node', 'express', 'middleware', 'callback', 'event'],
      'csharp': ['c#', 'csharp', 'dotnet', '.net', 'asp.net'],
      'swift': ['swift', 'ios', 'xcode', 'uikit', 'cocoa'],
      'kotlin': ['kotlin', 'android', 'coroutine', 'jetpack', 'viewmodel'],
      'cpp': ['c++', 'cpp', 'iostream', 'vector', 'template'],
      'rust': ['rust', 'cargo', 'trait', 'impl', 'ownership'],
      'go': ['golang', 'go', 'goroutine', 'channel', 'interface'],
      'sql': ['sql', 'select', 'insert', 'update', 'delete', 'database'],
      'html': ['html', 'div', 'span', 'element', 'tag'],
      'css': ['css', 'selector', 'property', 'flexbox', 'grid']
    };
    
    let detectedLanguage = 'general';
    let maxMatches = 0;
    
    for (const [lang, keywords] of Object.entries(languages)) {
      const matches = keywords.filter(keyword => text.includes(keyword)).length;
      if (matches > maxMatches) {
        maxMatches = matches;
        detectedLanguage = lang;
      }
    }
    
    // Analyze complexity indicators
    const complexityIndicators = {
      'linear': ['loop', 'iterate', 'for', 'while', 'foreach'],
      'logarithmic': ['binary search', 'divide and conquer', 'tree traversal'],
      'quadratic': ['nested loop', 'bubble sort', 'selection sort'],
      'exponential': ['recursive', 'backtracking', 'brute force', 'permutation']
    };
    
    let complexity: CodeAnalysis['complexity'] = 'unknown';
    let maxComplexityMatches = 0;
    
    for (const [comp, indicators] of Object.entries(complexityIndicators)) {
      const matches = indicators.filter(indicator => text.includes(indicator)).length;
      if (matches > maxComplexityMatches) {
        maxComplexityMatches = matches;
        complexity = comp as CodeAnalysis['complexity'];
      }
      }
    
    // Identify programming patterns
    const patterns = this.identifyCodePatterns(thought);
    
    // Detect code smells
    const codeSmells = this.detectCodeSmells(thought);
    
    // Generate coding suggestions
    const suggestions = this.generateCodingSuggestions(thought, detectedLanguage);
    
    // Identify architectural concepts
    const architecturalConcepts = this.identifyArchitecturalConcepts(thought);
    
    return {
      language: detectedLanguage,
      complexity,
      patterns,
      codeSmells,
      suggestions,
      architecturalConcepts
    };
  }

  private identifyCodePatterns(thought: string): string[] {
    const patterns: string[] = [];
    const text = thought.toLowerCase();
    
    // Design patterns
    const designPatterns = [
      'singleton', 'factory', 'observer', 'strategy', 'decorator', 'adapter',
      'facade', 'proxy', 'command', 'state', 'visitor', 'builder'
    ];
    
    designPatterns.forEach(pattern => {
      if (text.includes(pattern)) {
        patterns.push(`${pattern.charAt(0).toUpperCase() + pattern.slice(1)} pattern detected`);
      }
    });
    
    // Architectural patterns
    if (text.includes('mvc') || text.includes('model-view-controller')) {
      patterns.push('MVC architecture pattern');
    }
    if (text.includes('microservice') || text.includes('micro-service')) {
      patterns.push('Microservices architecture pattern');
    }
    if (text.includes('rest') || text.includes('restful')) {
      patterns.push('REST API pattern');
    }
    if (text.includes('event-driven') || text.includes('event sourcing')) {
      patterns.push('Event-driven architecture pattern');
    }
    
    // Programming paradigms
    if (text.includes('functional') || text.includes('pure function')) {
      patterns.push('Functional programming paradigm');
    }
    if (text.includes('object-oriented') || text.includes('oop')) {
      patterns.push('Object-oriented programming paradigm');
    }
    
    return patterns;
  }

  private detectCodeSmells(thought: string): string[] {
    const smells: string[] = [];
    const text = thought.toLowerCase();
    
    // Common code smells
    if (text.includes('long method') || text.includes('big function')) {
      smells.push('Long method detected');
    }
    if (text.includes('duplicate') || text.includes('copy')) {
      smells.push('Possible code duplication');
    }
    if (text.includes('god class') || text.includes('large class')) {
      smells.push('God class anti-pattern');
    }
    if (text.includes('magic number') || text.includes('hardcode')) {
      smells.push('Magic numbers detected');
    }
    if (text.includes('deep nesting') || text.includes('nested if')) {
      smells.push('Deep nesting complexity');
    }
    if (text.includes('tight coupling') || text.includes('dependency')) {
      smells.push('Tight coupling concern');
    }
    
    return smells;
  }

  private generateCodingSuggestions(thought: string, language: string): string[] {
    const suggestions: string[] = [];
    const text = thought.toLowerCase();
    
    // Language-specific suggestions
    if (language === 'javascript' || language === 'typescript') {
      if (text.includes('callback') && !text.includes('promise') && !text.includes('async')) {
        suggestions.push('Consider using Promises or async/await instead of callbacks');
      }
      if (text.includes('var ') && !text.includes('let') && !text.includes('const')) {
        suggestions.push('Use let or const instead of var for better scoping');
      }
    }
    
    if (language === 'python') {
      if (text.includes('loop') && !text.includes('comprehension')) {
        suggestions.push('Consider using list comprehensions for better Pythonic code');
      }
      if (text.includes('exception') && !text.includes('specific')) {
        suggestions.push('Use specific exception types instead of bare except clauses');
      }
    }
    
    // General coding suggestions
    if (text.includes('performance') || text.includes('slow')) {
      suggestions.push('Consider profiling to identify performance bottlenecks');
    }
    if (text.includes('test') && !text.includes('unit test')) {
      suggestions.push('Implement unit tests for better code reliability');
    }
    if (text.includes('error') && !text.includes('handling')) {
      suggestions.push('Add proper error handling and logging');
    }
    if (text.includes('security') || text.includes('vulnerable')) {
      suggestions.push('Conduct security review and implement input validation');
    }
    
    return suggestions;
  }

  private identifyArchitecturalConcepts(thought: string): string[] {
    const concepts: string[] = [];
    const text = thought.toLowerCase();
    
    // Architectural concepts
    const architecturalTerms = [
      'scalability', 'modularity', 'separation of concerns', 'single responsibility',
      'dependency injection', 'inversion of control', 'solid principles',
      'clean architecture', 'hexagonal architecture', 'onion architecture',
      'domain-driven design', 'cqrs', 'event sourcing', 'saga pattern'
    ];
    
    architecturalTerms.forEach(term => {
      if (text.includes(term)) {
        concepts.push(term.split(' ').map(word => 
          word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' '));
      }
    });
    
    return concepts;
  }

  private generateSoftwareEngineeringInsights(thought: string): SoftwareEngineeringInsight {
    const text = thought.toLowerCase();
    
    // Design patterns
    const designPatterns: string[] = [];
    const commonPatterns = [
      'factory', 'singleton', 'observer', 'strategy', 'decorator', 'adapter',
      'facade', 'proxy', 'command', 'state', 'visitor', 'builder', 'prototype'
    ];
    
    commonPatterns.forEach(pattern => {
      if (text.includes(pattern)) {
        designPatterns.push(`${pattern.charAt(0).toUpperCase() + pattern.slice(1)} Pattern`);
      }
    });
    
    // SOLID principles
    const principles: string[] = [];
    if (text.includes('single responsibility') || text.includes('srp')) {
      principles.push('Single Responsibility Principle');
    }
    if (text.includes('open closed') || text.includes('ocp')) {
      principles.push('Open/Closed Principle');
    }
    if (text.includes('liskov substitution') || text.includes('lsp')) {
      principles.push('Liskov Substitution Principle');
    }
    if (text.includes('interface segregation') || text.includes('isp')) {
      principles.push('Interface Segregation Principle');
    }
    if (text.includes('dependency inversion') || text.includes('dip')) {
      principles.push('Dependency Inversion Principle');
    }
    
    // Best practices
    const bestPractices: string[] = [];
    if (text.includes('code review') || text.includes('peer review')) {
      bestPractices.push('Code review implementation');
    }
    if (text.includes('unit test') || text.includes('tdd')) {
      bestPractices.push('Test-driven development');
    }
    if (text.includes('documentation') || text.includes('comment')) {
      bestPractices.push('Code documentation');
    }
    if (text.includes('version control') || text.includes('git')) {
      bestPractices.push('Version control usage');
    }
    
    // Anti-patterns
    const antiPatterns: string[] = [];
    if (text.includes('god class') || text.includes('god object')) {
      antiPatterns.push('God Class anti-pattern');
    }
    if (text.includes('spaghetti code') || text.includes('tightly coupled')) {
      antiPatterns.push('Spaghetti Code anti-pattern');
    }
    if (text.includes('copy paste') || text.includes('duplicate')) {
      antiPatterns.push('Copy-Paste Programming anti-pattern');
    }
    
    // Refactoring opportunities
    const refactoringOpportunities: string[] = [];
    if (text.includes('extract method') || text.includes('long method')) {
      refactoringOpportunities.push('Extract Method refactoring');
    }
    if (text.includes('rename') || text.includes('unclear name')) {
      refactoringOpportunities.push('Rename Variable/Method refactoring');
    }
    if (text.includes('duplicate') || text.includes('similar code')) {
      refactoringOpportunities.push('Extract Common Functionality refactoring');
    }
    
    // Testing strategies
    const testingStrategies: string[] = [];
    if (text.includes('unit test') || text.includes('unit testing')) {
      testingStrategies.push('Unit Testing');
    }
    if (text.includes('integration test') || text.includes('integration testing')) {
      testingStrategies.push('Integration Testing');
    }
    if (text.includes('e2e') || text.includes('end-to-end')) {
      testingStrategies.push('End-to-End Testing');
    }
    if (text.includes('mock') || text.includes('stub')) {
      testingStrategies.push('Test Doubles (Mocks/Stubs)');
    }
    
    return {
      designPatterns,
      principles,
      bestPractices,
      antiPatterns,
      refactoringOpportunities,
      testingStrategies
    };
  }

  public processThought(input: unknown): { content: Array<{ type: string; text: string }>; isError?: boolean } {
    try {
      const validatedInput = this.validateThoughtData(input);

      if (validatedInput.thoughtNumber > validatedInput.totalThoughts) {
        validatedInput.totalThoughts = validatedInput.thoughtNumber;
      }

      this.thoughtHistory.push(validatedInput);

      if (validatedInput.branchFromThought && validatedInput.branchId) {
        if (!this.branches[validatedInput.branchId]) {
          this.branches[validatedInput.branchId] = [];
        }
        this.branches[validatedInput.branchId].push(validatedInput);
      }

      if (!this.disableThoughtLogging) {
        const formattedThought = this.formatThought(validatedInput);
        console.error(formattedThought);
      }

      // Update context data
      this.contextData = this.analyzeContext(validatedInput.thought);

      // Generate abstractions
      const abstractions = this.generateAbstractions(validatedInput.thought, validatedInput.thoughtNumber);
      this.thoughtAbstractions[validatedInput.thoughtNumber] = {
        ...validatedInput,
        abstractionLevel: 0, // Default to concrete level
        abstractions,
        dependencies: [],
        implications: []
      };

      // Assess thought quality
      const quality = this.assessThoughtQuality(validatedInput.thought, validatedInput.thoughtNumber);
      this.thoughtQualities[validatedInput.thoughtNumber] = quality;

      // Generate thought suggestions
      const suggestions = this.generateThoughtSuggestions();

      // Update knowledge graph
      this.updateKnowledgeGraph(validatedInput.thought, validatedInput.thoughtNumber);

      // Perform code analysis if relevant
      let codeAnalysis: CodeAnalysis | null = null;
      let softwareInsights: SoftwareEngineeringInsight | null = null;
      
      const isProgrammingRelated = ['frontend', 'backend', 'mobile', 'devops', 'data-science', 'systems', 'security', 'technical'].includes(this.contextData.domain);
      
      if (isProgrammingRelated) {
        codeAnalysis = this.analyzeCode(validatedInput.thought);
        softwareInsights = this.generateSoftwareEngineeringInsights(validatedInput.thought);
        this.codeAnalysisCache[validatedInput.thoughtNumber] = codeAnalysis;
        this.softwareInsightsCache[validatedInput.thoughtNumber] = softwareInsights;
      }

      // Get knowledge graph insights
      const insights = this.knowledgeGraph.getInsights();

      // Enhanced response with analysis including coding features
      const response: any = {
        thoughtNumber: validatedInput.thoughtNumber,
        totalThoughts: validatedInput.totalThoughts,
        nextThoughtNeeded: validatedInput.nextThoughtNeeded,
        branches: Object.keys(this.branches),
        thoughtHistoryLength: this.thoughtHistory.length,
        context: {
          domain: this.contextData.domain,
          complexity: this.contextData.complexity,
          confidence: this.contextData.confidence,
          keywords: this.contextData.keywords.slice(0, 5),
          isProgrammingRelated
        },
        abstractions: abstractions,
        quality: {
          overallScore: this.thoughtQualities[validatedInput.thoughtNumber]?.overallScore || 0,
          coherence: this.thoughtQualities[validatedInput.thoughtNumber]?.coherence || 0,
          relevance: this.thoughtQualities[validatedInput.thoughtNumber]?.relevance || 0,
          depth: this.thoughtQualities[validatedInput.thoughtNumber]?.depth || 0,
          clarity: this.thoughtQualities[validatedInput.thoughtNumber]?.clarity || 0,
          novelty: this.thoughtQualities[validatedInput.thoughtNumber]?.novelty || 0
        },
        suggestions: suggestions.slice(0, 3), // Top 3 suggestions
        insights: insights,
        knowledgeGraphSummary: {
          totalConcepts: this.knowledgeGraph.exportGraph().nodes.length,
          totalRelationships: this.knowledgeGraph.exportGraph().edges.length
        }
      };
      // Add coding analysis if available
      if (codeAnalysis && softwareInsights) {
        response.codeAnalysis = {
          language: codeAnalysis.language,
          complexity: codeAnalysis.complexity,
          patterns: codeAnalysis.patterns,
          codeSmells: codeAnalysis.codeSmells,
          suggestions: codeAnalysis.suggestions,
          architecturalConcepts: codeAnalysis.architecturalConcepts
        };
        
        response.softwareEngineering = {
          designPatterns: softwareInsights.designPatterns,
          principles: softwareInsights.principles,
          bestPractices: softwareInsights.bestPractices,
          antiPatterns: softwareInsights.antiPatterns,
          refactoringOpportunities: softwareInsights.refactoringOpportunities,
          testingStrategies: softwareInsights.testingStrategies
        };
      }

      return {
        content: [{
          type: "text",
          text: JSON.stringify(response, null, 2)
        }]
      };
    } catch (error: any) {
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            error: error instanceof Error ? error.message : String(error),
            status: 'failed'
          }, null, 2)
        }],
        isError: true
      };
    }
  }

  // New problem-solving methods for cognitive thinking
  
  private detectProblemType(problemStatement: string): string {
    const text = problemStatement.toLowerCase();
    
    if (text.includes('ide') || text.includes('editor') || text.includes('vscode') || text.includes('claude desktop') || text.includes('cline') || text.includes('mcp') || text.includes('model context protocol')) {
      return 'ide-enhancement';
    }
    if (text.includes('microservices') || text.includes('architecture') || text.includes('scalable') || text.includes('system design')) {
      return 'system-architecture';
    }
    if (text.includes('algorithm') || text.includes('data structure') || text.includes('complexity')) {
      return 'algorithmic';
    }
    if (text.includes('business') || text.includes('strategy') || text.includes('market') || text.includes('roi')) {
      return 'business-strategy';
    }
    if (text.includes('optimize') || text.includes('performance') || text.includes('efficiency')) {
      return 'optimization';
    }
    if (text.includes('design') || text.includes('ui') || text.includes('ux') || text.includes('interface')) {
      return 'design';
    }
    if (text.includes('security') || text.includes('authentication') || text.includes('authorization')) {
      return 'security';
    }
    if (text.includes('data') || text.includes('database') || text.includes('storage')) {
      return 'data-management';
    }
    if (text.includes('http') || text.includes('www.') || text.includes('.com') || text.includes('browser')) {
      return 'web-interaction';
    }
    
    return 'general-problem';
  }

  private createSolutionStrategy(problemType: string, focusAreas: string[]): Array<{type: string, focus: string}> {
    const baseStrategy = [
      { type: 'decompose', focus: 'requirements-analysis' },
      { type: 'research', focus: 'domain-knowledge' },
      { type: 'design', focus: 'solution-architecture' },
      { type: 'validate', focus: 'feasibility-assessment' },
      { type: 'synthesize', focus: 'final-integration' }
    ];

    // Customize strategy based on problem type
    switch (problemType) {
      case 'ide-enhancement':
        return [
          { type: 'decompose', focus: 'ide-requirements' },
          { type: 'research', focus: 'mcp-integration-patterns' },
          { type: 'design', focus: 'context-architecture' },
          { type: 'design', focus: 'client-integration' },
          { type: 'design', focus: 'tool-enhancement' },
          { type: 'validate', focus: 'integration-feasibility' },
          { type: 'synthesize', focus: 'ide-enhancement-plan' }
        ];
      
      case 'system-architecture':
        return [
          { type: 'decompose', focus: 'system-requirements' },
          { type: 'research', focus: 'architectural-patterns' },
          { type: 'design', focus: 'component-design' },
          { type: 'design', focus: 'database-design' },
          { type: 'design', focus: 'integration-strategy' },
          { type: 'design', focus: 'deployment-architecture' },
          { type: 'validate', focus: 'scalability-analysis' },
          { type: 'synthesize', focus: 'comprehensive-architecture' }
        ];
      
      case 'algorithmic':
        return [
          { type: 'decompose', focus: 'problem-constraints' },
          { type: 'research', focus: 'algorithmic-approaches' },
          { type: 'design', focus: 'algorithm-design' },
          { type: 'validate', focus: 'complexity-analysis' },
          { type: 'synthesize', focus: 'optimized-solution' }
        ];
      
      case 'business-strategy':
        return [
          { type: 'decompose', focus: 'business-objectives' },
          { type: 'research', focus: 'market-analysis' },
          { type: 'design', focus: 'strategic-plan' },
          { type: 'validate', focus: 'risk-assessment' },
          { type: 'synthesize', focus: 'actionable-strategy' }
        ];

      case 'web-interaction':
        return [
          { type: 'research', focus: 'web-content-analysis' },
          { type: 'design', focus: 'browser-automation-strategy' },
          { type: 'synthesize', focus: 'web-interaction-report' }
        ];
      
      case 'web-interaction':
        return [
          { type: 'research', focus: 'web-content-analysis' },
          { type: 'design', focus: 'browser-automation-strategy' },
          { type: 'synthesize', focus: 'web-interaction-report' }
        ];
      
      default:
        return baseStrategy;
    }
  }

  // Ensure we always await internal tool execution and normalize returns
  public async executeInternalTool(toolName: string, args: any, enableRealTools: boolean): Promise<{ summary: string, content: string, confidence: number }> {
    const startTime = Date.now();
    
    // Generate cache key for internal tools only (not real tools for safety)
    const cacheKey = !enableRealTools ? `${toolName}_${JSON.stringify(args)}` : null;
    const cacheTTL = 300000; // 5 minutes cache for internal tools
    
    // Check cache for internal tools
    if (cacheKey && this.toolCache.has(cacheKey)) {
      const cached = this.toolCache.get(cacheKey)!;
      if (Date.now() - cached.timestamp < cached.ttl) {
        console.log(`Cache hit for ${toolName}`);
        return cached.result;
      } else {
        this.toolCache.delete(cacheKey); // Remove expired cache
      }
    }
    
    try {
      // Phase 1: Guard tool usage
      const guardResult = await guardToolUse(toolName, args);
      if (!guardResult.allowed) {
        return {
          summary: `Tool usage blocked: ${guardResult.reason}`,
          content: `Policy violation: ${guardResult.reason}`,
          confidence: 0.0
        };
      }

      // Phase 1: Check dry-run mode
      if (MCP_DRY_RUN) {
        return {
          summary: `DRY RUN: Would execute ${toolName} with args: ${JSON.stringify(args).substring(0, 100)}...`,
          content: `DRY RUN MODE: Tool '${toolName}' would be executed but was simulated instead`,
          confidence: 0.5
        };
      }

      let result: { summary: string, content: string, confidence: number };

      if (enableRealTools) {
        // Phase 1: Execute with timeout and retries
        result = await withTimeout(
          withRetries(async () => {
            let toolResult: any;
            switch (toolName) {
              case 'execute_command':
                toolResult = await execute_command(args.command, args.requires_approval);
                break;
              case 'read_file':
                toolResult = await read_file(args.path);
                break;
              case 'write_to_file':
                toolResult = await write_to_file(args.path, args.content);
                break;
              case 'replace_in_file':
                toolResult = await replace_in_file(args.path, args.diff);
                break;
              case 'list_files':
                toolResult = await list_files(args.path, args.recursive);
                break;
              case 'search_files':
                toolResult = await search_files(args.path, args.regex, args.file_pattern);
                break;
              case 'web_fetch':
                toolResult = await web_fetch(args.url);
                break;
              case 'access_mcp_resource':
                throw new Error('Internal MCP resource access is now delegated to the postcog agent.');
              case 'list_code_definition_names':
                toolResult = await list_code_definition_names(args.path);
                break;
              case 'search_libraries':
                toolResult = await call_tool('search_libraries', { query: args.query, clientIp: args.clientIp });
                break;
              case 'fetch_library_documentation':
                toolResult = await call_tool('fetch_library_documentation', { libraryId: args.libraryId, tokens: args.tokens, topic: args.topic, clientIp: args.clientIp });
                break;
              default:
                return {
                  summary: `Unknown real tool: ${toolName}`,
                  content: `Attempted to call unknown real tool: ${toolName}`,
                  confidence: 0.0
                };
            }
            // Normalize toolResult shapes (support { success, data, text } and legacy MCP content wrappers)
            let normalizedSummary = `Executed real tool: ${toolName}.`;
            let normalizedContent: string = '';
            let normalizedConfidence = 0.9;

            if (toolResult && typeof toolResult === 'object') {
              if ('success' in toolResult) {
                if (toolResult.success === true) {
                  normalizedContent = JSON.stringify(toolResult.data ?? toolResult.documentation ?? toolResult.result ?? toolResult);
                } else {
                  normalizedContent = JSON.stringify({ error: toolResult.error || 'Tool reported failure', payload: toolResult });
                  normalizedConfidence = 0.0;
                }
              } else if (Array.isArray((toolResult as any).content)) {
                // legacy MCP-style
                try {
                  const t = (toolResult as any).content[0];
                  normalizedContent = t && t.text ? t.text : JSON.stringify(toolResult);
                } catch {
                  normalizedContent = JSON.stringify(toolResult);
                }
              } else {
                normalizedContent = JSON.stringify(toolResult);
              }
              normalizedSummary += ` Result: ${normalizedContent.substring(0, 100)}...`;
            } else {
              normalizedContent = String(toolResult);
              normalizedSummary += ` Result: ${normalizedContent.substring(0, 100)}...`;
            }

            return {
              summary: normalizedSummary,
              content: normalizedContent,
              confidence: normalizedConfidence
            };
          }, MCP_TOOL_RETRIES),
          MCP_TOOL_TIMEOUT_MS
        );
      } else {
        // Executing internal (simulated) tools with minimal domain adequacy
        switch (toolName) {
          // Using the DynamicReasoningEngine directly for cognitive steps
          case 'decompose_problem': {
            const problemStatement = args.problem_statement;
            const context = args.context;
            const decomposition = await this.dynamicReasoningEngine.decomposeProblem(problemStatement, context);
            result = {
              summary: `Decomposed problem into ${decomposition.subProblems.length} sub-problems.`,
              content: JSON.stringify(decomposition),
              confidence: 0.9
            };
            break;
          }
          case 'perform_research': {
            const decomposition = args.decomposition;
            const focusAreas = args.focus_areas;
            const researchResult = await this.dynamicReasoningEngine.performResearch(decomposition, focusAreas);
            result = {
              summary: `Found ${researchResult.internalKnowledge.length} relevant documents.`,
              content: JSON.stringify(researchResult),
              confidence: researchResult.confidence
            };
            break;
          }
          case 'generate_solution': {
            const decomposition = args.decomposition;
            const researchResult = args.research_result;
            const constraints = args.constraints;
            const solution = await this.dynamicReasoningEngine.generateSolution(decomposition, researchResult, constraints);
            result = {
              summary: `Generated a solution with ${solution.implementation.steps.length} steps.`,
              content: JSON.stringify(solution),
              confidence: solution.successProbability
            };
            break;
          }
          case 'validate_solution': {
            const solution = args.solution;
            const decomposition = args.decomposition;
            const researchResult = args.research_result;
            const validation = await this.dynamicReasoningEngine.validateSolution(solution, decomposition, researchResult);
            result = {
              summary: `Validation completed with confidence: ${validation.confidenceLevel}.`,
              content: JSON.stringify(validation),
              confidence: validation.confidenceLevel
            };
            break;
          }
          case 'synthesize_insights': {
            const decomposition = args.decomposition;
            const researchResult = args.research_result;
            const solution = args.solution;
            const validation = args.validation;
            const problemStatement = args.problem_statement; // Get problemStatement from args
            const synthesis = await this.dynamicReasoningEngine.synthesizeInsights(problemStatement, decomposition, researchResult, solution, validation); // Pass problemStatement
            result = {
              summary: synthesis.summary,
              content: JSON.stringify(synthesis),
              confidence: synthesis.confidence
            };
            break;
          }
          default: {
            // Fallback to analysis
            result = {
              summary: `Simulated tool call for ${toolName}`,
              content: `Simulated content for ${toolName}`,
              confidence: 0.5
            };
          }
        }
      }

      // Phase 1: Record execution timing with enhanced monitoring
      const executionTime = Date.now() - startTime;
      const timingKey = `${toolName}_${Date.now()}`;
      this.executionTimings[timingKey] = executionTime;
      
      // Enhanced performance logging
      if (executionTime > 5000) { // Log slow operations (>5s)
        console.warn(chalk.yellow(`⚠️  Slow tool execution: ${toolName} took ${executionTime}ms`));
      } else if (executionTime > 1000) { // Log moderate operations (>1s)
        console.log(chalk.blue(`🔧 Tool execution: ${toolName} took ${executionTime}ms`));
      }
      
      // Track average execution times
      const toolExecutions = Object.keys(this.executionTimings).filter(key => key.startsWith(toolName));
      if (toolExecutions.length > 1) {
        const avgTime = toolExecutions.reduce((sum, key) => sum + this.executionTimings[key], 0) / toolExecutions.length;
        if (executionTime > avgTime * 1.5) {
          console.warn(chalk.red(`📊 Performance degradation detected for ${toolName}: ${executionTime}ms vs avg ${avgTime.toFixed(0)}ms`));
        }
      }

      // Cache result for internal tools only
      if (cacheKey && !enableRealTools) {
        this.toolCache.set(cacheKey, {
          result,
          timestamp: Date.now(),
          ttl: cacheTTL
        });
        console.log(`Cached result for ${toolName}`);
      }

      return result;

    } catch (error: any) {
      const executionTime = Date.now() - startTime;
      this.executionTimings[`${toolName}_error_${Date.now()}`] = executionTime;
      
      return {
        summary: `Error executing tool: ${toolName}. Error: ${error instanceof Error ? error.message : String(error)}`,
        content: `Error: ${error instanceof Error ? error.message : String(error)}`,
        confidence: 0.1
      };
    }
  }


  private _internal_problem_decomposition(problem: string, focus: string): { summary: string, content: string, confidence: number } {
    const requirements: string[] = [];
    const constraints: string[] = [];
    const objectives: string[] = [];

    // IDE-specific requirements
    if (focus === 'ide-requirements' || problem.toLowerCase().includes('ide') || problem.toLowerCase().includes('cognitive architect')) {
      const ideKeywords = {
        'context': 'Deep contextual integration with IDE workspace',
        'mcp': 'Model Context Protocol server integration',
        'cognitive': 'Cognitive reasoning and autonomous orchestration',
        'session': 'Session state management and persistence',
        'tool': 'Tool orchestration and execution capabilities',
        'client': 'Multi-client compatibility (VS Code, Claude Desktop, Cline)',
        'workspace': 'Workspace intelligence and code analysis',
        'enhance': 'Enhanced IDE functionality and user experience'
      };

      Object.entries(ideKeywords).forEach(([keyword, requirement]) => {
        if (problem.toLowerCase().includes(keyword)) {
          requirements.push(requirement);
        }
      });

      // IDE-specific constraints
      const ideConstraints = [
        'MCP SDK version 1.x compatibility',
        'Client-agnostic tool interface design',
        'Performance: <300ms tool execution latency',
        'Safety: Policy guards and restricted operations'
      ];

      // IDE-specific objectives
      const ideObjectives = [
        'Seamless integration across multiple IDE clients',
        'Rich contextual awareness of project state',
        'Autonomous cognitive reasoning capabilities',
        'Real-time session state synchronization',
        'Progressive enhancement roadmap execution'
      ];

      constraints.push(...ideConstraints);
      objectives.push(...ideObjectives);
    }

    // Extract scale requirements
    if (problem.includes('users') || problem.includes('concurrent')) {
      const userMatch = problem.match(/(\d+[^\s]*)\s+(?:concurrent\s+)?users/i);
      if (userMatch) requirements.push(`Scale: ${userMatch[1]} concurrent users`);
    }

    // Extract performance requirements
    if (problem.includes('latency') || problem.includes('ms') || problem.includes('response time')) {
      const latencyMatch = problem.match(/(\d+)\s*ms/);
      if (latencyMatch) requirements.push(`Response time: sub-${latencyMatch[1]}ms latency`);
    }

    // Extract functional requirements
    const functionalKeywords = {
      'authentication': 'User authentication and authorization',
      'authorization': 'Role-based access control',
      'real-time': 'Real-time collaborative editing',
      'offline': 'Offline capability with sync',
      'collaboration': 'Multi-user document collaboration',
      'consistency': 'Data consistency across distributed nodes',
      'conflict resolution': 'Operational transformation for conflicts'
    };

    Object.entries(functionalKeywords).forEach(([keyword, requirement]) => {
      if (problem.toLowerCase().includes(keyword)) {
        requirements.push(requirement);
      }
    });

    // Extract technology requirements
    if (problem.includes('microservices')) {
      requirements.push('Microservices architecture pattern');
    }
    if (problem.includes('collaborative document editing')) {
      requirements.push('Collaborative document editing platform');
    }

    // Define realistic constraints (if none added above)
    if (constraints.length === 0) {
      const commonConstraints = [
        'Budget: $500K-1M development cost',
        'Timeline: 6-12 months to MVP',
        'Team: 8-12 engineers maximum',
        'Technology: Cloud-native, container-based'
      ];
      constraints.push(...commonConstraints);
    }

    // Define clear objectives (if none added above)
    if (objectives.length === 0) {
      const systemObjectives = [
        'High Availability: 99.9% uptime',
        'Scalability: Horizontal scaling capability',
        'Performance: Sub-100ms response times',
        'Security: Enterprise-grade security',
        'Reliability: Fault-tolerant design'
      ];
      objectives.push(...systemObjectives);
    }

    const finalRequirements = requirements.length > 0 ? requirements : ['Basic system enhancement'];

    return {
      summary: `Decomposed problem into ${finalRequirements.length} requirements, ${constraints.length} constraints, ${objectives.length} objectives`,
      content: `REQUIREMENTS: ${finalRequirements.join(' | ')}. CONSTRAINTS: ${constraints.join(' | ')}. OBJECTIVES: ${objectives.join(' | ')}.`,
      confidence: 0.8
    };
  }

  private _internal_domain_research(domain: string, context: string): { summary: string, content: string, confidence: number } {
    const domainKnowledge: { [key: string]: string[] } = {
      'ide-requirements': [
        'Deep context integration with file system and project structure',
        'Real-time session state exposure via MCP resources',
        'Cross-client compatibility (VS Code, Claude Desktop, Cline, RooCode)',
        'Workspace intelligence with code symbol analysis'
      ],
      'mcp-integration-patterns': [
        'Model Context Protocol (MCP) server architecture',
        'Tool-based API surface for client integration',
        'Resource endpoints for contextual data access',
        'Session management and state persistence',
        'Policy guards and safety mechanisms'
      ],
      'context-architecture': [
        'Context resources via sessions:// and repo:// URIs',
        'Workspace analysis tools (list, search, read_files)',
        'Code intelligence (get_symbols, get_references)',
        'Session snapshots and knowledge transfer',
        'Real-time cognitive state streaming'
      ],
      'client-integration': [
        'VS Code extensions with command palette integration',
        'Claude Desktop MCP server configuration',
        'Cline/RooCode tool orchestration',
        'Native MCP resource handlers when SDK supports',
        'Cross-session knowledge injection'
      ],
      'tool-enhancement': [
        'Phase-2 tools: workspace.list, workspace.search, repo.read_files',
        'Code analysis: code.get_symbols, code.get_references',
        'Future tools: summarize_failure, summarize_tests, get_related_entities',
        'Guarded refactor operations with diff previews',
        'Intelligent context summarization'
      ],
      'system-requirements': [
        'Load balancing strategies (round-robin, least connections, consistent hashing)',
        'Database patterns (CQRS, Event Sourcing, Database per Service)',
        'Caching strategies (Redis, Memcached, CDN)',
        'Message queues (Kafka, RabbitMQ, AWS SQS)'
      ],
      'architectural-patterns': [
        'Microservices architecture with API Gateway',
        'Event-driven architecture for real-time updates',
        'CQRS for read/write separation',
        'Saga pattern for distributed transactions'
      ],
      'component-design': [
        'User Service (authentication, authorization)',
        'Document Service (CRUD operations, versioning)',
        'Collaboration Service (operational transformation)',
        'Notification Service (real-time updates)'
      ],
      'integration-strategy': [
        'API Gateway for service orchestration',
        'Event bus for service communication',
        'Circuit breaker pattern for resilience',
        'Distributed tracing for observability'
      ],
      'scalability-analysis': [
        'Horizontal scaling with container orchestration',
        'Database sharding and read replicas',
        'CDN for global content delivery',
        'Auto-scaling based on metrics'
      ]
    };

    const knowledge = domainKnowledge[domain] || [
      'Industry best practices and standards',
      'Common patterns and anti-patterns',
      'Performance optimization techniques',
      'Security considerations'
    ];

    return {
      summary: `Researched ${knowledge.length} relevant approaches for ${domain}`,
      content: `DOMAIN KNOWLEDGE: ${knowledge.join('; ')}`,
      confidence: 0.9
    };
  }

  private _internal_solution_design(requirements: string[], focus: string): { summary: string, content: string, confidence: number } {
    const requirementText = requirements.join(' ');
    let design = '';

    switch (focus) {
      case 'context-architecture':
        design = `
IDE CONTEXT ARCHITECTURE:
 
1. CONTEXT RESOURCE SYSTEM:
   - sessions://current - Real-time session snapshots
   - repo://<path> - Curated repository file access
   - Native resources/list and resources/read operations
   - Dynamic resource discovery based on project structure
 
2. WORKSPACE INTELLIGENCE:
   - workspace.list - File and directory enumeration
   - workspace.search - Semantic code search across files
   - repo.read_files - Batch file reading with filtering
   - code.get_symbols - Extract classes, functions, methods
   - code.get_references - Find usage patterns and dependencies
 
3. SESSION STATE MANAGEMENT:
   - Persistent thought history and reasoning chains
   - Cross-session knowledge transfer and injection
   - Cognitive state snapshots with export/import
   - Real-time visualization of mental models
 
4. SAFETY & POLICY LAYER:
   - MCP_DENY_TOOLS for operation restrictions
   - MCP_ALLOW_PATHS for file access control
   - MCP_DRY_RUN for safe preview mode
   - Tool timeout and retry mechanisms`;
        break;

      case 'client-integration':
        design = `
MULTI-CLIENT INTEGRATION STRATEGY:
 
1. VS CODE INTEGRATION:
   - Extension commands to call resources/list and resources/read
   - Sidebar panel for session state visualization
   - Command palette integration for quick access
   - Real-time cognitive state updates
 
2. CLAUDE DESKTOP/CLINE/ROOCODE:
   - Native MCP server configuration in settings
   - Direct tool invocation for workspace analysis
   - Context injection into conversation history
   - Seamless cognitive reasoning integration
 
3. UNIVERSAL API SURFACE:
   - Consistent tool signatures across all clients
   - JSON-based request/response format
   - Error handling with graceful degradation
   - Version compatibility management
 
4. CONTEXT SHARING:
   - Cross-client session synchronization
   - Shared knowledge graph construction
   - Collaborative cognitive reasoning
   - Real-time state broadcasting`;
        break;

      case 'tool-enhancement':
        design = `
PROGRESSIVE TOOL ENHANCEMENT ROADMAP:
 
1. PHASE 2.1 - DIAGNOSTIC TOOLS:
   - summarize_failure: Extract key failure patterns
   - summarize_tests: Analyze test coverage and results
   - get_related_entities: Find connected code elements
   - context.summarize: Smart selection summaries
 
2. PHASE 2.2 - REFACTORING TOOLS:
   - refactor.propose: Suggest code improvements with diffs
   - refactor.apply: Execute approved refactoring operations
   - diff_preview: Safe preview before applying changes
   - rollback.create: Create restoration points
 
3. PHASE 2.3 - NATIVE MCP RESOURCES:
   - resources/list handler for advertised resources
   - resources/read handler for direct access
   - Native resource streaming for large files
   - Resource change notifications
 
4. PHASE 3 - ADVANCED INTELLIGENCE:
   - Predictive code completion based on patterns
   - Automated technical debt detection
   - Cross-repository knowledge synthesis
   - AI-powered code review suggestions`;
        break;

      case 'integration-feasibility':
        design = `
INTEGRATION FEASIBILITY ANALYSIS:
 
1. TECHNICAL CONSTRAINTS:
   - MCP SDK 1.x client compatibility
   - Client-specific implementation differences
   - Network latency for real-time operations
   - Memory usage for large codebases
 
2. PERFORMANCE BENCHMARKS:
   - Tool execution: <300ms P50 latency
   - File reading: <100ms for files under 1MB
   - Context generation: <500ms for workspace scan
   - Session export/import: <1s for typical sessions
 
3. COMPATIBILITY MATRIX:
   - VS Code: Full feature support planned
   - Claude Desktop: Core tools working
   - Cline: Advanced tool orchestration ready
   - RooCode: Basic integration confirmed
 
4. RISK MITIGATION:
   - Fallback to simulated tools if real tools fail
   - Graceful degradation for unsupported features
   - Client detection and adaptive behavior
   - Version compatibility checks`;
        break;

      case 'component-design':
        design = `
CORE MICROSERVICES ARCHITECTURE:
 
1. USER SERVICE:
   - JWT-based authentication with refresh tokens
   - Role-based access control (Owner, Editor, Viewer)
   - User profile management and preferences
   - Technology: Node.js + Express + PostgreSQL
 
2. DOCUMENT SERVICE:
   - Document CRUD operations with versioning
   - Git-like diff algorithm for change tracking
   - Document metadata and permissions
   - Technology: Node.js + FastAPI + PostgreSQL + MongoDB
 
3. COLLABORATION SERVICE:
   - Operational Transformation engine (ShareJS/OT.js)
   - Real-time conflict resolution with vector clocks
   - Collaborative cursor tracking
   - Technology: Node.js + Socket.io + Redis
 
4. NOTIFICATION SERVICE:
   - WebSocket connection management (1M concurrent)
   - Push notifications for offline users
   - Real-time presence indicators
   - Technology: Node.js + Socket.io + Redis Cluster`;
        break;

      case 'integration-strategy':
        design = `
SERVICE INTEGRATION ARCHITECTURE:
 
1. API GATEWAY:
   - Kong or AWS API Gateway for request routing
   - Rate limiting: 1000 req/sec per user, burst to 2000
   - Authentication middleware and request validation
   - Load balancing with health checks
 
2. EVENT-DRIVEN COMMUNICATION:
   - Apache Kafka for service-to-service messaging
   - Event sourcing for document change events
   - Dead letter queues for failed message processing
   - Schema registry for event versioning
 
3. SYNCHRONOUS COMMUNICATION:
   - REST APIs for user-facing operations
   - gRPC for internal service communication
   - Circuit breaker pattern (Netflix Hystrix)
   - Request/response tracing with Jaeger
 
4. DATA CONSISTENCY:
   - Saga pattern for distributed transactions
   - Eventually consistent read models
   - CQRS with separate read/write databases
   - Optimistic locking for conflict prevention`;
        break;

      case 'database-design':
        design = `
POLYGLOT DATABASE ARCHITECTURE:
 
1. PRIMARY DATABASE (PostgreSQL):
   - User profiles, permissions, document metadata
   - ACID compliance for critical data
   - Read replicas for query scaling (3 replicas)
   - Connection pooling with PgBouncer
 
2. DOCUMENT STORAGE (MongoDB):
   - Document content with efficient diff storage
   - GridFS for large file attachments
   - Sharding by document_id for horizontal scaling
   - Replica sets for high availability
 
3. REAL-TIME STATE (Redis Cluster):
   - Active collaboration sessions and locks
   - User presence and cursor positions
   - WebSocket connection mapping
   - TTL-based session cleanup
 
4. SEARCH INDEX (Elasticsearch):
   - Full-text search across documents
   - Auto-complete and suggestion features
   - Analytics and reporting data
   - Multi-node cluster with load balancing`;
        break;

      case 'deployment-architecture':
        design = `
KUBERNETES DEPLOYMENT STRATEGY:
 
1. CLUSTER SETUP:
   - Multi-region deployment (US-East, US-West, EU)
   - 3 master nodes + auto-scaling worker nodes
   - Network policies for service isolation
   - Ingress controller (NGINX) with SSL termination
 
2. SERVICE DEPLOYMENT:
   - Deployment manifests with rolling updates
   - ConfigMaps for environment configuration
   - Secrets management for API keys/passwords
   - Resource limits: CPU (100m-1000m), Memory (128Mi-1Gi)
 
3. SCALING STRATEGY:
   - Horizontal Pod Autoscaler (HPA) based on CPU/memory
   - Vertical Pod Autoscaler (VPA) for optimal resource allocation
   - Cluster Autoscaler for node management
   - Custom metrics scaling (WebSocket connections)
 
4. MONITORING & OBSERVABILITY:
   - Prometheus for metrics collection
   - Grafana for visualization and alerting
   - Jaeger for distributed tracing
   - ELK stack for centralized logging`;
        break;

      default:
        design = `
COMPREHENSIVE IDE ENHANCEMENT ARCHITECTURE:
 
1. MCP SERVER FOUNDATION:
   - TypeScript-based MCP server with cognitive capabilities
   - Tool-based API surface for client integration
   - Resource endpoints for contextual data access
   - Session management and state persistence
 
2. CONTEXT INTELLIGENCE:
   - Real-time session snapshots via sessions://current
   - Repository file access via repo://<path> URIs
   - Workspace analysis tools (list, search, read_files)
   - Code intelligence (get_symbols, get_references)
 
3. CLIENT INTEGRATIONS:
   - VS Code: Extension with command palette and sidebar
   - Claude Desktop: Native MCP server configuration
   - Cline/RooCode: Advanced tool orchestration
   - Cross-client compatibility and state sharing
 
4. PROGRESSIVE ENHANCEMENT:
   - Phase 2.1: Diagnostic tools (summarize_failure, summarize_tests)
   - Phase 2.2: Refactoring tools with diff previews
   - Phase 2.3: Native MCP resources when SDK supports
   - Phase 3: Advanced AI-powered code intelligence
 
5. SAFETY & PERFORMANCE:
   - Policy guards (deny lists, path restrictions)
   - Timeout and retry mechanisms
   - Dry-run mode for safe previews
   - Performance monitoring and optimization`;
    }

    return {
      summary: `Generated detailed solution design for ${focus}`,
      content: design,
      confidence: 0.85
    };
  }

  private _internal_solution_validation(solution: string[], originalProblem: string): { summary: string, content: string, confidence: number } {
    const solutionText = solution.join(' ');
    const validationResults: string[] = [];

    // Check if solution addresses scale requirements
    if (originalProblem.includes('million') && solutionText.includes('scaling')) {
      validationResults.push('✅ SCALE: Solution addresses million-user requirement with horizontal scaling');
    } else if (originalProblem.includes('million')) {
      validationResults.push('⚠️ SCALE: Solution may need additional scaling considerations');
    }

    // Check latency requirements
    if (originalProblem.includes('latency') && solutionText.includes('Redis')) {
      validationResults.push('✅ LATENCY: Caching strategy should meet sub-100ms requirements');
    } else if (originalProblem.includes('latency')) {
      validationResults.push('⚠️ LATENCY: Additional optimization may be needed for latency requirements');
    }

    // Check real-time collaboration
    if (originalProblem.includes('real-time') && solutionText.includes('WebSocket')) {
      validationResults.push('✅ REAL-TIME: WebSocket implementation supports real-time collaboration');
    }

    // Check data consistency
    if (originalProblem.includes('consistency') && solutionText.includes('Event sourcing')) {
      validationResults.push('✅ CONSISTENCY: Event sourcing provides strong consistency guarantees');
    }

    const risks = [
      'Database bottlenecks under extreme load',
      'Network partitions affecting real-time sync',
      'Memory consumption with large documents',
      'Complex operational transformation conflicts'
    ];

    return {
      summary: `Validated solution against ${validationResults.length} requirements, identified ${risks.length} potential risks`,
      content: `VALIDATION: ${validationResults.join('; ')}. RISKS: ${risks.join('; ')}`,
      confidence: 0.75
    };
  }

  private _internal_solution_synthesis(components: string[], problemType: string): { summary: string, content: string, confidence: number } {
    const synthesis = `
COMPREHENSIVE SOLUTION SYNTHESIS:
 
${components.join('\n\n')}
 
IMPLEMENTATION ROADMAP:
1. Phase 1: Core infrastructure setup (API Gateway, basic services)
2. Phase 2: Real-time collaboration engine implementation
3. Phase 3: Scaling and optimization
4. Phase 4: Advanced features and monitoring
 
TECHNOLOGY STACK RECOMMENDATION:
- Backend: Node.js/TypeScript with Express or Fastify
- Database: PostgreSQL with Redis for caching
- Message Queue: Apache Kafka for event streaming
- Container: Docker with Kubernetes orchestration
- Monitoring: Prometheus + Grafana + Jaeger for tracing
 
ESTIMATED EFFORT: 6-9 months with a team of 8-10 engineers
ESTIMATED COST: $500K-$800K for initial development`;
 
    return {
      summary: `Synthesized comprehensive solution with ${components.length} integrated components`,
      content: synthesis,
      confidence: 0.9
    };
  }

  private generateFinalSolution(components: string[], problemType: string, originalProblem: string): string {
    // If components are empty, generate a pragmatic baseline plan instead of failing
    if (components.length === 0) {
      if (problemType === 'ide-enhancement') {
        return `
## BASELINE PLAN FOR: ${originalProblem || 'IDE Enhancements for Cognitive Architect'}
 
1) **Current State Assessment**
- Inventory existing tools: cognitive_architect, cognitive_thinking, export_session, import_session
- Verify resources/list and resources/read for sessions:// and repo:// URI access
- Test Phase-2 workspace intelligence tools (list, search, read_files, symbols, references)
 
2) **Deep IDE Context Integration**
- Sessions://current: Real-time cognitive session snapshots
- Repo://path: Curated repository file access (README.md, package.json, docs)
- Workspace analysis: File enumeration, semantic search, batch reading
- Code intelligence: Symbol extraction, reference tracking
 
3) **Multi-Client Integration Strategy**
- VS Code: Extension with command palette + sidebar panel integration
- Claude Desktop: Native MCP server configuration
- Cline/RooCode: Advanced tool orchestration capabilities
- Cross-client compatibility and state synchronization
 
4) **Progressive Enhancement Roadmap**
- Phase 2.1: Diagnostic tools (summarize_failure, summarize_tests, get_related_entities)
- Phase 2.2: Refactoring tools with diff previews (refactor.propose/apply)
- Phase 2.3: Native MCP resources when SDK supports list/read handlers
- Phase 3: Advanced AI-powered code intelligence and predictive features
 
5) **Safety & Performance Framework**
- Policy guards: MCP_DENY_TOOLS, MCP_ALLOW_PATHS, MCP_DRY_RUN
- Timeout/retry mechanisms: MCP_TOOL_TIMEOUT_MS, MCP_TOOL_RETRIES
- Performance targets: <300ms tool execution, <100ms file reads
- Cross-session knowledge transfer and learning
 
**Success Criteria:**
- All tools return valid JSON responses without errors
- End-to-end workflows functional in minimum 2 IDE clients
- Build passes CI/CD with performance benchmarks met
- Real-time context sharing between cognitive sessions`;
      }
 
      const baseline = `
## BASELINE PLAN FOR: ${originalProblem || 'System Enhancement'}
 
1) Capability Assessment
- Inventory current tools and their functionality
- Verify integration points and dependencies
- Measure baseline performance metrics
 
2) Architecture Design
- Define core components and their interactions
- Establish data flow and communication patterns
- Plan scalability and reliability measures
 
3) Implementation Strategy
- Phased rollout with incremental feature delivery
- Testing and validation at each milestone
- Performance monitoring and optimization
 
4) Success Criteria
- Functional requirements met
- Performance targets achieved
- Integration tests passing
- User acceptance criteria satisfied`;
      return baseline;
    }

    // Extract key components for better synthesis
    const requirements = components.find(c => c.includes('REQUIREMENTS:')) || '';
    const architecturalKnowledge = components.find(c => c.includes('DOMAIN KNOWLEDGE:')) || '';
    
    // IDE-specific components
    const contextArchitecture = components.find(c => c.includes('IDE CONTEXT ARCHITECTURE:')) || '';
    const clientIntegration = components.find(c => c.includes('MULTI-CLIENT INTEGRATION:')) || '';
    const toolEnhancement = components.find(c => c.includes('PROGRESSIVE TOOL ENHANCEMENT:')) || '';
    const integrationFeasibility = components.find(c => c.includes('INTEGRATION FEASIBILITY:')) || '';
    
    // General system components
    const coreServices = components.find(c => c.includes('CORE MICROSERVICES')) || '';
    const integration = components.find(c => c.includes('SERVICE INTEGRATION:')) || '';
    const database = components.find(c => c.includes('POLYGLOT DATABASE:')) || '';
    const deployment = components.find(c => c.includes('KUBERNETES DEPLOYMENT:')) || '';
    const validation = components.find(c => c.includes('VALIDATION:')) || '';

    if (problemType === 'ide-enhancement') {
      return `
## COMPREHENSIVE SOLUTION: Enhanced IDE Integration for Cognitive Architect
 
### PROBLEM ANALYSIS
${originalProblem}
 
**Problem Type:** ${problemType}
 
### SYSTEM REQUIREMENTS
${requirements}
 
### ARCHITECTURAL FOUNDATION
${architecturalKnowledge}
 
### SOLUTION ARCHITECTURE
 
${contextArchitecture}
 
${clientIntegration}
 
${toolEnhancement}
 
### FEASIBILITY & VALIDATION
${integrationFeasibility}
 
### TECHNOLOGY STACK SUMMARY
- **MCP Server:** TypeScript + Node.js with cognitive orchestration
- **Context System:** sessions:// and repo:// resource URIs
- **Workspace Intelligence:** File analysis, code symbols, semantic search
- **Client Integration:** VS Code extensions, Claude Desktop, Cline, RooCode
- **Safety Framework:** Policy guards, timeouts, dry-run mode
- **Session Management:** Export/import, cross-session knowledge transfer
 
### IMPLEMENTATION ROADMAP
1. **Phase 1 (Current):** Foundation tools and context resources
2. **Phase 2.1 (Next 4-6 weeks):** Diagnostic and analysis tools
3. **Phase 2.2 (6-8 weeks):** Refactoring tools with safety previews
4. **Phase 2.3 (8-12 weeks):** Native MCP resources when SDK ready
5. **Phase 3 (3-6 months):** Advanced AI-powered code intelligence
 
### ESTIMATED METRICS
- **Development Time:** 3-6 months for full enhancement suite
- **Team Size:** 2-4 engineers (MCP expertise + IDE integration)
- **Performance Targets:** <300ms tool execution, <100ms file reads
- **Client Coverage:** 4 major IDE/editor platforms
 
This solution provides a comprehensive IDE enhancement framework that seamlessly integrates cognitive reasoning capabilities across multiple development environments.`;
    }
 
    return `
## COMPREHENSIVE SOLUTION: Real-Time Collaborative Document Editing Platform
 
### PROBLEM ANALYSIS
${originalProblem}
 
**Problem Type:** ${problemType}
 
### SYSTEM REQUIREMENTS
${requirements}
 
### ARCHITECTURAL FOUNDATION
${architecturalKnowledge}
 
### SOLUTION ARCHITECTURE
 
${coreServices}
 
${database}
 
${integration}
 
${deployment}
 
### VALIDATION & RISK ASSESSMENT
${validation}
 
### TECHNOLOGY STACK SUMMARY
- **Backend Services:** Node.js + TypeScript + Express/Fastify
- **Databases:** PostgreSQL (primary), MongoDB (documents), Redis (real-time), Elasticsearch (search)
- **Message Queue:** Apache Kafka for event streaming
- **Real-time Engine:** Socket.io + Operational Transformation (ShareJS)
- **Container Platform:** Docker + Kubernetes
- **API Gateway:** Kong or AWS API Gateway
- **Monitoring:** Prometheus + Grafana + Jaeger + ELK Stack
 
### IMPLEMENTATION ROADMAP
1. **Phase 1 (Months 1-2):** Core infrastructure and basic services
2. **Phase 2 (Months 3-4):** Real-time collaboration engine
3. **Phase 3 (Months 5-6):** Scaling and performance optimization
4. **Phase 4 (Months 7-8):** Advanced features and monitoring
 
### ESTIMATED METRICS
- **Development Time:** 8-10 months
- **Team Size:** 10-12 engineers
- **Infrastructure Cost:** $15K-25K/month
- **Expected Performance:** <50ms latency for 1M concurrent users
 
This solution provides a production-ready, scalable architecture capable of handling enterprise-level collaborative document editing requirements.`;
  }

  private generateNextActionSuggestion(problemStatement: string, solutionSummary: string, problemType: string): string {
    let suggestion = "Review the generated solution and provide feedback.";

    if (problemType === 'system-architecture') {
      if (solutionSummary.includes('IMPLEMENTATION ROADMAP')) {
        suggestion = "Begin planning the implementation based on the detailed roadmap provided.";
      } else if (solutionSummary.includes('CORE MICROSERVICES ARCHITECTURE')) {
        suggestion = "Start designing the core microservices components in detail.";
      } else if (solutionSummary.includes('TECHNOLOGY STACK SUMMARY')) {
        suggestion = "Evaluate the recommended technology stack for your specific environment.";
      }
    } else if (problemType === 'algorithmic') {
      suggestion = "Implement the proposed algorithm and test its performance.";
    } else if (problemType === 'business-strategy') {
      suggestion = "Develop a detailed action plan based on the synthesized business strategy.";
    }

    if (solutionSummary.includes('RISKS:')) {
      suggestion += " Also, review the identified risks and plan mitigation strategies.";
    }

    if (solutionSummary.includes('search_libraries')) {
        suggestion += " Would you like to see documentation for this library?";
    }
    
    return suggestion;
  }

  // Session management methods for Phase 1
  public saveSession(): any {
    return {
      timestamp: new Date().toISOString(),
      thoughtHistory: this.thoughtHistory,
      branches: this.branches,
      contextData: this.contextData,
      thoughtAbstractions: this.thoughtAbstractions,
      thoughtQualities: this.thoughtQualities,
      codeAnalysisCache: this.codeAnalysisCache,
      softwareInsightsCache: this.softwareInsightsCache,
      knowledgeGraph: this.knowledgeGraph.exportGraph(),
      executionTimings: this.executionTimings,
      outputExtras: this.outputExtras,
      sessionData: this.sessionData
    };
  }

  public loadSession(sessionData: any): void {
    if (sessionData.thoughtHistory) this.thoughtHistory = sessionData.thoughtHistory;
    if (sessionData.branches) this.branches = sessionData.branches;
    if (sessionData.contextData) this.contextData = sessionData.contextData;
    if (sessionData.thoughtAbstractions) this.thoughtAbstractions = sessionData.thoughtAbstractions;
    if (sessionData.thoughtQualities) this.thoughtQualities = sessionData.thoughtQualities;
    if (sessionData.codeAnalysisCache) this.codeAnalysisCache = sessionData.codeAnalysisCache;
    if (sessionData.softwareInsightsCache) this.softwareInsightsCache = sessionData.softwareInsightsCache;
    if (sessionData.executionTimings) this.executionTimings = sessionData.executionTimings;
    if (sessionData.outputExtras) this.outputExtras = sessionData.outputExtras;
    if (sessionData.sessionData) this.sessionData = sessionData.sessionData;
    
    // Restore knowledge graph
    if (sessionData.knowledgeGraph) {
      this.knowledgeGraph = new KnowledgeGraph();
      if (sessionData.knowledgeGraph.nodes) {
        sessionData.knowledgeGraph.nodes.forEach((node: any) => {
          this.knowledgeGraph.addConcept(node.label, node.type, node.firstMentioned);
        });
      }
      if (sessionData.knowledgeGraph.edges) {
        sessionData.knowledgeGraph.edges.forEach((edge: any) => {
          this.knowledgeGraph.addRelationship(edge.source, edge.target, edge.relationship, edge.thoughtNumbers[0]);
        });
      }
    }
  }
}

class KnowledgeGraph {
  private nodes: Map<string, ConceptNode> = new Map();
  private edges: ConceptEdge[] = [];

  addConcept(concept: string, type: ConceptNode['type'], thoughtNumber: number): void {
    const id = concept.toLowerCase().replace(/\s+/g, '_');
    
    if (this.nodes.has(id)) {
      const node = this.nodes.get(id)!;
      node.frequency++;
    } else {
      this.nodes.set(id, {
        id,
        label: concept,
        type,
        confidence: 0.5,
        firstMentioned: thoughtNumber,
        frequency: 1
      });
    }
  }
  addRelationship(source: string, target: string, relationship: string, thoughtNumber: number): void {
    const sourceId = source.toLowerCase().replace(/\s+/g, '_');
    const targetId = target.toLowerCase().replace(/\s+/g, '_');
    
    const existingEdge = this.edges.find(e => 
      e.source === sourceId && e.target === targetId && e.relationship === relationship
    );
    
    if (existingEdge) {
      existingEdge.strength++;
      existingEdge.thoughtNumbers.push(thoughtNumber);
    } else {
      this.edges.push({
        source: sourceId,
        target: targetId,
        relationship,
        strength: 1,
        thoughtNumbers: [thoughtNumber]
      });
    }
  }

  getInsights(): string[] {
    const insights: string[] = [];
    
    // Find most central concepts
    const centralConcepts = Array.from(this.nodes.values())
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 3);
    
    if (centralConcepts.length > 0) {
      insights.push(`Central concepts: ${centralConcepts.map(c => c.label).join(', ')}`);
    }
    
    // Find strong relationships
    const strongRelationships = this.edges
      .filter(e => e.strength >= 2)
      .sort((a, b) => b.strength - a.strength)
      .slice(0, 3);
    
    strongRelationships.forEach(rel => {
      const source = this.nodes.get(rel.source)?.label || rel.source;
      const target = this.nodes.get(rel.target)?.label || rel.target;
      insights.push(`Strong relationship: ${source} ${rel.relationship} ${target}`);
    });
    
    return insights;
  }

  exportGraph(): { nodes: ConceptNode[]; edges: ConceptEdge[] } {
    return {
      nodes: Array.from(this.nodes.values()),
      edges: this.edges
    };
  }
}

// Phase 1: Session management tool
const SESSION_EXPORT_TOOL: Tool = {
  name: "export_session",
  description: `📥 Export Session - Save current cognitive session state
 
 Exports the complete state of the cognitive architect session including thought history,
 knowledge graph, analysis cache, and execution timings. This data can be imported later
 to restore the session state.
 
 FEATURES:
 - Complete session state export
 - Includes thought history and branches
 - Knowledge graph and quality metrics
 - Execution timings and output extras
 - JSON format for easy storage and transfer`,
  inputSchema: {
    type: "object",
    properties: {},
    additionalProperties: false
  }
};

const SESSION_IMPORT_TOOL: Tool = {
  name: "import_session",
  description: `📤 Import Session - Restore cognitive session state
 
 Imports a previously exported session state to restore the cognitive architect's
 complete context including thought history, knowledge graph, and all cached data.
 
 FEATURES:
 - Complete session state restoration
 - Validates imported data structure
 - Rebuilds knowledge graph from exported data
 - Restores execution context and timings`,
  inputSchema: {
    type: "object",
    properties: {
      session_data: {
        type: "object",
        description: "Previously exported session data (JSON object)"
      }
    },
    required: ["session_data"]
  }
};


const PROMPT_MANAGEMENT_TOOL: Tool = {
  name: "manage_prompt_templates",
  description: `🎯 Base Prompt System Management - Manage cognitive prompt templates and context engineering
 
 Control and customize the base prompt system that enhances cognitive processing quality.
 This tool allows you to manage prompt templates, assess quality metrics, and optimize cognitive outputs.
 
 FEATURES:
 - List available prompt templates and their domains
 - Get detailed template information and structure
 - View session quality statistics and learning insights
 - Configure quality thresholds and optimization settings
 - Export/import custom prompt templates
 
 ACTIONS:
 - list_templates: Show all available prompt templates
 - get_template: Get detailed information about a specific template
 - get_session_stats: View quality metrics for a session
 - get_system_config: Show current base prompt system configuration
 - assess_quality: Analyze the quality of a given text output
 
 EXAMPLES:
 - List templates: { "action": "list_templates" }
 - Get template: { "action": "get_template", "template_id": "software-architecture" }
 - Session stats: { "action": "get_session_stats", "session_id": "default" }
 - System config: { "action": "get_system_config" }`,
  inputSchema: {
    type: "object",
    properties: {
      action: {
        type: "string",
        enum: ["list_templates", "get_template", "get_session_stats", "get_system_config", "assess_quality"],
        description: "Action to perform on the base prompt system"
      },
      template_id: {
        type: "string",
        description: "Template ID (required for get_template action)"
      },
      session_id: {
        type: "string",
        description: "Session ID (required for get_session_stats action)",
        default: "default"
      },
      text_output: {
        type: "string",
        description: "Text output to assess (required for assess_quality action)"
      },
      problem_statement: {
        type: "string",
        description: "Original problem statement (optional for assess_quality)"
      }
    },
    required: ["action"]
  }
};

const SERVER_VERSION = process.env.npm_package_version || '3.0.0';

const server = new Server(
  {
    name: "cognitive-architect-server",
    version: SERVER_VERSION,
  },
  {
    capabilities: {
      tools: {},
      resources: {
        // Declare that this server can expose resources; concrete list returned dynamically
        listChanged: false
      },
      prompts: {},
      completions: {}
    },
  }
);

let thinkingServer = new SequentialThinkingServer(reasoningEngine as unknown as DynamicReasoningEngine);

// Phase-1.1: Minimal resource endpoints to support deep client context
// We use the Server resource list/read handlers to expose session snapshots and repo file reads
type ResourceDescriptor = { uri: string; name: string; description?: string; mimeType?: string };
const dynamicResources: ResourceDescriptor[] = [
  { uri: "sessions://current", name: "Current Cognitive Session", description: "Serialized snapshot of the active session state", mimeType: "application/json" },
  { uri: "repo://README.md", name: "Repository README", description: "Project documentation", mimeType: "text/markdown" },
  { uri: "repo://package.json", name: "Package manifest", description: "Published package metadata", mimeType: "application/json" },
];

const POSTCOG_AGENT_TOOL: Tool = {
  name: "postcog_agent",
  description: `🧠 Postcog Agent - Delegates MCP tool calls to overcome connection issues.

This tool acts as a proxy, allowing the main cognitive architect to delegate MCP tool calls
to a separate, independently running process. This is useful for bypassing environment-specific
connection issues or isolating resource-intensive operations.`,
  inputSchema: {
    type: "object",
    properties: {
      server_name: { type: "string", description: "The name of the MCP server to call via the Postcog agent." },
      tool_name: { type: "string", description: "The name of the tool to execute on the target server." },
      arguments: { type: "object", description: "The arguments for the delegated tool call." }
    },
    required: ["server_name", "tool_name", "arguments"]
  }
};

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: dynamicResources,
}));

async function readPublicResource(request: typeof ReadResourceRequestSchema._output) {
  const uri = request.params.uri;
  if (uri === 'sessions://current') {
    return {
      contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(thinkingServer.saveSession(), null, 2) }],
    };
  }

  if (uri.startsWith('repo://')) {
    const resource = dynamicResources.find((entry) => entry.uri === uri);
    if (!resource) throw new Error(`Resource '${uri}' is not advertised`);
    const text = await readFile(new URL(`../${resource.uri.slice('repo://'.length)}`, import.meta.url), 'utf8');
    return {
      contents: [{ uri, mimeType: resource.mimeType || 'text/plain', text }],
    };
  }

  throw new Error(`Unsupported resource URI: ${uri}`);
}
server.setRequestHandler(ReadResourceRequestSchema, readPublicResource);

const PUBLIC_TOOLS: Tool[] = [
  COGNITIVE_ARCHITECT_TOOL,
  COGNITIVE_THINKING_TOOL,
  START_THINKING_TOOL,
  SEARCH_LIBRARIES_TOOL,
  FETCH_LIBRARY_DOCUMENTATION_TOOL,
  ADD_KNOWLEDGE_TOOL,
  QUERY_KNOWLEDGE_TOOL,
  ADD_TO_KNOWLEDGE_BASE_TOOL,
  UPDATE_KNOWLEDGE_BASE_TOOL,
  QUERY_KNOWLEDGE_BASE_TOOL,
  NETWORK_MANAGER_TOOL,
  NETWORK_ORCHESTRATOR_TOOL,
];
const PUBLIC_TOOL_NAMES = new Set(PUBLIC_TOOLS.map((tool) => tool.name));

TOOL_REGISTRY.set('network_manager', { category: 'network', metadata: { type: 'management' }, handler: network_manager });
TOOL_REGISTRY.set('network_orchestrator', { category: 'network', metadata: { type: 'orchestration' }, handler: network_orchestrator });

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: PUBLIC_TOOLS,
}));

// MCP Prompts: List all available prompts
async function listPublicPrompts() {
  const prompts = promptRegistry.list();
  
  // Add network prompts dynamically
  const networkPrompts = Object.entries(NETWORK_PROMPTS).map(([key, prompt]) => ({
    name: key,
    description: prompt.description,
    arguments: prompt.arguments
  }));
  
  return {
    prompts: prompts.map((p: any) => ({
      name: p.name,
      description: p.description,
      arguments: p.arguments
    })).concat(networkPrompts)
  };
}
server.setRequestHandler(ListPromptsRequestSchema, listPublicPrompts);

// MCP Prompts: Get a specific prompt with arguments
async function getPublicPrompt(request: typeof GetPromptRequestSchema._output) {
  const { name, arguments: args } = request.params;
  
  try {
    // Check if it's a network prompt
    if (NETWORK_PROMPTS[name as keyof typeof NETWORK_PROMPTS]) {
      const promptText = getNetworkPrompt(name, args || {});
      return {
        description: NETWORK_PROMPTS[name as keyof typeof NETWORK_PROMPTS].description,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: promptText
            }
          }
        ]
      };
    }
    
    // Generate the prompt messages using the executor
    const result = await generatePrompt(name, args || {});
    return result;
  } catch (error) {
    throw new Error(`Failed to generate prompt '${name}': ${error instanceof Error ? error.message : String(error)}`);
  }
}
server.setRequestHandler(GetPromptRequestSchema, getPublicPrompt);

// MCP Completions: Provide autocomplete suggestions for prompt arguments
async function completePublicArgument(request: typeof CompleteRequestSchema._output) {
  const { ref, argument } = request.params;
  const context = (request.params as any).context || {};
  
  try {
    // Handle prompt argument completions
    if (ref.type === 'ref/prompt') {
      const promptName = (ref as any).name;
      const argumentName = argument.name;
      const argumentValue = argument.value || '';
      
      // Get the prompt metadata to understand what completions to provide
      const promptMeta = promptRegistry.get(promptName);
      if (!promptMeta) {
        return { completion: { values: [], total: 0, hasMore: false } };
      }
      
      // Provide intelligent completions based on argument name and current value
      const completions = await generateCompletions(
        promptName,
        argumentName,
        argumentValue,
        context.arguments || {}
      );
      
      return {
        completion: {
          values: completions.slice(0, 100), // Max 100 per spec
          total: completions.length,
          hasMore: completions.length > 100
        }
      };
    }
    
    // Handle resource URI completions
    if (ref.type === 'ref/resource') {
      const uri = (ref as any).uri || '';
      const completions = await generateResourceCompletions(uri, argument.name, argument.value || '');
      
      return {
        completion: {
          values: completions.slice(0, 100),
          total: completions.length,
          hasMore: completions.length > 100
        }
      };
    }
    
    return { completion: { values: [], total: 0, hasMore: false } };
  } catch (error) {
    console.error('Completion error:', error);
    return { completion: { values: [], total: 0, hasMore: false } };
  }
}
server.setRequestHandler(CompleteRequestSchema, completePublicArgument);

// Helper function to generate intelligent completions for prompt arguments
async function generateCompletions(
  promptName: string,
  argumentName: string,
  currentValue: string,
  contextArgs: Record<string, any>
): Promise<string[]> {
  // Use intelligent completion engine if available
  if (intelligentCompletionEngine) {
    try {
      const completions = await intelligentCompletionEngine.generateCompletions({
        promptName,
        argumentName,
        currentValue,
        contextArgs,
        workspaceRoot: process.cwd()
      });
      return completions;
    } catch (error: any) {
      console.warn('Intelligent completion engine failed, falling back to static:', error);
    }
  }

  // Fallback to static completions if engine unavailable
  const completions: string[] = [];
  
  // Completions for architect_system prompt
  if (promptName === 'architect_system') {
    if (argumentName === 'scale') {
      const scaleOptions = [
        '100 users',
        '1K users',
        '10K users',
        '100K users',
        '1M users',
        '10M users',
        '100M users',
        'sub-100ms latency',
        'sub-50ms latency',
        '99.9% uptime',
        '99.99% uptime'
      ];
      completions.push(...scaleOptions.filter(s => s.toLowerCase().includes(currentValue.toLowerCase())));
    } else if (argumentName === 'constraints') {
      const constraintOptions = [
        'Budget $100K',
        'Budget $500K',
        'Budget $1M',
        '3-month timeline',
        '6-month timeline',
        '12-month timeline',
        'Must use AWS',
        'Must use Azure',
        'Must use GCP',
        'HIPAA compliant',
        'GDPR compliant',
        'SOC 2 compliant'
      ];
      completions.push(...constraintOptions.filter(s => s.toLowerCase().includes(currentValue.toLowerCase())));
    }
  }
  
  // Completions for audit_dependencies prompt
  if (promptName === 'audit_dependencies') {
    if (argumentName === 'project_path') {
      completions.push('./', './src', './packages', './apps');
    } else if (argumentName === 'include_dev') {
      completions.push('true', 'false');
    } else if (argumentName === 'auto_fix_safe') {
      completions.push('true', 'false');
    }
  }
  
  // Completions for code_review prompt
  if (promptName === 'code_review') {
    if (argumentName === 'focus') {
      const focusOptions = ['security', 'performance', 'maintainability', 'scalability', 'best-practices', 'testing'];
      completions.push(...focusOptions.filter(s => s.toLowerCase().includes(currentValue.toLowerCase())));
    } else if (argumentName === 'files') {
      // Could query file system here for actual files
      completions.push('src/**/*.ts', 'src/**/*.js', 'src/**/*.py', 'src/**/*.java');
    }
  }
  
  // Completions for research_solution prompt
  if (promptName === 'research_solution') {
    if (argumentName === 'problem') {
      const problemTemplates = [
        'State management for React',
        'Authentication system',
        'Real-time messaging',
        'File upload handling',
        'Database migration strategy',
        'API rate limiting',
        'Caching strategy',
        'Logging framework'
      ];
      completions.push(...problemTemplates.filter(s => s.toLowerCase().includes(currentValue.toLowerCase())));
    }
  }
  
  // Completions for precog_consensus prompt
  if (promptName === 'precog_consensus') {
    if (argumentName === 'decision') {
      const decisionTemplates = [
        'Should we migrate from REST to GraphQL?',
        'Should we use microservices or monolith?',
        'Should we adopt TypeScript?',
        'Should we switch to serverless?',
        'Should we implement event sourcing?',
        'Should we use NoSQL or SQL?'
      ];
      completions.push(...decisionTemplates.filter(s => s.toLowerCase().includes(currentValue.toLowerCase())));
    }
  }
  
  return completions;
}

// Helper function to generate resource URI completions
async function generateResourceCompletions(
  uri: string,
  argumentName: string,
  currentValue: string
): Promise<string[]> {
  const completions: string[] = [];
  
  // Complete repo:// URIs with common paths
  if (uri.startsWith('repo://')) {
    const commonPaths = [
      'src/',
      'src/components/',
      'src/utils/',
      'src/services/',
      'src/models/',
      'test/',
      'docs/',
      'config/',
      'package.json',
      'tsconfig.json',
      'README.md'
    ];
    completions.push(...commonPaths.filter(p => p.toLowerCase().includes(currentValue.toLowerCase())));
  }
  
  // Complete precog:// URIs
  if (uri.startsWith('precog://search')) {
    const commonQueries = [
      'architecture patterns',
      'best practices',
      'code examples',
      'performance optimization',
      'security guidelines',
      'testing strategies'
    ];
    completions.push(...commonQueries.filter(q => q.toLowerCase().includes(currentValue.toLowerCase())));
  }
  
  return completions;
}

async function dispatchPublicToolRequest(name: string, args: Record<string, any> = {}) {
  if (!PUBLIC_TOOL_NAMES.has(name)) {
    return {
      content: [{ type: 'text' as const, text: `Tool '${name}' is not exposed by this MCP server` }],
      isError: true,
    };
  }

  const result = await call_tool(name, args);
  const isError = result?.success === false || result?.isError === true;
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
    ...(isError ? { isError: true } : {}),
  };
}

server.setRequestHandler(CallToolRequestSchema, async (request: CallToolRequest) => {
  const { name, arguments: args } = request.params;
  return dispatchPublicToolRequest(name, (args || {}) as Record<string, any>);
});

// Exported policy-wrapped handler for in-process testing and external callers.
export async function serverHandleRequest(request: { params: { name: string; arguments?: Record<string, any>; }; method?: string; }) {
  return dispatchPublicToolRequest(request.params?.name || '', request.params?.arguments || {});
}

// Export server instance for the test harness
export { server };

async function runServer() {
  const httpMode = !process.argv.includes('--stdio') && process.env.CA_MCP_HTTP_PORT !== undefined;
  // Initialize Enhanced Precognitive System BEFORE starting server
  if (!httpMode && (ENABLE_ENHANCED_PRECOGS || ENABLE_LEGACY_PRECOGS || ENABLE_MINORITY_REPORT)) {
    try {
      console.error(chalk.cyan("🚀 Initializing Enhanced Precognitive System..."));
      
      const startupConfig: StartupConfig = {
        enableEnhancedPrecogs: ENABLE_ENHANCED_PRECOGS,
        enableLegacyPrecogs: ENABLE_LEGACY_PRECOGS,
        enableMinorityReport: ENABLE_MINORITY_REPORT,
        enableTodoFeature: true,
        geminiApiKey: process.env.GEMINI_API_KEY,
        startupTimeout: PRECOG_STARTUP_TIMEOUT,
        healthCheckInterval: PRECOG_HEALTH_CHECK_INTERVAL,
        precogConfig: {
          enable_initial_tasks: true,
          context_seeding_enabled: true,
          health_monitoring_enabled: true,
          startup_timeout_ms: 30000,
          initial_context_sources: ['project_analysis', 'workflow_patterns', 'technology_trends'],
          performance_thresholds: {
            min_confidence: 0.6,
            max_response_time_ms: 5000,
            max_error_rate: 0.1
          }
        }
      };
      
      const startupResult = await initializeCognitiveArchitect(startupConfig);
      
      if (startupResult.success) {
        enhancedPrecogSystem = startupResult.enhancedPrecogSystem || null;
        
        const knowledgeBase = startupResult.knowledgeBase;

        if (!knowledgeBase) {
          throw new Error("Fatal: KnowledgeBase failed to initialize and is required for DynamicReasoningEngine.");
        }

        // Initialize reasoningEngine with proper precog system
        const llmInterface: LLMInterface = { generateText: prompt => getLLMInterface().generateText(prompt) };
        const minorityReportGenerator = new MinorityReportGenerator(process.env.GEMINI_API_KEY || 'dummy_api_key');
        
        // Initialize the intelligent completion engine
        intelligentCompletionEngine = new IntelligentCompletionEngine(
          globalKnowledgeBase,
          './data/knowledge/completion_analytics.json',
          process.env.CONTEXT7_API_KEY
        );
        console.error(chalk.green("✅ Intelligent Completion Engine initialized"));
        
        // Initialize minority report dependencies
        setMinorityReportDependencies(minorityReportGenerator, true);
        
        // Only initialize if we have a valid precog system
        if (enhancedPrecogSystem) {
          reasoningEngine = new DynamicReasoningEngine(
              enhancedPrecogSystem,
              knowledgeBase,
              llmInterface,
              new Map(Array.from(TOOL_REGISTRY.entries()).map(([toolName, toolMeta]) => [
                  toolName,
                  {
                      name: toolName,
                      description: toolMeta.metadata?.type || 'Tool function',
                      inputSchema: toolMeta.schema || {},
                      handler: async (args: any) => {
                          return await call_tool(toolName, args);
                      }
                  }
              ])),
              async (toolName: string, args: any, enableRealTools: boolean) => {
                  const result = await call_tool(toolName, args);
                  return {
                      summary: result?.summary || 'Tool executed',
                      content: result?.content || JSON.stringify(result),
                      confidence: result?.confidence || 0.8
                  };
              },
              minorityReportGenerator,
              true
          );
          thinkingServer = new SequentialThinkingServer(reasoningEngine);
        }

        // Set the enhanced precog system in tool wrappers
        setEnhancedPrecogSystem(enhancedPrecogSystem as EnhancedPrecognitiveAgentSystem);
        
        // Initialize Postcog Network Hub (if enabled)
        if (ENABLE_NETWORK_HUB) {
          try {
            console.error(chalk.cyan("🌐 Initializing Postcog Network Hub..."));
            const networkHubOptions: PostcogNetworkHubOptions = {
              enableDiscovery: POSTCOG_ENABLE_DISCOVERY,
              enableHeartbeat: POSTCOG_ENABLE_HEARTBEAT,
            };

            if (POSTCOG_REGISTRY_DIR) {
              networkHubOptions.registryDir = path.isAbsolute(POSTCOG_REGISTRY_DIR)
                ? POSTCOG_REGISTRY_DIR
                : path.resolve(process.cwd(), POSTCOG_REGISTRY_DIR);
            }

            const networkHub = initializeNetworkHub(enhancedPrecogSystem, networkHubOptions);
            await networkHub.initialize();
            console.error(chalk.green("✅ Postcog Network Hub initialized - discovering peers..."));
          } catch (networkError: any) {
            console.error(chalk.yellow(`⚠️ Network Hub initialization failed: ${networkError?.message || networkError}`));
            console.error(chalk.yellow("   Network features will be unavailable"));
          }
        }
        
        console.error(chalk.green(`✅ Enhanced Precognitive System initialized successfully in ${startupResult.initializationTime}ms`));
        console.error(chalk.cyan(`🔗 Enhanced Precog System linked to tool wrappers`));
        
        if (startupResult.healthMetrics && startupResult.healthMetrics.length > 0) {
          console.error(chalk.blue("📊 System Health Status:"));
          startupResult.healthMetrics.forEach(metric => {
            console.error(`   ${metric.system}: ${metric.summary || metric.status}`);
          });
        }
      } else {
        console.error(chalk.red("❌ Enhanced Precognitive System initialization failed:"));
        startupResult.errors.forEach(error => {
          console.error(chalk.red(`   ${error}`));
        });
        // Continue without enhanced precog system
      }
      
      console.error("");
    } catch (error) {
      console.error(chalk.red("❌ Failed to initialize Enhanced Precognitive System:"), error);
      // Continue without enhanced precog system
    }
  }

  // Log environment configuration on startup
  console.error(chalk.cyan(`🧠 Cognitive Architect MCP Server v${SERVER_VERSION}`));
  console.error(chalk.blue(`   Loaded ${TOOL_REGISTRY.size} tools into the registry.`));
  console.error(chalk.cyan("   Enterprise-grade AI reasoning engine with real tool execution"));
  console.error("");
  
  // Log security configuration
  console.error(chalk.yellow("🛡️ Security Configuration:"));
  console.error(`   Denied Tools: ${MCP_DENY_TOOLS.length > 0 ? MCP_DENY_TOOLS.join(', ') : 'None'}`);
  console.error(`   Allowed Paths: ${MCP_ALLOW_PATHS.length > 0 ? MCP_ALLOW_PATHS.join(', ') : 'All paths'}`);
  console.error(`   Dry Run Mode: ${MCP_DRY_RUN ? 'Enabled' : 'Disabled'}`);
  console.error(`   Tool Timeout: ${MCP_TOOL_TIMEOUT_MS}ms`);
  console.error(`   Max Retries: ${MCP_TOOL_RETRIES}`);
  console.error("");
  
  // Log permission system configuration
  console.error(chalk.yellow("🔐 Permission System Configuration:"));
  console.error(`   Enabled: ${ENABLE_PERMISSION_SYSTEM ? 'Yes' : 'No'}`);
  if (ENABLE_PERMISSION_SYSTEM) {
    console.error(`   Tools Requiring Permission: ${INTERNAL_TOOLS_REQUIRE_PERMISSION.length > 0 ? INTERNAL_TOOLS_REQUIRE_PERMISSION.join(', ') : 'None'}`);
    console.error(`   Session Permission Expiry: ${Math.round(PERMISSION_EXPIRY_MS / 60000)} minutes`);
  }
  console.error("");
  
  // Log Base Prompt System configuration
  console.error(chalk.magenta("🎯 Base Prompt System Configuration:"));
  console.error(`   Enabled: ${ENABLE_BASE_PROMPT_SYSTEM ? 'Yes' : 'No'}`);
  if (ENABLE_BASE_PROMPT_SYSTEM) {
    console.error(`   Default Template: ${DEFAULT_PROMPT_TEMPLATE}`);
    console.error(`   Quality Threshold: ${(QUALITY_IMPROVEMENT_THRESHOLD * 100).toFixed(0)}%`);
    console.error(`   Cognitive Learning: ${ENABLE_COGNITIVE_LEARNING ? 'Enabled' : 'Disabled'}`);
    console.error(`   Context Persistence: ${CONTEXT_PERSISTENCE_HOURS}h`);
    console.error(`   Template Adaptation: ${ENABLE_TEMPLATE_ADAPTATION ? 'Enabled' : 'Disabled'}`);
    console.error(`   Available Templates: ${contextEngine.listTemplates().length}`);
  }
  console.error("");

  console.error(chalk.magenta("🌐 Postcog Network Hub Configuration:"));
  console.error(`   Enabled: ${ENABLE_NETWORK_HUB ? 'Yes' : 'No'}`);
  if (ENABLE_NETWORK_HUB) {
    console.error(`   Discovery: ${POSTCOG_ENABLE_DISCOVERY ? 'Enabled' : 'Disabled'}`);
    console.error(`   Heartbeat: ${POSTCOG_ENABLE_HEARTBEAT ? 'Enabled' : 'Disabled'}`);
    console.error(`   Registry Dir: ${POSTCOG_REGISTRY_DIR ? path.resolve(POSTCOG_REGISTRY_DIR) : path.resolve(process.cwd(), 'data', 'network', 'cards')}`);
  }
  console.error("");
  
  // Log Enhanced Precog System configuration
  console.error(chalk.magenta("🔮 Enhanced Precognitive System Configuration:"));
  console.error(`   Enhanced Precogs: ${ENABLE_ENHANCED_PRECOGS ? 'Enabled' : 'Disabled'}`);
  console.error(`   Legacy Precogs: ${ENABLE_LEGACY_PRECOGS ? 'Enabled' : 'Disabled'}`);
  console.error(`   Minority Report: ${ENABLE_MINORITY_REPORT ? 'Enabled' : 'Disabled'}`);
  console.error(`   Startup Timeout: ${PRECOG_STARTUP_TIMEOUT}ms`);
  console.error(`   Health Check Interval: ${PRECOG_HEALTH_CHECK_INTERVAL}ms`);
  console.error("");

  
  // Log additional environment variables if set
  const additionalVars = [
    { name: 'CA_SAFE_MODE', value: process.env.CA_SAFE_MODE },
    { name: 'MAX_FILE_SIZE', value: process.env.MAX_FILE_SIZE },
    { name: 'WEB_REQUEST_TIMEOUT', value: process.env.WEB_REQUEST_TIMEOUT },
    { name: 'NODE_ENV', value: process.env.NODE_ENV },
    { name: 'GEMINI_API_KEY', value: process.env.GEMINI_API_KEY ? '***configured***' : 'not set' }
  ].filter(v => v.value);
  
  if (additionalVars.length > 0) {
    console.error(chalk.blue("⚙️ Additional Configuration:"));
    additionalVars.forEach(v => {
      console.error(`   ${v.name}: ${v.value}`);
    });
    console.error("");
  }
  
  console.error(chalk.green("🚀 Starting server..."));
  console.error("");
  

  // The admin listener is opt-in and loopback-only by default.
  if (!httpMode && process.env.ADMIN_PORT) {
    const adminPort = Number.parseInt(process.env.ADMIN_PORT, 10);
    const adminHost = process.env.ADMIN_HOST || '127.0.0.1';
    if (!Number.isInteger(adminPort) || adminPort < 1 || adminPort > 65535) {
      throw new Error(`Invalid ADMIN_PORT '${process.env.ADMIN_PORT}'`);
    }

    const adminServer = http.createServer((req, res) => {
      if (req.url === '/admin/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }));
      } else if (req.url === '/admin/precog') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(getPrecogMetrics(), null, 2));
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
      }
    });

    adminServer.on('error', (error) => {
      console.error(chalk.red(`Admin server error: ${error.message}`));
    });
    adminServer.listen(adminPort, adminHost, () => {
      console.error(chalk.green(`Admin server listening on http://${adminHost}:${adminPort}.`));
    });
  }

  const options = {
    legacy: {
      info: { name: 'cognitive-architect-server', version: SERVER_VERSION },
      tools: PUBLIC_TOOLS,
      denied: MCP_DENY_TOOLS,
      resources: dynamicResources,
      readResource: readPublicResource,
      listPrompts: listPublicPrompts,
      getPrompt: getPublicPrompt,
      complete: completePublicArgument,
      callTool: dispatchPublicToolRequest,
    },
    provider: createReviewProvider(),
    databasePath: stateDatabasePath(),
    skillsPath: fileURLToPath(new URL('../skills/', import.meta.url)),
    stdioOwner: 'stdio:' + createHash('sha256').update(realpathSync(process.cwd())).digest('hex'),
  };

  const modern = await import('./src/mcp/modern.mjs').catch(error => {
    const optionalLegacyCheckout = !httpMode &&
      process.env.CA_REQUIRE_MCP_V2 !== 'true' &&
      error?.code === 'ERR_MODULE_NOT_FOUND' &&
      error.message.includes("Cannot find package '@modelcontextprotocol/server'");
    if (!optionalLegacyCheckout) throw error;
    return null;
  });

  let close: () => Promise<void>;
  if (modern) {
    close = httpMode
      ? await modern.startModernHttp(options)
      : await modern.startModernStdio(options);
  } else {
    console.error('MCP SDK v2 is missing. Native extensions require npm ci. Durable review jobs are available over legacy stdio.');
    const reviews = new ArchitectureReviews(options.databasePath, options.provider);
    reviews.start();
    try {
      server.setRequestHandler(ListToolsRequestSchema, async () => ({
        tools: [...PUBLIC_TOOLS, reviewTool, reviewJobTool],
      }));
      server.setRequestHandler(CallToolRequestSchema, async ({ params }, extra) => {
        const { name, arguments: args } = params;
        if (name !== reviewTool.name && name !== reviewJobTool.name) return dispatchPublicToolRequest(name, args);
        if (MCP_DENY_TOOLS.includes(name) || MCP_DENY_TOOLS.includes(reviewTool.name)) {
          return { content: [{ type: 'text', text: 'Tool is blocked by the deny list.' }], isError: true };
        }
        if (name === reviewJobTool.name) return callReviewJob(reviews, options.stdioOwner, args);
        return callImmediateReview(reviews, args, extra.signal);
      });
      await server.connect(new StdioServerTransport());
      close = async () => {
        await server.close();
        await reviews.close();
      };
    } catch (error) {
      await reviews.close();
      throw error;
    }
  }

  let closing = false;
  const shutdown = async () => {
    if (closing) return;
    closing = true;
    try {
      await close();
      await getNetworkHub()?.shutdown();
      process.exit(0);
    } catch {
      process.exit(1);
    }
  };
  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());
  if (!httpMode) process.stdin.once('end', () => void shutdown());
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  runServer().catch(error => {
    console.error('Fatal error running Cognitive Architect:', error);
    process.exit(1);
  });
}

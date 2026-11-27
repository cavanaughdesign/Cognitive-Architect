#!/usr/bin/env node

/**
 * 🔮 Precognitive Agent System
 * 
 * Specialized sub-agents using Gemini embeddings for predictive analysis,
 * pattern recognition, and proactive intelligence within the Cognitive Architect ecosystem.
 * 
 * Inspired by "Minority Report" precogs, these agents anticipate needs, detect patterns,
 * and provide predictive insights for enhanced cognitive processing.
 */

import { GoogleGenerativeAI } from '@google/generative-ai';

// =============================================================================
// 🧠 PRECOG AGENT INTERFACES
// =============================================================================

export interface PrecogAgent {
  id: string;
  name: string;
  specialty: string;
  embedding_model: string;
  prediction_horizon: 'immediate' | 'short-term' | 'long-term';
  confidence_threshold: number;
  active: boolean;
}

export interface PrecogPrediction {
  agent_id: string;
  prediction_type: 'pattern' | 'anomaly' | 'opportunity' | 'risk' | 'trend';
  confidence: number;
  time_horizon: string;
  prediction: string;
  supporting_evidence: string[];
  recommended_actions: string[];
  executable_plan?: any[];
  timestamp: string;
}

export interface EmbeddingVector {
  text: string;
  vector: number[];
  metadata: Record<string, any>;
  timestamp: string;
}

export interface PrecogContext {
  session_history: string[];
  user_patterns: EmbeddingVector[];
  project_context: EmbeddingVector[];
  recent_actions: string[];
  workspace_state: Record<string, any>;
}

// =============================================================================
// 🔮 SPECIALIZED PRECOG AGENTS
// =============================================================================

export const PRECOG_AGENTS: Record<string, PrecogAgent> = {
  'agatha': {
    id: 'agatha',
    name: 'Agatha - Pattern Recognition Precog',
    specialty: 'code_patterns_and_architecture',
    embedding_model: process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004',
    prediction_horizon: 'short-term',
    confidence_threshold: 0.75,
    active: true
  },
  'arthur': {
    id: 'arthur',
    name: 'Arthur - Workflow Optimization Precog',
    specialty: 'developer_workflow_and_efficiency',
    embedding_model: process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004',
    prediction_horizon: 'immediate',
    confidence_threshold: 0.70,
    active: true
  },
  'dash': {
    id: 'dash',
    name: 'Dash - Technology Trend Precog',
    specialty: 'technology_trends_and_adoption',
    embedding_model: process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004',
    prediction_horizon: 'long-term',
    confidence_threshold: 0.65,
    active: true
  }
}

/**
 * Initialize the precognitive agent system
 */
export async function initializePrecogSystem(geminiApiKey: string, initialContext?: PrecogContext): Promise<PrecognitiveAgentSystem> {
  const system = new PrecognitiveAgentSystem(geminiApiKey);
  
  if (initialContext) {
    // Extract text content from PrecogContext
    const contextTexts: string[] = [
      ...initialContext.session_history,
      ...initialContext.user_patterns.map(p => p.text),
      ...initialContext.project_context.map(p => p.text),
      ...initialContext.recent_actions
    ];
    
    await system.addContext('initial', contextTexts);
  }
  
  return system;
}

// =============================================================================
// 🧮 GEMINI EMBEDDING INTEGRATION
// =============================================================================


export class GeminiEmbeddingEngine {
  private genAI: GoogleGenerativeAI;
  private embeddingModel: any;

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.embeddingModel = this.genAI.getGenerativeModel({ model: process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004' });
  }

  /**
   * Generate embeddings for text using Gemini API
   */
  async generateEmbedding(text: string): Promise<number[]> {
    const maxAttempts = 3;
    const baseDelay = 200; // ms
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await this.embeddingModel.embedContent(text);
        // Validate structure
        const vec = result?.embedding?.values;
        if (Array.isArray(vec) && vec.length > 0) {
          return vec;
        } else {
          // Log sampled provider response for diagnostics
          try {
            console.warn('generateEmbedding: received invalid embedding shape', { attempt, textSnippet: String(text).slice(0, 200), returnedShape: Array.isArray(vec) ? vec.length : typeof vec });
          } catch (e) {}
          // fallthrough to retry
        }
      } catch (error: any) {
        try {
          console.warn(`generateEmbedding: embedding API error (attempt ${attempt}):`, (error && error.message) ? error.message : String(error));
        } catch (e) {}
      }
      // Backoff before retrying
      const delay = baseDelay * Math.pow(2, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    // If we reach here, attempts failed or returned invalid shape
    throw new Error('Embedding generation failed after retries or returned invalid vector');
  }

  /**
   * Generate embeddings for multiple texts in batch
   */
  async batchGenerateEmbeddings(texts: string[]): Promise<EmbeddingVector[]> {
    const embeddings: EmbeddingVector[] = [];
    
    // Process in batches to respect API limits
    const batchSize = 10;
    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      
      const batchPromises = batch.map(async (text, index) => {
        const vector = await this.generateEmbedding(text);
        return {
          text,
          vector,
          metadata: { batch_index: i + index },
          timestamp: new Date().toISOString()
        };
      });
      
      const batchResults = await Promise.all(batchPromises);
      embeddings.push(...batchResults);
      
      // Rate limiting delay
      if (i + batchSize < texts.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    
    return embeddings;
  }

  /**
   * Calculate cosine similarity between two embedding vectors (defensive)
   */
  calculateCosineSimilarity(vectorA: number[] | null | undefined, vectorB: number[] | null | undefined): number {
    // Defensive validation: ensure arrays exist
    if (!Array.isArray(vectorA) || !Array.isArray(vectorB)) {
      try { console.warn('calculateCosineSimilarity: one or both vectors are missing or not arrays', { aLen: vectorA?.length, bLen: vectorB?.length }); } catch {}
      return NaN;
    }

    // Defensive validation: non-empty
    if (vectorA.length === 0 || vectorB.length === 0) {
      try { console.warn('calculateCosineSimilarity: one or both vectors are empty', { aLen: vectorA.length, bLen: vectorB.length }); } catch {}
      return NaN;
    }

    // If dimensions mismatch, do not throw — log and return NaN to allow caller to handle gracefully
    if (vectorA.length !== vectorB.length) {
      try { console.warn('calculateCosineSimilarity: vector dimension mismatch', { aLen: vectorA.length, bLen: vectorB.length }); } catch {}
      return NaN;
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vectorA.length; i++) {
      const a = Number(vectorA[i]) || 0;
      const b = Number(vectorB[i]) || 0;
      dotProduct += a * b;
      normA += a * a;
      normB += b * b;
    }

    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);

    if (normA === 0 || normB === 0) {
      try { console.warn('calculateCosineSimilarity: zero-norm vector encountered'); } catch {}
      return NaN;
    }

    return dotProduct / (normA * normB);
  }

  /**
   * Find most similar embeddings using semantic search
   */
  async semanticSearch(
    queryText: string,
    embeddingBank: EmbeddingVector[],
    topK: number = 5
  ): Promise<Array<{ embedding: EmbeddingVector; similarity: number }>> {
    const queryVector = await this.generateEmbedding(queryText);
    
    const similarities = embeddingBank.map(embedding => {
      const sim = this.calculateCosineSimilarity(queryVector, embedding.vector);
      // Treat invalid similarity (NaN) as -Infinity so it sorts to the end
      const similarity = Number.isNaN(sim) ? -Infinity : sim;
      return { embedding, similarity };
    });

    return similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);
  }
}

// =============================================================================
// 🔮 PRECOGNITIVE AGENT SYSTEM
// =============================================================================

export class PrecognitiveAgentSystem {
  private embeddingEngine: GeminiEmbeddingEngine;
  private agents: Record<string, PrecogAgent>;
  protected contextBank: Map<string, EmbeddingVector[]> = new Map();
  private predictionHistory: PrecogPrediction[] = [];

  constructor(geminiApiKey: string) {
    this.embeddingEngine = new GeminiEmbeddingEngine(geminiApiKey);
    this.agents = { ...PRECOG_AGENTS };
  }

  /**
   * Initialize precog system with historical context
   */
  async initializePrecogSystem(context: PrecogContext): Promise<void> {
    console.log('🔮 Initializing Precognitive Agent System...');

    // Generate embeddings for session history
    if (context.session_history.length > 0) {
      const sessionEmbeddings = await this.embeddingEngine.batchGenerateEmbeddings(
        context.session_history
      );
      this.contextBank.set('session_history', sessionEmbeddings);
    }

    // Store user patterns and project context
    if (context.user_patterns.length > 0) {
      this.contextBank.set('user_patterns', context.user_patterns);
    }

    if (context.project_context.length > 0) {
      this.contextBank.set('project_context', context.project_context);
    }

    console.log(`✅ Precog system initialized with ${this.contextBank.size} context banks`);
  }

  /**
   * Generate predictions from all active precog agents
   */
  async generatePrecogPredictions(
    currentContext: string,
    workspace_state?: Record<string, any>
  ): Promise<PrecogPrediction[]> {
    const predictions: PrecogPrediction[] = [];
    const currentEmbedding = await this.embeddingEngine.generateEmbedding(currentContext);

    for (const agent of Object.values(this.agents)) {
      if (!agent.active) continue;

      try {
        const prediction = await this.runPrecogAgent(agent, currentContext, currentEmbedding, workspace_state);
        if (prediction && prediction.confidence >= agent.confidence_threshold) {
          predictions.push(prediction);
        }
      } catch (error) {
        console.error(`Precog agent ${agent.id} failed:`, error);
      }
    }

    // Store predictions in history
    this.predictionHistory.push(...predictions);

    return predictions.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Run individual precog agent analysis
   */
  private async runPrecogAgent(
    agent: PrecogAgent,
    context: string,
    contextEmbedding: number[],
    workspace_state?: Record<string, any>
  ): Promise<PrecogPrediction | null> {
    switch (agent.specialty) {
      case 'code_patterns_and_architecture':
        return this.runAgathaAnalysis(agent, context, contextEmbedding, workspace_state);
      
      case 'developer_workflow_and_efficiency':
        return this.runArthurAnalysis(agent, context, contextEmbedding, workspace_state);
      
      case 'technology_trends_and_adoption':
        return this.runDashAnalysis(agent, context, contextEmbedding, workspace_state);
      
      default:
        console.warn(`Unknown precog specialty: ${agent.specialty}`);
        return null;
    }
  }

  /**
   * Agatha - Pattern Recognition Precog
   */
  private async runAgathaAnalysis(
    agent: PrecogAgent,
    context: string,
    contextEmbedding: number[],
    workspace_state?: Record<string, any>
  ): Promise<PrecogPrediction | null> {
    // Find similar patterns in project context
    const projectContext = this.contextBank.get('project_context') || [];
    
    if (projectContext.length === 0) {
      return null;
    }

    const similarPatterns = projectContext
      .map(embedding => {
        if (!embedding.vector || embedding.vector.length === 0) {
          return { embedding, similarity: -1 };
        }
        return {
          embedding,
          similarity: this.embeddingEngine.calculateCosineSimilarity(contextEmbedding, embedding.vector)
        };
      })
      .filter(result => result.similarity > 0.6)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 3);

    if (similarPatterns.length === 0) {
      return null;
    }

    // Analyze patterns for architectural insights
    const patterns = similarPatterns.map(p => p.embedding.text);
    const confidence = Math.min(
      similarPatterns.reduce((sum, p) => sum + p.similarity, 0) / similarPatterns.length,
      0.95
    );

    let prediction = '';
    let predictionType: PrecogPrediction['prediction_type'] = 'pattern';

    if (context && typeof context === 'string') {
      const contextLower = context.toLowerCase();
      if (contextLower.includes('architecture') || contextLower.includes('design')) {
        prediction = `Based on similar architectural patterns, consider implementing a microservices approach with event-driven communication.`;
        predictionType = 'opportunity';
      } else if (contextLower.includes('refactor') || contextLower.includes('optimize')) {
        prediction = `Pattern analysis suggests focusing on separation of concerns and dependency injection for better maintainability.`;
        predictionType = 'pattern';
      } else {
        prediction = `Detected recurring patterns suggest potential for abstraction into reusable components.`;
        predictionType = 'opportunity';
      }
    } else {
      prediction = `Detected recurring patterns suggest potential for abstraction into reusable components.`;
      predictionType = 'opportunity';
    }

    return {
      agent_id: agent.id,
      prediction_type: predictionType,
      confidence,
      time_horizon: 'Next 2-4 development cycles',
      prediction,
      supporting_evidence: patterns,
      recommended_actions: [
        'Review similar pattern implementations',
        'Consider creating abstraction layer',
        'Plan refactoring strategy'
      ],
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Arthur - Workflow Optimization Precog
   */
  private async runArthurAnalysis(
    agent: PrecogAgent,
    context: string,
    contextEmbedding: number[],
    workspace_state?: Record<string, any>
  ): Promise<PrecogPrediction | null> {
    // Analyze workflow patterns from session history
    const sessionHistory = this.contextBank.get('session_history') || [];
    
    if (sessionHistory.length < 3) {
      return null;
    }

    // Look for workflow inefficiencies
    const recentActions = sessionHistory.slice(-10);
    const actionPatterns = recentActions.map(action => action.text.toLowerCase());
    
    // Detect repetitive actions
    const actionCounts: Record<string, number> = {};
    actionPatterns.forEach(action => {
      const key = action.split(' ').slice(0, 3).join(' '); // First 3 words
      actionCounts[key] = (actionCounts[key] || 0) + 1;
    });

    const repetitiveActions = Object.entries(actionCounts)
      .filter(([, count]) => count >= 3)
      .map(([action]) => action);

    if (repetitiveActions.length === 0) {
      return null;
    }

    const confidence = Math.min(0.8, repetitiveActions.length * 0.2 + 0.4);

    return {
      agent_id: agent.id,
      prediction_type: 'opportunity',
      confidence,
      time_horizon: 'Immediate (next session)',
      prediction: `Detected repetitive workflow patterns that could be automated or optimized.`,
      supporting_evidence: repetitiveActions,
      recommended_actions: [
        'Create automation scripts for repetitive tasks',
        'Set up IDE shortcuts or snippets',
        'Consider workflow optimization tools'
      ],
      executable_plan: [
                {
                    tool_name: 'start_thinking',
                    arguments: {
                        problem_statement: `Detected repetitive workflow patterns: ${repetitiveActions.join(', ')}. How can we automate or optimize these workflows?`,
                        initial_focus_areas: ['automation', 'workflow_optimization', 'productivity'],
                        output_detail_level: 'actionable_sequence'
                    }
                }
            ],
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Dash - Technology Trend Precog
   */
  private async runDashAnalysis(
    agent: PrecogAgent,
    context: string,
    contextEmbedding: number[],
    workspace_state?: Record<string, any>
  ): Promise<PrecogPrediction | null> {
    // Analyze for emerging technology trends
    const trendKeywords = [
      'ai', 'machine learning', 'kubernetes', 'serverless', 'edge computing',
      'webassembly', 'rust', 'typescript', 'react', 'next.js', 'tailwind'
    ];

    if (!context || typeof context !== 'string') {
      return null;
    }
    
    const contextLower = context.toLowerCase();
    const detectedTrends = trendKeywords.filter(keyword => contextLower.includes(keyword));

    if (detectedTrends.length === 0) {
      return null;
    }

    const confidence = Math.min(0.7, detectedTrends.length * 0.15 + 0.3);

    const trendPredictions: Record<string, string> = {
      'ai': 'AI integration will become critical for competitive advantage',
      'kubernetes': 'Container orchestration adoption will accelerate',
      'serverless': 'Serverless architecture will reduce operational overhead',
      'typescript': 'TypeScript adoption will improve code quality and developer experience',
      'rust': 'Rust adoption for performance-critical components will increase',
      'webassembly': 'WebAssembly will enable high-performance applications in the browser',
      'model context protocol': 'The Model Context Protocol will standardize interactions between AI models and applications',
      'agent to agent': 'Agent-to-agent communication will streamline workflows and improve efficiency'
    };

    const primaryTrend = detectedTrends[0];
    const prediction = trendPredictions[primaryTrend] || `${primaryTrend} will become increasingly important in the technology landscape`;

    return {
      agent_id: agent.id,
      prediction_type: 'trend',
      confidence,
      time_horizon: '6-18 months',
      prediction,
      supporting_evidence: detectedTrends,
      recommended_actions: [
        `Research ${primaryTrend} implementation strategies`,
        'Evaluate impact on current architecture',
        'Plan gradual adoption pathway'
      ],
      executable_plan: [
        {
          tool_name: 'search_libraries',
          arguments: {
            query: primaryTrend
          }
        }
      ],
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Add new context to the embedding bank
   */
  async addContext(category: string, texts: string[]): Promise<void> {
    // Generate embeddings
    if (!texts || texts.length === 0) {
      return;
    }
    const embeddings = await this.embeddingEngine.batchGenerateEmbeddings(texts);

    // Filter, attempt repair, and store embeddings.
    const validEmbeddings: EmbeddingVector[] = [];
    const invalidEntries: Array<{ index: number; reason: string; metadata?: any }> = [];
    const repairAttempts: Array<{ index: number; success: boolean; reason?: string }> = [];

    for (let i = 0; i < embeddings.length; i++) {
      let e = embeddings[i];
      let len = Array.isArray(e?.vector) ? e.vector.length : 0;

      // If vector is missing/empty, attempt automatic repair (regenerate up to 2 times)
      if (!Array.isArray(e?.vector) || len === 0) {
        let repaired = false;
        for (let attempt = 1; attempt <= 2 && !repaired; attempt++) {
          try {
            // Re-generate embedding for the same text
            const newVec = await this.embeddingEngine.generateEmbedding(e?.text ?? texts[i] ?? '');
            if (Array.isArray(newVec) && newVec.length > 0) {
              e = { ...e, vector: newVec, metadata: { ...(e?.metadata || {}), repairedAttempt: attempt } };
              len = newVec.length;
              repaired = true;
              repairAttempts.push({ index: i, success: true, reason: `repaired_attempt_${attempt}` });
            } else {
              repairAttempts.push({ index: i, success: false, reason: `empty_vector_attempt_${attempt}` });
            }
          } catch (err) {
            repairAttempts.push({ index: i, success: false, reason: `error_attempt_${attempt}:${(err as any)?.message}` });
          }
        }

        if (!repaired) {
          invalidEntries.push({ index: i, reason: 'empty_or_missing_vector_after_repair', metadata: e?.metadata });
          continue;
        }
      }

      // Final check
      if (Array.isArray(e.vector) && e.vector.length > 0) {
        validEmbeddings.push(e);
      } else {
        invalidEntries.push({ index: i, reason: 'invalid_after_repair', metadata: e?.metadata });
      }
    }

    // Log summary of repairs and invalids
    if (repairAttempts.length > 0) {
      try {
        console.info(`Precog: repair attempts for category='${category}':`, repairAttempts.slice(0, 10));
      } catch (e) {}
    }
    if (invalidEntries.length > 0) {
      try {
        console.warn(`Precog: filtered out ${invalidEntries.length} invalid embeddings for category='${category}'. Sample metadata:`, invalidEntries.slice(0, 5));
      } catch (e) {}
    }

    const existingEmbeddings = this.contextBank.get(category) || [];
    this.contextBank.set(category, [...existingEmbeddings, ...validEmbeddings]);
  }

  /**
   * Get precog system status and statistics
   */
  getSystemStatus(): Record<string, any> {
    return {
      active_agents: Object.values(this.agents).filter(a => a.active).length,
      total_agents: Object.keys(this.agents).length,
      context_banks: Array.from(this.contextBank.keys()),
      total_embeddings: Array.from(this.contextBank.values()).reduce((sum, bank) => sum + bank.length, 0),
      recent_predictions: this.predictionHistory.slice(-10),
      prediction_history_size: this.predictionHistory.length
    };
  }

  /**
   * Semantic search across all context banks
   */
  async searchContext(query: string, topK: number = 5): Promise<Array<{ text: string; similarity: number; category: string }>> {
    const allResults: Array<{ text: string; similarity: number; category: string }> = [];
    
    const entries = Array.from(this.contextBank.entries());
    for (const [category, embeddings] of entries) {
      const results = await this.embeddingEngine.semanticSearch(query, embeddings, topK);
      
      results.forEach(result => {
        allResults.push({
          text: result.embedding.text,
          similarity: result.similarity,
          category
        });
      });
    }
    
    return allResults
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);
  }

  /**
   * Get a summary of the precog system's capabilities
   */
  getCapabilitiesSummary(): Record<string, any> {
    return {
        description: "Precognitive Agent System with semantic search capabilities.",
        agents: Object.values(this.agents).map(agent => ({
            name: agent.name,
            specialty: agent.specialty,
            prediction_horizon: agent.prediction_horizon
        })),
        resources: [
            {
                uri: "precog://search?q={query}&k={topK}",
                description: "Perform a semantic search across the knowledge base."
            }
        ]
    };
  }
}

const precogMetrics = {
    repairAttempts: 0,
    droppedEmbeddings: 0,
    successfulEmbeddings: 0,
};

export function getPrecogMetrics() {
    return precogMetrics;
}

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
export declare const PRECOG_AGENTS: Record<string, PrecogAgent>;
export declare class GeminiEmbeddingEngine {
    private genAI;
    private embeddingModel;
    constructor(apiKey: string);
    /**
     * Generate embeddings for text using Gemini API
     */
    generateEmbedding(text: string): Promise<number[]>;
    /**
     * Generate embeddings for multiple texts in batch
     */
    batchGenerateEmbeddings(texts: string[]): Promise<EmbeddingVector[]>;
    /**
     * Calculate cosine similarity between two embedding vectors
     */
    calculateCosineSimilarity(vectorA: number[], vectorB: number[]): number;
    /**
     * Find most similar embeddings using semantic search
     */
    semanticSearch(queryText: string, embeddingBank: EmbeddingVector[], topK?: number): Promise<Array<{
        embedding: EmbeddingVector;
        similarity: number;
    }>>;
}
export declare class PrecognitiveAgentSystem {
    private embeddingEngine;
    private agents;
    private contextBank;
    private predictionHistory;
    constructor(geminiApiKey: string);
    /**
     * Initialize precog system with historical context
     */
    initializePrecogSystem(context: PrecogContext): Promise<void>;
    /**
     * Generate predictions from all active precog agents
     */
    generatePrecogPredictions(currentContext: string, workspace_state?: Record<string, any>): Promise<PrecogPrediction[]>;
    /**
     * Run individual precog agent analysis
     */
    private runPrecogAgent;
    /**
     * Agatha - Pattern Recognition Precog
     */
    private runAgathaAnalysis;
    /**
     * Arthur - Workflow Optimization Precog
     */
    private runArthurAnalysis;
    /**
     * Dash - Technology Trend Precog
     */
    private runDashAnalysis;
    /**
     * Add new context to the embedding bank
     */
    addContext(category: string, texts: string[]): Promise<void>;
    /**
     * Get precog system status and statistics
     */
    getSystemStatus(): Record<string, any>;
    /**
     * Semantic search across all context banks
     */
    searchContext(query: string, topK?: number): Promise<Array<{
        text: string;
        similarity: number;
        category: string;
    }>>;
    /**
     * Get a summary of the precog system's capabilities
     */
    getCapabilitiesSummary(): Record<string, any>;
}
/**
 * Initialize precog system
 */
export declare function initializePrecogSystem(geminiApiKey: string, initialContext?: PrecogContext): Promise<PrecognitiveAgentSystem>;
/**
 * Generate precog insights for cognitive architect
 */
export declare function generatePrecogInsights(precogSystem: PrecognitiveAgentSystem, context: string, workspaceState?: Record<string, any>): Promise<{
    predictions: PrecogPrediction[];
    insights: string[];
    recommendations: string[];
}>;
/**
 * Create precog context from cognitive architect session
 */
export declare function createPrecogContext(sessionHistory: string[], workspaceState?: Record<string, any>): PrecogContext;
export default PrecognitiveAgentSystem;
//# sourceMappingURL=precog-system.d.ts.map
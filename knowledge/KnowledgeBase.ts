import * as path from 'path';
import { GoogleGenerativeAI } from '@google/generative-ai';
import * as crypto from 'crypto';
import { readLegacyJson, WorkspaceState } from '../src/workflows/workspace-state.js';

/**
 * PersistentKnowledgeBase
 * - Simple, safe, well-typed implementation
 * - Supports embeddings, relationship graph, provenance, snapshotting
 * - Exposes:
 *   - addEntry, getEntry, updateEntry, deleteEntry
 *   - addEmbedding, queryByEmbedding
 *   - graphQuery (simple cypher-like: MATCH ... WHERE n.type='...' RETURN n LIMIT N)
 *   - snapshot
 *   - query (text/tags/type)
 *   - getRelatedEntries, getStats
 */

// -- Types
export interface KnowledgeEntry {
  id: string;
  type: 'fact' | 'pattern' | 'solution' | 'context' | 'relationship' | 'event' | 'problem_decomposition' | 'external_research';
  content: any;
  metadata: {
    timestamp: string;
    source: string;
    confidence: number;
    tags: string[];
    relationships: string[]; // IDs of related entries
    provenance?: {
      createdAt: string;
      createdBy: string;
      source: string;
      version: string;
    };
    originalProblem?: string; // Added for problem decomposition
    query?: string; // Added for external research
  };
}

export interface QueryResult {
  entries: KnowledgeEntry[];
  relevanceScores: number[];
  totalMatches: number;
  queryTime: number;
}

export interface SemanticSearchResult {
  entry: KnowledgeEntry;
  similarity: number;
  embedding: number[];
  semanticContext: string[];
}

export interface VectorSearchOptions {
  query: string;
  topK?: number;
  threshold?: number;
  includeEmbeddings?: boolean;
  semanticBoost?: boolean;
  contextualFilters?: {
    types?: string[];
    tags?: string[];
    timeRange?: { start: Date; end: Date };
    confidenceMin?: number;
  };
}

export interface EmbeddingCache {
  text: string;
  embedding: number[];
  timestamp: number;
  hash: string;
}

interface KnowledgeState {
  entries: KnowledgeEntry[];
  tagIndex?: Record<string, string[]>;
  typeIndex?: Record<string, string[]>;
  relationshipGraph?: Record<string, string[]>;
  embeddings?: Record<string, number[]>;
}

// -- Implementation
export class PersistentKnowledgeBase {
  private state?: WorkspaceState;
  private serialized?: string;
  private cache?: WorkspaceState;
  private readonly dataDir: string;
  private knowledge: Map<string, KnowledgeEntry> = new Map();
  private tagIndex: Map<string, Set<string>> = new Map();
  private typeIndex: Map<string, Set<string>> = new Map();
  private embeddings: Map<string, number[]> = new Map();
  private relationshipGraph: Map<string, Set<string>> = new Map();
  
  // Enhanced semantic search capabilities
  private semanticIndex: Map<string, Set<string>> = new Map();
  private genAI: GoogleGenerativeAI;
  private readonly EMBEDDING_CACHE_TTL = 86400000; // 24 hours
  private readonly EMBEDDING_DIMENSION = 768; // Gemini text-embedding-004 dimension
  private readonly SEMANTIC_SIMILARITY_THRESHOLD = 0.7;

  constructor(dataDir: string = './data/knowledge') {
    this.dataDir = path.resolve(dataDir);
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
  }

  private getStore(): WorkspaceState {
    return this.state ??= new WorkspaceState(`knowledge:${this.dataDir}`, () => {
      const knowledgeFile = path.join(this.dataDir, 'knowledge.json');
      const { entries } = readLegacyJson<{ entries: KnowledgeEntry[] }>(knowledgeFile, { entries: [] });
      if (!Array.isArray(entries) || entries.some(entry => typeof entry?.id !== 'string') ||
          new Set(entries.map(entry => entry.id)).size !== entries.length) {
        throw new Error(`Invalid knowledge entry IDs in ${knowledgeFile}`);
      }
      const indexes = readLegacyJson<Omit<KnowledgeState, 'entries'>>(path.join(this.dataDir, 'index.json'), {});
      return { ...indexes, entries };
    });
  }

  private getCache(): WorkspaceState {
    return this.cache ??= new WorkspaceState(`embedding-cache:${this.dataDir}`, () =>
      readLegacyJson(path.join(this.dataDir, 'embedding_cache.json'), {}));
  }

  private readEmbeddingCache(raw = this.getCache().read()): Record<string, EmbeddingCache> {
    return Object.fromEntries(Object.entries(JSON.parse(raw) as Record<string, EmbeddingCache>)
      .filter(([, entry]) => this.isValidCacheEntry(entry)));
  }

  // Validate cache entry
  private isValidCacheEntry(entry: any): entry is EmbeddingCache {
    return entry && 
           typeof entry.text === 'string' &&
           Array.isArray(entry.embedding) &&
           typeof entry.timestamp === 'number' &&
           typeof entry.hash === 'string' &&
           Date.now() - entry.timestamp < this.EMBEDDING_CACHE_TTL;
  }

  private normalizeTextInput(input: any): string {
    if (input === undefined || input === null) {
      return '';
    }

    if (typeof input === 'string') {
      return input;
    }

    if (typeof input === 'object') {
      try {
        return JSON.stringify(input);
      } catch (error) {
        console.warn('Failed to stringify text input for embeddings, coercing to string.', error);
        return String(input);
      }
    }

    return String(input);
  }

  // Generate text hash for caching
  private generateTextHash(text: any): string {
    const normalized = this.normalizeTextInput(text);
    return crypto.createHash('sha256').update(normalized).digest('hex');
  }

  // Generate embeddings using Gemini AI
  private async generateEmbedding(text: any): Promise<number[]> {
    const normalized = this.normalizeTextInput(text);

    if (!normalized.trim()) {
      return new Array(this.EMBEDDING_DIMENSION).fill(0);
    }

    const hash = this.generateTextHash(normalized);
    
    // Check cache first
    const cached = this.readEmbeddingCache()[hash];
    if (cached && this.isValidCacheEntry(cached)) {
      return cached.embedding;
    }

    try {
      const model = this.genAI.getGenerativeModel({ model: 'text-embedding-004' });
      const result = await model.embedContent(normalized);
      const embedding = result.embedding.values || [];
      
      // Cache the result
      const cacheEntry: EmbeddingCache = {
        text: normalized,
        embedding,
        timestamp: Date.now(),
        hash
      };
      
      this.getCache().mutate(current => ({
        next: JSON.stringify({ ...this.readEmbeddingCache(current), [hash]: cacheEntry }),
        result: undefined,
      }));
      
      return embedding;
    } catch (error) {
      console.warn('Failed to generate embedding:', error);
      // Return zero vector as fallback
      return new Array(this.EMBEDDING_DIMENSION).fill(0);
    }
  }

  // Calculate cosine similarity between vectors
  private calculateCosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0;
    
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
    
    if (magnitudeA === 0 || magnitudeB === 0) return 0;
    
    return dotProduct / (magnitudeA * magnitudeB);
  }

  // Extract semantic context from entry
  private extractSemanticContext(entry: KnowledgeEntry): string[] {
    const context: string[] = [];
    
    // Add content text
    context.push(this.normalizeTextInput(entry.content));
    
    // Add metadata
    context.push(...entry.metadata.tags);
    context.push(entry.type);
    context.push(entry.metadata.source);
    
    return context.filter(Boolean);
  }

  private refreshKnowledge(raw = this.getStore().read()): void {
    if (raw === this.serialized) return;
    const state = JSON.parse(raw) as KnowledgeState;
    const index = (entries: Record<string, string[]> = {}) =>
      new Map(Object.entries(entries).map(([key, values]) => [key, new Set(values)]));
    this.knowledge = new Map(state.entries.map(entry => [entry.id, entry]));
    this.tagIndex = index(state.tagIndex);
    this.typeIndex = index(state.typeIndex);
    this.relationshipGraph = index(state.relationshipGraph);
    this.embeddings = new Map(Object.entries(state.embeddings ?? {}).map(([id, values]) => [id, values.map(Number)]));
    if (!this.tagIndex.size || !this.typeIndex.size) {
      for (const entry of this.knowledge.values()) this.updateIndices(entry);
    }
    this.semanticIndex.clear();
    for (const id of this.embeddings.keys()) {
      const entry = this.knowledge.get(id);
      if (entry) this.indexEmbedding(entry);
    }
    this.serialized = raw;
  }

  private changeKnowledge<T>(operation: () => T): T {
    try {
      return this.getStore().mutate(current => {
        this.refreshKnowledge(current);
        const result = operation();
        const index = (entries: Map<string, Set<string>>) =>
          Object.fromEntries([...entries].map(([key, values]) => [key, [...values]]));
        const next = JSON.stringify({
          entries: [...this.knowledge.values()],
          tagIndex: index(this.tagIndex),
          typeIndex: index(this.typeIndex),
          relationshipGraph: index(this.relationshipGraph),
          embeddings: Object.fromEntries(this.embeddings),
        } satisfies KnowledgeState);
        this.serialized = next;
        return { next, result };
      });
    } catch (error) {
      this.serialized = undefined;
      throw error;
    }
  }

  private updateIndices(entry: KnowledgeEntry) {
    // tags
    for (const t of entry.metadata.tags || []) {
      if (!this.tagIndex.has(t)) this.tagIndex.set(t, new Set());
      this.tagIndex.get(t)!.add(entry.id);
    }
    // type
    if (!this.typeIndex.has(entry.type)) this.typeIndex.set(entry.type, new Set());
    this.typeIndex.get(entry.type)!.add(entry.id);
    // relationships
    if (!this.relationshipGraph.has(entry.id)) this.relationshipGraph.set(entry.id, new Set());
    for (const rid of entry.metadata.relationships || []) {
      this.relationshipGraph.get(entry.id)!.add(rid);
      if (!this.relationshipGraph.has(rid)) this.relationshipGraph.set(rid, new Set());
      this.relationshipGraph.get(rid)!.add(entry.id);
    }
  }

  private purgeEntryFromSemanticIndex(entryId: string) {
    for (const [keyword, ids] of this.semanticIndex.entries()) {
      ids.delete(entryId);
      if (ids.size === 0) {
        this.semanticIndex.delete(keyword);
      }
    }
  }

  private removeEntryFromIndices(entry: KnowledgeEntry) {
    for (const tag of entry.metadata.tags || []) {
      const tagSet = this.tagIndex.get(tag);
      if (tagSet) {
        tagSet.delete(entry.id);
        if (tagSet.size === 0) {
          this.tagIndex.delete(tag);
        }
      }
    }

    const typeSet = this.typeIndex.get(entry.type);
    if (typeSet) {
      typeSet.delete(entry.id);
      if (typeSet.size === 0) {
        this.typeIndex.delete(entry.type);
      }
    }

    const existingRelationships = this.relationshipGraph.get(entry.id);
    if (existingRelationships) {
      for (const relatedId of existingRelationships) {
        const relatedSet = this.relationshipGraph.get(relatedId);
        if (relatedSet) {
          relatedSet.delete(entry.id);
          if (relatedSet.size === 0) {
            this.relationshipGraph.delete(relatedId);
          }
        }
      }
    }
    this.relationshipGraph.delete(entry.id);

    this.embeddings.delete(entry.id);
    this.purgeEntryFromSemanticIndex(entry.id);
  }

  // --- Basic CRUD
  async addEntry(entry: Omit<KnowledgeEntry, 'id'>): Promise<string> {
    const id = `kb_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
    const full: KnowledgeEntry = {
      ...entry,
      id,
      metadata: {
        ...entry.metadata,
        timestamp: new Date().toISOString(),
        provenance: entry.metadata?.provenance ? { ...entry.metadata.provenance } : undefined,
        tags: (entry.metadata.tags || []).map(t => String(t).toLowerCase()) // Ensure tags are lowercase
      }
    };
    this.changeKnowledge(() => {
      this.knowledge.set(id, full);
      this.updateIndices(full);
    });
    await this.generateAndStoreEmbedding(full);
    return id;
  }

  private indexEmbedding(entry: KnowledgeEntry): void {
    for (const keyword of this.extractKeywords(this.extractSemanticContext(entry).join(' '))) {
      if (!this.semanticIndex.has(keyword)) this.semanticIndex.set(keyword, new Set());
      this.semanticIndex.get(keyword)!.add(entry.id);
    }
  }

  private async generateAndStoreEmbedding(entry: KnowledgeEntry): Promise<void> {
    const text = this.extractSemanticContext(entry).join(' ');
    if (!text.trim()) return;
    const embedding = await this.generateEmbedding(text);
    this.changeKnowledge(() => {
      // A later write or deletion may have happened while the provider was running.
      if (JSON.stringify(this.knowledge.get(entry.id)) !== JSON.stringify(entry)) return;
      this.embeddings.set(entry.id, embedding);
      this.indexEmbedding(entry);
    });
  }

  // Extract keywords from text for semantic indexing
  private extractKeywords(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 2)
      .filter((word, index, arr) => arr.indexOf(word) === index) // Remove duplicates
      .slice(0, 50); // Limit to 50 keywords
  }

  getEntry(id: string): KnowledgeEntry | undefined {
    this.refreshKnowledge();
    return this.knowledge.get(id);
  }

  async updateEntry(id: string, updates: Partial<KnowledgeEntry>): Promise<KnowledgeEntry> {
    const updated = this.changeKnowledge(() => {
      const existing = this.knowledge.get(id);
      if (!existing) {
        throw new Error(`Unknown entry id: ${id}`);
      }

      const mergedMetadata = {
        ...existing.metadata,
        ...(updates.metadata || {})
      };

      // Normalize tags
      const nextTags = mergedMetadata.tags !== undefined ? mergedMetadata.tags : existing.metadata.tags || [];
      const normalizedTags = Array.isArray(nextTags) ? nextTags : [nextTags];
      mergedMetadata.tags = normalizedTags
        .filter(tag => tag !== undefined && tag !== null)
        .map(tag => String(tag).toLowerCase());

      // Normalize relationships
      const nextRelationships = mergedMetadata.relationships !== undefined ? mergedMetadata.relationships : existing.metadata.relationships || [];
      const normalizedRelationships = Array.isArray(nextRelationships) ? nextRelationships : [nextRelationships];
      mergedMetadata.relationships = normalizedRelationships
        .filter(rel => rel !== undefined && rel !== null)
        .map(rel => String(rel));

      mergedMetadata.timestamp = new Date().toISOString();

      const merged: KnowledgeEntry = {
        ...existing,
        ...updates,
        id,
        content: updates.content !== undefined ? updates.content : existing.content,
        type: updates.type ?? existing.type,
        metadata: mergedMetadata
      };

      this.removeEntryFromIndices(existing);
      this.knowledge.set(id, merged);
      this.updateIndices(merged);
      return merged;
    });
    await this.generateAndStoreEmbedding(updated);
    return updated;
  }

  deleteEntry(id: string): boolean {
    return this.changeKnowledge(() => {
      const entry = this.knowledge.get(id);
      if (!entry) return false;
      this.knowledge.delete(id);
      this.removeEntryFromIndices(entry);
      return true;
    });
  }

  // --- Embedding functions
  addEmbedding(id: string, vector: number[]) {
    this.changeKnowledge(() => {
      const entry = this.knowledge.get(id);
      if (!entry) throw new Error('Unknown entry id');
      this.embeddings.set(id, vector.map(Number));
      this.indexEmbedding(entry);
    });
  }

  // cosine similarity + optional relationship boost
  queryByEmbedding(vector: number[], topK: number = 5, includeRelationships: boolean = true): { id: string; score: number; relationships: string[] }[] {
    this.refreshKnowledge();
    const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * (b[i] || 0), 0);
    const norm = (a: number[]) => Math.sqrt(a.reduce((s, v) => s + v*v, 0));
    const vnorm = norm(vector) || 1;
    const out: { id: string; score: number; relationships: string[] }[] = [];
    for (const [id, vec] of this.embeddings.entries()) {
      const score = dot(vector, vec) / (vnorm * (norm(vec) || 1));
      let boosted = score;
      if (includeRelationships) {
        const relCount = (this.relationshipGraph.get(id) || new Set()).size;
        boosted = score + Math.log(relCount + 1) * 0.08; // small boost
      }
      out.push({ id, score: Math.max(0, Math.min(1, boosted)), relationships: Array.from(this.relationshipGraph.get(id) || []) });
    }
    return out.sort((a,b) => b.score - a.score).slice(0, topK);
  }

  // --- Simple text/tag/type query
  query(options: { text?: string; tags?: string[]; type?: string; minConfidence?: number; limit?: number }): QueryResult {
    this.refreshKnowledge();
    const start = Date.now();
    let candidates = Array.from(this.knowledge.values());
    if (options.type) candidates = candidates.filter(e => e.type === options.type);
    if (options.minConfidence !== undefined) candidates = candidates.filter(e => e.metadata.confidence >= options.minConfidence!);
    if (options.tags && options.tags.length) candidates = candidates.filter(e => options.tags!.some(t => e.metadata.tags.includes(t)));
    if (options.text && typeof options.text === 'string') {
      const q = options.text.toLowerCase();
      candidates = candidates.filter(e =>
        JSON.stringify(e.content).toLowerCase().includes(q) ||
        (e.metadata.tags || []).join(' ').toLowerCase().includes(q)
      );
    }
    // basic relevance: confidence + simple text matches
    const scores = candidates.map(e => {
      let s = e.metadata.confidence || 0;
      if (options.text && typeof options.text === 'string') {
        const matches = (JSON.stringify(e.content).toLowerCase().match(new RegExp(options.text!.toLowerCase(), 'g')) || []).length;
        s += Math.min(0.5, matches * 0.1);
      }
      if (options.tags) {
        const tm = options.tags!.filter(t => e.metadata.tags.includes(t)).length;
        s += Math.min(0.5, tm * 0.15);
      }
      return Math.min(1, s);
    });
    // sort
    const idx = scores.map((s,i) => ({ s,i })).sort((a,b) => b.s - a.s).map(x => x.i);
    const final = idx.map(i => candidates[i]).slice(0, options.limit || 50);
    const finalScores = idx.map(i => scores[i]).slice(0, options.limit || 50);
    return { entries: final, relevanceScores: finalScores, totalMatches: candidates.length, queryTime: Date.now() - start };
  }

  // Enhanced semantic search with vector embeddings
  async semanticSearch(options: VectorSearchOptions): Promise<SemanticSearchResult[]> {
    this.refreshKnowledge();
    const {
      query,
      topK = 10,
      threshold = this.SEMANTIC_SIMILARITY_THRESHOLD,
      includeEmbeddings = false,
      semanticBoost = true,
      contextualFilters
    } = options;

    try {
      // Generate embedding for the query
      const normalizedQuery = this.normalizeTextInput(query);
      const queryEmbedding = await this.generateEmbedding(normalizedQuery);
      const results: SemanticSearchResult[] = [];

      // Calculate similarity scores for all entries with embeddings
      for (const [id, embedding] of this.embeddings.entries()) {
        const entry = this.knowledge.get(id);
        if (!entry) continue;

        // Apply contextual filters
        if (contextualFilters) {
          if (contextualFilters.types && !contextualFilters.types.includes(entry.type)) continue;
          if (contextualFilters.tags && !contextualFilters.tags.some(tag => entry.metadata.tags.includes(tag))) continue;
          if (contextualFilters.confidenceMin && entry.metadata.confidence < contextualFilters.confidenceMin) continue;
          if (contextualFilters.timeRange) {
            const entryTime = new Date(entry.metadata.timestamp);
            if (entryTime < contextualFilters.timeRange.start || entryTime > contextualFilters.timeRange.end) continue;
          }
        }

        const similarity = this.calculateCosineSimilarity(queryEmbedding, embedding);
        
        if (similarity >= threshold) {
          const semanticContext = this.extractSemanticContext(entry);
          const result: SemanticSearchResult = {
            entry,
            similarity,
            embedding: includeEmbeddings ? embedding : [],
            semanticContext
          };

          results.push(result);
        }
      }

      // Sort by similarity score (descending)
      results.sort((a, b) => b.similarity - a.similarity);

      return results.slice(0, topK);
    } catch (error) {
      console.warn('Semantic search failed, falling back to text search:', error);
      // Fallback to traditional text search
  const fallbackQuery = this.normalizeTextInput(query);
  const fallbackResults = this.query({ text: fallbackQuery, limit: topK });
      return fallbackResults.entries.map(entry => ({
        entry,
        similarity: 0.5, // Default similarity for fallback
        embedding: [],
        semanticContext: this.extractSemanticContext(entry)
      }));
    }
  }

  // Find similar entries based on vector similarity
  async findSimilarEntries(entryId: string, limit: number = 5): Promise<SemanticSearchResult[]> {
    this.refreshKnowledge();
    const entry = this.knowledge.get(entryId);
    const embedding = this.embeddings.get(entryId);
    
    if (!entry || !embedding) {
      return [];
    }

    const results: SemanticSearchResult[] = [];
    
    for (const [id, otherEmbedding] of this.embeddings.entries()) {
      if (id === entryId) continue; // Skip self
      
      const otherEntry = this.knowledge.get(id);
      if (!otherEntry) continue;
      
      const similarity = this.calculateCosineSimilarity(embedding, otherEmbedding);
      
      if (similarity >= this.SEMANTIC_SIMILARITY_THRESHOLD) {
        results.push({
          entry: otherEntry,
          similarity,
          embedding: [],
          semanticContext: this.extractSemanticContext(otherEntry)
        });
      }
    }
    
    return results
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
  }

  // Get semantic clusters of related entries
  async getSemanticClusters(minClusterSize: number = 3): Promise<SemanticSearchResult[][]> {
    this.refreshKnowledge();
    const clusters: SemanticSearchResult[][] = [];
    const processed = new Set<string>();
    
    for (const [id, embedding] of this.embeddings.entries()) {
      if (processed.has(id)) continue;
      
      const cluster: SemanticSearchResult[] = [];
      const entry = this.knowledge.get(id);
      if (!entry) continue;
      
      cluster.push({
        entry,
        similarity: 1.0,
        embedding: [],
        semanticContext: this.extractSemanticContext(entry)
      });
      processed.add(id);
      
      // Find similar entries for this cluster
      for (const [otherId, otherEmbedding] of this.embeddings.entries()) {
        if (processed.has(otherId)) continue;
        
        const similarity = this.calculateCosineSimilarity(embedding, otherEmbedding);
        
        if (similarity >= this.SEMANTIC_SIMILARITY_THRESHOLD) {
          const otherEntry = this.knowledge.get(otherId);
          if (otherEntry) {
            cluster.push({
              entry: otherEntry,
              similarity,
              embedding: [],
              semanticContext: this.extractSemanticContext(otherEntry)
            });
            processed.add(otherId);
          }
        }
      }
      
      if (cluster.length >= minClusterSize) {
        clusters.push(cluster.sort((a, b) => b.similarity - a.similarity));
      }
    }
    
    return clusters.sort((a, b) => b.length - a.length);
  }

  /**
   * Advanced semantic clustering with hierarchical analysis
   */
  async getAdvancedSemanticClusters(options: {
    minClusterSize?: number;
    maxClusters?: number;
    similarityThreshold?: number;
    useHierarchical?: boolean;
    crossReferenceValidation?: boolean;
  } = {}): Promise<{
    clusters: SemanticSearchResult[][];
    hierarchy: Map<string, string[]>;
    crossReferences: Map<string, { validated: boolean; confidence: number; relatedClusters: string[] }>;
    metrics: {
      totalClusters: number;
      averageClusterSize: number;
      silhouetteScore: number;
      crossReferenceAccuracy: number;
    };
  }> {
    this.refreshKnowledge();
    const {
      minClusterSize = 3,
      maxClusters = 20,
      similarityThreshold = this.SEMANTIC_SIMILARITY_THRESHOLD,
      useHierarchical = true,
      crossReferenceValidation = true
    } = options;

    const allEntries = Array.from(this.knowledge.values());
    const embeddings = new Map<string, number[]>();
    
    // Prepare embeddings
    for (const entry of allEntries) {
      const embedding = this.embeddings.get(entry.id);
      if (embedding) {
        embeddings.set(entry.id, embedding);
      }
    }

    // Hierarchical clustering using Ward's method
    const clusters = useHierarchical 
      ? await this.performHierarchicalClustering(allEntries, embeddings, minClusterSize, maxClusters, similarityThreshold)
      : await this.performKMeansClustering(allEntries, embeddings, maxClusters, similarityThreshold);

    // Build hierarchy map
    const hierarchy = new Map<string, string[]>();
    clusters.forEach((cluster, index) => {
      const clusterKey = `cluster_${index}`;
      hierarchy.set(clusterKey, cluster.map(item => item.entry.id));
    });

    // Cross-reference validation
    const crossReferences = crossReferenceValidation 
      ? await this.validateCrossReferences(clusters)
      : new Map();

    // Calculate metrics
    const metrics = this.calculateClusteringMetrics(clusters, embeddings);

    return {
      clusters,
      hierarchy,
      crossReferences,
      metrics
    };
  }

  /**
   * Hierarchical clustering implementation
   */
  private async performHierarchicalClustering(
    entries: KnowledgeEntry[],
    embeddings: Map<string, number[]>,
    minClusterSize: number,
    maxClusters: number,
    threshold: number
  ): Promise<SemanticSearchResult[][]> {
    const clusters: SemanticSearchResult[][] = [];
    const processed = new Set<string>();
    
    // Create initial clusters (each entry is its own cluster)
    const initialClusters = entries
      .filter(entry => embeddings.has(entry.id))
      .map(entry => [{
        entry,
        similarity: 1.0,
        embedding: embeddings.get(entry.id)!,
        semanticContext: this.extractSemanticContext(entry)
      }]);

    let currentClusters = [...initialClusters];

    // Merge clusters iteratively
    while (currentClusters.length > maxClusters) {
      let bestMerge = { i: -1, j: -1, similarity: -1 };
      
      // Find best pair to merge
      for (let i = 0; i < currentClusters.length; i++) {
        for (let j = i + 1; j < currentClusters.length; j++) {
          const similarity = this.calculateClusterSimilarity(currentClusters[i], currentClusters[j]);
          if (similarity > bestMerge.similarity) {
            bestMerge = { i, j, similarity };
          }
        }
      }

      if (bestMerge.similarity < threshold) break;

      // Merge clusters
      const mergedCluster = [...currentClusters[bestMerge.i], ...currentClusters[bestMerge.j]];
      currentClusters = currentClusters.filter((_, index) => index !== bestMerge.i && index !== bestMerge.j);
      currentClusters.push(mergedCluster);
    }

    return currentClusters.filter(cluster => cluster.length >= minClusterSize);
  }

  /**
   * K-means clustering implementation
   */
  private async performKMeansClustering(
    entries: KnowledgeEntry[],
    embeddings: Map<string, number[]>,
    k: number,
    threshold: number
  ): Promise<SemanticSearchResult[][]> {
    const validEntries = entries.filter(entry => embeddings.has(entry.id));
    if (validEntries.length < k) {
      k = Math.max(1, validEntries.length);
    }

    // Initialize centroids randomly
    const centroids: number[][] = [];
    const shuffled = [...validEntries].sort(() => Math.random() - 0.5);
    for (let i = 0; i < k; i++) {
      centroids.push([...embeddings.get(shuffled[i].id)!]);
    }

    let assignments = new Array(validEntries.length).fill(0);
    let converged = false;
    let iterations = 0;
    const maxIterations = 100;

    while (!converged && iterations < maxIterations) {
      const newAssignments = new Array(validEntries.length);
      
      // Assign each point to nearest centroid
      for (let i = 0; i < validEntries.length; i++) {
        const embedding = embeddings.get(validEntries[i].id)!;
        let bestCluster = 0;
        let bestDistance = Infinity;
        
        for (let j = 0; j < k; j++) {
          const distance = 1 - this.calculateCosineSimilarity(embedding, centroids[j]);
          if (distance < bestDistance) {
            bestDistance = distance;
            bestCluster = j;
          }
        }
        
        newAssignments[i] = bestCluster;
      }

      // Check convergence
      converged = newAssignments.every((assignment, i) => assignment === assignments[i]);
      assignments = newAssignments;

      // Update centroids
      if (!converged) {
        for (let j = 0; j < k; j++) {
          const clusterPoints = validEntries
            .filter((_, i) => assignments[i] === j)
            .map(entry => embeddings.get(entry.id)!);
          
          if (clusterPoints.length > 0) {
            const newCentroid = new Array(clusterPoints[0].length).fill(0);
            for (const point of clusterPoints) {
              for (let dim = 0; dim < point.length; dim++) {
                newCentroid[dim] += point[dim];
              }
            }
            for (let dim = 0; dim < newCentroid.length; dim++) {
              newCentroid[dim] /= clusterPoints.length;
            }
            centroids[j] = newCentroid;
          }
        }
      }
      
      iterations++;
    }

    // Build result clusters
    const clusters: SemanticSearchResult[][] = [];
    for (let j = 0; j < k; j++) {
      const clusterEntries = validEntries
        .map((entry, i) => ({ entry, index: i }))
        .filter(({ index }) => assignments[index] === j)
        .map(({ entry }) => ({
          entry,
          similarity: this.calculateCosineSimilarity(embeddings.get(entry.id)!, centroids[j]),
          embedding: embeddings.get(entry.id)!,
          semanticContext: this.extractSemanticContext(entry)
        }));
      
      if (clusterEntries.length > 0) {
        clusterEntries.sort((a, b) => b.similarity - a.similarity);
        clusters.push(clusterEntries);
      }
    }

    return clusters;
  }

  /**
   * Calculate similarity between two clusters
   */
  private calculateClusterSimilarity(cluster1: SemanticSearchResult[], cluster2: SemanticSearchResult[]): number {
    let totalSimilarity = 0;
    let count = 0;
    
    for (const item1 of cluster1) {
      for (const item2 of cluster2) {
        totalSimilarity += this.calculateCosineSimilarity(item1.embedding, item2.embedding);
        count++;
      }
    }
    
    return count > 0 ? totalSimilarity / count : 0;
  }

  /**
   * Validate cross-references between clusters
   */
  private async validateCrossReferences(
    clusters: SemanticSearchResult[][]
  ): Promise<Map<string, { validated: boolean; confidence: number; relatedClusters: string[] }>> {
    const crossReferences = new Map<string, { validated: boolean; confidence: number; relatedClusters: string[] }>();
    
    for (let i = 0; i < clusters.length; i++) {
      const cluster = clusters[i];
      const clusterKey = `cluster_${i}`;
      
      for (const item of cluster) {
        const entry = item.entry;
        const relatedClusters: string[] = [];
        let totalConfidence = 0;
        let validationCount = 0;
        
        // Check relationships with other clusters
        for (let j = 0; j < clusters.length; j++) {
          if (i === j) continue;
          
          const otherCluster = clusters[j];
          const otherClusterKey = `cluster_${j}`;
          
          // Check if entry has relationships with entries in other clusters
          const hasRelationship = entry.metadata.relationships.some(relId => 
            otherCluster.some(otherItem => otherItem.entry.id === relId)
          );
          
          if (hasRelationship) {
            relatedClusters.push(otherClusterKey);
            
            // Calculate confidence based on semantic similarity and explicit relationships
            const maxSimilarity = Math.max(...otherCluster.map(otherItem => 
              this.calculateCosineSimilarity(item.embedding, otherItem.embedding)
            ));
            
            totalConfidence += maxSimilarity;
            validationCount++;
          }
        }
        
        const averageConfidence = validationCount > 0 ? totalConfidence / validationCount : 0;
        const validated = averageConfidence > 0.6 && relatedClusters.length > 0;
        
        crossReferences.set(entry.id, {
          validated,
          confidence: averageConfidence,
          relatedClusters
        });
      }
    }
    
    return crossReferences;
  }

  /**
   * Calculate clustering quality metrics
   */
  private calculateClusteringMetrics(
    clusters: SemanticSearchResult[][],
    embeddings: Map<string, number[]>
  ): {
    totalClusters: number;
    averageClusterSize: number;
    silhouetteScore: number;
    crossReferenceAccuracy: number;
  } {
    const totalClusters = clusters.length;
    const totalEntries = clusters.reduce((sum, cluster) => sum + cluster.length, 0);
    const averageClusterSize = totalEntries / totalClusters;
    
    // Calculate silhouette score
    let silhouetteSum = 0;
    let silhouetteCount = 0;
    
    for (let i = 0; i < clusters.length; i++) {
      const cluster = clusters[i];
      
      for (const item of cluster) {
        // Calculate average intra-cluster distance
        let intraClusterDistance = 0;
        for (const otherItem of cluster) {
          if (item.entry.id !== otherItem.entry.id) {
            intraClusterDistance += 1 - this.calculateCosineSimilarity(item.embedding, otherItem.embedding);
          }
        }
        intraClusterDistance /= Math.max(1, cluster.length - 1);
        
        // Calculate minimum average inter-cluster distance
        let minInterClusterDistance = Infinity;
        for (let j = 0; j < clusters.length; j++) {
          if (i === j) continue;
          
          let interClusterDistance = 0;
          for (const otherItem of clusters[j]) {
            interClusterDistance += 1 - this.calculateCosineSimilarity(item.embedding, otherItem.embedding);
          }
          interClusterDistance /= clusters[j].length;
          
          minInterClusterDistance = Math.min(minInterClusterDistance, interClusterDistance);
        }
        
        // Calculate silhouette coefficient
        const silhouette = (minInterClusterDistance - intraClusterDistance) / 
          Math.max(intraClusterDistance, minInterClusterDistance);
        
        silhouetteSum += silhouette;
        silhouetteCount++;
      }
    }
    
    const silhouetteScore = silhouetteCount > 0 ? silhouetteSum / silhouetteCount : 0;
    
    // Calculate cross-reference accuracy (simplified)
    let correctReferences = 0;
    let totalReferences = 0;
    
    for (const cluster of clusters) {
      for (const item of cluster) {
        const relationships = item.entry.metadata.relationships;
        totalReferences += relationships.length;
        
        // Count how many relationships point to entries in semantically similar clusters
        for (const relId of relationships) {
          for (const otherCluster of clusters) {
            if (otherCluster === cluster) continue;
            
            const hasRelatedEntry = otherCluster.some(otherItem => otherItem.entry.id === relId);
            if (hasRelatedEntry) {
              const avgSimilarity = this.calculateClusterSimilarity([item], otherCluster);
              if (avgSimilarity > 0.5) {
                correctReferences++;
              }
            }
          }
        }
      }
    }
    
    const crossReferenceAccuracy = totalReferences > 0 ? correctReferences / totalReferences : 1.0;
    
    return {
      totalClusters,
      averageClusterSize,
      silhouetteScore,
      crossReferenceAccuracy
    };
  }

  /**
   * Get all entries from the knowledge base
   */
  async getAllEntries(): Promise<KnowledgeEntry[]> {
    this.refreshKnowledge();
    return Array.from(this.knowledge.values());
  }

  /**
   * Get embedding cache size
   */
  getEmbeddingCacheSize(): number {
    return Object.keys(this.readEmbeddingCache()).length;
  }

  /**
   * Get semantic index size
   */
  getSemanticIndexSize(): number {
    this.refreshKnowledge();
    return this.semanticIndex.size;
  }

  // --- Graph query: Cypher-like API
  // Supports:
  // - MATCH (n:Type)-[r:REL_TYPE]->(m:OtherType) WHERE n.prop = 'value' AND m.tag CONTAINS 'tag' RETURN n.id, m.content LIMIT 10
  // - MATCH (n) WHERE n.type='solution' RETURN n LIMIT 10
  // - MATCH (n)-[:RELATED_TO]->(m) WHERE n.tags CONTAINS 'xyz' RETURN n, m LIMIT 20
  graphQuery(q: string): { nodes: KnowledgeEntry[]; edges: Array<{ from: string; to: string; type: string; properties?: any }>; results: any[] } {
    this.refreshKnowledge();
    const allNodes: KnowledgeEntry[] = Array.from(this.knowledge.values());
    const results: any[] = [];
    const edges: Array<{ from: string; to: string; type: string; properties?: any }> = [];
    const matchedNodes = new Map<string, KnowledgeEntry>();
    let limit = 50; // Declare limit outside try block

    try {
      const matchClause = q.match(/MATCH\s+\((?<node1>\w+)(?::(?<type1>\w+))?\)(?:(?:\s*-\s*\[(?<relVar>\w*)(?::(?<relType>\w+))?\]\s*->\s*\((?<node2>\w+)(?::(?<type2>\w+))?\))|(?:\s*<-\s*\[(?<relVarRev>\w*)(?::(?<relTypeRev>\w+))?\]\s*-\s*\((?<node2Rev>\w+)(?::(?<type2Rev>\w+))?\)))?/i);
      const whereClause = q.match(/WHERE\s+(.+?)(?:\s+RETURN|\s+LIMIT|$)/i);
      const returnClause = q.match(/RETURN\s+(.+?)(?:\s+LIMIT|$)/i);
      const limitClause = q.match(/LIMIT\s+(\d+)/i);

      limit = limitClause ? Number(limitClause[1]) : 50;
      const returnProps = returnClause ? returnClause[1].split(',').map(s => s.trim()) : ['n'];

      let candidateNodes: KnowledgeEntry[] = allNodes;

      // Apply initial MATCH filters (type)
      if (matchClause?.groups?.type1) {
        // Adding non-null assertion as TypeScript struggles to infer non-nullability here
        candidateNodes = candidateNodes.filter(n => n.type === matchClause.groups!.type1);
      }

      // Apply WHERE clause filters
      if (whereClause) {
        const whereConditions = this.parseWhereClause(whereClause[1]);
        candidateNodes = candidateNodes.filter(entry => this.evaluateConditions(entry, whereConditions));
      }

      // Process relationships if present
      if (matchClause?.groups && (matchClause.groups.node2 || matchClause.groups.node2Rev)) {
        const node1Var = matchClause.groups!.node1; // Use non-null assertion
        const node2Var = matchClause.groups!.node2 || matchClause.groups!.node2Rev; // Use non-null assertion
        const relType = matchClause.groups!.relType || matchClause.groups!.relTypeRev || 'RELATED_TO'; // Use non-null assertion
        const isReverse = !!matchClause.groups!.node2Rev; // Use non-null assertion

        for (const n1 of candidateNodes) {
          const neighbors = Array.from(this.relationshipGraph.get(n1.id) || []);
          for (const n2Id of neighbors) {
            const n2 = this.knowledge.get(n2Id);
            if (!n2) continue;

            // Apply type filter for node2 if specified
            if (matchClause.groups!.type2 && n2.type !== matchClause.groups!.type2) continue; // Use non-null assertion
            if (matchClause.groups!.type2Rev && n2.type !== matchClause.groups!.type2Rev) continue; // Use non-null assertion

            // Ensure the relationship direction matches (if specified)
            // For now, our graph is undirected, so we just check existence.
            // A more advanced graph would store directed edges.

            matchedNodes.set(n1.id, n1);
            matchedNodes.set(n2.id, n2);
            
            const edge = isReverse ? { from: n2.id, to: n1.id, type: relType } : { from: n1.id, to: n2.id, type: relType };
            if (!edges.some(e => e.from === edge.from && e.to === edge.to && e.type === edge.type)) {
              edges.push(edge);
            }

            // Collect results based on RETURN clause
            const resultRow: any = {};
            if (returnProps.includes(node1Var)) resultRow[node1Var] = n1;
            if (returnProps.includes(node2Var)) resultRow[node2Var] = n2;
            this.extractReturnProperties(resultRow, n1, node1Var, returnProps);
            this.extractReturnProperties(resultRow, n2, node2Var, returnProps);
            results.push(resultRow);

            if (results.length >= limit) break;
          }
          if (results.length >= limit) break;
        }
      } else {
        // No relationship pattern: return nodes that match WHERE
        for (const entry of candidateNodes) {
          matchedNodes.set(entry.id, entry);
          const resultRow: any = {};
          this.extractReturnProperties(resultRow, entry, matchClause?.groups?.node1 || 'n', returnProps);
          results.push(resultRow);
          if (results.length >= limit) break;
        }
        // Add edges among returned nodes from relationshipGraph
        const returnedIds = new Set(matchedNodes.keys());
        for (const nid of returnedIds) {
          for (const toId of this.relationshipGraph.get(nid) || []) {
            if (returnedIds.has(toId)) {
              const edge = { from: nid, to: toId, type: 'RELATED_TO' };
              if (!edges.some(e => e.from === edge.from && e.to === edge.to && e.type === edge.type)) {
                edges.push(edge);
              }
            }
          }
        }
      }
    } catch (e) {
      console.warn('graphQuery parse/exec error:', e);
    }

    // Ensure unique nodes and limit
    const uniqueNodes = Array.from(matchedNodes.values()).slice(0, 1000);
    return { nodes: uniqueNodes, edges, results: results.slice(0, limit) };
  }

  private parseWhereClause(whereString: string): Array<{ varName: string; field: string; op: 'EQUAL' | 'CONTAINS' | 'GT' | 'LT'; value: any; logicalOp?: 'AND' | 'OR' }> {
    const conditions: Array<{ varName: string; field: string; op: 'EQUAL' | 'CONTAINS' | 'GT' | 'LT'; value: any; logicalOp?: 'AND' | 'OR' }> = [];
    const parts = whereString.split(/\s+(AND|OR)\s+/i);

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.toLowerCase() === 'and' || part.toLowerCase() === 'or') {
        conditions[conditions.length - 1].logicalOp = part.toUpperCase() as 'AND' | 'OR';
        continue;
      }

      const condMatch = part.match(/(\w+)\.(\w+)\s*(?:(=)|(CONTAINS)|(>)|(<))\s*(?:'([^']*)'|"([^"]*)"|(\d+\.?\d*))/i);
      if (condMatch) {
        const [, varName, field, eq, contains, gt, lt, sQuoteVal, dQuoteVal, numVal] = condMatch;
        let op: 'EQUAL' | 'CONTAINS' | 'GT' | 'LT';
        let value: any;

        if (eq) op = 'EQUAL';
        else if (contains) op = 'CONTAINS';
        else if (gt) op = 'GT';
        else if (lt) op = 'LT';
        else throw new Error(`Unknown operator in WHERE clause: ${part}`);

        if (sQuoteVal !== undefined) value = sQuoteVal;
        else if (dQuoteVal !== undefined) value = dQuoteVal;
        else if (numVal !== undefined) value = Number(numVal);
        else throw new Error(`Unknown value type in WHERE clause: ${part}`);

        conditions.push({ varName, field, op, value });
      } else {
        console.warn(`Could not parse WHERE condition: ${part}`);
      }
    }
    return conditions;
  }

  private evaluateConditions(entry: KnowledgeEntry, conditions: Array<{ varName: string; field: string; op: 'EQUAL' | 'CONTAINS' | 'GT' | 'LT'; value: any; logicalOp?: 'AND' | 'OR' }>): boolean {
    if (conditions.length === 0) return true;

    let overallResult = true;
    let currentLogicalOp: 'AND' | 'OR' = 'AND';

    for (let i = 0; i < conditions.length; i++) {
      const cond = conditions[i];
      const target = (entry as any)[cond.field] ?? (entry.metadata as any)[cond.field];
      let conditionResult = false;

      switch (cond.op) {
        case 'EQUAL':
          conditionResult = String(target) === String(cond.value);
          break;
        case 'CONTAINS':
          conditionResult = Array.isArray(target) && target.includes(cond.value);
          if (!conditionResult && typeof target === 'string') {
            conditionResult = target.includes(cond.value);
          }
          break;
        case 'GT':
          conditionResult = typeof target === 'number' && target > cond.value;
          break;
        case 'LT':
          conditionResult = typeof target === 'number' && target < cond.value;
          break;
      }

      if (i === 0) {
        overallResult = conditionResult;
      } else {
        if (currentLogicalOp === 'AND') {
          overallResult = overallResult && conditionResult;
        } else { // OR
          overallResult = overallResult || conditionResult;
        }
      }
      if (cond.logicalOp) currentLogicalOp = cond.logicalOp;
    }
    return overallResult;
  }

  private extractReturnProperties(resultRow: any, entry: KnowledgeEntry, varName: string, returnProps: string[]) {
    for (const prop of returnProps) {
      if (prop === varName) {
        resultRow[varName] = entry;
      } else if (prop.startsWith(`${varName}.`)) {
        const field = prop.substring(varName.length + 1);
        if (field.startsWith('metadata.')) {
          const metaField = field.substring('metadata.'.length);
          resultRow[prop] = (entry.metadata as any)[metaField];
        } else {
          resultRow[prop] = (entry as any)[field];
        }
      }
    }
  }

  // Enhanced snapshot utility with environment capture
  snapshot(label: string, data: any, environment?: any): string {
    const id = `snapshot_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
    const entry: KnowledgeEntry = {
      id,
      type: 'context',
      content: { label, data, environment },
      metadata: { timestamp: new Date().toISOString(), source: 'snapshot', confidence: 1, tags: ['snapshot', label], relationships: [] }
    };
    this.changeKnowledge(() => {
      this.knowledge.set(id, entry);
      this.updateIndices(entry);
    });
    return id;
  }

  // BFS related entries
  getRelatedEntries(id: string, maxDepth = 2): KnowledgeEntry[] {
    this.refreshKnowledge();
    const out: KnowledgeEntry[] = [];
    const visited = new Set<string>();
    const q: Array<{ id: string; depth: number }> = [{ id, depth: 0 }];
    while (q.length) {
      const cur = q.shift()!;
      if (visited.has(cur.id) || cur.depth > maxDepth) continue;
      visited.add(cur.id);
      if (cur.depth > 0) {
        const e = this.knowledge.get(cur.id);
        if (e) out.push(e);
      }
      if (cur.depth < maxDepth) {
        for (const nb of Array.from(this.relationshipGraph.get(cur.id) || [])) q.push({ id: nb, depth: cur.depth + 1 });
      }
    }
    return out;
  }

  getStats() {
    this.refreshKnowledge();
    const all = Array.from(this.knowledge.values());
    const entriesByType: Record<string, number> = {};
    let total = 0;
    for (const e of all) {
      entriesByType[e.type] = (entriesByType[e.type] || 0) + 1;
      total += e.metadata.confidence || 0;
    }
    return { totalEntries: all.length, entriesByType, totalTags: this.tagIndex.size, averageConfidence: all.length ? (total / all.length) : 0 };
  }
}

// global instance
// global instance
const globalKnowledgeBase = new PersistentKnowledgeBase();
export { globalKnowledgeBase };

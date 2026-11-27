#!/usr/bin/env node

/**
 * 🧠 Enhanced ML Analytics for Precognitive Agent System
 * 
 * Advanced machine learning capabilities for pattern recognition, anomaly detection,
 * and predictive analytics with real-time learning and adaptation.
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { EmbeddingVector, PrecogPrediction, PrecogAgent } from './precog-system.js';

// =============================================================================
// 🤖 ML ANALYTICS INTERFACES
// =============================================================================

export interface MLPattern {
  id: string;
  pattern_type: 'sequential' | 'structural' | 'behavioral' | 'temporal';
  confidence: number;
  frequency: number;
  last_seen: string;
  embedding: number[];
  metadata: {
    context: string;
    examples: string[];
    success_rate: number;
    impact_score: number;
  };
}

export interface AnomalyDetection {
  id: string;
  anomaly_type: 'statistical' | 'pattern_deviation' | 'performance' | 'behavioral';
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
  detected_at: string;
  description: string;
  affected_components: string[];
  recommended_actions: string[];
  auto_remediation?: {
    available: boolean;
    action_plan: string[];
    estimated_success_rate: number;
  };
}

export interface PredictiveModel {
  id: string;
  model_type: 'time_series' | 'classification' | 'regression' | 'clustering';
  agent_id: string;
  accuracy: number;
  last_trained: string;
  training_data_size: number;
  feature_importance: Record<string, number>;
  hyperparameters: Record<string, any>;
  performance_metrics: {
    precision: number;
    recall: number;
    f1_score: number;
    mse?: number;
    mae?: number;
  };
}

export interface LearningFeedback {
  prediction_id: string;
  agent_id: string;
  actual_outcome: 'success' | 'failure' | 'partial';
  accuracy_score: number;
  feedback_timestamp: string;
  context_factors: Record<string, any>;
  improvement_suggestions: string[];
}

export interface MLAnalyticsConfig {
  pattern_detection: {
    min_frequency: number;
    confidence_threshold: number;
    max_patterns: number;
    update_interval_ms: number;
  };
  anomaly_detection: {
    sensitivity: 'low' | 'medium' | 'high';
    statistical_threshold: number;
    pattern_deviation_threshold: number;
    alert_threshold: 'medium' | 'high' | 'critical';
  };
  predictive_modeling: {
    retrain_interval_ms: number;
    min_training_samples: number;
    feature_selection_threshold: number;
    model_validation_split: number;
  };
  real_time_learning: {
    enabled: boolean;
    feedback_weight: number;
    adaptation_rate: number;
    memory_decay_factor: number;
  };
}

// =============================================================================
// 🧮 ADVANCED PATTERN RECOGNITION ENGINE
// =============================================================================

export class AdvancedPatternRecognition {
  private patterns: Map<string, MLPattern> = new Map();
  private patternHistory: MLPattern[] = [];
  private config: MLAnalyticsConfig['pattern_detection'];

  constructor(config: MLAnalyticsConfig['pattern_detection']) {
    this.config = config;
  }

  /**
   * Detect patterns in embedding sequences using advanced ML techniques
   */
  async detectPatterns(
    embeddings: EmbeddingVector[],
    context: string
  ): Promise<MLPattern[]> {
    const detectedPatterns: MLPattern[] = [];

    // Sequential pattern detection
    const sequentialPatterns = await this.detectSequentialPatterns(embeddings, context);
    detectedPatterns.push(...sequentialPatterns);

    // Structural pattern detection
    const structuralPatterns = await this.detectStructuralPatterns(embeddings, context);
    detectedPatterns.push(...structuralPatterns);

    // Temporal pattern detection
    const temporalPatterns = await this.detectTemporalPatterns(embeddings, context);
    detectedPatterns.push(...temporalPatterns);

    // Update pattern database
    await this.updatePatternDatabase(detectedPatterns);

    return detectedPatterns.filter(p => p.confidence >= this.config.confidence_threshold);
  }

  /**
   * Detect sequential patterns in code/workflow sequences
   */
  private async detectSequentialPatterns(
    embeddings: EmbeddingVector[],
    context: string
  ): Promise<MLPattern[]> {
    const patterns: MLPattern[] = [];
    const windowSize = 3; // Look for 3-step sequences

    for (let i = 0; i <= embeddings.length - windowSize; i++) {
      const sequence = embeddings.slice(i, i + windowSize);
      const sequenceText = sequence.map(e => e.text).join(' -> ');
      
      // Calculate sequence embedding (average of component embeddings)
      const sequenceEmbedding = this.calculateSequenceEmbedding(sequence);
      
      // Check for similar existing patterns
      const similarity = await this.findSimilarPattern(sequenceEmbedding, 'sequential');
      
      if (similarity.confidence > 0.8) {
        // Update existing pattern
        const existingPattern = this.patterns.get(similarity.patternId);
        if (existingPattern) {
          existingPattern.frequency++;
          existingPattern.last_seen = new Date().toISOString();
          existingPattern.metadata.examples.push(sequenceText);
        }
      } else {
        // Create new pattern
        const newPattern: MLPattern = {
          id: `seq_${Date.now()}_${i}`,
          pattern_type: 'sequential',
          confidence: this.calculatePatternConfidence(sequence, context),
          frequency: 1,
          last_seen: new Date().toISOString(),
          embedding: sequenceEmbedding,
          metadata: {
            context,
            examples: [sequenceText],
            success_rate: 0.8, // Initial estimate
            impact_score: this.calculateImpactScore(sequence, context)
          }
        };
        patterns.push(newPattern);
      }
    }

    return patterns;
  }

  /**
   * Detect structural patterns in code architecture
   */
  private async detectStructuralPatterns(
    embeddings: EmbeddingVector[],
    context: string
  ): Promise<MLPattern[]> {
    const patterns: MLPattern[] = [];
    
    // Group embeddings by structural similarity
    const clusters = await this.clusterEmbeddings(embeddings, 'structural');
    
    for (const cluster of clusters) {
      if (cluster.length >= 2) { // Minimum cluster size for pattern
        const clusterEmbedding = this.calculateClusterCentroid(cluster);
        const clusterText = cluster.map(e => e.text).join(', ');
        
        const pattern: MLPattern = {
          id: `struct_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          pattern_type: 'structural',
          confidence: this.calculateClusterConfidence(cluster),
          frequency: cluster.length,
          last_seen: new Date().toISOString(),
          embedding: clusterEmbedding,
          metadata: {
            context,
            examples: cluster.map(e => e.text),
            success_rate: 0.75,
            impact_score: this.calculateClusterImpact(cluster, context)
          }
        };
        patterns.push(pattern);
      }
    }

    return patterns;
  }

  /**
   * Detect temporal patterns based on timing and frequency
   */
  private async detectTemporalPatterns(
    embeddings: EmbeddingVector[],
    context: string
  ): Promise<MLPattern[]> {
    const patterns: MLPattern[] = [];
    
    // Sort embeddings by timestamp
    const sortedEmbeddings = embeddings
      .filter(e => e.timestamp)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    
    if (sortedEmbeddings.length < 3) return patterns;
    
    // Analyze time intervals between similar actions
    const timeIntervals = this.analyzeTimeIntervals(sortedEmbeddings);
    
    for (const interval of timeIntervals) {
      if (interval.frequency >= 3 && interval.regularity > 0.7) {
        const pattern: MLPattern = {
          id: `temporal_${Date.now()}_${interval.action_type}`,
          pattern_type: 'temporal',
          confidence: interval.regularity,
          frequency: interval.frequency,
          last_seen: new Date().toISOString(),
          embedding: interval.representative_embedding,
          metadata: {
            context,
            examples: interval.examples,
            success_rate: 0.85,
            impact_score: interval.impact_score
          }
        };
        patterns.push(pattern);
      }
    }

    return patterns;
  }

  /**
   * Calculate sequence embedding by averaging component embeddings
   */
  private calculateSequenceEmbedding(sequence: EmbeddingVector[]): number[] {
    if (sequence.length === 0) return [];
    
    const dimension = sequence[0].vector.length;
    const result = new Array(dimension).fill(0);
    
    for (const embedding of sequence) {
      for (let i = 0; i < dimension; i++) {
        result[i] += embedding.vector[i];
      }
    }
    
    // Average the vectors
    for (let i = 0; i < dimension; i++) {
      result[i] /= sequence.length;
    }
    
    return result;
  }

  /**
   * Find similar existing patterns
   */
  private async findSimilarPattern(
    embedding: number[],
    patternType: MLPattern['pattern_type']
  ): Promise<{ patternId: string; confidence: number }> {
    let bestMatch = { patternId: '', confidence: 0 };
    
    for (const [id, pattern] of Array.from(this.patterns)) {
      if (pattern.pattern_type === patternType) {
        const similarity = this.calculateCosineSimilarity(embedding, pattern.embedding);
        if (similarity > bestMatch.confidence) {
          bestMatch = { patternId: id, confidence: similarity };
        }
      }
    }
    
    return bestMatch;
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  private calculateCosineSimilarity(vectorA: number[], vectorB: number[]): number {
    if (vectorA.length !== vectorB.length) return 0;
    
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    
    for (let i = 0; i < vectorA.length; i++) {
      dotProduct += vectorA[i] * vectorB[i];
      normA += vectorA[i] * vectorA[i];
      normB += vectorB[i] * vectorB[i];
    }
    
    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);
    
    if (normA === 0 || normB === 0) return 0;
    
    return dotProduct / (normA * normB);
  }

  /**
   * Calculate pattern confidence based on context and frequency
   */
  private calculatePatternConfidence(
    sequence: EmbeddingVector[],
    context: string
  ): number {
    // Base confidence from sequence coherence
    let confidence = 0.5;
    
    // Boost confidence for longer sequences
    confidence += Math.min(0.2, sequence.length * 0.05);
    
    // Boost confidence for relevant context keywords
    const relevantKeywords = ['pattern', 'architecture', 'design', 'workflow', 'optimization'];
    if (!context || typeof context !== 'string') return Math.min(0.95, confidence);
    const contextLower = context.toLowerCase();
    const keywordMatches = relevantKeywords.filter(keyword => contextLower.includes(keyword));
    confidence += keywordMatches.length * 0.05;
    
    // Boost confidence for consistent metadata
    const hasConsistentMetadata = sequence.every(e => 
      e.metadata && Object.keys(e.metadata).length > 0
    );
    if (hasConsistentMetadata) confidence += 0.1;
    
    return Math.min(0.95, confidence);
  }

  /**
   * Calculate impact score for a pattern
   */
  private calculateImpactScore(
    sequence: EmbeddingVector[],
    context: string
  ): number {
    let impact = 0.5;
    
    // Higher impact for architecture-related patterns
    if (!context || typeof context !== 'string') return Math.min(1.0, impact);
    const contextLower = context.toLowerCase();
    if (contextLower.includes('architecture')) impact += 0.2;
    if (contextLower.includes('optimization')) impact += 0.15;
    if (contextLower.includes('performance')) impact += 0.15;
    
    // Higher impact for longer sequences
    impact += Math.min(0.2, sequence.length * 0.03);
    
    return Math.min(1.0, impact);
  }

  /**
   * Cluster embeddings using simple k-means approach
   */
  private async clusterEmbeddings(
    embeddings: EmbeddingVector[],
    clusterType: string
  ): Promise<EmbeddingVector[][]> {
    if (embeddings.length < 2) return [embeddings];
    
    const k = Math.min(5, Math.ceil(embeddings.length / 3)); // Dynamic k
    const clusters: EmbeddingVector[][] = [];
    
    // Initialize clusters with random centroids
    const centroids: number[][] = [];
    for (let i = 0; i < k; i++) {
      const randomIndex = Math.floor(Math.random() * embeddings.length);
      centroids.push([...embeddings[randomIndex].vector]);
      clusters.push([]);
    }
    
    // Assign embeddings to nearest centroid
    for (const embedding of embeddings) {
      let nearestCluster = 0;
      let minDistance = Infinity;
      
      for (let i = 0; i < centroids.length; i++) {
        const distance = this.calculateEuclideanDistance(embedding.vector, centroids[i]);
        if (distance < minDistance) {
          minDistance = distance;
          nearestCluster = i;
        }
      }
      
      clusters[nearestCluster].push(embedding);
    }
    
    return clusters.filter(cluster => cluster.length > 0);
  }

  /**
   * Calculate Euclidean distance between two vectors
   */
  private calculateEuclideanDistance(vectorA: number[], vectorB: number[]): number {
    if (vectorA.length !== vectorB.length) return Infinity;
    
    let sum = 0;
    for (let i = 0; i < vectorA.length; i++) {
      const diff = vectorA[i] - vectorB[i];
      sum += diff * diff;
    }
    
    return Math.sqrt(sum);
  }

  /**
   * Calculate cluster centroid
   */
  private calculateClusterCentroid(cluster: EmbeddingVector[]): number[] {
    if (cluster.length === 0) return [];
    
    const dimension = cluster[0].vector.length;
    const centroid = new Array(dimension).fill(0);
    
    for (const embedding of cluster) {
      for (let i = 0; i < dimension; i++) {
        centroid[i] += embedding.vector[i];
      }
    }
    
    for (let i = 0; i < dimension; i++) {
      centroid[i] /= cluster.length;
    }
    
    return centroid;
  }

  /**
   * Calculate cluster confidence
   */
  private calculateClusterConfidence(cluster: EmbeddingVector[]): number {
    if (cluster.length < 2) return 0.5;
    
    const centroid = this.calculateClusterCentroid(cluster);
    let totalSimilarity = 0;
    
    for (const embedding of cluster) {
      totalSimilarity += this.calculateCosineSimilarity(embedding.vector, centroid);
    }
    
    return totalSimilarity / cluster.length;
  }

  /**
   * Calculate cluster impact
   */
  private calculateClusterImpact(cluster: EmbeddingVector[], context: string): number {
    let impact = 0.5;
    
    // Higher impact for larger clusters
    impact += Math.min(0.3, cluster.length * 0.05);
    
    // Higher impact for diverse metadata
    const metadataTypes = new Set();
    cluster.forEach(e => {
      if (e.metadata && e.metadata.type) {
        metadataTypes.add(e.metadata.type);
      }
    });
    impact += Math.min(0.2, metadataTypes.size * 0.05);
    
    return Math.min(1.0, impact);
  }

  /**
   * Analyze time intervals between similar actions
   */
  private analyzeTimeIntervals(embeddings: EmbeddingVector[]): Array<{
    action_type: string;
    frequency: number;
    regularity: number;
    representative_embedding: number[];
    examples: string[];
    impact_score: number;
  }> {
    const intervals: Array<{
      action_type: string;
      frequency: number;
      regularity: number;
      representative_embedding: number[];
      examples: string[];
      impact_score: number;
    }> = [];
    
    // Group similar actions
    const actionGroups = new Map<string, EmbeddingVector[]>();
    
    for (const embedding of embeddings) {
      const actionType = this.extractActionType(embedding.text);
      if (!actionGroups.has(actionType)) {
        actionGroups.set(actionType, []);
      }
      actionGroups.get(actionType)!.push(embedding);
    }
    
    // Analyze each action group
    for (const [actionType, group] of Array.from(actionGroups)) {
      if (group.length >= 3) {
        const timeIntervals = [];
        for (let i = 1; i < group.length; i++) {
          const prevTime = new Date(group[i-1].timestamp).getTime();
          const currTime = new Date(group[i].timestamp).getTime();
          timeIntervals.push(currTime - prevTime);
        }
        
        const avgInterval = timeIntervals.reduce((a, b) => a + b, 0) / timeIntervals.length;
        const variance = timeIntervals.reduce((sum, interval) => 
          sum + Math.pow(interval - avgInterval, 2), 0) / timeIntervals.length;
        const stdDev = Math.sqrt(variance);
        const regularity = Math.max(0, 1 - (stdDev / avgInterval));
        
        intervals.push({
          action_type: actionType,
          frequency: group.length,
          regularity,
          representative_embedding: this.calculateSequenceEmbedding(group),
          examples: group.slice(0, 3).map(e => e.text),
          impact_score: this.calculateTemporalImpact(group, regularity)
        });
      }
    }
    
    return intervals;
  }

  /**
   * Extract action type from text
   */
  private extractActionType(text: string): string {
    const actionKeywords = {
      'file_operation': ['create', 'write', 'read', 'delete', 'update'],
      'code_analysis': ['analyze', 'review', 'inspect', 'examine'],
      'optimization': ['optimize', 'improve', 'enhance', 'refactor'],
      'testing': ['test', 'verify', 'validate', 'check'],
      'deployment': ['deploy', 'build', 'compile', 'package']
    };
    
    if (!text || typeof text !== 'string') return 'general';
    const textLower = text.toLowerCase();
    
    for (const [actionType, keywords] of Object.entries(actionKeywords)) {
      if (keywords.some(keyword => textLower.includes(keyword))) {
        return actionType;
      }
    }
    
    return 'general';
  }

  /**
   * Calculate temporal impact score
   */
  private calculateTemporalImpact(group: EmbeddingVector[], regularity: number): number {
    let impact = 0.5;
    
    // Higher impact for more regular patterns
    impact += regularity * 0.3;
    
    // Higher impact for frequent actions
    impact += Math.min(0.2, group.length * 0.02);
    
    return Math.min(1.0, impact);
  }

  /**
   * Update pattern database with new patterns
   */
  private async updatePatternDatabase(patterns: MLPattern[]): Promise<void> {
    for (const pattern of patterns) {
      this.patterns.set(pattern.id, pattern);
      this.patternHistory.push(pattern);
    }
    
    // Cleanup old patterns if database is too large
    if (this.patterns.size > this.config.max_patterns) {
      const sortedPatterns = Array.from(this.patterns.values())
        .sort((a, b) => b.frequency * b.confidence - a.frequency * a.confidence);
      
      // Keep only top patterns
      this.patterns.clear();
      for (let i = 0; i < this.config.max_patterns; i++) {
        this.patterns.set(sortedPatterns[i].id, sortedPatterns[i]);
      }
    }
  }

  /**
   * Get all detected patterns
   */
  getPatterns(): MLPattern[] {
    return Array.from(this.patterns.values());
  }

  /**
   * Get pattern statistics
   */
  getPatternStatistics(): {
    total_patterns: number;
    by_type: Record<string, number>;
    avg_confidence: number;
    most_frequent: MLPattern | null;
  } {
    const patterns = Array.from(this.patterns.values());
    const byType: Record<string, number> = {};
    let totalConfidence = 0;
    let mostFrequent: MLPattern | null = null;
    
    for (const pattern of patterns) {
      byType[pattern.pattern_type] = (byType[pattern.pattern_type] || 0) + 1;
      totalConfidence += pattern.confidence;
      
      if (!mostFrequent || pattern.frequency > mostFrequent.frequency) {
        mostFrequent = pattern;
      }
    }
    
    return {
      total_patterns: patterns.length,
      by_type: byType,
      avg_confidence: patterns.length > 0 ? totalConfidence / patterns.length : 0,
      most_frequent: mostFrequent
    };
  }
}

// =============================================================================
// 🚨 ANOMALY DETECTION ENGINE
// =============================================================================

export class AnomalyDetectionEngine {
  private anomalies: AnomalyDetection[] = [];
  private baselineMetrics: Map<string, number[]> = new Map();
  private config: MLAnalyticsConfig['anomaly_detection'];

  constructor(config: MLAnalyticsConfig['anomaly_detection']) {
    this.config = config;
  }

  /**
   * Detect anomalies in system behavior and patterns
   */
  async detectAnomalies(
    currentMetrics: Record<string, number>,
    embeddings: EmbeddingVector[],
    context: string
  ): Promise<AnomalyDetection[]> {
    const detectedAnomalies: AnomalyDetection[] = [];

    // Statistical anomaly detection
    const statisticalAnomalies = await this.detectStatisticalAnomalies(currentMetrics, context);
    detectedAnomalies.push(...statisticalAnomalies);

    // Pattern deviation detection
    const patternAnomalies = await this.detectPatternDeviations(embeddings, context);
    detectedAnomalies.push(...patternAnomalies);

    // Performance anomaly detection
    const performanceAnomalies = await this.detectPerformanceAnomalies(currentMetrics, context);
    detectedAnomalies.push(...performanceAnomalies);

    // Store detected anomalies
    this.anomalies.push(...detectedAnomalies);

    // Filter by severity threshold
    return detectedAnomalies.filter(anomaly => 
      this.getSeverityLevel(anomaly.severity) >= this.getSeverityLevel(this.config.alert_threshold)
    );
  }

  /**
   * Detect statistical anomalies using z-score analysis
   */
  private async detectStatisticalAnomalies(
    currentMetrics: Record<string, number>,
    context: string
  ): Promise<AnomalyDetection[]> {
    const anomalies: AnomalyDetection[] = [];

    for (const [metric, value] of Object.entries(currentMetrics)) {
      const baseline = this.baselineMetrics.get(metric) || [];
      
      if (baseline.length >= 10) { // Need sufficient baseline data
        const mean = baseline.reduce((a, b) => a + b, 0) / baseline.length;
        const variance = baseline.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / baseline.length;
        const stdDev = Math.sqrt(variance);
        
        if (stdDev > 0) {
          const zScore = Math.abs((value - mean) / stdDev);
          
          if (zScore > this.config.statistical_threshold) {
            const severity = this.calculateAnomalySeverity(zScore, 'statistical');
            
            anomalies.push({
              id: `stat_${Date.now()}_${metric}`,
              anomaly_type: 'statistical',
              severity,
              confidence: Math.min(0.95, zScore / 5), // Normalize z-score to confidence
              detected_at: new Date().toISOString(),
              description: `Statistical anomaly detected in ${metric}: value ${value.toFixed(2)} deviates ${zScore.toFixed(2)} standard deviations from baseline (mean: ${mean.toFixed(2)})`,
              affected_components: [metric],
              recommended_actions: [
                `Investigate ${metric} metric for unusual behavior`,
                'Check system logs for related errors',
                'Verify data collection accuracy',
                'Consider adjusting baseline if this represents new normal'
              ],
              auto_remediation: {
                available: false,
                action_plan: [],
                estimated_success_rate: 0
              }
            });
          }
        }
      }
      
      // Update baseline
      if (!this.baselineMetrics.has(metric)) {
        this.baselineMetrics.set(metric, []);
      }
      const metricBaseline = this.baselineMetrics.get(metric)!;
      metricBaseline.push(value);
      
      // Keep only recent values for baseline
      if (metricBaseline.length > 100) {
        metricBaseline.shift();
      }
    }

    return anomalies;
  }

  /**
   * Detect pattern deviations from expected behavior
   */
  private async detectPatternDeviations(
    embeddings: EmbeddingVector[],
    context: string
  ): Promise<AnomalyDetection[]> {
    const anomalies: AnomalyDetection[] = [];

    if (embeddings.length < 3) return anomalies;

    // Analyze embedding similarity patterns
    const similarities: number[] = [];
    for (let i = 1; i < embeddings.length; i++) {
      const similarity = this.calculateCosineSimilarity(
        embeddings[i-1].vector,
        embeddings[i].vector
      );
      similarities.push(similarity);
    }

    // Detect sudden drops in similarity (pattern breaks)
    const avgSimilarity = similarities.reduce((a, b) => a + b, 0) / similarities.length;
    const threshold = avgSimilarity - (2 * this.calculateStandardDeviation(similarities));

    for (let i = 0; i < similarities.length; i++) {
      if (similarities[i] < threshold && similarities[i] < this.config.pattern_deviation_threshold) {
        const severity = this.calculateAnomalySeverity(1 - similarities[i], 'pattern_deviation');
        
        anomalies.push({
          id: `pattern_${Date.now()}_${i}`,
          anomaly_type: 'pattern_deviation',
          severity,
          confidence: 1 - similarities[i],
          detected_at: new Date().toISOString(),
          description: `Pattern deviation detected: similarity dropped to ${similarities[i].toFixed(3)} (threshold: ${threshold.toFixed(3)})`,
          affected_components: ['pattern_recognition', 'workflow_continuity'],
          recommended_actions: [
            'Analyze context change that caused pattern break',
            'Verify if deviation represents intentional workflow change',
            'Update pattern recognition models if needed',
            'Check for external factors affecting workflow'
          ],
          auto_remediation: {
            available: true,
            action_plan: [
              'Retrain pattern recognition with recent data',
              'Adjust similarity thresholds based on new patterns',
              'Update workflow templates'
            ],
            estimated_success_rate: 0.7
          }
        });
      }
    }

    return anomalies;
  }

  /**
   * Detect performance anomalies
   */
  private async detectPerformanceAnomalies(
    currentMetrics: Record<string, number>,
    context: string
  ): Promise<AnomalyDetection[]> {
    const anomalies: AnomalyDetection[] = [];

    const performanceMetrics = {
      'response_time_ms': { threshold: 5000, severity: 'high' as const },
      'error_rate': { threshold: 0.1, severity: 'critical' as const },
      'memory_usage': { threshold: 0.9, severity: 'high' as const },
      'cpu_usage': { threshold: 0.8, severity: 'medium' as const }
    };

    for (const [metric, config] of Object.entries(performanceMetrics)) {
      const value = currentMetrics[metric];
      if (value !== undefined && value > config.threshold) {
        anomalies.push({
          id: `perf_${Date.now()}_${metric}`,
          anomaly_type: 'performance',
          severity: config.severity,
          confidence: Math.min(0.95, (value - config.threshold) / config.threshold),
          detected_at: new Date().toISOString(),
          description: `Performance anomaly: ${metric} = ${value} exceeds threshold ${config.threshold}`,
          affected_components: ['system_performance', metric],
          recommended_actions: [
            `Investigate high ${metric}`,
            'Check system resources',
            'Review recent changes',
            'Consider scaling if needed'
          ],
          auto_remediation: {
            available: metric === 'memory_usage' || metric === 'cpu_usage',
            action_plan: [
              'Trigger garbage collection',
              'Restart non-critical processes',
              'Scale resources if available'
            ],
            estimated_success_rate: 0.6
          }
        });
      }
    }

    return anomalies;
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  private calculateCosineSimilarity(vectorA: number[], vectorB: number[]): number {
    if (vectorA.length !== vectorB.length) return 0;
    
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    
    for (let i = 0; i < vectorA.length; i++) {
      dotProduct += vectorA[i] * vectorB[i];
      normA += vectorA[i] * vectorA[i];
      normB += vectorB[i] * vectorB[i];
    }
    
    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);
    
    if (normA === 0 || normB === 0) return 0;
    
    return dotProduct / (normA * normB);
  }

  /**
   * Calculate standard deviation
   */
  private calculateStandardDeviation(values: number[]): number {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  /**
   * Calculate anomaly severity based on deviation magnitude
   */
  private calculateAnomalySeverity(
    deviation: number,
    anomalyType: AnomalyDetection['anomaly_type']
  ): AnomalyDetection['severity'] {
    const thresholds = {
      'statistical': { low: 2, medium: 3, high: 4 },
      'pattern_deviation': { low: 0.3, medium: 0.5, high: 0.7 },
      'performance': { low: 1.2, medium: 1.5, high: 2.0 },
      'behavioral': { low: 0.4, medium: 0.6, high: 0.8 }
    };

    const threshold = thresholds[anomalyType];
    
    if (deviation >= threshold.high) return 'critical';
    if (deviation >= threshold.medium) return 'high';
    if (deviation >= threshold.low) return 'medium';
    return 'low';
  }

  /**
   * Get numeric severity level for comparison
   */
  private getSeverityLevel(severity: AnomalyDetection['severity']): number {
    const levels = { 'low': 1, 'medium': 2, 'high': 3, 'critical': 4 };
    return levels[severity];
  }

  /**
   * Get recent anomalies
   */
  getRecentAnomalies(hours: number = 24): AnomalyDetection[] {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
    return this.anomalies.filter(anomaly => anomaly.detected_at >= cutoff);
  }

  /**
   * Get anomaly statistics
   */
  getAnomalyStatistics(): {
    total_anomalies: number;
    by_type: Record<string, number>;
    by_severity: Record<string, number>;
    recent_count: number;
  } {
    const byType: Record<string, number> = {};
    const bySeverity: Record<string, number> = {};
    const recentCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    let recentCount = 0;

    for (const anomaly of this.anomalies) {
      byType[anomaly.anomaly_type] = (byType[anomaly.anomaly_type] || 0) + 1;
      bySeverity[anomaly.severity] = (bySeverity[anomaly.severity] || 0) + 1;
      
      if (anomaly.detected_at >= recentCutoff) {
        recentCount++;
      }
    }

    return {
      total_anomalies: this.anomalies.length,
      by_type: byType,
      by_severity: bySeverity,
      recent_count: recentCount
    };
  }
}

export default {
  AdvancedPatternRecognition,
  AnomalyDetectionEngine
};
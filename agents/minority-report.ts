#!/usr/bin/env node

/**
 * 📜 Minority Report Generation System
 * 
 * Generates a formal "Minority Report" document that synthesizes the
 * predictions of the Precog agents into a themed, actionable report.
 */

import { PrecogPrediction, GeminiEmbeddingEngine } from './precog-system.js';

// =============================================================================
// 📝 MINORITY REPORT INTERFACES
// =============================================================================

export interface MinorityReport {
  report_id: string;
  timestamp: string;
  case_id: string;
  subject: string;
  precog_predictions: {
    agatha: PrecogPrediction | null;
    arthur: PrecogPrediction | null;
    dash: PrecogPrediction | null;
  };
  consensus: {
    agreement: boolean;
    confidence: number;
    summary: string;
  };
  dissenting_opinion: {
    has_dissent: boolean;
    precog_id: string | null;
    dissent_reason: string | null;
  };
  final_recommendation: {
    action: string;
    urgency: 'critical' | 'high' | 'medium' | 'low';
    confidence: number;
  };
  report_summary: string;
}

// =============================================================================
// 📜 MINORITY REPORT GENERATION
// =============================================================================

export class MinorityReportGenerator {
  private embeddingEngine: GeminiEmbeddingEngine;

  constructor(geminiApiKey: string) {
    this.embeddingEngine = new GeminiEmbeddingEngine(geminiApiKey);
  }

  /**
   * Generate a Minority Report from a set of precog predictions
   */
  public async generateReport(
    predictions: PrecogPrediction[],
    context: string
  ): Promise<MinorityReport> {
    const report_id = `MR-${Date.now()}`;
    const case_id = `CASE-${context.substring(0, 10).toUpperCase()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    const agatha = predictions.find(p => p.agent_id === 'agatha') || null;
    const arthur = predictions.find(p => p.agent_id === 'arthur') || null;
    const dash = predictions.find(p => p.agent_id === 'dash') || null;

    const consensus = await this.analyzeConsensus(agatha, arthur, dash);
    const dissentingOpinion = this.findDissentingOpinion(agatha, arthur, dash, consensus);
    const finalRecommendation = this.formulateFinalRecommendation(predictions, consensus);

    const report: MinorityReport = {
      report_id,
      timestamp: new Date().toISOString(),
      case_id,
      subject: context,
      precog_predictions: { agatha, arthur, dash },
      consensus,
      dissenting_opinion: dissentingOpinion,
      final_recommendation: finalRecommendation,
      report_summary: this.generateSummary(finalRecommendation, dissentingOpinion)
    };

    return report;
  }

  /**
   * Analyze consensus among precog predictions
   */
  private async analyzeConsensus(
    agatha: PrecogPrediction | null,
    arthur: PrecogPrediction | null,
    dash: PrecogPrediction | null
  ): Promise<MinorityReport['consensus']> {
    const activePrecogs = [agatha, arthur, dash].filter(p => p !== null) as PrecogPrediction[];
    if (activePrecogs.length < 2) {
      return { agreement: true, confidence: activePrecogs[0]?.confidence || 0, summary: 'Single precog analysis.' };
    }

    // Enhanced consensus logic using semantic similarity
    const predictions = activePrecogs.map(p => p.prediction);
    const embeddings = await Promise.all(predictions.map(p => this.embeddingEngine.generateEmbedding(p)));
    
    let totalSimilarity = 0;
    let comparisons = 0;
    for (let i = 0; i < embeddings.length; i++) {
        for (let j = i + 1; j < embeddings.length; j++) {
            totalSimilarity += this.embeddingEngine.calculateCosineSimilarity(embeddings[i], embeddings[j]);
            comparisons++;
        }
    }
    const averageSimilarity = comparisons > 0 ? totalSimilarity / comparisons : 1;
    const agreement = averageSimilarity > 0.7;
    const confidence = activePrecogs.reduce((sum, p) => sum + p.confidence, 0) / activePrecogs.length;

    return {
      agreement,
      confidence,
      summary: agreement ? `Precogs are in agreement with ${Math.round(averageSimilarity * 100)}% semantic similarity.` : 'Precogs show divergent futures.'
    };
  }

  /**
   * Find dissenting opinion if consensus is not reached
   */
  private findDissentingOpinion(
    agatha: PrecogPrediction | null,
    arthur: PrecogPrediction | null,
    dash: PrecogPrediction | null,
    consensus: MinorityReport['consensus']
  ): MinorityReport['dissenting_opinion'] {
    if (consensus.agreement) {
      return { has_dissent: false, precog_id: null, dissent_reason: null };
    }

    // Find the outlier prediction type
    const types = [agatha, arthur, dash].map(p => p?.prediction_type);
    const typeCounts = types.reduce((acc, type) => {
      if (type) acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const outlierType = Object.keys(typeCounts).find(type => typeCounts[type] === 1);
    const dissentingPrecog = [agatha, arthur, dash].find(p => p?.prediction_type === outlierType);

    return {
      has_dissent: true,
      precog_id: dissentingPrecog?.agent_id || null,
      dissent_reason: dissentingPrecog ? `Divergent future predicted: ${dissentingPrecog.prediction}` : 'No clear dissent.'
    };
  }

  /**
   * Formulate final recommendation based on predictions
   */
  private formulateFinalRecommendation(
    predictions: PrecogPrediction[],
    consensus: MinorityReport['consensus']
  ): MinorityReport['final_recommendation'] {
    if (predictions.length === 0) {
      return { action: 'No action recommended.', urgency: 'low', confidence: 0 };
    }

    // Prioritize highest confidence prediction
    const topPrediction = [...predictions].sort((a, b) => b.confidence - a.confidence)[0];
    const urgency = topPrediction.confidence > 0.85 ? 'critical' : (topPrediction.confidence > 0.7 ? 'high' : 'medium');

    let action = topPrediction.recommended_actions[0] || 'Further analysis required.';
    if (consensus.agreement && consensus.confidence > 0.75) {
        action = `Proactively implement the following plan: ${topPrediction.executable_plan ? JSON.stringify(topPrediction.executable_plan) : 'Further analysis required.'}`;
    }

    return {
      action,
      urgency,
      confidence: topPrediction.confidence
    };
  }

  /**
   * Generate a summary of the report
   */
  private generateSummary(
    recommendation: MinorityReport['final_recommendation'],
    dissent: MinorityReport['dissenting_opinion']
  ): string {
    let summary = `Final recommendation is to '${recommendation.action}' with ${recommendation.urgency} urgency.`;
    if (dissent.has_dissent) {
      summary += ` A dissenting opinion was filed by precog ${dissent.precog_id}, who predicted: "${dissent.dissent_reason}".`;
    }
    return summary;
  }
}

export default MinorityReportGenerator;

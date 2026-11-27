#!/usr/bin/env node
/**
 * 📜 Minority Report Generation System
 *
 * Generates a formal "Minority Report" document that synthesizes the
 * predictions of the Precog agents into a themed, actionable report.
 */
import { PrecogPrediction } from './precog-system.js';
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
export declare class MinorityReportGenerator {
    private embeddingEngine;
    constructor(geminiApiKey: string);
    /**
     * Generate a Minority Report from a set of precog predictions
     */
    generateReport(predictions: PrecogPrediction[], context: string): Promise<MinorityReport>;
    /**
     * Analyze consensus among precog predictions
     */
    private analyzeConsensus;
    /**
     * Find dissenting opinion if consensus is not reached
     */
    private findDissentingOpinion;
    /**
     * Formulate final recommendation based on predictions
     */
    private formulateFinalRecommendation;
    /**
     * Generate a summary of the report
     */
    private generateSummary;
}
export default MinorityReportGenerator;
//# sourceMappingURL=minority-report.d.ts.map
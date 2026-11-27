#!/usr/bin/env node
"use strict";
/**
 * 📜 Minority Report Generation System
 *
 * Generates a formal "Minority Report" document that synthesizes the
 * predictions of the Precog agents into a themed, actionable report.
 */
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MinorityReportGenerator = void 0;
var precog_system_js_1 = require("./precog-system.js");
// =============================================================================
// 📜 MINORITY REPORT GENERATION
// =============================================================================
var MinorityReportGenerator = /** @class */ (function () {
    function MinorityReportGenerator(geminiApiKey) {
        this.embeddingEngine = new precog_system_js_1.GeminiEmbeddingEngine(geminiApiKey);
    }
    /**
     * Generate a Minority Report from a set of precog predictions
     */
    MinorityReportGenerator.prototype.generateReport = function (predictions, context) {
        return __awaiter(this, void 0, void 0, function () {
            var report_id, case_id, agatha, arthur, dash, consensus, dissentingOpinion, finalRecommendation, report;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        report_id = "MR-".concat(Date.now());
                        case_id = "CASE-".concat(context.substring(0, 10).toUpperCase(), "-").concat(Math.random().toString(36).substring(2, 8).toUpperCase());
                        agatha = predictions.find(function (p) { return p.agent_id === 'agatha'; }) || null;
                        arthur = predictions.find(function (p) { return p.agent_id === 'arthur'; }) || null;
                        dash = predictions.find(function (p) { return p.agent_id === 'dash'; }) || null;
                        return [4 /*yield*/, this.analyzeConsensus(agatha, arthur, dash)];
                    case 1:
                        consensus = _a.sent();
                        dissentingOpinion = this.findDissentingOpinion(agatha, arthur, dash, consensus);
                        finalRecommendation = this.formulateFinalRecommendation(predictions, consensus);
                        report = {
                            report_id: report_id,
                            timestamp: new Date().toISOString(),
                            case_id: case_id,
                            subject: context,
                            precog_predictions: { agatha: agatha, arthur: arthur, dash: dash },
                            consensus: consensus,
                            dissenting_opinion: dissentingOpinion,
                            final_recommendation: finalRecommendation,
                            report_summary: this.generateSummary(finalRecommendation, dissentingOpinion)
                        };
                        return [2 /*return*/, report];
                }
            });
        });
    };
    /**
     * Analyze consensus among precog predictions
     */
    MinorityReportGenerator.prototype.analyzeConsensus = function (agatha, arthur, dash) {
        return __awaiter(this, void 0, void 0, function () {
            var activePrecogs, predictions, embeddings, totalSimilarity, comparisons, i, j, averageSimilarity, agreement, confidence;
            var _this = this;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        activePrecogs = [agatha, arthur, dash].filter(function (p) { return p !== null; });
                        if (activePrecogs.length < 2) {
                            return [2 /*return*/, { agreement: true, confidence: ((_a = activePrecogs[0]) === null || _a === void 0 ? void 0 : _a.confidence) || 0, summary: 'Single precog analysis.' }];
                        }
                        predictions = activePrecogs.map(function (p) { return p.prediction; });
                        return [4 /*yield*/, Promise.all(predictions.map(function (p) { return _this.embeddingEngine.generateEmbedding(p); }))];
                    case 1:
                        embeddings = _b.sent();
                        totalSimilarity = 0;
                        comparisons = 0;
                        for (i = 0; i < embeddings.length; i++) {
                            for (j = i + 1; j < embeddings.length; j++) {
                                totalSimilarity += this.embeddingEngine.calculateCosineSimilarity(embeddings[i], embeddings[j]);
                                comparisons++;
                            }
                        }
                        averageSimilarity = comparisons > 0 ? totalSimilarity / comparisons : 1;
                        agreement = averageSimilarity > 0.7;
                        confidence = activePrecogs.reduce(function (sum, p) { return sum + p.confidence; }, 0) / activePrecogs.length;
                        return [2 /*return*/, {
                                agreement: agreement,
                                confidence: confidence,
                                summary: agreement ? "Precogs are in agreement with ".concat(Math.round(averageSimilarity * 100), "% semantic similarity.") : 'Precogs show divergent futures.'
                            }];
                }
            });
        });
    };
    /**
     * Find dissenting opinion if consensus is not reached
     */
    MinorityReportGenerator.prototype.findDissentingOpinion = function (agatha, arthur, dash, consensus) {
        if (consensus.agreement) {
            return { has_dissent: false, precog_id: null, dissent_reason: null };
        }
        // Find the outlier prediction type
        var types = [agatha, arthur, dash].map(function (p) { return p === null || p === void 0 ? void 0 : p.prediction_type; });
        var typeCounts = types.reduce(function (acc, type) {
            if (type)
                acc[type] = (acc[type] || 0) + 1;
            return acc;
        }, {});
        var outlierType = Object.keys(typeCounts).find(function (type) { return typeCounts[type] === 1; });
        var dissentingPrecog = [agatha, arthur, dash].find(function (p) { return (p === null || p === void 0 ? void 0 : p.prediction_type) === outlierType; });
        return {
            has_dissent: true,
            precog_id: (dissentingPrecog === null || dissentingPrecog === void 0 ? void 0 : dissentingPrecog.agent_id) || null,
            dissent_reason: dissentingPrecog ? "Divergent future predicted: ".concat(dissentingPrecog.prediction) : 'No clear dissent.'
        };
    };
    /**
     * Formulate final recommendation based on predictions
     */
    MinorityReportGenerator.prototype.formulateFinalRecommendation = function (predictions, consensus) {
        if (predictions.length === 0) {
            return { action: 'No action recommended.', urgency: 'low', confidence: 0 };
        }
        // Prioritize highest confidence prediction
        var topPrediction = __spreadArray([], predictions, true).sort(function (a, b) { return b.confidence - a.confidence; })[0];
        var urgency = topPrediction.confidence > 0.85 ? 'critical' : (topPrediction.confidence > 0.7 ? 'high' : 'medium');
        var action = topPrediction.recommended_actions[0] || 'Further analysis required.';
        if (consensus.agreement && consensus.confidence > 0.75) {
            action = "Proactively implement the following plan: ".concat(topPrediction.executable_plan ? JSON.stringify(topPrediction.executable_plan) : 'Further analysis required.');
        }
        return {
            action: action,
            urgency: urgency,
            confidence: topPrediction.confidence
        };
    };
    /**
     * Generate a summary of the report
     */
    MinorityReportGenerator.prototype.generateSummary = function (recommendation, dissent) {
        var summary = "Final recommendation is to '".concat(recommendation.action, "' with ").concat(recommendation.urgency, " urgency.");
        if (dissent.has_dissent) {
            summary += " A dissenting opinion was filed by precog ".concat(dissent.precog_id, ", who predicted: \"").concat(dissent.dissent_reason, "\".");
        }
        return summary;
    };
    return MinorityReportGenerator;
}());
exports.MinorityReportGenerator = MinorityReportGenerator;
exports.default = MinorityReportGenerator;

#!/usr/bin/env node
"use strict";
/**
 * 🧠 Real-Time Learning System for Precognitive Agent System
 *
 * Continuous learning and adaptation capabilities with feedback loops,
 * model updates, and performance optimization for enhanced precognitive intelligence.
 */
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.RealTimeLearningSystem = void 0;
var events_1 = require("events");
// =============================================================================
// 🧠 REAL-TIME LEARNING SYSTEM
// =============================================================================
var RealTimeLearningSystem = /** @class */ (function (_super) {
    __extends(RealTimeLearningSystem, _super);
    function RealTimeLearningSystem(config) {
        if (config === void 0) { config = {}; }
        var _this = _super.call(this) || this;
        _this.learningMetrics = new Map();
        _this.knowledgeUpdates = [];
        _this.learningEvents = [];
        _this.activeSessions = new Map();
        _this.driftDetections = [];
        _this.feedbackBuffer = new Map();
        _this.performanceHistory = new Map();
        _this.learningIntervals = new Map();
        _this.learningConfig = __assign({ learning_rate: 0.01, adaptation_threshold: 0.05, feedback_window_size: 100, model_update_frequency: 30, performance_monitoring_interval: 15, auto_retrain_threshold: 0.1, feature_drift_detection: true, concept_drift_detection: true, online_learning_enabled: true, batch_learning_enabled: true }, config);
        _this.initializeLearningSystem();
        return _this;
    }
    /**
     * Initialize the real-time learning system
     */
    RealTimeLearningSystem.prototype.initializeLearningSystem = function () {
        // Start performance monitoring
        this.startPerformanceMonitoring();
        // Start model update scheduler
        this.startModelUpdateScheduler();
        // Setup event listeners
        this.setupEventListeners();
        console.log('🧠 Real-Time Learning System initialized');
    };
    /**
     * Process a new prediction and initiate learning
     */
    RealTimeLearningSystem.prototype.processPrediction = function (prediction, request) {
        return __awaiter(this, void 0, void 0, function () {
            var learningEvent;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        learningEvent = {
                            id: "learn_".concat(Date.now(), "_").concat(prediction.agent_id),
                            event_type: 'prediction_made',
                            timestamp: new Date().toISOString(),
                            agent_id: prediction.agent_id,
                            data: { prediction: prediction, request: request },
                            metadata: {
                                source: 'prediction_engine',
                                priority: 'medium',
                                requires_action: false
                            }
                        };
                        return [4 /*yield*/, this.processLearningEvent(learningEvent)];
                    case 1:
                        _a.sent();
                        // Start or update online learning session
                        return [4 /*yield*/, this.updateOnlineLearningSession(prediction.agent_id, learningEvent)];
                    case 2:
                        // Start or update online learning session
                        _a.sent();
                        // Check for immediate learning opportunities
                        return [4 /*yield*/, this.checkImmediateLearningOpportunities(prediction, request)];
                    case 3:
                        // Check for immediate learning opportunities
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Process feedback and trigger adaptive learning
     */
    RealTimeLearningSystem.prototype.processFeedback = function (feedback) {
        return __awaiter(this, void 0, void 0, function () {
            var learningEvent, agentFeedback;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        learningEvent = {
                            id: "feedback_".concat(Date.now(), "_").concat(feedback.agent_id),
                            event_type: 'feedback_received',
                            timestamp: new Date().toISOString(),
                            agent_id: feedback.agent_id,
                            data: feedback,
                            metadata: {
                                source: 'user_feedback',
                                priority: feedback.accuracy_score < 0.5 ? 'high' : 'medium',
                                requires_action: feedback.accuracy_score < 0.3
                            }
                        };
                        return [4 /*yield*/, this.processLearningEvent(learningEvent)];
                    case 1:
                        _a.sent();
                        // Add to feedback buffer
                        if (!this.feedbackBuffer.has(feedback.agent_id)) {
                            this.feedbackBuffer.set(feedback.agent_id, []);
                        }
                        agentFeedback = this.feedbackBuffer.get(feedback.agent_id);
                        agentFeedback.push(feedback);
                        // Keep only recent feedback within window
                        if (agentFeedback.length > this.learningConfig.feedback_window_size) {
                            agentFeedback.splice(0, agentFeedback.length - this.learningConfig.feedback_window_size);
                        }
                        if (!(feedback.accuracy_score < 0.3)) return [3 /*break*/, 3];
                        return [4 /*yield*/, this.triggerImmediateLearning(feedback.agent_id, feedback)];
                    case 2:
                        _a.sent();
                        _a.label = 3;
                    case 3:
                        if (!this.learningConfig.concept_drift_detection) return [3 /*break*/, 5];
                        return [4 /*yield*/, this.detectConceptDrift(feedback.agent_id, feedback)];
                    case 4:
                        _a.sent();
                        _a.label = 5;
                    case 5: 
                    // Update learning metrics
                    return [4 /*yield*/, this.updateLearningMetrics(feedback.agent_id, feedback)];
                    case 6:
                        // Update learning metrics
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Process learning events
     */
    RealTimeLearningSystem.prototype.processLearningEvent = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        this.learningEvents.push(event);
                        // Emit event for external listeners
                        this.emit('learning_event', event);
                        _a = event.event_type;
                        switch (_a) {
                            case 'prediction_made': return [3 /*break*/, 1];
                            case 'feedback_received': return [3 /*break*/, 3];
                            case 'pattern_discovered': return [3 /*break*/, 5];
                            case 'anomaly_detected': return [3 /*break*/, 7];
                            case 'model_updated': return [3 /*break*/, 9];
                            case 'performance_degraded': return [3 /*break*/, 11];
                        }
                        return [3 /*break*/, 13];
                    case 1: return [4 /*yield*/, this.handlePredictionEvent(event)];
                    case 2:
                        _b.sent();
                        return [3 /*break*/, 13];
                    case 3: return [4 /*yield*/, this.handleFeedbackEvent(event)];
                    case 4:
                        _b.sent();
                        return [3 /*break*/, 13];
                    case 5: return [4 /*yield*/, this.handlePatternEvent(event)];
                    case 6:
                        _b.sent();
                        return [3 /*break*/, 13];
                    case 7: return [4 /*yield*/, this.handleAnomalyEvent(event)];
                    case 8:
                        _b.sent();
                        return [3 /*break*/, 13];
                    case 9: return [4 /*yield*/, this.handleModelUpdateEvent(event)];
                    case 10:
                        _b.sent();
                        return [3 /*break*/, 13];
                    case 11: return [4 /*yield*/, this.handlePerformanceDegradationEvent(event)];
                    case 12:
                        _b.sent();
                        return [3 /*break*/, 13];
                    case 13:
                        // Clean up old events
                        this.cleanupOldEvents();
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Trigger immediate learning for critical situations
     */
    RealTimeLearningSystem.prototype.triggerImmediateLearning = function (agentId, feedback) {
        return __awaiter(this, void 0, void 0, function () {
            var knowledgeUpdate;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        console.log("\uD83D\uDEA8 Triggering immediate learning for agent ".concat(agentId));
                        knowledgeUpdate = {
                            id: "immediate_".concat(Date.now(), "_").concat(agentId),
                            agent_id: agentId,
                            update_type: 'incremental',
                            knowledge_delta: {
                                patterns_added: [],
                                patterns_modified: [],
                                patterns_removed: [],
                                features_added: [],
                                features_modified: {
                                    learning_rate: this.learningConfig.learning_rate * 2, // Increase learning rate
                                    adaptation_threshold: this.learningConfig.adaptation_threshold * 0.5 // Lower threshold
                                },
                                model_parameters_updated: {
                                    immediate_learning_triggered: true,
                                    trigger_reason: 'critical_feedback',
                                    feedback_score: feedback.accuracy_score
                                }
                            },
                            confidence_impact: -0.1, // Temporary confidence reduction
                            performance_impact: 0.05, // Expected improvement
                            timestamp: new Date().toISOString(),
                            validation_status: 'pending'
                        };
                        return [4 /*yield*/, this.applyKnowledgeUpdate(knowledgeUpdate)];
                    case 1:
                        _a.sent();
                        // Emit immediate learning event
                        this.emit('immediate_learning', { agentId: agentId, feedback: feedback, knowledgeUpdate: knowledgeUpdate });
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Detect concept drift in agent performance
     */
    RealTimeLearningSystem.prototype.detectConceptDrift = function (agentId, feedback) {
        return __awaiter(this, void 0, void 0, function () {
            var agentFeedback, recentPerformance, historicalPerformance, recentAvg, historicalAvg, performanceDrift, driftDetection;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        agentFeedback = this.feedbackBuffer.get(agentId) || [];
                        if (agentFeedback.length < 20)
                            return [2 /*return*/]; // Need sufficient data
                        recentPerformance = agentFeedback.slice(-10).map(function (f) { return f.accuracy_score; });
                        historicalPerformance = agentFeedback.slice(-20, -10).map(function (f) { return f.accuracy_score; });
                        recentAvg = recentPerformance.reduce(function (sum, score) { return sum + score; }, 0) / recentPerformance.length;
                        historicalAvg = historicalPerformance.reduce(function (sum, score) { return sum + score; }, 0) / historicalPerformance.length;
                        performanceDrift = historicalAvg - recentAvg;
                        if (!(performanceDrift > this.learningConfig.adaptation_threshold)) return [3 /*break*/, 2];
                        driftDetection = {
                            agent_id: agentId,
                            drift_type: performanceDrift > 0.15 ? 'sudden' : 'gradual',
                            drift_magnitude: performanceDrift,
                            affected_features: this.identifyAffectedFeatures(agentFeedback),
                            detection_method: 'performance_trend_analysis',
                            confidence: Math.min(0.95, performanceDrift / 0.2),
                            recommended_action: performanceDrift > 0.2 ? 'retrain' : 'adapt',
                            timestamp: new Date().toISOString()
                        };
                        this.driftDetections.push(driftDetection);
                        // Emit drift detection event
                        this.emit('concept_drift_detected', driftDetection);
                        // Take recommended action
                        return [4 /*yield*/, this.handleConceptDrift(driftDetection)];
                    case 1:
                        // Take recommended action
                        _a.sent();
                        _a.label = 2;
                    case 2: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Handle detected concept drift
     */
    RealTimeLearningSystem.prototype.handleConceptDrift = function (drift) {
        return __awaiter(this, void 0, void 0, function () {
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        console.log("\uD83D\uDD04 Handling concept drift for agent ".concat(drift.agent_id, ": ").concat(drift.drift_type));
                        _a = drift.recommended_action;
                        switch (_a) {
                            case 'retrain': return [3 /*break*/, 1];
                            case 'adapt': return [3 /*break*/, 3];
                            case 'monitor': return [3 /*break*/, 5];
                            case 'alert': return [3 /*break*/, 7];
                        }
                        return [3 /*break*/, 8];
                    case 1: return [4 /*yield*/, this.scheduleModelRetraining(drift.agent_id, 'concept_drift')];
                    case 2:
                        _b.sent();
                        return [3 /*break*/, 8];
                    case 3: return [4 /*yield*/, this.adaptToConceptDrift(drift)];
                    case 4:
                        _b.sent();
                        return [3 /*break*/, 8];
                    case 5: return [4 /*yield*/, this.enhanceMonitoring(drift.agent_id)];
                    case 6:
                        _b.sent();
                        return [3 /*break*/, 8];
                    case 7:
                        this.emit('drift_alert', drift);
                        return [3 /*break*/, 8];
                    case 8: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Adapt agent to concept drift
     */
    RealTimeLearningSystem.prototype.adaptToConceptDrift = function (drift) {
        return __awaiter(this, void 0, void 0, function () {
            var knowledgeUpdate;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        knowledgeUpdate = {
                            id: "drift_adapt_".concat(Date.now(), "_").concat(drift.agent_id),
                            agent_id: drift.agent_id,
                            update_type: 'concept_shift',
                            knowledge_delta: {
                                patterns_added: [],
                                patterns_modified: [],
                                patterns_removed: [],
                                features_added: [],
                                features_modified: {
                                    concept_drift_adaptation: true,
                                    drift_magnitude: drift.drift_magnitude,
                                    affected_features: drift.affected_features
                                },
                                model_parameters_updated: {
                                    learning_rate: this.learningConfig.learning_rate * (1 + drift.drift_magnitude),
                                    adaptation_mode: 'concept_drift',
                                    drift_compensation: true
                                }
                            },
                            confidence_impact: -drift.drift_magnitude * 0.5,
                            performance_impact: drift.drift_magnitude * 0.3,
                            timestamp: new Date().toISOString(),
                            validation_status: 'pending'
                        };
                        return [4 /*yield*/, this.applyKnowledgeUpdate(knowledgeUpdate)];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Apply knowledge update to agent
     */
    RealTimeLearningSystem.prototype.applyKnowledgeUpdate = function (update) {
        return __awaiter(this, void 0, void 0, function () {
            var isValid;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        this.knowledgeUpdates.push(update);
                        return [4 /*yield*/, this.validateKnowledgeUpdate(update)];
                    case 1:
                        isValid = _a.sent();
                        if (!isValid) return [3 /*break*/, 3];
                        update.validation_status = 'validated';
                        // Apply the update (in production, this would update actual models)
                        console.log("\u2705 Applied knowledge update ".concat(update.id, " for agent ").concat(update.agent_id));
                        // Emit update event
                        this.emit('knowledge_updated', update);
                        // Update learning metrics
                        return [4 /*yield*/, this.updateLearningMetricsFromUpdate(update)];
                    case 2:
                        // Update learning metrics
                        _a.sent();
                        return [3 /*break*/, 4];
                    case 3:
                        update.validation_status = 'rejected';
                        console.log("\u274C Rejected knowledge update ".concat(update.id, " for agent ").concat(update.agent_id));
                        _a.label = 4;
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Validate knowledge update
     */
    RealTimeLearningSystem.prototype.validateKnowledgeUpdate = function (update) {
        return __awaiter(this, void 0, void 0, function () {
            var recentUpdates;
            return __generator(this, function (_a) {
                // Basic validation rules
                if (Math.abs(update.confidence_impact) > 0.5) {
                    console.log("Validation failed: Confidence impact too large (".concat(update.confidence_impact, ")"));
                    return [2 /*return*/, false];
                }
                if (Math.abs(update.performance_impact) > 0.8) {
                    console.log("Validation failed: Performance impact too large (".concat(update.performance_impact, ")"));
                    return [2 /*return*/, false];
                }
                recentUpdates = this.knowledgeUpdates
                    .filter(function (u) { return u.agent_id === update.agent_id; })
                    .filter(function (u) { return Date.now() - new Date(u.timestamp).getTime() < 300000; });
                if (recentUpdates.length > 5) {
                    console.log("Validation failed: Too many recent updates for agent ".concat(update.agent_id));
                    return [2 /*return*/, false];
                }
                return [2 /*return*/, true];
            });
        });
    };
    /**
     * Update learning metrics
     */
    RealTimeLearningSystem.prototype.updateLearningMetrics = function (agentId, feedback) {
        return __awaiter(this, void 0, void 0, function () {
            var metrics, alpha, history;
            return __generator(this, function (_a) {
                metrics = this.learningMetrics.get(agentId);
                if (!metrics) {
                    metrics = {
                        agent_id: agentId,
                        learning_rate: this.learningConfig.learning_rate,
                        adaptation_speed: 0.5,
                        knowledge_retention: 0.8,
                        prediction_improvement: 0,
                        concept_drift_score: 0,
                        feature_drift_score: 0,
                        learning_efficiency: 0.7,
                        last_updated: new Date().toISOString(),
                        total_learning_events: 0
                    };
                }
                alpha = 0.1;
                metrics.prediction_improvement = (1 - alpha) * metrics.prediction_improvement + alpha * feedback.accuracy_score;
                metrics.learning_efficiency = (1 - alpha) * metrics.learning_efficiency + alpha * this.calculateLearningEfficiency(agentId);
                metrics.total_learning_events++;
                metrics.last_updated = new Date().toISOString();
                // Update performance history
                if (!this.performanceHistory.has(agentId)) {
                    this.performanceHistory.set(agentId, []);
                }
                history = this.performanceHistory.get(agentId);
                history.push(feedback.accuracy_score);
                // Keep only recent history
                if (history.length > 100) {
                    history.splice(0, history.length - 100);
                }
                this.learningMetrics.set(agentId, metrics);
                return [2 /*return*/];
            });
        });
    };
    /**
     * Update learning metrics from knowledge update
     */
    RealTimeLearningSystem.prototype.updateLearningMetricsFromUpdate = function (update) {
        return __awaiter(this, void 0, void 0, function () {
            var metrics, recentUpdates;
            return __generator(this, function (_a) {
                metrics = this.learningMetrics.get(update.agent_id);
                if (!metrics)
                    return [2 /*return*/];
                recentUpdates = this.knowledgeUpdates
                    .filter(function (u) { return u.agent_id === update.agent_id; })
                    .filter(function (u) { return Date.now() - new Date(u.timestamp).getTime() < 3600000; });
                metrics.adaptation_speed = Math.min(1.0, recentUpdates.length / 10);
                // Update knowledge retention based on update type
                if (update.update_type === 'concept_shift') {
                    metrics.knowledge_retention *= 0.9; // Concept shifts reduce retention
                }
                else {
                    metrics.knowledge_retention = Math.min(1.0, metrics.knowledge_retention + 0.01);
                }
                this.learningMetrics.set(update.agent_id, metrics);
                return [2 /*return*/];
            });
        });
    };
    /**
     * Start performance monitoring
     */
    RealTimeLearningSystem.prototype.startPerformanceMonitoring = function () {
        var _this = this;
        var interval = setInterval(function () { return __awaiter(_this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.monitorAgentPerformance()];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        }); }, this.learningConfig.performance_monitoring_interval * 60 * 1000);
        this.learningIntervals.set('performance_monitoring', interval);
    };
    /**
     * Start model update scheduler
     */
    RealTimeLearningSystem.prototype.startModelUpdateScheduler = function () {
        var _this = this;
        var interval = setInterval(function () { return __awaiter(_this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.scheduleModelUpdates()];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        }); }, this.learningConfig.model_update_frequency * 60 * 1000);
        this.learningIntervals.set('model_updates', interval);
    };
    /**
     * Monitor agent performance
     */
    RealTimeLearningSystem.prototype.monitorAgentPerformance = function () {
        return __awaiter(this, void 0, void 0, function () {
            var _i, _a, _b, agentId, metrics, history_1, recentPerformance, degradationEvent;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        _i = 0, _a = Array.from(this.learningMetrics);
                        _c.label = 1;
                    case 1:
                        if (!(_i < _a.length)) return [3 /*break*/, 4];
                        _b = _a[_i], agentId = _b[0], metrics = _b[1];
                        history_1 = this.performanceHistory.get(agentId) || [];
                        if (history_1.length < 5)
                            return [3 /*break*/, 3];
                        recentPerformance = history_1.slice(-5).reduce(function (sum, score) { return sum + score; }, 0) / 5;
                        if (!(recentPerformance < this.learningConfig.auto_retrain_threshold)) return [3 /*break*/, 3];
                        degradationEvent = {
                            id: "perf_degrade_".concat(Date.now(), "_").concat(agentId),
                            event_type: 'performance_degraded',
                            timestamp: new Date().toISOString(),
                            agent_id: agentId,
                            data: { recent_performance: recentPerformance, threshold: this.learningConfig.auto_retrain_threshold },
                            metadata: {
                                source: 'performance_monitor',
                                priority: 'high',
                                requires_action: true
                            }
                        };
                        return [4 /*yield*/, this.processLearningEvent(degradationEvent)];
                    case 2:
                        _c.sent();
                        _c.label = 3;
                    case 3:
                        _i++;
                        return [3 /*break*/, 1];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Schedule model updates
     */
    RealTimeLearningSystem.prototype.scheduleModelUpdates = function () {
        return __awaiter(this, void 0, void 0, function () {
            var _i, _a, _b, agentId, metrics;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        _i = 0, _a = Array.from(this.learningMetrics);
                        _c.label = 1;
                    case 1:
                        if (!(_i < _a.length)) return [3 /*break*/, 4];
                        _b = _a[_i], agentId = _b[0], metrics = _b[1];
                        if (!this.shouldUpdateModel(agentId, metrics)) return [3 /*break*/, 3];
                        return [4 /*yield*/, this.scheduleModelRetraining(agentId, 'scheduled_update')];
                    case 2:
                        _c.sent();
                        _c.label = 3;
                    case 3:
                        _i++;
                        return [3 /*break*/, 1];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Check if model should be updated
     */
    RealTimeLearningSystem.prototype.shouldUpdateModel = function (agentId, metrics) {
        // Check learning efficiency
        if (metrics.learning_efficiency < 0.5)
            return true;
        // Check adaptation speed
        if (metrics.adaptation_speed > 0.8)
            return true;
        // Check knowledge retention
        if (metrics.knowledge_retention < 0.6)
            return true;
        // Check recent updates
        var recentUpdates = this.knowledgeUpdates
            .filter(function (u) { return u.agent_id === agentId; })
            .filter(function (u) { return Date.now() - new Date(u.timestamp).getTime() < 86400000; }); // 24 hours
        return recentUpdates.length > 10;
    };
    /**
     * Schedule model retraining
     */
    RealTimeLearningSystem.prototype.scheduleModelRetraining = function (agentId, reason) {
        return __awaiter(this, void 0, void 0, function () {
            var retrainingEvent;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        console.log("\uD83D\uDCDA Scheduling model retraining for agent ".concat(agentId, ", reason: ").concat(reason));
                        retrainingEvent = {
                            id: "retrain_".concat(Date.now(), "_").concat(agentId),
                            event_type: 'model_updated',
                            timestamp: new Date().toISOString(),
                            agent_id: agentId,
                            data: { reason: reason, scheduled: true },
                            metadata: {
                                source: 'learning_system',
                                priority: 'medium',
                                requires_action: false
                            }
                        };
                        return [4 /*yield*/, this.processLearningEvent(retrainingEvent)];
                    case 1:
                        _a.sent();
                        this.emit('model_retraining_scheduled', { agentId: agentId, reason: reason });
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Update online learning session
     */
    RealTimeLearningSystem.prototype.updateOnlineLearningSession = function (agentId, event) {
        return __awaiter(this, void 0, void 0, function () {
            var session;
            return __generator(this, function (_a) {
                session = this.activeSessions.get(agentId);
                if (!session) {
                    session = {
                        session_id: "session_".concat(Date.now(), "_").concat(agentId),
                        agent_id: agentId,
                        start_time: new Date().toISOString(),
                        learning_events_processed: 0,
                        knowledge_updates_applied: 0,
                        performance_improvement: 0,
                        status: 'active',
                        session_metrics: {
                            avg_learning_rate: this.learningConfig.learning_rate,
                            total_feedback_processed: 0,
                            model_updates_count: 0,
                            drift_detections: 0
                        }
                    };
                    this.activeSessions.set(agentId, session);
                }
                session.learning_events_processed++;
                if (event.event_type === 'feedback_received') {
                    session.session_metrics.total_feedback_processed++;
                }
                if (event.event_type === 'model_updated') {
                    session.session_metrics.model_updates_count++;
                }
                return [2 /*return*/];
            });
        });
    };
    // =============================================================================
    // 🔧 UTILITY METHODS
    // =============================================================================
    RealTimeLearningSystem.prototype.calculateLearningEfficiency = function (agentId) {
        var agentEvents = this.learningEvents.filter(function (e) { return e.agent_id === agentId; });
        var agentUpdates = this.knowledgeUpdates.filter(function (u) { return u.agent_id === agentId; });
        if (agentEvents.length === 0)
            return 0.5;
        var updateRate = agentUpdates.length / agentEvents.length;
        var avgPerformanceImpact = agentUpdates.length > 0
            ? agentUpdates.reduce(function (sum, u) { return sum + u.performance_impact; }, 0) / agentUpdates.length
            : 0;
        return Math.min(1.0, updateRate + avgPerformanceImpact);
    };
    RealTimeLearningSystem.prototype.identifyAffectedFeatures = function (feedback) {
        // Simple heuristic to identify features that might be affected by drift
        var features = ['pattern_confidence', 'anomaly_detection', 'context_complexity', 'prediction_accuracy'];
        // In production, this would use more sophisticated analysis
        return features.slice(0, Math.floor(Math.random() * features.length) + 1);
    };
    RealTimeLearningSystem.prototype.checkImmediateLearningOpportunities = function (prediction, request) {
        return __awaiter(this, void 0, void 0, function () {
            var learningEvent, highVarianceScenarios, learningEvent;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        if (!(prediction.confidence < 0.5)) return [3 /*break*/, 2];
                        learningEvent = {
                            id: "low_conf_".concat(Date.now(), "_").concat(prediction.agent_id),
                            event_type: 'pattern_discovered',
                            timestamp: new Date().toISOString(),
                            agent_id: prediction.agent_id,
                            data: { low_confidence_prediction: prediction, request: request },
                            metadata: {
                                source: 'confidence_monitor',
                                priority: 'medium',
                                requires_action: true
                            }
                        };
                        return [4 /*yield*/, this.processLearningEvent(learningEvent)];
                    case 1:
                        _a.sent();
                        _a.label = 2;
                    case 2:
                        if (!(prediction.alternative_scenarios.length > 0)) return [3 /*break*/, 4];
                        highVarianceScenarios = prediction.alternative_scenarios.filter(function (s) {
                            return Math.abs(s.probability - 0.33) > 0.2;
                        });
                        if (!(highVarianceScenarios.length > 0)) return [3 /*break*/, 4];
                        learningEvent = {
                            id: "high_var_".concat(Date.now(), "_").concat(prediction.agent_id),
                            event_type: 'anomaly_detected',
                            timestamp: new Date().toISOString(),
                            agent_id: prediction.agent_id,
                            data: { high_variance_scenarios: highVarianceScenarios, prediction: prediction },
                            metadata: {
                                source: 'scenario_analyzer',
                                priority: 'low',
                                requires_action: false
                            }
                        };
                        return [4 /*yield*/, this.processLearningEvent(learningEvent)];
                    case 3:
                        _a.sent();
                        _a.label = 4;
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    RealTimeLearningSystem.prototype.setupEventListeners = function () {
        this.on('learning_event', function (event) {
            console.log("\uD83D\uDCDA Learning event: ".concat(event.event_type, " for agent ").concat(event.agent_id));
        });
        this.on('concept_drift_detected', function (drift) {
            console.log("\uD83D\uDD04 Concept drift detected for agent ".concat(drift.agent_id, ": ").concat(drift.drift_type));
        });
        this.on('knowledge_updated', function (update) {
            console.log("\uD83E\uDDE0 Knowledge updated for agent ".concat(update.agent_id, ": ").concat(update.update_type));
        });
        this.on('immediate_learning', function (data) {
            console.log("\uD83D\uDEA8 Immediate learning triggered for agent ".concat(data.agentId));
        });
    };
    RealTimeLearningSystem.prototype.cleanupOldEvents = function () {
        var cutoffTime = Date.now() - 86400000; // 24 hours
        this.learningEvents = this.learningEvents.filter(function (e) {
            return new Date(e.timestamp).getTime() > cutoffTime;
        });
        this.knowledgeUpdates = this.knowledgeUpdates.filter(function (u) {
            return new Date(u.timestamp).getTime() > cutoffTime;
        });
        this.driftDetections = this.driftDetections.filter(function (d) {
            return new Date(d.timestamp).getTime() > cutoffTime;
        });
    };
    RealTimeLearningSystem.prototype.enhanceMonitoring = function (agentId) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                console.log("\uD83D\uDD0D Enhancing monitoring for agent ".concat(agentId));
                return [2 /*return*/];
            });
        });
    };
    // Event handlers
    RealTimeLearningSystem.prototype.handlePredictionEvent = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/];
            });
        });
    };
    RealTimeLearningSystem.prototype.handleFeedbackEvent = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/];
            });
        });
    };
    RealTimeLearningSystem.prototype.handlePatternEvent = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/];
            });
        });
    };
    RealTimeLearningSystem.prototype.handleAnomalyEvent = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/];
            });
        });
    };
    RealTimeLearningSystem.prototype.handleModelUpdateEvent = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/];
            });
        });
    };
    RealTimeLearningSystem.prototype.handlePerformanceDegradationEvent = function (event) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: 
                    // Handle performance degradation
                    return [4 /*yield*/, this.scheduleModelRetraining(event.agent_id, 'performance_degradation')];
                    case 1:
                        // Handle performance degradation
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Get learning system status
     */
    RealTimeLearningSystem.prototype.getSystemStatus = function () {
        var recentUpdates = this.knowledgeUpdates.filter(function (u) {
            return Date.now() - new Date(u.timestamp).getTime() < 3600000;
        } // 1 hour
        );
        var avgEfficiency = Array.from(this.learningMetrics.values())
            .reduce(function (sum, m) { return sum + m.learning_efficiency; }, 0) / Math.max(1, this.learningMetrics.size);
        return {
            active_sessions: this.activeSessions.size,
            total_learning_events: this.learningEvents.length,
            recent_knowledge_updates: recentUpdates.length,
            drift_detections: this.driftDetections.length,
            avg_learning_efficiency: avgEfficiency,
            agents_monitored: this.learningMetrics.size
        };
    };
    /**
     * Get agent learning metrics
     */
    RealTimeLearningSystem.prototype.getAgentMetrics = function (agentId) {
        return this.learningMetrics.get(agentId) || null;
    };
    /**
     * Stop learning system
     */
    RealTimeLearningSystem.prototype.stop = function () {
        // Clear all intervals
        for (var _i = 0, _a = Array.from(this.learningIntervals); _i < _a.length; _i++) {
            var _b = _a[_i], name_1 = _b[0], interval = _b[1];
            clearInterval(interval);
            console.log("Stopped ".concat(name_1, " interval"));
        }
        this.learningIntervals.clear();
        // Complete active sessions
        for (var _c = 0, _d = Array.from(this.activeSessions); _c < _d.length; _c++) {
            var _e = _d[_c], agentId = _e[0], session = _e[1];
            session.status = 'completed';
            session.end_time = new Date().toISOString();
        }
        console.log('🛑 Real-Time Learning System stopped');
    };
    return RealTimeLearningSystem;
}(events_1.EventEmitter));
exports.RealTimeLearningSystem = RealTimeLearningSystem;
exports.default = RealTimeLearningSystem;

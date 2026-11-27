#!/usr/bin/env node
"use strict";
/**
 * 🔮 Precognitive Agent System
 *
 * Specialized sub-agents using Gemini embeddings for predictive analysis,
 * pattern recognition, and proactive intelligence within the Cognitive Architect ecosystem.
 *
 * Inspired by "Minority Report" precogs, these agents anticipate needs, detect patterns,
 * and provide predictive insights for enhanced cognitive processing.
 */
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
exports.PrecognitiveAgentSystem = exports.GeminiEmbeddingEngine = exports.PRECOG_AGENTS = void 0;
exports.initializePrecogSystem = initializePrecogSystem;
exports.getPrecogMetrics = getPrecogMetrics;
var generative_ai_1 = require("@google/generative-ai");
// =============================================================================
// 🔮 SPECIALIZED PRECOG AGENTS
// =============================================================================
exports.PRECOG_AGENTS = {
    'agatha': {
        id: 'agatha',
        name: 'Agatha - Pattern Recognition Precog',
        specialty: 'code_patterns_and_architecture',
        embedding_model: 'text-embedding-004',
        prediction_horizon: 'short-term',
        confidence_threshold: 0.75,
        active: true
    },
    'arthur': {
        id: 'arthur',
        name: 'Arthur - Workflow Optimization Precog',
        specialty: 'developer_workflow_and_efficiency',
        embedding_model: 'text-embedding-004',
        prediction_horizon: 'immediate',
        confidence_threshold: 0.70,
        active: true
    },
    'dash': {
        id: 'dash',
        name: 'Dash - Technology Trend Precog',
        specialty: 'technology_trends_and_adoption',
        embedding_model: 'text-embedding-004',
        prediction_horizon: 'long-term',
        confidence_threshold: 0.65,
        active: true
    }
};
/**
 * Initialize the precognitive agent system
 */
function initializePrecogSystem(geminiApiKey, initialContext) {
    return __awaiter(this, void 0, void 0, function () {
        var system, contextTexts;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    system = new PrecognitiveAgentSystem(geminiApiKey);
                    if (!initialContext) return [3 /*break*/, 2];
                    contextTexts = __spreadArray(__spreadArray(__spreadArray(__spreadArray([], initialContext.session_history, true), initialContext.user_patterns.map(function (p) { return p.text; }), true), initialContext.project_context.map(function (p) { return p.text; }), true), initialContext.recent_actions, true);
                    return [4 /*yield*/, system.addContext('initial', contextTexts)];
                case 1:
                    _a.sent();
                    _a.label = 2;
                case 2: return [2 /*return*/, system];
            }
        });
    });
}
;
// =============================================================================
// 🧮 GEMINI EMBEDDING INTEGRATION
// =============================================================================
var GeminiEmbeddingEngine = /** @class */ (function () {
    function GeminiEmbeddingEngine(apiKey) {
        this.genAI = new generative_ai_1.GoogleGenerativeAI(apiKey);
        this.embeddingModel = this.genAI.getGenerativeModel({ model: 'text-embedding-004' });
    }
    /**
     * Generate embeddings for text using Gemini API
     */
    GeminiEmbeddingEngine.prototype.generateEmbedding = function (text) {
        return __awaiter(this, void 0, void 0, function () {
            var maxAttempts, baseDelay, _loop_1, this_1, attempt, state_1;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        maxAttempts = 3;
                        baseDelay = 200;
                        _loop_1 = function (attempt) {
                            var result, vec, error_1, delay;
                            return __generator(this, function (_c) {
                                switch (_c.label) {
                                    case 0:
                                        _c.trys.push([0, 2, , 3]);
                                        return [4 /*yield*/, this_1.embeddingModel.embedContent(text)];
                                    case 1:
                                        result = _c.sent();
                                        vec = (_a = result === null || result === void 0 ? void 0 : result.embedding) === null || _a === void 0 ? void 0 : _a.values;
                                        if (Array.isArray(vec) && vec.length > 0) {
                                            return [2 /*return*/, { value: vec }];
                                        }
                                        else {
                                            // Log sampled provider response for diagnostics
                                            try {
                                                console.warn('generateEmbedding: received invalid embedding shape', { attempt: attempt, textSnippet: String(text).slice(0, 200), returnedShape: Array.isArray(vec) ? vec.length : typeof vec });
                                            }
                                            catch (e) { }
                                            // fallthrough to retry
                                        }
                                        return [3 /*break*/, 3];
                                    case 2:
                                        error_1 = _c.sent();
                                        try {
                                            console.warn("generateEmbedding: embedding API error (attempt ".concat(attempt, "):"), (error_1 && error_1.message) ? error_1.message : String(error_1));
                                        }
                                        catch (e) { }
                                        return [3 /*break*/, 3];
                                    case 3:
                                        delay = baseDelay * Math.pow(2, attempt - 1);
                                        return [4 /*yield*/, new Promise(function (resolve) { return setTimeout(resolve, delay); })];
                                    case 4:
                                        _c.sent();
                                        return [2 /*return*/];
                                }
                            });
                        };
                        this_1 = this;
                        attempt = 1;
                        _b.label = 1;
                    case 1:
                        if (!(attempt <= maxAttempts)) return [3 /*break*/, 4];
                        return [5 /*yield**/, _loop_1(attempt)];
                    case 2:
                        state_1 = _b.sent();
                        if (typeof state_1 === "object")
                            return [2 /*return*/, state_1.value];
                        _b.label = 3;
                    case 3:
                        attempt++;
                        return [3 /*break*/, 1];
                    case 4: 
                    // If we reach here, attempts failed or returned invalid shape
                    throw new Error('Embedding generation failed after retries or returned invalid vector');
                }
            });
        });
    };
    /**
     * Generate embeddings for multiple texts in batch
     */
    GeminiEmbeddingEngine.prototype.batchGenerateEmbeddings = function (texts) {
        return __awaiter(this, void 0, void 0, function () {
            var embeddings, batchSize, _loop_2, i;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        embeddings = [];
                        batchSize = 10;
                        _loop_2 = function (i) {
                            var batch, batchPromises, batchResults;
                            return __generator(this, function (_b) {
                                switch (_b.label) {
                                    case 0:
                                        batch = texts.slice(i, i + batchSize);
                                        batchPromises = batch.map(function (text, index) { return __awaiter(_this, void 0, void 0, function () {
                                            var vector;
                                            return __generator(this, function (_a) {
                                                switch (_a.label) {
                                                    case 0: return [4 /*yield*/, this.generateEmbedding(text)];
                                                    case 1:
                                                        vector = _a.sent();
                                                        return [2 /*return*/, {
                                                                text: text,
                                                                vector: vector,
                                                                metadata: { batch_index: i + index },
                                                                timestamp: new Date().toISOString()
                                                            }];
                                                }
                                            });
                                        }); });
                                        return [4 /*yield*/, Promise.all(batchPromises)];
                                    case 1:
                                        batchResults = _b.sent();
                                        embeddings.push.apply(embeddings, batchResults);
                                        if (!(i + batchSize < texts.length)) return [3 /*break*/, 3];
                                        return [4 /*yield*/, new Promise(function (resolve) { return setTimeout(resolve, 100); })];
                                    case 2:
                                        _b.sent();
                                        _b.label = 3;
                                    case 3: return [2 /*return*/];
                                }
                            });
                        };
                        i = 0;
                        _a.label = 1;
                    case 1:
                        if (!(i < texts.length)) return [3 /*break*/, 4];
                        return [5 /*yield**/, _loop_2(i)];
                    case 2:
                        _a.sent();
                        _a.label = 3;
                    case 3:
                        i += batchSize;
                        return [3 /*break*/, 1];
                    case 4: return [2 /*return*/, embeddings];
                }
            });
        });
    };
    /**
     * Calculate cosine similarity between two embedding vectors (defensive)
     */
    GeminiEmbeddingEngine.prototype.calculateCosineSimilarity = function (vectorA, vectorB) {
        // Defensive validation: ensure arrays exist
        if (!Array.isArray(vectorA) || !Array.isArray(vectorB)) {
            try {
                console.warn('calculateCosineSimilarity: one or both vectors are missing or not arrays', { aLen: vectorA === null || vectorA === void 0 ? void 0 : vectorA.length, bLen: vectorB === null || vectorB === void 0 ? void 0 : vectorB.length });
            }
            catch (_a) { }
            return NaN;
        }
        // Defensive validation: non-empty
        if (vectorA.length === 0 || vectorB.length === 0) {
            try {
                console.warn('calculateCosineSimilarity: one or both vectors are empty', { aLen: vectorA.length, bLen: vectorB.length });
            }
            catch (_b) { }
            return NaN;
        }
        // If dimensions mismatch, do not throw — log and return NaN to allow caller to handle gracefully
        if (vectorA.length !== vectorB.length) {
            try {
                console.warn('calculateCosineSimilarity: vector dimension mismatch', { aLen: vectorA.length, bLen: vectorB.length });
            }
            catch (_c) { }
            return NaN;
        }
        var dotProduct = 0;
        var normA = 0;
        var normB = 0;
        for (var i = 0; i < vectorA.length; i++) {
            var a = Number(vectorA[i]) || 0;
            var b = Number(vectorB[i]) || 0;
            dotProduct += a * b;
            normA += a * a;
            normB += b * b;
        }
        normA = Math.sqrt(normA);
        normB = Math.sqrt(normB);
        if (normA === 0 || normB === 0) {
            try {
                console.warn('calculateCosineSimilarity: zero-norm vector encountered');
            }
            catch (_d) { }
            return NaN;
        }
        return dotProduct / (normA * normB);
    };
    /**
     * Find most similar embeddings using semantic search
     */
    GeminiEmbeddingEngine.prototype.semanticSearch = function (queryText_1, embeddingBank_1) {
        return __awaiter(this, arguments, void 0, function (queryText, embeddingBank, topK) {
            var queryVector, similarities;
            var _this = this;
            if (topK === void 0) { topK = 5; }
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.generateEmbedding(queryText)];
                    case 1:
                        queryVector = _a.sent();
                        similarities = embeddingBank.map(function (embedding) {
                            var sim = _this.calculateCosineSimilarity(queryVector, embedding.vector);
                            // Treat invalid similarity (NaN) as -Infinity so it sorts to the end
                            var similarity = Number.isNaN(sim) ? -Infinity : sim;
                            return { embedding: embedding, similarity: similarity };
                        });
                        return [2 /*return*/, similarities
                                .sort(function (a, b) { return b.similarity - a.similarity; })
                                .slice(0, topK)];
                }
            });
        });
    };
    return GeminiEmbeddingEngine;
}());
exports.GeminiEmbeddingEngine = GeminiEmbeddingEngine;
// =============================================================================
// 🔮 PRECOGNITIVE AGENT SYSTEM
// =============================================================================
var PrecognitiveAgentSystem = /** @class */ (function () {
    function PrecognitiveAgentSystem(geminiApiKey) {
        this.contextBank = new Map();
        this.predictionHistory = [];
        this.embeddingEngine = new GeminiEmbeddingEngine(geminiApiKey);
        this.agents = __assign({}, exports.PRECOG_AGENTS);
    }
    /**
     * Initialize precog system with historical context
     */
    PrecognitiveAgentSystem.prototype.initializePrecogSystem = function (context) {
        return __awaiter(this, void 0, void 0, function () {
            var sessionEmbeddings;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        console.log('🔮 Initializing Precognitive Agent System...');
                        if (!(context.session_history.length > 0)) return [3 /*break*/, 2];
                        return [4 /*yield*/, this.embeddingEngine.batchGenerateEmbeddings(context.session_history)];
                    case 1:
                        sessionEmbeddings = _a.sent();
                        this.contextBank.set('session_history', sessionEmbeddings);
                        _a.label = 2;
                    case 2:
                        // Store user patterns and project context
                        if (context.user_patterns.length > 0) {
                            this.contextBank.set('user_patterns', context.user_patterns);
                        }
                        if (context.project_context.length > 0) {
                            this.contextBank.set('project_context', context.project_context);
                        }
                        console.log("\u2705 Precog system initialized with ".concat(this.contextBank.size, " context banks"));
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Generate predictions from all active precog agents
     */
    PrecognitiveAgentSystem.prototype.generatePrecogPredictions = function (currentContext, workspace_state) {
        return __awaiter(this, void 0, void 0, function () {
            var predictions, currentEmbedding, _i, _a, agent, prediction, error_2;
            var _b;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        predictions = [];
                        return [4 /*yield*/, this.embeddingEngine.generateEmbedding(currentContext)];
                    case 1:
                        currentEmbedding = _c.sent();
                        _i = 0, _a = Object.values(this.agents);
                        _c.label = 2;
                    case 2:
                        if (!(_i < _a.length)) return [3 /*break*/, 7];
                        agent = _a[_i];
                        if (!agent.active)
                            return [3 /*break*/, 6];
                        _c.label = 3;
                    case 3:
                        _c.trys.push([3, 5, , 6]);
                        return [4 /*yield*/, this.runPrecogAgent(agent, currentContext, currentEmbedding, workspace_state)];
                    case 4:
                        prediction = _c.sent();
                        if (prediction && prediction.confidence >= agent.confidence_threshold) {
                            predictions.push(prediction);
                        }
                        return [3 /*break*/, 6];
                    case 5:
                        error_2 = _c.sent();
                        console.error("Precog agent ".concat(agent.id, " failed:"), error_2);
                        return [3 /*break*/, 6];
                    case 6:
                        _i++;
                        return [3 /*break*/, 2];
                    case 7:
                        // Store predictions in history
                        (_b = this.predictionHistory).push.apply(_b, predictions);
                        return [2 /*return*/, predictions.sort(function (a, b) { return b.confidence - a.confidence; })];
                }
            });
        });
    };
    /**
     * Run individual precog agent analysis
     */
    PrecognitiveAgentSystem.prototype.runPrecogAgent = function (agent, context, contextEmbedding, workspace_state) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (agent.specialty) {
                    case 'code_patterns_and_architecture':
                        return [2 /*return*/, this.runAgathaAnalysis(agent, context, contextEmbedding, workspace_state)];
                    case 'developer_workflow_and_efficiency':
                        return [2 /*return*/, this.runArthurAnalysis(agent, context, contextEmbedding, workspace_state)];
                    case 'technology_trends_and_adoption':
                        return [2 /*return*/, this.runDashAnalysis(agent, context, contextEmbedding, workspace_state)];
                    default:
                        console.warn("Unknown precog specialty: ".concat(agent.specialty));
                        return [2 /*return*/, null];
                }
                return [2 /*return*/];
            });
        });
    };
    /**
     * Agatha - Pattern Recognition Precog
     */
    PrecognitiveAgentSystem.prototype.runAgathaAnalysis = function (agent, context, contextEmbedding, workspace_state) {
        return __awaiter(this, void 0, void 0, function () {
            var projectContext, similarPatterns, patterns, confidence, prediction, predictionType;
            var _this = this;
            return __generator(this, function (_a) {
                projectContext = this.contextBank.get('project_context') || [];
                if (projectContext.length === 0) {
                    return [2 /*return*/, null];
                }
                similarPatterns = projectContext
                    .map(function (embedding) {
                    if (!embedding.vector || embedding.vector.length === 0) {
                        return { embedding: embedding, similarity: -1 };
                    }
                    return {
                        embedding: embedding,
                        similarity: _this.embeddingEngine.calculateCosineSimilarity(contextEmbedding, embedding.vector)
                    };
                })
                    .filter(function (result) { return result.similarity > 0.6; })
                    .sort(function (a, b) { return b.similarity - a.similarity; })
                    .slice(0, 3);
                if (similarPatterns.length === 0) {
                    return [2 /*return*/, null];
                }
                patterns = similarPatterns.map(function (p) { return p.embedding.text; });
                confidence = Math.min(similarPatterns.reduce(function (sum, p) { return sum + p.similarity; }, 0) / similarPatterns.length, 0.95);
                prediction = '';
                predictionType = 'pattern';
                if (context.toLowerCase().includes('architecture') || context.toLowerCase().includes('design')) {
                    prediction = "Based on similar architectural patterns, consider implementing a microservices approach with event-driven communication.";
                    predictionType = 'opportunity';
                }
                else if (context.toLowerCase().includes('refactor') || context.toLowerCase().includes('optimize')) {
                    prediction = "Pattern analysis suggests focusing on separation of concerns and dependency injection for better maintainability.";
                    predictionType = 'pattern';
                }
                else {
                    prediction = "Detected recurring patterns suggest potential for abstraction into reusable components.";
                    predictionType = 'opportunity';
                }
                return [2 /*return*/, {
                        agent_id: agent.id,
                        prediction_type: predictionType,
                        confidence: confidence,
                        time_horizon: 'Next 2-4 development cycles',
                        prediction: prediction,
                        supporting_evidence: patterns,
                        recommended_actions: [
                            'Review similar pattern implementations',
                            'Consider creating abstraction layer',
                            'Plan refactoring strategy'
                        ],
                        timestamp: new Date().toISOString()
                    }];
            });
        });
    };
    /**
     * Arthur - Workflow Optimization Precog
     */
    PrecognitiveAgentSystem.prototype.runArthurAnalysis = function (agent, context, contextEmbedding, workspace_state) {
        return __awaiter(this, void 0, void 0, function () {
            var sessionHistory, recentActions, actionPatterns, actionCounts, repetitiveActions, confidence;
            return __generator(this, function (_a) {
                sessionHistory = this.contextBank.get('session_history') || [];
                if (sessionHistory.length < 3) {
                    return [2 /*return*/, null];
                }
                recentActions = sessionHistory.slice(-10);
                actionPatterns = recentActions.map(function (action) { return action.text.toLowerCase(); });
                actionCounts = {};
                actionPatterns.forEach(function (action) {
                    var key = action.split(' ').slice(0, 3).join(' '); // First 3 words
                    actionCounts[key] = (actionCounts[key] || 0) + 1;
                });
                repetitiveActions = Object.entries(actionCounts)
                    .filter(function (_a) {
                    var count = _a[1];
                    return count >= 3;
                })
                    .map(function (_a) {
                    var action = _a[0];
                    return action;
                });
                if (repetitiveActions.length === 0) {
                    return [2 /*return*/, null];
                }
                confidence = Math.min(0.8, repetitiveActions.length * 0.2 + 0.4);
                return [2 /*return*/, {
                        agent_id: agent.id,
                        prediction_type: 'opportunity',
                        confidence: confidence,
                        time_horizon: 'Immediate (next session)',
                        prediction: "Detected repetitive workflow patterns that could be automated or optimized.",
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
                                    problem_statement: "Detected repetitive workflow patterns: ".concat(repetitiveActions.join(', '), ". How can we automate or optimize these workflows?"),
                                    initial_focus_areas: ['automation', 'workflow_optimization', 'productivity'],
                                    output_detail_level: 'actionable_sequence'
                                }
                            }
                        ],
                        timestamp: new Date().toISOString()
                    }];
            });
        });
    };
    /**
     * Dash - Technology Trend Precog
     */
    PrecognitiveAgentSystem.prototype.runDashAnalysis = function (agent, context, contextEmbedding, workspace_state) {
        return __awaiter(this, void 0, void 0, function () {
            var trendKeywords, contextLower, detectedTrends, confidence, trendPredictions, primaryTrend, prediction;
            return __generator(this, function (_a) {
                trendKeywords = [
                    'ai', 'machine learning', 'kubernetes', 'serverless', 'edge computing',
                    'webassembly', 'rust', 'typescript', 'react', 'next.js', 'tailwind'
                ];
                contextLower = context.toLowerCase();
                detectedTrends = trendKeywords.filter(function (keyword) { return contextLower.includes(keyword); });
                if (detectedTrends.length === 0) {
                    return [2 /*return*/, null];
                }
                confidence = Math.min(0.7, detectedTrends.length * 0.15 + 0.3);
                trendPredictions = {
                    'ai': 'AI integration will become critical for competitive advantage',
                    'kubernetes': 'Container orchestration adoption will accelerate',
                    'serverless': 'Serverless architecture will reduce operational overhead',
                    'typescript': 'TypeScript adoption will improve code quality and developer experience',
                    'rust': 'Rust adoption for performance-critical components will increase',
                    'webassembly': 'WebAssembly will enable high-performance applications in the browser',
                    'model context protocol': 'The Model Context Protocol will standardize interactions between AI models and applications',
                    'agent to agent': 'Agent-to-agent communication will streamline workflows and improve efficiency'
                };
                primaryTrend = detectedTrends[0];
                prediction = trendPredictions[primaryTrend] || "".concat(primaryTrend, " will become increasingly important in the technology landscape");
                return [2 /*return*/, {
                        agent_id: agent.id,
                        prediction_type: 'trend',
                        confidence: confidence,
                        time_horizon: '6-18 months',
                        prediction: prediction,
                        supporting_evidence: detectedTrends,
                        recommended_actions: [
                            "Research ".concat(primaryTrend, " implementation strategies"),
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
                    }];
            });
        });
    };
    /**
     * Add new context to the embedding bank
     */
    PrecognitiveAgentSystem.prototype.addContext = function (category, texts) {
        return __awaiter(this, void 0, void 0, function () {
            var embeddings, validEmbeddings, invalidEntries, repairAttempts, i, e, len, repaired, attempt, newVec, err_1, existingEmbeddings;
            var _a, _b;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        // Generate embeddings
                        if (!texts || texts.length === 0) {
                            return [2 /*return*/];
                        }
                        return [4 /*yield*/, this.embeddingEngine.batchGenerateEmbeddings(texts)];
                    case 1:
                        embeddings = _c.sent();
                        validEmbeddings = [];
                        invalidEntries = [];
                        repairAttempts = [];
                        i = 0;
                        _c.label = 2;
                    case 2:
                        if (!(i < embeddings.length)) return [3 /*break*/, 11];
                        e = embeddings[i];
                        len = Array.isArray(e === null || e === void 0 ? void 0 : e.vector) ? e.vector.length : 0;
                        if (!(!Array.isArray(e === null || e === void 0 ? void 0 : e.vector) || len === 0)) return [3 /*break*/, 9];
                        repaired = false;
                        attempt = 1;
                        _c.label = 3;
                    case 3:
                        if (!(attempt <= 2 && !repaired)) return [3 /*break*/, 8];
                        _c.label = 4;
                    case 4:
                        _c.trys.push([4, 6, , 7]);
                        return [4 /*yield*/, this.embeddingEngine.generateEmbedding((_b = (_a = e === null || e === void 0 ? void 0 : e.text) !== null && _a !== void 0 ? _a : texts[i]) !== null && _b !== void 0 ? _b : '')];
                    case 5:
                        newVec = _c.sent();
                        if (Array.isArray(newVec) && newVec.length > 0) {
                            e = __assign(__assign({}, e), { vector: newVec, metadata: __assign(__assign({}, ((e === null || e === void 0 ? void 0 : e.metadata) || {})), { repairedAttempt: attempt }) });
                            len = newVec.length;
                            repaired = true;
                            repairAttempts.push({ index: i, success: true, reason: "repaired_attempt_".concat(attempt) });
                        }
                        else {
                            repairAttempts.push({ index: i, success: false, reason: "empty_vector_attempt_".concat(attempt) });
                        }
                        return [3 /*break*/, 7];
                    case 6:
                        err_1 = _c.sent();
                        repairAttempts.push({ index: i, success: false, reason: "error_attempt_".concat(attempt, ":").concat(err_1 === null || err_1 === void 0 ? void 0 : err_1.message) });
                        return [3 /*break*/, 7];
                    case 7:
                        attempt++;
                        return [3 /*break*/, 3];
                    case 8:
                        if (!repaired) {
                            invalidEntries.push({ index: i, reason: 'empty_or_missing_vector_after_repair', metadata: e === null || e === void 0 ? void 0 : e.metadata });
                            return [3 /*break*/, 10];
                        }
                        _c.label = 9;
                    case 9:
                        // Final check
                        if (Array.isArray(e.vector) && e.vector.length > 0) {
                            validEmbeddings.push(e);
                        }
                        else {
                            invalidEntries.push({ index: i, reason: 'invalid_after_repair', metadata: e === null || e === void 0 ? void 0 : e.metadata });
                        }
                        _c.label = 10;
                    case 10:
                        i++;
                        return [3 /*break*/, 2];
                    case 11:
                        // Log summary of repairs and invalids
                        if (repairAttempts.length > 0) {
                            try {
                                console.info("Precog: repair attempts for category='".concat(category, "':"), repairAttempts.slice(0, 10));
                            }
                            catch (e) { }
                        }
                        if (invalidEntries.length > 0) {
                            try {
                                console.warn("Precog: filtered out ".concat(invalidEntries.length, " invalid embeddings for category='").concat(category, "'. Sample metadata:"), invalidEntries.slice(0, 5));
                            }
                            catch (e) { }
                        }
                        existingEmbeddings = this.contextBank.get(category) || [];
                        this.contextBank.set(category, __spreadArray(__spreadArray([], existingEmbeddings, true), validEmbeddings, true));
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Get precog system status and statistics
     */
    PrecognitiveAgentSystem.prototype.getSystemStatus = function () {
        return {
            active_agents: Object.values(this.agents).filter(function (a) { return a.active; }).length,
            total_agents: Object.keys(this.agents).length,
            context_banks: Array.from(this.contextBank.keys()),
            total_embeddings: Array.from(this.contextBank.values()).reduce(function (sum, bank) { return sum + bank.length; }, 0),
            recent_predictions: this.predictionHistory.slice(-10),
            prediction_history_size: this.predictionHistory.length
        };
    };
    /**
     * Semantic search across all context banks
     */
    PrecognitiveAgentSystem.prototype.searchContext = function (query_1) {
        return __awaiter(this, arguments, void 0, function (query, topK) {
            var allResults, entries, _loop_3, this_2, _i, entries_1, _a, category, embeddings;
            if (topK === void 0) { topK = 5; }
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        allResults = [];
                        entries = Array.from(this.contextBank.entries());
                        _loop_3 = function (category, embeddings) {
                            var results;
                            return __generator(this, function (_c) {
                                switch (_c.label) {
                                    case 0: return [4 /*yield*/, this_2.embeddingEngine.semanticSearch(query, embeddings, topK)];
                                    case 1:
                                        results = _c.sent();
                                        results.forEach(function (result) {
                                            allResults.push({
                                                text: result.embedding.text,
                                                similarity: result.similarity,
                                                category: category
                                            });
                                        });
                                        return [2 /*return*/];
                                }
                            });
                        };
                        this_2 = this;
                        _i = 0, entries_1 = entries;
                        _b.label = 1;
                    case 1:
                        if (!(_i < entries_1.length)) return [3 /*break*/, 4];
                        _a = entries_1[_i], category = _a[0], embeddings = _a[1];
                        return [5 /*yield**/, _loop_3(category, embeddings)];
                    case 2:
                        _b.sent();
                        _b.label = 3;
                    case 3:
                        _i++;
                        return [3 /*break*/, 1];
                    case 4: return [2 /*return*/, allResults
                            .sort(function (a, b) { return b.similarity - a.similarity; })
                            .slice(0, topK)];
                }
            });
        });
    };
    /**
     * Get a summary of the precog system's capabilities
     */
    PrecognitiveAgentSystem.prototype.getCapabilitiesSummary = function () {
        return {
            description: "Precognitive Agent System with semantic search capabilities.",
            agents: Object.values(this.agents).map(function (agent) { return ({
                name: agent.name,
                specialty: agent.specialty,
                prediction_horizon: agent.prediction_horizon
            }); }),
            resources: [
                {
                    uri: "precog://search?q={query}&k={topK}",
                    description: "Perform a semantic search across the knowledge base."
                }
            ]
        };
    };
    return PrecognitiveAgentSystem;
}());
exports.PrecognitiveAgentSystem = PrecognitiveAgentSystem;
var precogMetrics = {
    repairAttempts: 0,
    droppedEmbeddings: 0,
    successfulEmbeddings: 0,
};
function getPrecogMetrics() {
    return precogMetrics;
}

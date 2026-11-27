#!/usr/bin/env node
"use strict";
/**
 * 🧠 Enhanced ML Analytics for Precognitive Agent System
 *
 * Advanced machine learning capabilities for pattern recognition, anomaly detection,
 * and predictive analytics with real-time learning and adaptation.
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
exports.AnomalyDetectionEngine = exports.AdvancedPatternRecognition = void 0;
// =============================================================================
// 🧮 ADVANCED PATTERN RECOGNITION ENGINE
// =============================================================================
var AdvancedPatternRecognition = /** @class */ (function () {
    function AdvancedPatternRecognition(config) {
        this.patterns = new Map();
        this.patternHistory = [];
        this.config = config;
    }
    /**
     * Detect patterns in embedding sequences using advanced ML techniques
     */
    AdvancedPatternRecognition.prototype.detectPatterns = function (embeddings, context) {
        return __awaiter(this, void 0, void 0, function () {
            var detectedPatterns, sequentialPatterns, structuralPatterns, temporalPatterns;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        detectedPatterns = [];
                        return [4 /*yield*/, this.detectSequentialPatterns(embeddings, context)];
                    case 1:
                        sequentialPatterns = _a.sent();
                        detectedPatterns.push.apply(detectedPatterns, sequentialPatterns);
                        return [4 /*yield*/, this.detectStructuralPatterns(embeddings, context)];
                    case 2:
                        structuralPatterns = _a.sent();
                        detectedPatterns.push.apply(detectedPatterns, structuralPatterns);
                        return [4 /*yield*/, this.detectTemporalPatterns(embeddings, context)];
                    case 3:
                        temporalPatterns = _a.sent();
                        detectedPatterns.push.apply(detectedPatterns, temporalPatterns);
                        // Update pattern database
                        return [4 /*yield*/, this.updatePatternDatabase(detectedPatterns)];
                    case 4:
                        // Update pattern database
                        _a.sent();
                        return [2 /*return*/, detectedPatterns.filter(function (p) { return p.confidence >= _this.config.confidence_threshold; })];
                }
            });
        });
    };
    /**
     * Detect sequential patterns in code/workflow sequences
     */
    AdvancedPatternRecognition.prototype.detectSequentialPatterns = function (embeddings, context) {
        return __awaiter(this, void 0, void 0, function () {
            var patterns, windowSize, i, sequence, sequenceText, sequenceEmbedding, similarity, existingPattern, newPattern;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        patterns = [];
                        windowSize = 3;
                        i = 0;
                        _a.label = 1;
                    case 1:
                        if (!(i <= embeddings.length - windowSize)) return [3 /*break*/, 4];
                        sequence = embeddings.slice(i, i + windowSize);
                        sequenceText = sequence.map(function (e) { return e.text; }).join(' -> ');
                        sequenceEmbedding = this.calculateSequenceEmbedding(sequence);
                        return [4 /*yield*/, this.findSimilarPattern(sequenceEmbedding, 'sequential')];
                    case 2:
                        similarity = _a.sent();
                        if (similarity.confidence > 0.8) {
                            existingPattern = this.patterns.get(similarity.patternId);
                            if (existingPattern) {
                                existingPattern.frequency++;
                                existingPattern.last_seen = new Date().toISOString();
                                existingPattern.metadata.examples.push(sequenceText);
                            }
                        }
                        else {
                            newPattern = {
                                id: "seq_".concat(Date.now(), "_").concat(i),
                                pattern_type: 'sequential',
                                confidence: this.calculatePatternConfidence(sequence, context),
                                frequency: 1,
                                last_seen: new Date().toISOString(),
                                embedding: sequenceEmbedding,
                                metadata: {
                                    context: context,
                                    examples: [sequenceText],
                                    success_rate: 0.8, // Initial estimate
                                    impact_score: this.calculateImpactScore(sequence, context)
                                }
                            };
                            patterns.push(newPattern);
                        }
                        _a.label = 3;
                    case 3:
                        i++;
                        return [3 /*break*/, 1];
                    case 4: return [2 /*return*/, patterns];
                }
            });
        });
    };
    /**
     * Detect structural patterns in code architecture
     */
    AdvancedPatternRecognition.prototype.detectStructuralPatterns = function (embeddings, context) {
        return __awaiter(this, void 0, void 0, function () {
            var patterns, clusters, _i, clusters_1, cluster, clusterEmbedding, clusterText, pattern;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        patterns = [];
                        return [4 /*yield*/, this.clusterEmbeddings(embeddings, 'structural')];
                    case 1:
                        clusters = _a.sent();
                        for (_i = 0, clusters_1 = clusters; _i < clusters_1.length; _i++) {
                            cluster = clusters_1[_i];
                            if (cluster.length >= 2) { // Minimum cluster size for pattern
                                clusterEmbedding = this.calculateClusterCentroid(cluster);
                                clusterText = cluster.map(function (e) { return e.text; }).join(', ');
                                pattern = {
                                    id: "struct_".concat(Date.now(), "_").concat(Math.random().toString(36).substr(2, 9)),
                                    pattern_type: 'structural',
                                    confidence: this.calculateClusterConfidence(cluster),
                                    frequency: cluster.length,
                                    last_seen: new Date().toISOString(),
                                    embedding: clusterEmbedding,
                                    metadata: {
                                        context: context,
                                        examples: cluster.map(function (e) { return e.text; }),
                                        success_rate: 0.75,
                                        impact_score: this.calculateClusterImpact(cluster, context)
                                    }
                                };
                                patterns.push(pattern);
                            }
                        }
                        return [2 /*return*/, patterns];
                }
            });
        });
    };
    /**
     * Detect temporal patterns based on timing and frequency
     */
    AdvancedPatternRecognition.prototype.detectTemporalPatterns = function (embeddings, context) {
        return __awaiter(this, void 0, void 0, function () {
            var patterns, sortedEmbeddings, timeIntervals, _i, timeIntervals_1, interval, pattern;
            return __generator(this, function (_a) {
                patterns = [];
                sortedEmbeddings = embeddings
                    .filter(function (e) { return e.timestamp; })
                    .sort(function (a, b) { return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(); });
                if (sortedEmbeddings.length < 3)
                    return [2 /*return*/, patterns];
                timeIntervals = this.analyzeTimeIntervals(sortedEmbeddings);
                for (_i = 0, timeIntervals_1 = timeIntervals; _i < timeIntervals_1.length; _i++) {
                    interval = timeIntervals_1[_i];
                    if (interval.frequency >= 3 && interval.regularity > 0.7) {
                        pattern = {
                            id: "temporal_".concat(Date.now(), "_").concat(interval.action_type),
                            pattern_type: 'temporal',
                            confidence: interval.regularity,
                            frequency: interval.frequency,
                            last_seen: new Date().toISOString(),
                            embedding: interval.representative_embedding,
                            metadata: {
                                context: context,
                                examples: interval.examples,
                                success_rate: 0.85,
                                impact_score: interval.impact_score
                            }
                        };
                        patterns.push(pattern);
                    }
                }
                return [2 /*return*/, patterns];
            });
        });
    };
    /**
     * Calculate sequence embedding by averaging component embeddings
     */
    AdvancedPatternRecognition.prototype.calculateSequenceEmbedding = function (sequence) {
        if (sequence.length === 0)
            return [];
        var dimension = sequence[0].vector.length;
        var result = new Array(dimension).fill(0);
        for (var _i = 0, sequence_1 = sequence; _i < sequence_1.length; _i++) {
            var embedding = sequence_1[_i];
            for (var i = 0; i < dimension; i++) {
                result[i] += embedding.vector[i];
            }
        }
        // Average the vectors
        for (var i = 0; i < dimension; i++) {
            result[i] /= sequence.length;
        }
        return result;
    };
    /**
     * Find similar existing patterns
     */
    AdvancedPatternRecognition.prototype.findSimilarPattern = function (embedding, patternType) {
        return __awaiter(this, void 0, void 0, function () {
            var bestMatch, _i, _a, _b, id, pattern, similarity;
            return __generator(this, function (_c) {
                bestMatch = { patternId: '', confidence: 0 };
                for (_i = 0, _a = Array.from(this.patterns); _i < _a.length; _i++) {
                    _b = _a[_i], id = _b[0], pattern = _b[1];
                    if (pattern.pattern_type === patternType) {
                        similarity = this.calculateCosineSimilarity(embedding, pattern.embedding);
                        if (similarity > bestMatch.confidence) {
                            bestMatch = { patternId: id, confidence: similarity };
                        }
                    }
                }
                return [2 /*return*/, bestMatch];
            });
        });
    };
    /**
     * Calculate cosine similarity between two vectors
     */
    AdvancedPatternRecognition.prototype.calculateCosineSimilarity = function (vectorA, vectorB) {
        if (vectorA.length !== vectorB.length)
            return 0;
        var dotProduct = 0;
        var normA = 0;
        var normB = 0;
        for (var i = 0; i < vectorA.length; i++) {
            dotProduct += vectorA[i] * vectorB[i];
            normA += vectorA[i] * vectorA[i];
            normB += vectorB[i] * vectorB[i];
        }
        normA = Math.sqrt(normA);
        normB = Math.sqrt(normB);
        if (normA === 0 || normB === 0)
            return 0;
        return dotProduct / (normA * normB);
    };
    /**
     * Calculate pattern confidence based on context and frequency
     */
    AdvancedPatternRecognition.prototype.calculatePatternConfidence = function (sequence, context) {
        // Base confidence from sequence coherence
        var confidence = 0.5;
        // Boost confidence for longer sequences
        confidence += Math.min(0.2, sequence.length * 0.05);
        // Boost confidence for relevant context keywords
        var relevantKeywords = ['pattern', 'architecture', 'design', 'workflow', 'optimization'];
        var contextLower = context.toLowerCase();
        var keywordMatches = relevantKeywords.filter(function (keyword) { return contextLower.includes(keyword); });
        confidence += keywordMatches.length * 0.05;
        // Boost confidence for consistent metadata
        var hasConsistentMetadata = sequence.every(function (e) {
            return e.metadata && Object.keys(e.metadata).length > 0;
        });
        if (hasConsistentMetadata)
            confidence += 0.1;
        return Math.min(0.95, confidence);
    };
    /**
     * Calculate impact score for a pattern
     */
    AdvancedPatternRecognition.prototype.calculateImpactScore = function (sequence, context) {
        var impact = 0.5;
        // Higher impact for architecture-related patterns
        if (context.toLowerCase().includes('architecture'))
            impact += 0.2;
        if (context.toLowerCase().includes('optimization'))
            impact += 0.15;
        if (context.toLowerCase().includes('performance'))
            impact += 0.15;
        // Higher impact for longer sequences
        impact += Math.min(0.2, sequence.length * 0.03);
        return Math.min(1.0, impact);
    };
    /**
     * Cluster embeddings using simple k-means approach
     */
    AdvancedPatternRecognition.prototype.clusterEmbeddings = function (embeddings, clusterType) {
        return __awaiter(this, void 0, void 0, function () {
            var k, clusters, centroids, i, randomIndex, _i, embeddings_1, embedding, nearestCluster, minDistance, i, distance;
            return __generator(this, function (_a) {
                if (embeddings.length < 2)
                    return [2 /*return*/, [embeddings]];
                k = Math.min(5, Math.ceil(embeddings.length / 3));
                clusters = [];
                centroids = [];
                for (i = 0; i < k; i++) {
                    randomIndex = Math.floor(Math.random() * embeddings.length);
                    centroids.push(__spreadArray([], embeddings[randomIndex].vector, true));
                    clusters.push([]);
                }
                // Assign embeddings to nearest centroid
                for (_i = 0, embeddings_1 = embeddings; _i < embeddings_1.length; _i++) {
                    embedding = embeddings_1[_i];
                    nearestCluster = 0;
                    minDistance = Infinity;
                    for (i = 0; i < centroids.length; i++) {
                        distance = this.calculateEuclideanDistance(embedding.vector, centroids[i]);
                        if (distance < minDistance) {
                            minDistance = distance;
                            nearestCluster = i;
                        }
                    }
                    clusters[nearestCluster].push(embedding);
                }
                return [2 /*return*/, clusters.filter(function (cluster) { return cluster.length > 0; })];
            });
        });
    };
    /**
     * Calculate Euclidean distance between two vectors
     */
    AdvancedPatternRecognition.prototype.calculateEuclideanDistance = function (vectorA, vectorB) {
        if (vectorA.length !== vectorB.length)
            return Infinity;
        var sum = 0;
        for (var i = 0; i < vectorA.length; i++) {
            var diff = vectorA[i] - vectorB[i];
            sum += diff * diff;
        }
        return Math.sqrt(sum);
    };
    /**
     * Calculate cluster centroid
     */
    AdvancedPatternRecognition.prototype.calculateClusterCentroid = function (cluster) {
        if (cluster.length === 0)
            return [];
        var dimension = cluster[0].vector.length;
        var centroid = new Array(dimension).fill(0);
        for (var _i = 0, cluster_1 = cluster; _i < cluster_1.length; _i++) {
            var embedding = cluster_1[_i];
            for (var i = 0; i < dimension; i++) {
                centroid[i] += embedding.vector[i];
            }
        }
        for (var i = 0; i < dimension; i++) {
            centroid[i] /= cluster.length;
        }
        return centroid;
    };
    /**
     * Calculate cluster confidence
     */
    AdvancedPatternRecognition.prototype.calculateClusterConfidence = function (cluster) {
        if (cluster.length < 2)
            return 0.5;
        var centroid = this.calculateClusterCentroid(cluster);
        var totalSimilarity = 0;
        for (var _i = 0, cluster_2 = cluster; _i < cluster_2.length; _i++) {
            var embedding = cluster_2[_i];
            totalSimilarity += this.calculateCosineSimilarity(embedding.vector, centroid);
        }
        return totalSimilarity / cluster.length;
    };
    /**
     * Calculate cluster impact
     */
    AdvancedPatternRecognition.prototype.calculateClusterImpact = function (cluster, context) {
        var impact = 0.5;
        // Higher impact for larger clusters
        impact += Math.min(0.3, cluster.length * 0.05);
        // Higher impact for diverse metadata
        var metadataTypes = new Set();
        cluster.forEach(function (e) {
            if (e.metadata && e.metadata.type) {
                metadataTypes.add(e.metadata.type);
            }
        });
        impact += Math.min(0.2, metadataTypes.size * 0.05);
        return Math.min(1.0, impact);
    };
    /**
     * Analyze time intervals between similar actions
     */
    AdvancedPatternRecognition.prototype.analyzeTimeIntervals = function (embeddings) {
        var intervals = [];
        // Group similar actions
        var actionGroups = new Map();
        for (var _i = 0, embeddings_2 = embeddings; _i < embeddings_2.length; _i++) {
            var embedding = embeddings_2[_i];
            var actionType = this.extractActionType(embedding.text);
            if (!actionGroups.has(actionType)) {
                actionGroups.set(actionType, []);
            }
            actionGroups.get(actionType).push(embedding);
        }
        var _loop_1 = function (actionType, group) {
            if (group.length >= 3) {
                var timeIntervals = [];
                for (var i = 1; i < group.length; i++) {
                    var prevTime = new Date(group[i - 1].timestamp).getTime();
                    var currTime = new Date(group[i].timestamp).getTime();
                    timeIntervals.push(currTime - prevTime);
                }
                var avgInterval_1 = timeIntervals.reduce(function (a, b) { return a + b; }, 0) / timeIntervals.length;
                var variance = timeIntervals.reduce(function (sum, interval) {
                    return sum + Math.pow(interval - avgInterval_1, 2);
                }, 0) / timeIntervals.length;
                var stdDev = Math.sqrt(variance);
                var regularity = Math.max(0, 1 - (stdDev / avgInterval_1));
                intervals.push({
                    action_type: actionType,
                    frequency: group.length,
                    regularity: regularity,
                    representative_embedding: this_1.calculateSequenceEmbedding(group),
                    examples: group.slice(0, 3).map(function (e) { return e.text; }),
                    impact_score: this_1.calculateTemporalImpact(group, regularity)
                });
            }
        };
        var this_1 = this;
        // Analyze each action group
        for (var _a = 0, _b = Array.from(actionGroups); _a < _b.length; _a++) {
            var _c = _b[_a], actionType = _c[0], group = _c[1];
            _loop_1(actionType, group);
        }
        return intervals;
    };
    /**
     * Extract action type from text
     */
    AdvancedPatternRecognition.prototype.extractActionType = function (text) {
        var actionKeywords = {
            'file_operation': ['create', 'write', 'read', 'delete', 'update'],
            'code_analysis': ['analyze', 'review', 'inspect', 'examine'],
            'optimization': ['optimize', 'improve', 'enhance', 'refactor'],
            'testing': ['test', 'verify', 'validate', 'check'],
            'deployment': ['deploy', 'build', 'compile', 'package']
        };
        var textLower = text.toLowerCase();
        for (var _i = 0, _a = Object.entries(actionKeywords); _i < _a.length; _i++) {
            var _b = _a[_i], actionType = _b[0], keywords = _b[1];
            if (keywords.some(function (keyword) { return textLower.includes(keyword); })) {
                return actionType;
            }
        }
        return 'general';
    };
    /**
     * Calculate temporal impact score
     */
    AdvancedPatternRecognition.prototype.calculateTemporalImpact = function (group, regularity) {
        var impact = 0.5;
        // Higher impact for more regular patterns
        impact += regularity * 0.3;
        // Higher impact for frequent actions
        impact += Math.min(0.2, group.length * 0.02);
        return Math.min(1.0, impact);
    };
    /**
     * Update pattern database with new patterns
     */
    AdvancedPatternRecognition.prototype.updatePatternDatabase = function (patterns) {
        return __awaiter(this, void 0, void 0, function () {
            var _i, patterns_1, pattern, sortedPatterns, i;
            return __generator(this, function (_a) {
                for (_i = 0, patterns_1 = patterns; _i < patterns_1.length; _i++) {
                    pattern = patterns_1[_i];
                    this.patterns.set(pattern.id, pattern);
                    this.patternHistory.push(pattern);
                }
                // Cleanup old patterns if database is too large
                if (this.patterns.size > this.config.max_patterns) {
                    sortedPatterns = Array.from(this.patterns.values())
                        .sort(function (a, b) { return b.frequency * b.confidence - a.frequency * a.confidence; });
                    // Keep only top patterns
                    this.patterns.clear();
                    for (i = 0; i < this.config.max_patterns; i++) {
                        this.patterns.set(sortedPatterns[i].id, sortedPatterns[i]);
                    }
                }
                return [2 /*return*/];
            });
        });
    };
    /**
     * Get all detected patterns
     */
    AdvancedPatternRecognition.prototype.getPatterns = function () {
        return Array.from(this.patterns.values());
    };
    /**
     * Get pattern statistics
     */
    AdvancedPatternRecognition.prototype.getPatternStatistics = function () {
        var patterns = Array.from(this.patterns.values());
        var byType = {};
        var totalConfidence = 0;
        var mostFrequent = null;
        for (var _i = 0, patterns_2 = patterns; _i < patterns_2.length; _i++) {
            var pattern = patterns_2[_i];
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
    };
    return AdvancedPatternRecognition;
}());
exports.AdvancedPatternRecognition = AdvancedPatternRecognition;
// =============================================================================
// 🚨 ANOMALY DETECTION ENGINE
// =============================================================================
var AnomalyDetectionEngine = /** @class */ (function () {
    function AnomalyDetectionEngine(config) {
        this.anomalies = [];
        this.baselineMetrics = new Map();
        this.config = config;
    }
    /**
     * Detect anomalies in system behavior and patterns
     */
    AnomalyDetectionEngine.prototype.detectAnomalies = function (currentMetrics, embeddings, context) {
        return __awaiter(this, void 0, void 0, function () {
            var detectedAnomalies, statisticalAnomalies, patternAnomalies, performanceAnomalies;
            var _a;
            var _this = this;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        detectedAnomalies = [];
                        return [4 /*yield*/, this.detectStatisticalAnomalies(currentMetrics, context)];
                    case 1:
                        statisticalAnomalies = _b.sent();
                        detectedAnomalies.push.apply(detectedAnomalies, statisticalAnomalies);
                        return [4 /*yield*/, this.detectPatternDeviations(embeddings, context)];
                    case 2:
                        patternAnomalies = _b.sent();
                        detectedAnomalies.push.apply(detectedAnomalies, patternAnomalies);
                        return [4 /*yield*/, this.detectPerformanceAnomalies(currentMetrics, context)];
                    case 3:
                        performanceAnomalies = _b.sent();
                        detectedAnomalies.push.apply(detectedAnomalies, performanceAnomalies);
                        // Store detected anomalies
                        (_a = this.anomalies).push.apply(_a, detectedAnomalies);
                        // Filter by severity threshold
                        return [2 /*return*/, detectedAnomalies.filter(function (anomaly) {
                                return _this.getSeverityLevel(anomaly.severity) >= _this.getSeverityLevel(_this.config.alert_threshold);
                            })];
                }
            });
        });
    };
    /**
     * Detect statistical anomalies using z-score analysis
     */
    AnomalyDetectionEngine.prototype.detectStatisticalAnomalies = function (currentMetrics, context) {
        return __awaiter(this, void 0, void 0, function () {
            var anomalies, _loop_2, this_2, _i, _a, _b, metric, value;
            return __generator(this, function (_c) {
                anomalies = [];
                _loop_2 = function (metric, value) {
                    var baseline = this_2.baselineMetrics.get(metric) || [];
                    if (baseline.length >= 10) { // Need sufficient baseline data
                        var mean_1 = baseline.reduce(function (a, b) { return a + b; }, 0) / baseline.length;
                        var variance = baseline.reduce(function (sum, val) { return sum + Math.pow(val - mean_1, 2); }, 0) / baseline.length;
                        var stdDev = Math.sqrt(variance);
                        if (stdDev > 0) {
                            var zScore = Math.abs((value - mean_1) / stdDev);
                            if (zScore > this_2.config.statistical_threshold) {
                                var severity = this_2.calculateAnomalySeverity(zScore, 'statistical');
                                anomalies.push({
                                    id: "stat_".concat(Date.now(), "_").concat(metric),
                                    anomaly_type: 'statistical',
                                    severity: severity,
                                    confidence: Math.min(0.95, zScore / 5), // Normalize z-score to confidence
                                    detected_at: new Date().toISOString(),
                                    description: "Statistical anomaly detected in ".concat(metric, ": value ").concat(value.toFixed(2), " deviates ").concat(zScore.toFixed(2), " standard deviations from baseline (mean: ").concat(mean_1.toFixed(2), ")"),
                                    affected_components: [metric],
                                    recommended_actions: [
                                        "Investigate ".concat(metric, " metric for unusual behavior"),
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
                    if (!this_2.baselineMetrics.has(metric)) {
                        this_2.baselineMetrics.set(metric, []);
                    }
                    var metricBaseline = this_2.baselineMetrics.get(metric);
                    metricBaseline.push(value);
                    // Keep only recent values for baseline
                    if (metricBaseline.length > 100) {
                        metricBaseline.shift();
                    }
                };
                this_2 = this;
                for (_i = 0, _a = Object.entries(currentMetrics); _i < _a.length; _i++) {
                    _b = _a[_i], metric = _b[0], value = _b[1];
                    _loop_2(metric, value);
                }
                return [2 /*return*/, anomalies];
            });
        });
    };
    /**
     * Detect pattern deviations from expected behavior
     */
    AnomalyDetectionEngine.prototype.detectPatternDeviations = function (embeddings, context) {
        return __awaiter(this, void 0, void 0, function () {
            var anomalies, similarities, i, similarity, avgSimilarity, threshold, i, severity;
            return __generator(this, function (_a) {
                anomalies = [];
                if (embeddings.length < 3)
                    return [2 /*return*/, anomalies];
                similarities = [];
                for (i = 1; i < embeddings.length; i++) {
                    similarity = this.calculateCosineSimilarity(embeddings[i - 1].vector, embeddings[i].vector);
                    similarities.push(similarity);
                }
                avgSimilarity = similarities.reduce(function (a, b) { return a + b; }, 0) / similarities.length;
                threshold = avgSimilarity - (2 * this.calculateStandardDeviation(similarities));
                for (i = 0; i < similarities.length; i++) {
                    if (similarities[i] < threshold && similarities[i] < this.config.pattern_deviation_threshold) {
                        severity = this.calculateAnomalySeverity(1 - similarities[i], 'pattern_deviation');
                        anomalies.push({
                            id: "pattern_".concat(Date.now(), "_").concat(i),
                            anomaly_type: 'pattern_deviation',
                            severity: severity,
                            confidence: 1 - similarities[i],
                            detected_at: new Date().toISOString(),
                            description: "Pattern deviation detected: similarity dropped to ".concat(similarities[i].toFixed(3), " (threshold: ").concat(threshold.toFixed(3), ")"),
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
                return [2 /*return*/, anomalies];
            });
        });
    };
    /**
     * Detect performance anomalies
     */
    AnomalyDetectionEngine.prototype.detectPerformanceAnomalies = function (currentMetrics, context) {
        return __awaiter(this, void 0, void 0, function () {
            var anomalies, performanceMetrics, _i, _a, _b, metric, config, value;
            return __generator(this, function (_c) {
                anomalies = [];
                performanceMetrics = {
                    'response_time_ms': { threshold: 5000, severity: 'high' },
                    'error_rate': { threshold: 0.1, severity: 'critical' },
                    'memory_usage': { threshold: 0.9, severity: 'high' },
                    'cpu_usage': { threshold: 0.8, severity: 'medium' }
                };
                for (_i = 0, _a = Object.entries(performanceMetrics); _i < _a.length; _i++) {
                    _b = _a[_i], metric = _b[0], config = _b[1];
                    value = currentMetrics[metric];
                    if (value !== undefined && value > config.threshold) {
                        anomalies.push({
                            id: "perf_".concat(Date.now(), "_").concat(metric),
                            anomaly_type: 'performance',
                            severity: config.severity,
                            confidence: Math.min(0.95, (value - config.threshold) / config.threshold),
                            detected_at: new Date().toISOString(),
                            description: "Performance anomaly: ".concat(metric, " = ").concat(value, " exceeds threshold ").concat(config.threshold),
                            affected_components: ['system_performance', metric],
                            recommended_actions: [
                                "Investigate high ".concat(metric),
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
                return [2 /*return*/, anomalies];
            });
        });
    };
    /**
     * Calculate cosine similarity between two vectors
     */
    AnomalyDetectionEngine.prototype.calculateCosineSimilarity = function (vectorA, vectorB) {
        if (vectorA.length !== vectorB.length)
            return 0;
        var dotProduct = 0;
        var normA = 0;
        var normB = 0;
        for (var i = 0; i < vectorA.length; i++) {
            dotProduct += vectorA[i] * vectorB[i];
            normA += vectorA[i] * vectorA[i];
            normB += vectorB[i] * vectorB[i];
        }
        normA = Math.sqrt(normA);
        normB = Math.sqrt(normB);
        if (normA === 0 || normB === 0)
            return 0;
        return dotProduct / (normA * normB);
    };
    /**
     * Calculate standard deviation
     */
    AnomalyDetectionEngine.prototype.calculateStandardDeviation = function (values) {
        var mean = values.reduce(function (a, b) { return a + b; }, 0) / values.length;
        var variance = values.reduce(function (sum, val) { return sum + Math.pow(val - mean, 2); }, 0) / values.length;
        return Math.sqrt(variance);
    };
    /**
     * Calculate anomaly severity based on deviation magnitude
     */
    AnomalyDetectionEngine.prototype.calculateAnomalySeverity = function (deviation, anomalyType) {
        var thresholds = {
            'statistical': { low: 2, medium: 3, high: 4 },
            'pattern_deviation': { low: 0.3, medium: 0.5, high: 0.7 },
            'performance': { low: 1.2, medium: 1.5, high: 2.0 },
            'behavioral': { low: 0.4, medium: 0.6, high: 0.8 }
        };
        var threshold = thresholds[anomalyType];
        if (deviation >= threshold.high)
            return 'critical';
        if (deviation >= threshold.medium)
            return 'high';
        if (deviation >= threshold.low)
            return 'medium';
        return 'low';
    };
    /**
     * Get numeric severity level for comparison
     */
    AnomalyDetectionEngine.prototype.getSeverityLevel = function (severity) {
        var levels = { 'low': 1, 'medium': 2, 'high': 3, 'critical': 4 };
        return levels[severity];
    };
    /**
     * Get recent anomalies
     */
    AnomalyDetectionEngine.prototype.getRecentAnomalies = function (hours) {
        if (hours === void 0) { hours = 24; }
        var cutoff = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
        return this.anomalies.filter(function (anomaly) { return anomaly.detected_at >= cutoff; });
    };
    /**
     * Get anomaly statistics
     */
    AnomalyDetectionEngine.prototype.getAnomalyStatistics = function () {
        var byType = {};
        var bySeverity = {};
        var recentCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
        var recentCount = 0;
        for (var _i = 0, _a = this.anomalies; _i < _a.length; _i++) {
            var anomaly = _a[_i];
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
    };
    return AnomalyDetectionEngine;
}());
exports.AnomalyDetectionEngine = AnomalyDetectionEngine;
exports.default = {
    AdvancedPatternRecognition: AdvancedPatternRecognition,
    AnomalyDetectionEngine: AnomalyDetectionEngine
};

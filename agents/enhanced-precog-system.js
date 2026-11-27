#!/usr/bin/env node
"use strict";
/**
 * Enhanced Precognitive Agent System with Startup Initialization
 * Provides autonomous initialization, initial task assignment, and health monitoring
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
exports.EnhancedPrecognitiveAgentSystem = void 0;
exports.initializeEnhancedPrecogSystem = initializeEnhancedPrecogSystem;
exports.createDefaultStartupContext = createDefaultStartupContext;
var precog_system_js_1 = require("./precog-system.js");
/**
 * Enhanced Precognitive Agent System with startup initialization capabilities
 */
var EnhancedPrecognitiveAgentSystem = /** @class */ (function (_super) {
    __extends(EnhancedPrecognitiveAgentSystem, _super);
    function EnhancedPrecognitiveAgentSystem(geminiApiKey, config) {
        var _this = _super.call(this, geminiApiKey) || this;
        _this.healthMetrics = new Map();
        _this.initialTasks = [];
        _this.isInitialized = false;
        _this.startupStartTime = 0;
        _this.startupConfig = __assign({ enable_initial_tasks: true, context_seeding_enabled: true, health_monitoring_enabled: true, startup_timeout_ms: 30000, initial_context_sources: ['project_analysis', 'workflow_patterns', 'technology_trends'], performance_thresholds: {
                min_confidence: 0.6,
                max_response_time_ms: 5000,
                max_error_rate: 0.1
            } }, config);
        _this.initializeHealthMetrics();
        return _this;
    }
    /**
     * Initialize health metrics for all agents
     */
    EnhancedPrecognitiveAgentSystem.prototype.initializeHealthMetrics = function () {
        var _this = this;
        Object.keys(precog_system_js_1.PRECOG_AGENTS).forEach(function (agentId) {
            _this.healthMetrics.set(agentId, {
                agent_id: agentId,
                status: 'offline',
                last_prediction_time: new Date().toISOString(),
                prediction_count: 0,
                average_confidence: 0,
                context_bank_size: 0,
                error_count: 0,
                response_time_ms: 0
            });
        });
    };
    /**
     * Enhanced startup initialization with initial tasks
     */
    EnhancedPrecognitiveAgentSystem.prototype.startupInitialization = function (context) {
        return __awaiter(this, void 0, void 0, function () {
            var initTime, error_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        this.startupStartTime = Date.now();
                        console.log('🚀 Starting Enhanced Precognitive Agent System initialization...');
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 11, , 12]);
                        if (!context) return [3 /*break*/, 3];
                        return [4 /*yield*/, this.initializePrecogSystem(context)];
                    case 2:
                        _a.sent();
                        _a.label = 3;
                    case 3:
                        if (!this.startupConfig.enable_initial_tasks) return [3 /*break*/, 6];
                        return [4 /*yield*/, this.generateInitialTasks()];
                    case 4:
                        _a.sent();
                        return [4 /*yield*/, this.executeInitialTasks()];
                    case 5:
                        _a.sent();
                        _a.label = 6;
                    case 6:
                        if (!this.startupConfig.context_seeding_enabled) return [3 /*break*/, 8];
                        return [4 /*yield*/, this.seedContextBanks()];
                    case 7:
                        _a.sent();
                        _a.label = 8;
                    case 8:
                        if (!this.startupConfig.health_monitoring_enabled) return [3 /*break*/, 10];
                        return [4 /*yield*/, this.performHealthCheck()];
                    case 9:
                        _a.sent();
                        _a.label = 10;
                    case 10:
                        this.isInitialized = true;
                        initTime = Date.now() - this.startupStartTime;
                        console.log("\u2705 Enhanced Precog system initialized successfully in ".concat(initTime, "ms"));
                        console.log("\uD83D\uDCCA System status: ".concat(this.getSystemHealthSummary()));
                        return [3 /*break*/, 12];
                    case 11:
                        error_1 = _a.sent();
                        console.error('❌ Enhanced Precog system initialization failed:', error_1);
                        throw error_1;
                    case 12: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Generate initial tasks for each precog agent
     */
    EnhancedPrecognitiveAgentSystem.prototype.generateInitialTasks = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                console.log('📋 Generating initial tasks for precog agents...');
                // Agatha - Pattern Recognition Tasks
                this.initialTasks.push({
                    id: 'agatha-pattern-seed',
                    agent_id: 'agatha',
                    task_type: 'pattern_learning',
                    description: 'Analyze common software architecture patterns and establish baseline knowledge',
                    context: 'software architecture patterns microservices monolith event-driven design patterns SOLID principles',
                    priority: 'high',
                    estimated_duration_ms: 5000,
                    success_criteria: ['Pattern embeddings generated', 'Baseline confidence established', 'Context bank populated']
                });
                // Arthur - Workflow Optimization Tasks
                this.initialTasks.push({
                    id: 'arthur-workflow-seed',
                    agent_id: 'arthur',
                    task_type: 'workflow_optimization',
                    description: 'Learn common development workflow patterns and optimization opportunities',
                    context: 'development workflow git branching CI/CD testing deployment automation code review',
                    priority: 'high',
                    estimated_duration_ms: 4000,
                    success_criteria: ['Workflow patterns identified', 'Optimization opportunities mapped', 'Efficiency metrics established']
                });
                // Dash - Technology Trend Tasks
                this.initialTasks.push({
                    id: 'dash-trend-seed',
                    agent_id: 'dash',
                    task_type: 'trend_analysis',
                    description: 'Establish baseline knowledge of current technology trends and adoption patterns',
                    context: 'AI machine learning kubernetes serverless edge computing webassembly rust typescript react next.js tailwind',
                    priority: 'medium',
                    estimated_duration_ms: 6000,
                    success_criteria: ['Trend keywords mapped', 'Adoption patterns identified', 'Future predictions calibrated']
                });
                console.log("\uD83D\uDCDD Generated ".concat(this.initialTasks.length, " initial tasks"));
                return [2 /*return*/];
            });
        });
    };
    /**
     * Execute initial tasks for all agents
     */
    EnhancedPrecognitiveAgentSystem.prototype.executeInitialTasks = function () {
        return __awaiter(this, void 0, void 0, function () {
            var taskPromises, results, successCount;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        console.log('⚡ Executing initial tasks...');
                        taskPromises = this.initialTasks.map(function (task) { return __awaiter(_this, void 0, void 0, function () {
                            var startTime, predictions, metrics, avgConfidence, error_2, metrics;
                            return __generator(this, function (_a) {
                                switch (_a.label) {
                                    case 0:
                                        startTime = Date.now();
                                        _a.label = 1;
                                    case 1:
                                        _a.trys.push([1, 3, , 4]);
                                        console.log("\uD83D\uDD04 Executing task: ".concat(task.description));
                                        return [4 /*yield*/, this.generatePrecogPredictions(task.context)];
                                    case 2:
                                        predictions = _a.sent();
                                        metrics = this.healthMetrics.get(task.agent_id);
                                        if (metrics) {
                                            metrics.status = 'healthy';
                                            metrics.last_prediction_time = new Date().toISOString();
                                            metrics.prediction_count += predictions.length;
                                            metrics.response_time_ms = Date.now() - startTime;
                                            if (predictions.length > 0) {
                                                avgConfidence = predictions.reduce(function (sum, p) { return sum + p.confidence; }, 0) / predictions.length;
                                                metrics.average_confidence = avgConfidence;
                                            }
                                        }
                                        console.log("\u2705 Task completed: ".concat(task.id, " (").concat(Date.now() - startTime, "ms)"));
                                        return [2 /*return*/, { task: task, success: true, predictions: predictions }];
                                    case 3:
                                        error_2 = _a.sent();
                                        console.error("\u274C Task failed: ".concat(task.id), error_2);
                                        metrics = this.healthMetrics.get(task.agent_id);
                                        if (metrics) {
                                            metrics.error_count++;
                                            metrics.status = 'degraded';
                                        }
                                        return [2 /*return*/, { task: task, success: false, error: error_2 }];
                                    case 4: return [2 /*return*/];
                                }
                            });
                        }); });
                        return [4 /*yield*/, Promise.allSettled(taskPromises)];
                    case 1:
                        results = _a.sent();
                        successCount = results.filter(function (r) { return r.status === 'fulfilled'; }).length;
                        console.log("\uD83D\uDCCA Initial tasks completed: ".concat(successCount, "/").concat(this.initialTasks.length, " successful"));
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Seed context banks with initial knowledge
     */
    EnhancedPrecognitiveAgentSystem.prototype.seedContextBanks = function () {
        return __awaiter(this, void 0, void 0, function () {
            var seedData, _i, _a, _b, category, texts;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        console.log('🌱 Seeding context banks with initial knowledge...');
                        seedData = {
                            'architectural_patterns': [
                                'Microservices architecture with API gateway pattern',
                                'Event-driven architecture with message queues',
                                'Layered architecture with separation of concerns',
                                'Hexagonal architecture with ports and adapters',
                                'CQRS pattern with event sourcing'
                            ],
                            'development_workflows': [
                                'Git flow with feature branches and pull requests',
                                'Continuous integration with automated testing',
                                'Continuous deployment with blue-green deployments',
                                'Code review process with pair programming',
                                'Agile development with sprint planning'
                            ],
                            'technology_trends': [
                                'AI and machine learning integration in applications',
                                'Serverless computing and Function-as-a-Service',
                                'Container orchestration with Kubernetes',
                                'Edge computing and distributed systems',
                                'WebAssembly for high-performance web applications'
                            ]
                        };
                        _i = 0, _a = Object.entries(seedData);
                        _c.label = 1;
                    case 1:
                        if (!(_i < _a.length)) return [3 /*break*/, 4];
                        _b = _a[_i], category = _b[0], texts = _b[1];
                        return [4 /*yield*/, this.addContext(category, texts)];
                    case 2:
                        _c.sent();
                        console.log("\uD83D\uDCDA Seeded ".concat(texts.length, " items in ").concat(category));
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
     * Perform comprehensive health check
     */
    EnhancedPrecognitiveAgentSystem.prototype.performHealthCheck = function () {
        return __awaiter(this, void 0, void 0, function () {
            var _i, _a, _b, agentId, metrics, agent, testContext, startTime, predictions, responseTime, error_3;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        console.log('🏥 Performing health check...');
                        _i = 0, _a = Array.from(this.healthMetrics.entries());
                        _c.label = 1;
                    case 1:
                        if (!(_i < _a.length)) return [3 /*break*/, 6];
                        _b = _a[_i], agentId = _b[0], metrics = _b[1];
                        agent = precog_system_js_1.PRECOG_AGENTS[agentId];
                        if (!agent)
                            return [3 /*break*/, 5];
                        testContext = 'health check test context';
                        startTime = Date.now();
                        _c.label = 2;
                    case 2:
                        _c.trys.push([2, 4, , 5]);
                        return [4 /*yield*/, this.generatePrecogPredictions(testContext)];
                    case 3:
                        predictions = _c.sent();
                        responseTime = Date.now() - startTime;
                        metrics.response_time_ms = responseTime;
                        metrics.context_bank_size = this.getContextBankSize();
                        // Determine health status
                        if (responseTime > this.startupConfig.performance_thresholds.max_response_time_ms) {
                            metrics.status = 'degraded';
                        }
                        else if (metrics.error_count / Math.max(metrics.prediction_count, 1) > this.startupConfig.performance_thresholds.max_error_rate) {
                            metrics.status = 'degraded';
                        }
                        else {
                            metrics.status = 'healthy';
                        }
                        return [3 /*break*/, 5];
                    case 4:
                        error_3 = _c.sent();
                        metrics.status = 'offline';
                        metrics.error_count++;
                        console.error("\u274C Health check failed for agent ".concat(agentId, ":"), error_3);
                        return [3 /*break*/, 5];
                    case 5:
                        _i++;
                        return [3 /*break*/, 1];
                    case 6: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Get system health summary
     */
    EnhancedPrecognitiveAgentSystem.prototype.getSystemHealthSummary = function () {
        var healthyCount = Array.from(this.healthMetrics.values()).filter(function (m) { return m.status === 'healthy'; }).length;
        var totalCount = this.healthMetrics.size;
        var contextBanks = this.getContextBankSize();
        return "".concat(healthyCount, "/").concat(totalCount, " agents healthy, ").concat(contextBanks, " context banks active");
    };
    /**
     * Get detailed health metrics
     */
    EnhancedPrecognitiveAgentSystem.prototype.getHealthMetrics = function () {
        return Array.from(this.healthMetrics.values());
    };
    /**
     * Get context bank size
     */
    EnhancedPrecognitiveAgentSystem.prototype.getContextBankSize = function () {
        return Array.from(this.contextBank.keys()).length;
    };
    /**
     * Check if system is initialized
     */
    EnhancedPrecognitiveAgentSystem.prototype.isSystemInitialized = function () {
        return this.isInitialized;
    };
    /**
     * Get startup configuration
     */
    EnhancedPrecognitiveAgentSystem.prototype.getStartupConfig = function () {
        return __assign({}, this.startupConfig);
    };
    /**
     * Update startup configuration
     */
    EnhancedPrecognitiveAgentSystem.prototype.updateStartupConfig = function (config) {
        this.startupConfig = __assign(__assign({}, this.startupConfig), config);
    };
    return EnhancedPrecognitiveAgentSystem;
}(precog_system_js_1.PrecognitiveAgentSystem));
exports.EnhancedPrecognitiveAgentSystem = EnhancedPrecognitiveAgentSystem;
/**
 * Initialize enhanced precog system for MCP integration with startup tasks
 */
function initializeEnhancedPrecogSystem(geminiApiKey, initialContext, config) {
    return __awaiter(this, void 0, void 0, function () {
        var enhancedPrecogSystem;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    enhancedPrecogSystem = new EnhancedPrecognitiveAgentSystem(geminiApiKey, config);
                    return [4 /*yield*/, enhancedPrecogSystem.startupInitialization(initialContext)];
                case 1:
                    _a.sent();
                    return [2 /*return*/, enhancedPrecogSystem];
            }
        });
    });
}
/**
 * Create default startup context for enhanced precog system
 */
function createDefaultStartupContext() {
    return {
        session_history: [
            'System startup initialization',
            'Precognitive agents activation',
            'Context banks preparation',
            'Initial task generation',
            'Health monitoring setup'
        ],
        user_patterns: [],
        project_context: [
            {
                text: 'Cognitive Architect System',
                vector: [],
                metadata: { type: 'system_component' },
                timestamp: new Date().toISOString()
            },
            {
                text: 'Precognitive Agent Framework',
                vector: [],
                metadata: { type: 'framework' },
                timestamp: new Date().toISOString()
            },
            {
                text: 'Enhanced Tool Orchestration',
                vector: [],
                metadata: { type: 'capability' },
                timestamp: new Date().toISOString()
            },
            {
                text: 'Autonomous Code Generation',
                vector: [],
                metadata: { type: 'feature' },
                timestamp: new Date().toISOString()
            },
            {
                text: 'Intelligent System Architecture',
                vector: [],
                metadata: { type: 'architecture' },
                timestamp: new Date().toISOString()
            }
        ],
        recent_actions: [
            'startup_initialization',
            'agent_activation',
            'context_seeding',
            'health_check'
        ],
        workspace_state: {
            system_type: 'cognitive_architect',
            initialization_mode: 'enhanced_startup',
            timestamp: new Date().toISOString()
        }
    };
}
exports.default = EnhancedPrecognitiveAgentSystem;

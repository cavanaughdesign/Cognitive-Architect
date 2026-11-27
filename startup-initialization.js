#!/usr/bin/env node
"use strict";
/**
 * Startup Initialization Module for Cognitive Architect
 * Handles enhanced precog system initialization and integration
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.StartupInitializationManager = void 0;
exports.initializeCognitiveArchitect = initializeCognitiveArchitect;
exports.createStartupManager = createStartupManager;
var enhanced_precog_system_js_1 = require("./agents/enhanced-precog-system.js");
var minority_report_js_1 = require("./agents/minority-report.js");
var precog_system_js_1 = require("./agents/precog-system.js");
var dotenv = require("dotenv");
// Load environment variables
dotenv.config();
/**
 * Startup Initialization Manager
 */
var StartupInitializationManager = /** @class */ (function () {
    function StartupInitializationManager(config) {
        this.isInitialized = false;
        this.config = __assign({ enableEnhancedPrecogs: true, enableLegacyPrecogs: false, enableMinorityReport: true, geminiApiKey: process.env.GEMINI_API_KEY, startupTimeout: 60000, healthCheckInterval: 300000, precogConfig: {
                enable_initial_tasks: true,
                context_seeding_enabled: true,
                health_monitoring_enabled: true,
                startup_timeout_ms: 30000,
                initial_context_sources: ['project_analysis', 'workflow_patterns', 'technology_trends'],
                performance_thresholds: {
                    min_confidence: 0.6,
                    max_response_time_ms: 5000,
                    max_error_rate: 0.1
                }
            } }, config);
    }
    /**
     * Initialize all systems with timeout and error handling
     */
    StartupInitializationManager.prototype.initialize = function () {
        return __awaiter(this, void 0, void 0, function () {
            var startTime, errors, error, initPromise, timeoutPromise, initTime, error_1, errorMsg;
            var _this = this;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        startTime = Date.now();
                        errors = [];
                        console.log('🚀 Starting Cognitive Architect system initialization...');
                        console.log("\uD83D\uDCCB Configuration: Enhanced=".concat(this.config.enableEnhancedPrecogs, ", Legacy=").concat(this.config.enableLegacyPrecogs, ", MinorityReport=").concat(this.config.enableMinorityReport));
                        _b.label = 1;
                    case 1:
                        _b.trys.push([1, 3, , 4]);
                        // Validate API key
                        if (!this.config.geminiApiKey) {
                            error = 'GEMINI_API_KEY not found in environment variables';
                            errors.push(error);
                            console.warn("\u26A0\uFE0F ".concat(error));
                        }
                        initPromise = this.initializeSystems();
                        timeoutPromise = new Promise(function (_, reject) {
                            setTimeout(function () { return reject(new Error('Initialization timeout')); }, _this.config.startupTimeout);
                        });
                        return [4 /*yield*/, Promise.race([initPromise, timeoutPromise])];
                    case 2:
                        _b.sent();
                        // Start health monitoring
                        if ((_a = this.config.precogConfig) === null || _a === void 0 ? void 0 : _a.health_monitoring_enabled) {
                            this.startHealthMonitoring();
                        }
                        this.isInitialized = true;
                        initTime = Date.now() - startTime;
                        console.log("\u2705 Cognitive Architect system initialized successfully in ".concat(initTime, "ms"));
                        console.log("\uD83D\uDCCA Systems active: Enhanced Precogs=".concat(!!this.enhancedPrecogSystem, ", Legacy Precogs=").concat(!!this.legacyPrecogSystem, ", Minority Report=").concat(!!this.minorityReportGenerator));
                        return [2 /*return*/, {
                                success: true,
                                enhancedPrecogSystem: this.enhancedPrecogSystem,
                                legacyPrecogSystem: this.legacyPrecogSystem,
                                minorityReportGenerator: this.minorityReportGenerator,
                                healthMetrics: this.getHealthMetrics(),
                                initializationTime: initTime,
                                errors: errors
                            }];
                    case 3:
                        error_1 = _b.sent();
                        errorMsg = error_1 instanceof Error ? error_1.message : 'Unknown initialization error';
                        errors.push(errorMsg);
                        console.error('❌ System initialization failed:', error_1);
                        return [2 /*return*/, {
                                success: false,
                                initializationTime: Date.now() - startTime,
                                errors: errors
                            }];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Initialize individual systems
     */
    StartupInitializationManager.prototype.initializeSystems = function () {
        return __awaiter(this, void 0, void 0, function () {
            var initPromises;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        initPromises = [];
                        // Initialize Enhanced Precog System
                        if (this.config.enableEnhancedPrecogs && this.config.geminiApiKey) {
                            initPromises.push(this.initializeEnhancedPrecogs());
                        }
                        // Initialize Legacy Precog System (if needed for compatibility)
                        if (this.config.enableLegacyPrecogs && this.config.geminiApiKey) {
                            initPromises.push(this.initializeLegacyPrecogs());
                        }
                        // Initialize Minority Report Generator
                        if (this.config.enableMinorityReport && this.config.geminiApiKey) {
                            initPromises.push(this.initializeMinorityReport());
                        }
                        // Wait for all systems to initialize
                        return [4 /*yield*/, Promise.allSettled(initPromises)];
                    case 1:
                        // Wait for all systems to initialize
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Initialize Enhanced Precognitive Agent System
     */
    StartupInitializationManager.prototype.initializeEnhancedPrecogs = function () {
        return __awaiter(this, void 0, void 0, function () {
            var defaultContext, _a, error_2;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _b.trys.push([0, 2, , 3]);
                        console.log('🧠 Initializing Enhanced Precognitive Agent System...');
                        defaultContext = (0, enhanced_precog_system_js_1.createDefaultStartupContext)();
                        _a = this;
                        return [4 /*yield*/, (0, enhanced_precog_system_js_1.initializeEnhancedPrecogSystem)(this.config.geminiApiKey, defaultContext, this.config.precogConfig)];
                    case 1:
                        _a.enhancedPrecogSystem = _b.sent();
                        console.log('✅ Enhanced Precognitive Agent System initialized');
                        return [3 /*break*/, 3];
                    case 2:
                        error_2 = _b.sent();
                        console.error('❌ Failed to initialize Enhanced Precognitive Agent System:', error_2);
                        throw error_2;
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Initialize Legacy Precog System (for backward compatibility)
     */
    StartupInitializationManager.prototype.initializeLegacyPrecogs = function () {
        return __awaiter(this, void 0, void 0, function () {
            var defaultContext, _a, error_3;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _b.trys.push([0, 2, , 3]);
                        console.log('🔄 Initializing Legacy Precog System...');
                        defaultContext = (0, enhanced_precog_system_js_1.createDefaultStartupContext)();
                        _a = this;
                        return [4 /*yield*/, (0, precog_system_js_1.initializePrecogSystem)(this.config.geminiApiKey, defaultContext)];
                    case 1:
                        _a.legacyPrecogSystem = _b.sent();
                        console.log('✅ Legacy Precog System initialized');
                        return [3 /*break*/, 3];
                    case 2:
                        error_3 = _b.sent();
                        console.error('❌ Failed to initialize Legacy Precog System:', error_3);
                        throw error_3;
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Initialize Minority Report Generator
     */
    StartupInitializationManager.prototype.initializeMinorityReport = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                try {
                    console.log('📊 Initializing Minority Report Generator...');
                    this.minorityReportGenerator = new minority_report_js_1.MinorityReportGenerator(this.config.geminiApiKey);
                    console.log('✅ Minority Report Generator initialized');
                }
                catch (error) {
                    console.error('❌ Failed to initialize Minority Report Generator:', error);
                    throw error;
                }
                return [2 /*return*/];
            });
        });
    };
    /**
     * Start health monitoring for all systems
     */
    StartupInitializationManager.prototype.startHealthMonitoring = function () {
        var _this = this;
        console.log("\uD83C\uDFE5 Starting health monitoring (interval: ".concat(this.config.healthCheckInterval, "ms)"));
        this.healthCheckTimer = setInterval(function () { return __awaiter(_this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.performHealthCheck()];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        }); }, this.config.healthCheckInterval);
    };
    /**
     * Perform health check on all systems
     */
    StartupInitializationManager.prototype.performHealthCheck = function () {
        return __awaiter(this, void 0, void 0, function () {
            var healthSummary, status_1, error_4;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        console.log('🔍 Performing system health check...');
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 4, , 5]);
                        if (!this.enhancedPrecogSystem) return [3 /*break*/, 3];
                        return [4 /*yield*/, this.enhancedPrecogSystem.performHealthCheck()];
                    case 2:
                        _a.sent();
                        healthSummary = this.enhancedPrecogSystem.getSystemHealthSummary();
                        console.log("\uD83E\uDDE0 Enhanced Precogs: ".concat(healthSummary));
                        _a.label = 3;
                    case 3:
                        // Check Legacy Precog System
                        if (this.legacyPrecogSystem && typeof this.legacyPrecogSystem.getSystemStatus === 'function') {
                            status_1 = this.legacyPrecogSystem.getSystemStatus();
                            console.log("\uD83D\uDD04 Legacy Precogs: ".concat(status_1));
                        }
                        // Check Minority Report Generator
                        if (this.minorityReportGenerator) {
                            console.log('📊 Minority Report Generator: Active');
                        }
                        return [3 /*break*/, 5];
                    case 4:
                        error_4 = _a.sent();
                        console.error('❌ Health check failed:', error_4);
                        return [3 /*break*/, 5];
                    case 5: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Get health metrics from all systems
     */
    StartupInitializationManager.prototype.getHealthMetrics = function () {
        var metrics = [];
        if (this.enhancedPrecogSystem) {
            metrics.push({
                system: 'enhanced_precogs',
                metrics: this.enhancedPrecogSystem.getHealthMetrics(),
                summary: this.enhancedPrecogSystem.getSystemHealthSummary()
            });
        }
        if (this.legacyPrecogSystem) {
            metrics.push({
                system: 'legacy_precogs',
                status: 'active'
            });
        }
        if (this.minorityReportGenerator) {
            metrics.push({
                system: 'minority_report',
                status: 'active'
            });
        }
        return metrics;
    };
    /**
     * Get system status
     */
    StartupInitializationManager.prototype.getSystemStatus = function () {
        return {
            initialized: this.isInitialized,
            systems: {
                enhancedPrecogs: !!this.enhancedPrecogSystem,
                legacyPrecogs: !!this.legacyPrecogSystem,
                minorityReport: !!this.minorityReportGenerator
            },
            healthMetrics: this.getHealthMetrics()
        };
    };
    /**
     * Get enhanced precog system instance
     */
    StartupInitializationManager.prototype.getEnhancedPrecogSystem = function () {
        return this.enhancedPrecogSystem;
    };
    /**
     * Get legacy precog system instance
     */
    StartupInitializationManager.prototype.getLegacyPrecogSystem = function () {
        return this.legacyPrecogSystem;
    };
    /**
     * Get minority report generator instance
     */
    StartupInitializationManager.prototype.getMinorityReportGenerator = function () {
        return this.minorityReportGenerator;
    };
    /**
     * Shutdown all systems and cleanup
     */
    StartupInitializationManager.prototype.shutdown = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                console.log('🛑 Shutting down Cognitive Architect systems...');
                if (this.healthCheckTimer) {
                    clearInterval(this.healthCheckTimer);
                }
                // Perform any necessary cleanup
                this.isInitialized = false;
                console.log('✅ Systems shutdown complete');
                return [2 /*return*/];
            });
        });
    };
    return StartupInitializationManager;
}());
exports.StartupInitializationManager = StartupInitializationManager;
/**
 * Global startup initialization function
 */
function initializeCognitiveArchitect(config) {
    return __awaiter(this, void 0, void 0, function () {
        var manager;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    manager = new StartupInitializationManager(config);
                    return [4 /*yield*/, manager.initialize()];
                case 1: return [2 /*return*/, _a.sent()];
            }
        });
    });
}
/**
 * Create startup manager instance
 */
function createStartupManager(config) {
    return new StartupInitializationManager(config);
}
exports.default = StartupInitializationManager;

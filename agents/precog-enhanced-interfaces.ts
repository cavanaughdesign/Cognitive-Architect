/**
 * 🔧 Enhanced Precog Interfaces
 * 
 * Improved precog agent interfaces with better type safety, error handling,
 * and API consistency across the entire precognitive system.
 * 
 * Features:
 * - Comprehensive type definitions with strict validation
 * - Advanced error handling with detailed error types
 * - Consistent API patterns across all precog components
 * - Enhanced request/response validation
 * - Improved debugging and logging capabilities
 * - Production-ready error recovery mechanisms
 * 
 * @version 2.0.0
 * @author Cognitive Architect System
 */

// =============================================================================
// 🎯 CORE TYPE DEFINITIONS
// =============================================================================

/**
 * Base interface for all precog operations
 */
export interface PrecogOperation {
  readonly operation_id: string;
  readonly timestamp: string;
  readonly agent_id: AgentId;
  readonly operation_type: OperationType;
  readonly priority: Priority;
  readonly context: OperationContext;
  readonly metadata: OperationMetadata;
}

/**
 * Enhanced agent identification
 */
export type AgentId = 'agatha' | 'arthur' | 'dash';

/**
 * Operation types with enhanced categorization
 */
export type OperationType = 
  | 'prediction'
  | 'analysis'
  | 'collaboration'
  | 'learning'
  | 'healing'
  | 'monitoring'
  | 'validation'
  | 'optimization';

/**
 * Priority levels with clear semantics
 */
export type Priority = 'critical' | 'high' | 'medium' | 'low' | 'background';

/**
 * Enhanced operation context
 */
export interface OperationContext {
  readonly session_id: string;
  readonly user_id?: string;
  readonly request_source: RequestSource;
  readonly correlation_id: string;
  readonly parent_operation_id?: string;
  readonly trace_id: string;
  readonly span_id: string;
  readonly tags: Record<string, string>;
  readonly environment: Environment;
}

/**
 * Request source identification
 */
export type RequestSource = 
  | 'api'
  | 'internal'
  | 'scheduled'
  | 'webhook'
  | 'batch'
  | 'realtime'
  | 'test';

/**
 * Environment specification
 */
export type Environment = 'development' | 'staging' | 'production' | 'test';

/**
 * Enhanced operation metadata
 */
export interface OperationMetadata {
  readonly created_at: string;
  readonly updated_at: string;
  readonly version: string;
  readonly schema_version: string;
  readonly client_info?: ClientInfo;
  readonly performance_hints?: PerformanceHints;
  readonly security_context?: SecurityContext;
}

/**
 * Client information
 */
export interface ClientInfo {
  readonly client_id: string;
  readonly client_version: string;
  readonly user_agent?: string;
  readonly ip_address?: string;
  readonly region?: string;
}

/**
 * Performance optimization hints
 */
export interface PerformanceHints {
  readonly timeout_ms?: number;
  readonly cache_ttl_ms?: number;
  readonly batch_size?: number;
  readonly parallel_execution?: boolean;
  readonly memory_limit_mb?: number;
}

/**
 * Security context
 */
export interface SecurityContext {
  readonly permissions: string[];
  readonly roles: string[];
  readonly access_level: AccessLevel;
  readonly encryption_required: boolean;
  readonly audit_required: boolean;
}

/**
 * Access levels
 */
export type AccessLevel = 'public' | 'internal' | 'restricted' | 'confidential';

// =============================================================================
// 🔮 ENHANCED PREDICTION INTERFACES
// =============================================================================

/**
 * Enhanced prediction request
 */
export interface EnhancedPredictionRequest extends PrecogOperation {
  readonly operation_type: 'prediction';
  readonly input: PredictionInput;
  readonly configuration: PredictionConfiguration;
  readonly validation_rules: ValidationRule[];
  readonly output_format: OutputFormat;
}

/**
 * Comprehensive prediction input
 */
export interface PredictionInput {
  readonly data: unknown;
  readonly data_type: DataType;
  readonly data_schema: DataSchema;
  readonly preprocessing_config?: PreprocessingConfig;
  readonly feature_selection?: FeatureSelection;
  readonly data_quality_metrics?: DataQualityMetrics;
}

/**
 * Data type classification
 */
export type DataType = 
  | 'structured'
  | 'unstructured'
  | 'time_series'
  | 'image'
  | 'text'
  | 'audio'
  | 'video'
  | 'mixed';

/**
 * Data schema definition
 */
export interface DataSchema {
  readonly schema_id: string;
  readonly version: string;
  readonly fields: SchemaField[];
  readonly constraints: SchemaConstraint[];
  readonly validation_rules: SchemaValidationRule[];
}

/**
 * Schema field definition
 */
export interface SchemaField {
  readonly name: string;
  readonly type: FieldType;
  readonly required: boolean;
  readonly nullable: boolean;
  readonly default_value?: unknown;
  readonly validation: FieldValidation;
  readonly description?: string;
}

/**
 * Field types
 */
export type FieldType = 
  | 'string'
  | 'number'
  | 'integer'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'array'
  | 'object'
  | 'enum'
  | 'binary';

/**
 * Field validation rules
 */
export interface FieldValidation {
  readonly min_length?: number;
  readonly max_length?: number;
  readonly min_value?: number;
  readonly max_value?: number;
  readonly pattern?: string;
  readonly enum_values?: string[];
  readonly custom_validator?: string;
}

/**
 * Schema constraints
 */
export interface SchemaConstraint {
  readonly type: ConstraintType;
  readonly fields: string[];
  readonly condition: string;
  readonly error_message: string;
}

/**
 * Constraint types
 */
export type ConstraintType = 'unique' | 'foreign_key' | 'check' | 'not_null' | 'custom';

/**
 * Schema validation rules
 */
export interface SchemaValidationRule {
  readonly rule_id: string;
  readonly rule_type: ValidationRuleType;
  readonly condition: string;
  readonly severity: ValidationSeverity;
  readonly error_message: string;
}

/**
 * Validation rule types
 */
export type ValidationRuleType = 
  | 'format'
  | 'range'
  | 'dependency'
  | 'business_logic'
  | 'data_quality'
  | 'security';

/**
 * Validation severity levels
 */
export type ValidationSeverity = 'error' | 'warning' | 'info';

/**
 * Preprocessing configuration
 */
export interface PreprocessingConfig {
  readonly normalization?: NormalizationConfig;
  readonly feature_engineering?: FeatureEngineeringConfig;
  readonly data_cleaning?: DataCleaningConfig;
  readonly transformation?: TransformationConfig;
}

/**
 * Normalization settings
 */
export interface NormalizationConfig {
  readonly method: NormalizationMethod;
  readonly parameters: Record<string, unknown>;
  readonly apply_to_fields: string[];
}

/**
 * Normalization methods
 */
export type NormalizationMethod = 
  | 'min_max'
  | 'z_score'
  | 'robust'
  | 'unit_vector'
  | 'quantile';

/**
 * Feature engineering configuration
 */
export interface FeatureEngineeringConfig {
  readonly create_features: FeatureCreationRule[];
  readonly select_features: FeatureSelectionRule[];
  readonly transform_features: FeatureTransformationRule[];
}

/**
 * Feature creation rules
 */
export interface FeatureCreationRule {
  readonly rule_id: string;
  readonly feature_name: string;
  readonly creation_method: FeatureCreationMethod;
  readonly source_fields: string[];
  readonly parameters: Record<string, unknown>;
}

/**
 * Feature creation methods
 */
export type FeatureCreationMethod = 
  | 'polynomial'
  | 'interaction'
  | 'aggregation'
  | 'binning'
  | 'encoding'
  | 'extraction';

/**
 * Feature selection rules
 */
export interface FeatureSelectionRule {
  readonly rule_id: string;
  readonly selection_method: FeatureSelectionMethod;
  readonly criteria: SelectionCriteria;
  readonly threshold: number;
}

/**
 * Feature selection methods
 */
export type FeatureSelectionMethod = 
  | 'correlation'
  | 'mutual_information'
  | 'chi_square'
  | 'anova'
  | 'recursive_elimination'
  | 'lasso';

/**
 * Selection criteria
 */
export interface SelectionCriteria {
  readonly metric: string;
  readonly direction: 'maximize' | 'minimize';
  readonly min_threshold?: number;
  readonly max_threshold?: number;
}

/**
 * Feature transformation rules
 */
export interface FeatureTransformationRule {
  readonly rule_id: string;
  readonly transformation_method: TransformationMethod;
  readonly apply_to_fields: string[];
  readonly parameters: Record<string, unknown>;
}

/**
 * Transformation methods
 */
export type TransformationMethod = 
  | 'log'
  | 'sqrt'
  | 'power'
  | 'box_cox'
  | 'yeo_johnson'
  | 'quantile';

/**
 * Data cleaning configuration
 */
export interface DataCleaningConfig {
  readonly handle_missing: MissingValueStrategy;
  readonly handle_outliers: OutlierStrategy;
  readonly handle_duplicates: DuplicateStrategy;
  readonly data_validation: DataValidationConfig;
}

/**
 * Missing value strategies
 */
export type MissingValueStrategy = 
  | 'drop'
  | 'mean_imputation'
  | 'median_imputation'
  | 'mode_imputation'
  | 'forward_fill'
  | 'backward_fill'
  | 'interpolation'
  | 'model_based';

/**
 * Outlier detection strategies
 */
export type OutlierStrategy = 
  | 'iqr'
  | 'z_score'
  | 'isolation_forest'
  | 'local_outlier_factor'
  | 'one_class_svm'
  | 'elliptic_envelope';

/**
 * Duplicate handling strategies
 */
export type DuplicateStrategy = 
  | 'drop_all'
  | 'keep_first'
  | 'keep_last'
  | 'aggregate'
  | 'flag_only';

/**
 * Data validation configuration
 */
export interface DataValidationConfig {
  readonly validate_schema: boolean;
  readonly validate_ranges: boolean;
  readonly validate_formats: boolean;
  readonly validate_business_rules: boolean;
  readonly validation_level: ValidationLevel;
}

/**
 * Validation levels
 */
export type ValidationLevel = 'strict' | 'moderate' | 'lenient';

/**
 * Transformation configuration
 */
export interface TransformationConfig {
  readonly transformations: DataTransformation[];
  readonly preserve_original: boolean;
  readonly validation_after_transform: boolean;
}

/**
 * Data transformation definition
 */
export interface DataTransformation {
  readonly transformation_id: string;
  readonly transformation_type: DataTransformationType;
  readonly source_fields: string[];
  readonly target_fields: string[];
  readonly parameters: Record<string, unknown>;
  readonly conditions?: TransformationCondition[];
}

/**
 * Data transformation types
 */
export type DataTransformationType = 
  | 'mapping'
  | 'calculation'
  | 'aggregation'
  | 'filtering'
  | 'sorting'
  | 'grouping'
  | 'joining';

/**
 * Transformation conditions
 */
export interface TransformationCondition {
  readonly field: string;
  readonly operator: ConditionOperator;
  readonly value: unknown;
  readonly logical_operator?: LogicalOperator;
}

/**
 * Condition operators
 */
export type ConditionOperator = 
  | 'equals'
  | 'not_equals'
  | 'greater_than'
  | 'less_than'
  | 'greater_equal'
  | 'less_equal'
  | 'contains'
  | 'starts_with'
  | 'ends_with'
  | 'in'
  | 'not_in'
  | 'is_null'
  | 'is_not_null';

/**
 * Logical operators
 */
export type LogicalOperator = 'and' | 'or' | 'not';

/**
 * Feature selection configuration
 */
export interface FeatureSelection {
  readonly method: FeatureSelectionMethod;
  readonly parameters: Record<string, unknown>;
  readonly max_features?: number;
  readonly min_importance?: number;
}

/**
 * Data quality metrics
 */
export interface DataQualityMetrics {
  readonly completeness: number;
  readonly accuracy: number;
  readonly consistency: number;
  readonly validity: number;
  readonly uniqueness: number;
  readonly timeliness: number;
  readonly overall_score: number;
  readonly issues: DataQualityIssue[];
}

/**
 * Data quality issues
 */
export interface DataQualityIssue {
  readonly issue_id: string;
  readonly issue_type: DataQualityIssueType;
  readonly severity: IssueSeverity;
  readonly description: string;
  readonly affected_fields: string[];
  readonly affected_records: number;
  readonly suggested_action: string;
}

/**
 * Data quality issue types
 */
export type DataQualityIssueType = 
  | 'missing_values'
  | 'invalid_format'
  | 'out_of_range'
  | 'duplicate_records'
  | 'inconsistent_values'
  | 'outdated_data'
  | 'schema_violation';

/**
 * Issue severity levels
 */
export type IssueSeverity = 'critical' | 'high' | 'medium' | 'low';

/**
 * Enhanced prediction configuration
 */
export interface PredictionConfiguration {
  readonly model_config: ModelConfiguration;
  readonly execution_config: ExecutionConfiguration;
  readonly output_config: OutputConfiguration;
  readonly quality_config: QualityConfiguration;
}

/**
 * Model configuration
 */
export interface ModelConfiguration {
  readonly model_type: ModelType;
  readonly model_version?: string;
  readonly hyperparameters: Record<string, unknown>;
  readonly ensemble_config?: EnsembleConfiguration;
  readonly calibration_config?: CalibrationConfiguration;
}

/**
 * Model types
 */
export type ModelType = 
  | 'linear_regression'
  | 'logistic_regression'
  | 'decision_tree'
  | 'random_forest'
  | 'gradient_boosting'
  | 'neural_network'
  | 'svm'
  | 'naive_bayes'
  | 'knn'
  | 'clustering'
  | 'time_series'
  | 'deep_learning'
  | 'ensemble';

/**
 * Ensemble configuration
 */
export interface EnsembleConfiguration {
  readonly ensemble_method: EnsembleMethod;
  readonly base_models: ModelConfiguration[];
  readonly voting_strategy: VotingStrategy;
  readonly weights?: number[];
}

/**
 * Ensemble methods
 */
export type EnsembleMethod = 
  | 'bagging'
  | 'boosting'
  | 'stacking'
  | 'voting'
  | 'blending';

/**
 * Voting strategies
 */
export type VotingStrategy = 'hard' | 'soft' | 'weighted';

/**
 * Calibration configuration
 */
export interface CalibrationConfiguration {
  readonly calibration_method: CalibrationMethod;
  readonly calibration_data_ratio: number;
  readonly cross_validation_folds: number;
}

/**
 * Calibration methods
 */
export type CalibrationMethod = 'platt' | 'isotonic' | 'beta';

/**
 * Execution configuration
 */
export interface ExecutionConfiguration {
  readonly timeout_ms: number;
  readonly max_memory_mb: number;
  readonly parallel_execution: boolean;
  readonly max_workers?: number;
  readonly checkpoint_interval?: number;
  readonly retry_config: RetryConfiguration;
}

/**
 * Retry configuration
 */
export interface RetryConfiguration {
  readonly max_retries: number;
  readonly retry_delay_ms: number;
  readonly exponential_backoff: boolean;
  readonly retry_on_errors: string[];
}

/**
 * Output configuration
 */
export interface OutputConfiguration {
  readonly include_confidence: boolean;
  readonly include_explanations: boolean;
  readonly include_feature_importance: boolean;
  readonly include_uncertainty: boolean;
  readonly include_alternatives: boolean;
  readonly max_alternatives: number;
  readonly explanation_method?: ExplanationMethod;
}

/**
 * Explanation methods
 */
export type ExplanationMethod = 
  | 'lime'
  | 'shap'
  | 'permutation_importance'
  | 'partial_dependence'
  | 'anchor'
  | 'counterfactual';

/**
 * Quality configuration
 */
export interface QualityConfiguration {
  readonly min_confidence_threshold: number;
  readonly max_uncertainty_threshold: number;
  readonly quality_gates: QualityGate[];
  readonly monitoring_config: QualityMonitoringConfig;
}

/**
 * Quality gates
 */
export interface QualityGate {
  readonly gate_id: string;
  readonly metric: QualityMetric;
  readonly threshold: number;
  readonly operator: ComparisonOperator;
  readonly action: QualityGateAction;
}

/**
 * Quality metrics
 */
export type QualityMetric = 
  | 'accuracy'
  | 'precision'
  | 'recall'
  | 'f1_score'
  | 'auc_roc'
  | 'confidence'
  | 'uncertainty'
  | 'drift_score'
  | 'bias_score';

/**
 * Comparison operators
 */
export type ComparisonOperator = 
  | 'greater_than'
  | 'less_than'
  | 'greater_equal'
  | 'less_equal'
  | 'equals'
  | 'not_equals';

/**
 * Quality gate actions
 */
export type QualityGateAction = 
  | 'pass'
  | 'warn'
  | 'fail'
  | 'retry'
  | 'escalate';

/**
 * Quality monitoring configuration
 */
export interface QualityMonitoringConfig {
  readonly enable_drift_detection: boolean;
  readonly enable_bias_detection: boolean;
  readonly enable_performance_monitoring: boolean;
  readonly monitoring_window_size: number;
  readonly alert_thresholds: AlertThreshold[];
}

/**
 * Alert thresholds
 */
export interface AlertThreshold {
  readonly metric: string;
  readonly threshold: number;
  readonly severity: AlertSeverity;
  readonly notification_channels: string[];
}

/**
 * Alert severity levels
 */
export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

/**
 * Validation rules
 */
export interface ValidationRule {
  readonly rule_id: string;
  readonly rule_type: ValidationRuleType;
  readonly field_path?: string;
  readonly condition: ValidationCondition;
  readonly error_message: string;
  readonly severity: ValidationSeverity;
}

/**
 * Validation conditions
 */
export interface ValidationCondition {
  readonly operator: ConditionOperator;
  readonly value: unknown;
  readonly additional_params?: Record<string, unknown>;
}

/**
 * Output formats
 */
export type OutputFormat = 
  | 'standard'
  | 'detailed'
  | 'minimal'
  | 'json'
  | 'xml'
  | 'csv'
  | 'binary'
  | 'custom';

// =============================================================================
// 📊 ENHANCED RESPONSE INTERFACES
// =============================================================================

/**
 * Enhanced prediction response
 */
export interface EnhancedPredictionResponse {
  readonly response_id: string;
  readonly request_id: string;
  readonly timestamp: string;
  readonly agent_id: AgentId;
  readonly status: ResponseStatus;
  readonly result?: PredictionResult;
  readonly error?: EnhancedError;
  readonly metadata: ResponseMetadata;
  readonly performance_metrics: PerformanceMetrics;
  readonly quality_metrics: QualityMetrics;
}

/**
 * Response status
 */
export type ResponseStatus = 
  | 'success'
  | 'partial_success'
  | 'failure'
  | 'timeout'
  | 'cancelled'
  | 'rate_limited'
  | 'validation_error';

/**
 * Comprehensive prediction result
 */
export interface PredictionResult {
  readonly prediction: unknown;
  readonly confidence: number;
  readonly uncertainty?: UncertaintyMeasures;
  readonly explanations?: PredictionExplanation[];
  readonly feature_importance?: FeatureImportance[];
  readonly alternatives?: AlternativePrediction[];
  readonly metadata: PredictionMetadata;
  readonly quality_assessment: QualityAssessment;
}

/**
 * Uncertainty measures
 */
export interface UncertaintyMeasures {
  readonly epistemic_uncertainty: number;
  readonly aleatoric_uncertainty: number;
  readonly total_uncertainty: number;
  readonly confidence_interval: ConfidenceInterval;
  readonly prediction_interval?: PredictionInterval;
}

/**
 * Confidence interval
 */
export interface ConfidenceInterval {
  readonly lower_bound: number;
  readonly upper_bound: number;
  readonly confidence_level: number;
}

/**
 * Prediction interval
 */
export interface PredictionInterval {
  readonly lower_bound: number;
  readonly upper_bound: number;
  readonly prediction_level: number;
}

/**
 * Prediction explanations
 */
export interface PredictionExplanation {
  readonly explanation_id: string;
  readonly explanation_type: ExplanationType;
  readonly method: ExplanationMethod;
  readonly content: ExplanationContent;
  readonly confidence: number;
  readonly visualization?: VisualizationData;
}

/**
 * Explanation types
 */
export type ExplanationType = 
  | 'global'
  | 'local'
  | 'feature_based'
  | 'example_based'
  | 'counterfactual'
  | 'rule_based';

/**
 * Explanation content
 */
export interface ExplanationContent {
  readonly text_explanation: string;
  readonly structured_explanation: Record<string, unknown>;
  readonly importance_scores?: Record<string, number>;
  readonly rules?: ExplanationRule[];
  readonly examples?: ExplanationExample[];
}

/**
 * Explanation rules
 */
export interface ExplanationRule {
  readonly rule_id: string;
  readonly condition: string;
  readonly conclusion: string;
  readonly confidence: number;
  readonly support: number;
}

/**
 * Explanation examples
 */
export interface ExplanationExample {
  readonly example_id: string;
  readonly input: unknown;
  readonly output: unknown;
  readonly similarity: number;
  readonly explanation: string;
}

/**
 * Visualization data
 */
export interface VisualizationData {
  readonly visualization_type: VisualizationType;
  readonly data: unknown;
  readonly config: VisualizationConfig;
}

/**
 * Visualization types
 */
export type VisualizationType = 
  | 'bar_chart'
  | 'line_chart'
  | 'scatter_plot'
  | 'heatmap'
  | 'tree_diagram'
  | 'network_graph'
  | 'word_cloud'
  | 'custom';

/**
 * Visualization configuration
 */
export interface VisualizationConfig {
  readonly title?: string;
  readonly x_axis_label?: string;
  readonly y_axis_label?: string;
  readonly color_scheme?: string;
  readonly interactive?: boolean;
  readonly custom_options?: Record<string, unknown>;
}

/**
 * Feature importance
 */
export interface FeatureImportance {
  readonly feature_name: string;
  readonly importance_score: number;
  readonly importance_type: ImportanceType;
  readonly rank: number;
  readonly confidence: number;
}

/**
 * Importance types
 */
export type ImportanceType = 
  | 'permutation'
  | 'gain'
  | 'split'
  | 'shap'
  | 'lime'
  | 'coefficient';

/**
 * Alternative predictions
 */
export interface AlternativePrediction {
  readonly alternative_id: string;
  readonly prediction: unknown;
  readonly confidence: number;
  readonly probability?: number;
  readonly explanation: string;
  readonly scenario: AlternativeScenario;
}

/**
 * Alternative scenarios
 */
export interface AlternativeScenario {
  readonly scenario_id: string;
  readonly description: string;
  readonly modifications: ScenarioModification[];
  readonly likelihood: number;
}

/**
 * Scenario modifications
 */
export interface ScenarioModification {
  readonly field: string;
  readonly original_value: unknown;
  readonly modified_value: unknown;
  readonly modification_type: ModificationType;
}

/**
 * Modification types
 */
export type ModificationType = 
  | 'value_change'
  | 'feature_removal'
  | 'feature_addition'
  | 'noise_injection'
  | 'outlier_introduction';

/**
 * Prediction metadata
 */
export interface PredictionMetadata {
  readonly model_version: string;
  readonly training_data_version: string;
  readonly prediction_timestamp: string;
  readonly processing_time_ms: number;
  readonly data_drift_score?: number;
  readonly model_drift_score?: number;
  readonly bias_metrics?: BiasMetrics;
}

/**
 * Bias metrics
 */
export interface BiasMetrics {
  readonly demographic_parity: number;
  readonly equalized_odds: number;
  readonly calibration_score: number;
  readonly individual_fairness: number;
  readonly overall_bias_score: number;
}

/**
 * Quality assessment
 */
export interface QualityAssessment {
  readonly overall_quality_score: number;
  readonly quality_dimensions: QualityDimension[];
  readonly quality_issues: QualityIssue[];
  readonly recommendations: QualityRecommendation[];
}

/**
 * Quality dimensions
 */
export interface QualityDimension {
  readonly dimension: QualityDimensionType;
  readonly score: number;
  readonly weight: number;
  readonly assessment: string;
}

/**
 * Quality dimension types
 */
export type QualityDimensionType = 
  | 'accuracy'
  | 'reliability'
  | 'robustness'
  | 'fairness'
  | 'interpretability'
  | 'efficiency'
  | 'scalability';

/**
 * Quality issues
 */
export interface QualityIssue {
  readonly issue_id: string;
  readonly issue_type: QualityIssueType;
  readonly severity: IssueSeverity;
  readonly description: string;
  readonly impact: string;
  readonly mitigation: string;
}

/**
 * Quality issue types
 */
export type QualityIssueType = 
  | 'low_confidence'
  | 'high_uncertainty'
  | 'data_drift'
  | 'model_drift'
  | 'bias_detected'
  | 'performance_degradation'
  | 'outlier_input';

/**
 * Quality recommendations
 */
export interface QualityRecommendation {
  readonly recommendation_id: string;
  readonly recommendation_type: RecommendationType;
  readonly priority: Priority;
  readonly description: string;
  readonly action: string;
  readonly expected_impact: string;
}

/**
 * Recommendation types
 */
export type RecommendationType = 
  | 'model_retraining'
  | 'data_collection'
  | 'feature_engineering'
  | 'hyperparameter_tuning'
  | 'bias_mitigation'
  | 'monitoring_enhancement';

/**
 * Enhanced error handling
 */
export interface EnhancedError {
  readonly error_id: string;
  readonly error_code: string;
  readonly error_type: ErrorType;
  readonly message: string;
  readonly details: ErrorDetails;
  readonly stack_trace?: string;
  readonly context: ErrorContext;
  readonly recovery_suggestions: RecoverySuggestion[];
  readonly related_errors?: string[];
}

/**
 * Error types
 */
export type ErrorType = 
  | 'validation_error'
  | 'processing_error'
  | 'model_error'
  | 'data_error'
  | 'system_error'
  | 'network_error'
  | 'timeout_error'
  | 'resource_error'
  | 'security_error'
  | 'configuration_error';

/**
 * Error details
 */
export interface ErrorDetails {
  readonly component: string;
  readonly operation: string;
  readonly timestamp: string;
  readonly user_message: string;
  readonly technical_message: string;
  readonly error_data?: Record<string, unknown>;
  readonly correlation_id: string;
}

/**
 * Error context
 */
export interface ErrorContext {
  readonly request_id: string;
  readonly session_id: string;
  readonly user_id?: string;
  readonly agent_id: AgentId;
  readonly operation_type: OperationType;
  readonly input_summary: string;
  readonly system_state: SystemState;
}

/**
 * System state
 */
export interface SystemState {
  readonly cpu_usage: number;
  readonly memory_usage: number;
  readonly disk_usage: number;
  readonly network_status: NetworkStatus;
  readonly active_operations: number;
  readonly queue_size: number;
}

/**
 * Network status
 */
export type NetworkStatus = 'connected' | 'disconnected' | 'limited' | 'unknown';

/**
 * Recovery suggestions
 */
export interface RecoverySuggestion {
  readonly suggestion_id: string;
  readonly suggestion_type: RecoverySuggestionType;
  readonly description: string;
  readonly action: string;
  readonly success_probability: number;
  readonly estimated_time: number;
}

/**
 * Recovery suggestion types
 */
export type RecoverySuggestionType = 
  | 'retry'
  | 'fallback'
  | 'alternative_approach'
  | 'data_correction'
  | 'configuration_change'
  | 'manual_intervention';

/**
 * Response metadata
 */
export interface ResponseMetadata {
  readonly processing_time_ms: number;
  readonly queue_time_ms: number;
  readonly total_time_ms: number;
  readonly resource_usage: ResourceUsage;
  readonly cache_info: CacheInfo;
  readonly version_info: VersionInfo;
}

/**
 * Resource usage
 */
export interface ResourceUsage {
  readonly cpu_time_ms: number;
  readonly memory_peak_mb: number;
  readonly disk_io_mb: number;
  readonly network_io_mb: number;
  readonly gpu_time_ms?: number;
}

/**
 * Cache information
 */
export interface CacheInfo {
  readonly cache_hit: boolean;
  readonly cache_key?: string;
  readonly cache_ttl_ms?: number;
  readonly cache_size_mb?: number;
}

/**
 * Version information
 */
export interface VersionInfo {
  readonly api_version: string;
  readonly model_version: string;
  readonly system_version: string;
  readonly schema_version: string;
}

/**
 * Performance metrics
 */
export interface PerformanceMetrics {
  readonly latency_ms: number;
  readonly throughput_ops_per_sec: number;
  readonly error_rate: number;
  readonly success_rate: number;
  readonly resource_efficiency: number;
  readonly scalability_score: number;
}

/**
 * Quality metrics
 */
export interface QualityMetrics {
  readonly accuracy: number;
  readonly precision: number;
  readonly recall: number;
  readonly f1_score: number;
  readonly confidence_score: number;
  readonly uncertainty_score: number;
  readonly bias_score: number;
  readonly fairness_score: number;
}

// =============================================================================
// 🔧 ENHANCED API INTERFACES
// =============================================================================

/**
 * Enhanced API client interface
 */
export interface EnhancedPrecogAPI {
  // Core prediction methods
  predict(request: EnhancedPredictionRequest): Promise<EnhancedPredictionResponse>;
  batchPredict(requests: EnhancedPredictionRequest[]): Promise<EnhancedPredictionResponse[]>;
  streamPredict(request: EnhancedPredictionRequest): AsyncIterable<EnhancedPredictionResponse>;
  
  // Model management
  getModelInfo(modelId: string): Promise<ModelInfo>;
  listModels(): Promise<ModelInfo[]>;
  validateModel(modelId: string): Promise<ModelValidationResult>;
  
  // Data management
  validateData(data: unknown, schema: DataSchema): Promise<DataValidationResult>;
  preprocessData(data: unknown, config: PreprocessingConfig): Promise<PreprocessedData>;
  
  // Quality and monitoring
  getQualityMetrics(timeRange: TimeRange): Promise<QualityMetrics>;
  getPerformanceMetrics(timeRange: TimeRange): Promise<PerformanceMetrics>;
  
  // Configuration and health
  getHealth(): Promise<HealthStatus>;
  getConfiguration(): Promise<APIConfiguration>;
  updateConfiguration(config: Partial<APIConfiguration>): Promise<void>;
}

/**
 * Model information
 */
export interface ModelInfo {
  readonly model_id: string;
  readonly model_name: string;
  readonly model_type: ModelType;
  readonly version: string;
  readonly description: string;
  readonly created_at: string;
  readonly updated_at: string;
  readonly status: ModelStatus;
  readonly performance_metrics: ModelPerformanceMetrics;
  readonly metadata: ModelMetadata;
}

/**
 * Model status
 */
export type ModelStatus = 
  | 'training'
  | 'ready'
  | 'deprecated'
  | 'failed'
  | 'maintenance';

/**
 * Model performance metrics
 */
export interface ModelPerformanceMetrics {
  readonly accuracy: number;
  readonly precision: number;
  readonly recall: number;
  readonly f1_score: number;
  readonly auc_roc?: number;
  readonly training_time_hours: number;
  readonly inference_time_ms: number;
}

/**
 * Model metadata
 */
export interface ModelMetadata {
  readonly training_data_size: number;
  readonly feature_count: number;
  readonly hyperparameters: Record<string, unknown>;
  readonly training_config: TrainingConfiguration;
  readonly validation_results: ValidationResults;
}

/**
 * Training configuration
 */
export interface TrainingConfiguration {
  readonly algorithm: string;
  readonly hyperparameters: Record<string, unknown>;
  readonly cross_validation: CrossValidationConfig;
  readonly early_stopping: EarlyStoppingConfig;
  readonly regularization: RegularizationConfig;
}

/**
 * Cross validation configuration
 */
export interface CrossValidationConfig {
  readonly method: CrossValidationMethod;
  readonly folds: number;
  readonly stratified: boolean;
  readonly shuffle: boolean;
  readonly random_state?: number;
}

/**
 * Cross validation methods
 */
export type CrossValidationMethod = 
  | 'k_fold'
  | 'stratified_k_fold'
  | 'time_series_split'
  | 'leave_one_out'
  | 'shuffle_split';

/**
 * Early stopping configuration
 */
export interface EarlyStoppingConfig {
  readonly enabled: boolean;
  readonly patience: number;
  readonly min_delta: number;
  readonly monitor_metric: string;
  readonly restore_best_weights: boolean;
}

/**
 * Regularization configuration
 */
export interface RegularizationConfig {
  readonly l1_regularization: number;
  readonly l2_regularization: number;
  readonly dropout_rate?: number;
  readonly batch_normalization?: boolean;
}

/**
 * Validation results
 */
export interface ValidationResults {
  readonly train_metrics: Record<string, number>;
  readonly validation_metrics: Record<string, number>;
  readonly test_metrics: Record<string, number>;
  readonly cross_validation_scores: number[];
  readonly feature_importance: FeatureImportance[];
}

/**
 * Model validation result
 */
export interface ModelValidationResult {
  readonly validation_id: string;
  readonly model_id: string;
  readonly timestamp: string;
  readonly status: ValidationStatus;
  readonly results: ValidationTestResult[];
  readonly overall_score: number;
  readonly recommendations: ValidationRecommendation[];
}

/**
 * Validation status
 */
export type ValidationStatus = 'passed' | 'failed' | 'warning' | 'in_progress';

/**
 * Validation test results
 */
export interface ValidationTestResult {
  readonly test_id: string;
  readonly test_name: string;
  readonly test_type: ValidationTestType;
  readonly status: ValidationStatus;
  readonly score: number;
  readonly details: string;
  readonly metrics: Record<string, number>;
}

/**
 * Validation test types
 */
export type ValidationTestType = 
  | 'accuracy_test'
  | 'bias_test'
  | 'robustness_test'
  | 'performance_test'
  | 'drift_test'
  | 'fairness_test';

/**
 * Validation recommendations
 */
export interface ValidationRecommendation {
  readonly recommendation_id: string;
  readonly priority: Priority;
  readonly category: RecommendationCategory;
  readonly title: string;
  readonly description: string;
  readonly action: string;
  readonly impact: string;
}

/**
 * Recommendation categories
 */
export type RecommendationCategory = 
  | 'performance'
  | 'accuracy'
  | 'bias'
  | 'robustness'
  | 'efficiency'
  | 'monitoring';

/**
 * Data validation result
 */
export interface DataValidationResult {
  readonly validation_id: string;
  readonly timestamp: string;
  readonly status: ValidationStatus;
  readonly schema_validation: SchemaValidationResult;
  readonly quality_validation: QualityValidationResult;
  readonly business_validation: BusinessValidationResult;
  readonly overall_score: number;
}

/**
 * Schema validation result
 */
export interface SchemaValidationResult {
  readonly valid: boolean;
  readonly errors: SchemaValidationError[];
  readonly warnings: SchemaValidationWarning[];
  readonly field_results: FieldValidationResult[];
}

/**
 * Schema validation errors
 */
export interface SchemaValidationError {
  readonly field_path: string;
  readonly error_type: SchemaErrorType;
  readonly message: string;
  readonly expected: string;
  readonly actual: string;
}

/**
 * Schema error types
 */
export type SchemaErrorType = 
  | 'missing_field'
  | 'invalid_type'
  | 'invalid_format'
  | 'constraint_violation'
  | 'range_violation';

/**
 * Schema validation warnings
 */
export interface SchemaValidationWarning {
  readonly field_path: string;
  readonly warning_type: SchemaWarningType;
  readonly message: string;
  readonly suggestion: string;
}

/**
 * Schema warning types
 */
export type SchemaWarningType = 
  | 'deprecated_field'
  | 'optional_field_missing'
  | 'unusual_value'
  | 'performance_concern';

/**
 * Field validation result
 */
export interface FieldValidationResult {
  readonly field_path: string;
  readonly valid: boolean;
  readonly score: number;
  readonly issues: FieldValidationIssue[];
}

/**
 * Field validation issues
 */
export interface FieldValidationIssue {
  readonly issue_type: FieldIssueType;
  readonly severity: IssueSeverity;
  readonly message: string;
  readonly suggestion: string;
}

/**
 * Field issue types
 */
export type FieldIssueType = 
  | 'format_issue'
  | 'range_issue'
  | 'quality_issue'
  | 'consistency_issue';

/**
 * Quality validation result
 */
export interface QualityValidationResult {
  readonly overall_quality_score: number;
  readonly dimension_scores: Record<QualityDimensionType, number>;
  readonly issues: DataQualityIssue[];
  readonly recommendations: DataQualityRecommendation[];
}

/**
 * Data quality recommendations
 */
export interface DataQualityRecommendation {
  readonly recommendation_id: string;
  readonly dimension: QualityDimensionType;
  readonly priority: Priority;
  readonly description: string;
  readonly action: string;
  readonly expected_improvement: number;
}

/**
 * Business validation result
 */
export interface BusinessValidationResult {
  readonly valid: boolean;
  readonly rule_results: BusinessRuleResult[];
  readonly overall_score: number;
}

/**
 * Business rule results
 */
export interface BusinessRuleResult {
  readonly rule_id: string;
  readonly rule_name: string;
  readonly status: ValidationStatus;
  readonly score: number;
  readonly message: string;
  readonly affected_records: number;
}

/**
 * Preprocessed data
 */
export interface PreprocessedData {
  readonly data: unknown;
  readonly preprocessing_summary: PreprocessingSummary;
  readonly quality_metrics: DataQualityMetrics;
  readonly transformations_applied: AppliedTransformation[];
}

/**
 * Preprocessing summary
 */
export interface PreprocessingSummary {
  readonly original_records: number;
  readonly processed_records: number;
  readonly removed_records: number;
  readonly modified_records: number;
  readonly processing_time_ms: number;
  readonly quality_improvement: number;
}

/**
 * Applied transformations
 */
export interface AppliedTransformation {
  readonly transformation_id: string;
  readonly transformation_type: DataTransformationType;
  readonly affected_fields: string[];
  readonly affected_records: number;
  readonly parameters: Record<string, unknown>;
  readonly execution_time_ms: number;
}

/**
 * Time range
 */
export interface TimeRange {
  readonly start_time: string;
  readonly end_time: string;
  readonly granularity?: TimeGranularity;
}

/**
 * Time granularity
 */
export type TimeGranularity = 
  | 'second'
  | 'minute'
  | 'hour'
  | 'day'
  | 'week'
  | 'month'
  | 'year';

/**
 * Health status
 */
export interface HealthStatus {
  readonly status: OverallHealthStatus;
  readonly timestamp: string;
  readonly components: ComponentHealth[];
  readonly metrics: HealthMetrics;
  readonly issues: HealthIssue[];
}

/**
 * Overall health status
 */
export type OverallHealthStatus = 'healthy' | 'degraded' | 'unhealthy' | 'unknown';

/**
 * Component health
 */
export interface ComponentHealth {
  readonly component_name: string;
  readonly status: OverallHealthStatus;
  readonly last_check: string;
  readonly response_time_ms: number;
  readonly error_rate: number;
  readonly details: string;
}

/**
 * Health metrics
 */
export interface HealthMetrics {
  readonly uptime_seconds: number;
  readonly cpu_usage_percent: number;
  readonly memory_usage_percent: number;
  readonly disk_usage_percent: number;
  readonly active_connections: number;
  readonly requests_per_second: number;
}

/**
 * Health issues
 */
export interface HealthIssue {
  readonly issue_id: string;
  readonly component: string;
  readonly severity: IssueSeverity;
  readonly description: string;
  readonly detected_at: string;
  readonly resolution_steps: string[];
}

/**
 * API configuration
 */
export interface APIConfiguration {
  readonly api_version: string;
  readonly rate_limiting: RateLimitingConfig;
  readonly authentication: AuthenticationConfig;
  readonly logging: LoggingConfig;
  readonly monitoring: MonitoringConfig;
  readonly caching: CachingConfig;
  readonly security: SecurityConfig;
}

/**
 * Rate limiting configuration
 */
export interface RateLimitingConfig {
  readonly enabled: boolean;
  readonly requests_per_minute: number;
  readonly burst_limit: number;
  readonly rate_limit_headers: boolean;
}

/**
 * Authentication configuration
 */
export interface AuthenticationConfig {
  readonly required: boolean;
  readonly methods: AuthenticationMethod[];
  readonly token_expiry_hours: number;
  readonly refresh_token_enabled: boolean;
}

/**
 * Authentication methods
 */
export type AuthenticationMethod = 
  | 'api_key'
  | 'bearer_token'
  | 'oauth2'
  | 'basic_auth'
  | 'certificate';

/**
 * Logging configuration
 */
export interface LoggingConfig {
  readonly level: LogLevel;
  readonly structured_logging: boolean;
  readonly log_requests: boolean;
  readonly log_responses: boolean;
  readonly retention_days: number;
}

/**
 * Log levels
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

/**
 * Monitoring configuration
 */
export interface MonitoringConfig {
  readonly enabled: boolean;
  readonly metrics_collection: boolean;
  readonly health_checks: boolean;
  readonly alerting: boolean;
  readonly tracing: boolean;
}

/**
 * Caching configuration
 */
export interface CachingConfig {
  readonly enabled: boolean;
  readonly default_ttl_seconds: number;
  readonly max_cache_size_mb: number;
  readonly cache_strategy: CacheStrategy;
}

/**
 * Cache strategies
 */
export type CacheStrategy = 
  | 'lru'
  | 'lfu'
  | 'fifo'
  | 'ttl'
  | 'adaptive';

/**
 * Security configuration
 */
export interface SecurityConfig {
  readonly encryption_at_rest: boolean;
  readonly encryption_in_transit: boolean;
  readonly input_validation: boolean;
  readonly output_sanitization: boolean;
  readonly audit_logging: boolean;
  readonly vulnerability_scanning: boolean;
}

// =============================================================================
// 🏭 FACTORY FUNCTIONS
// =============================================================================

/**
 * Create enhanced prediction request
 */
export function createEnhancedPredictionRequest(
  input: PredictionInput,
  config?: Partial<PredictionConfiguration>
): EnhancedPredictionRequest {
  const operationId = `pred_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const timestamp = new Date().toISOString();
  
  return {
    operation_id: operationId,
    timestamp,
    agent_id: 'agatha', // Default agent
    operation_type: 'prediction',
    priority: 'medium',
    context: createDefaultOperationContext(),
    metadata: createDefaultOperationMetadata(),
    input,
    configuration: {
      model_config: {
        model_type: 'random_forest',
        hyperparameters: {}
      },
      execution_config: {
        timeout_ms: 30000,
        max_memory_mb: 1024,
        parallel_execution: false,
        retry_config: {
          max_retries: 3,
          retry_delay_ms: 1000,
          exponential_backoff: true,
          retry_on_errors: ['timeout_error', 'network_error']
        }
      },
      output_config: {
        include_confidence: true,
        include_explanations: false,
        include_feature_importance: false,
        include_uncertainty: false,
        include_alternatives: false,
        max_alternatives: 3
      },
      quality_config: {
        min_confidence_threshold: 0.7,
        max_uncertainty_threshold: 0.3,
        quality_gates: [],
        monitoring_config: {
          enable_drift_detection: true,
          enable_bias_detection: true,
          enable_performance_monitoring: true,
          monitoring_window_size: 1000,
          alert_thresholds: []
        }
      },
      ...config
    },
    validation_rules: [],
    output_format: 'standard'
  };
}

/**
 * Create default operation context
 */
export function createDefaultOperationContext(): OperationContext {
  const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const correlationId = `corr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const traceId = `trace_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const spanId = `span_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  return {
    session_id: sessionId,
    request_source: 'api',
    correlation_id: correlationId,
    trace_id: traceId,
    span_id: spanId,
    tags: {},
    environment: 'development'
  };
}

/**
 * Create default operation metadata
 */
export function createDefaultOperationMetadata(): OperationMetadata {
  const timestamp = new Date().toISOString();
  
  return {
    created_at: timestamp,
    updated_at: timestamp,
    version: '2.0.0',
    schema_version: '2.0.0'
  };
}

/**
 * Create enhanced error
 */
export function createEnhancedError(
  errorType: ErrorType,
  message: string,
  details: Partial<ErrorDetails>,
  context: Partial<ErrorContext>
): EnhancedError {
  const errorId = `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const timestamp = new Date().toISOString();
  
  return {
    error_id: errorId,
    error_code: `${errorType.toUpperCase()}_${Date.now()}`,
    error_type: errorType,
    message,
    details: {
      component: 'precog_system',
      operation: 'unknown',
      timestamp,
      user_message: message,
      technical_message: message,
      correlation_id: `corr_${Date.now()}`,
      ...details
    },
    context: {
      request_id: `req_${Date.now()}`,
      session_id: `session_${Date.now()}`,
      agent_id: 'agatha',
      operation_type: 'prediction',
      input_summary: 'Unknown input',
      system_state: {
        cpu_usage: 0.5,
        memory_usage: 0.6,
        disk_usage: 0.3,
        network_status: 'connected',
        active_operations: 1,
        queue_size: 0
      },
      ...context
    },
    recovery_suggestions: []
  };
}

/**
 * Validate enhanced prediction request
 */
export function validateEnhancedPredictionRequest(
  request: EnhancedPredictionRequest
): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];
  
  // Validate required fields
  if (!request.operation_id) {
    errors.push({
      field: 'operation_id',
      message: 'Operation ID is required',
      severity: 'error'
    });
  }
  
  if (!request.input?.data) {
    errors.push({
      field: 'input.data',
      message: 'Input data is required',
      severity: 'error'
    });
  }
  
  // Validate configuration
  if (request.configuration.execution_config.timeout_ms <= 0) {
    errors.push({
      field: 'configuration.execution_config.timeout_ms',
      message: 'Timeout must be positive',
      severity: 'error'
    });
  }
  
  if (request.configuration.quality_config.min_confidence_threshold < 0 ||
      request.configuration.quality_config.min_confidence_threshold > 1) {
    errors.push({
      field: 'configuration.quality_config.min_confidence_threshold',
      message: 'Confidence threshold must be between 0 and 1',
      severity: 'error'
    });
  }
  
  // Add warnings for performance
  if (request.configuration.execution_config.timeout_ms > 300000) {
    warnings.push({
      field: 'configuration.execution_config.timeout_ms',
      message: 'Long timeout may impact user experience',
      severity: 'warning'
    });
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    score: errors.length === 0 ? (warnings.length === 0 ? 1.0 : 0.8) : 0.0
  };
}

/**
 * Validation result
 */
export interface ValidationResult {
  readonly valid: boolean;
  readonly errors: ValidationError[];
  readonly warnings: ValidationWarning[];
  readonly score: number;
}

/**
 * Validation error
 */
export interface ValidationError {
  readonly field: string;
  readonly message: string;
  readonly severity: 'error';
}

/**
 * Validation warning
 */
export interface ValidationWarning {
  readonly field: string;
  readonly message: string;
  readonly severity: 'warning';
}

/**
 * Type guards for enhanced interfaces
 */
export function isEnhancedPredictionRequest(obj: unknown): obj is EnhancedPredictionRequest {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'operation_id' in obj &&
    'operation_type' in obj &&
    (obj as any).operation_type === 'prediction' &&
    'input' in obj &&
    'configuration' in obj
  );
}

export function isEnhancedPredictionResponse(obj: unknown): obj is EnhancedPredictionResponse {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'response_id' in obj &&
    'request_id' in obj &&
    'status' in obj &&
    'agent_id' in obj
  );
}

export function isEnhancedError(obj: unknown): obj is EnhancedError {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'error_id' in obj &&
    'error_type' in obj &&
    'message' in obj &&
    'details' in obj
  );
}

// =============================================================================
// 📚 EXPORT ALL INTERFACES
// =============================================================================

export * from './precog-enhanced-interfaces.js';

// Default export for convenience
export default {
  createEnhancedPredictionRequest,
  createDefaultOperationContext,
  createDefaultOperationMetadata,
  createEnhancedError,
  validateEnhancedPredictionRequest,
  isEnhancedPredictionRequest,
  isEnhancedPredictionResponse,
  isEnhancedError
};
export interface execute_command {
    command: string;
    requires_approval: boolean;
}
// Browser tool interfaces (from cognitive_browser)
export interface navigateToURL {
  url: string;
}


export interface clickElement {
    selector: string;
}

export interface typeText {
    selector: string;
    text: string;
}

export interface getPageContent {}

export interface getScreenshot {
    path: string;
}

export interface read_file {
    path: string;
}

export interface write_to_file {
    path: string;
    content: string;
}

export interface replace_in_file {
    path: string;
    diff: string;
}

export interface list_files {
    path: string;
    recursive?: boolean;
}

export interface search_files {
    path: string;
    regex: string;
    file_pattern?: string;
}

export interface web_fetch {
    url: string;
    // Enhanced capabilities - when any of these are provided, routes to url_context
    options?: {
        maxContentLength?: number;
        includeImages?: boolean;
        extractStructure?: boolean;
        enableCitations?: boolean;
        timeout?: number;
        includePdf?: boolean;
        includeMetadata?: boolean;
    };
    synthesize?: boolean;
    query?: string;
    mode?: 'simple' | 'enhanced'; // explicit mode selection
}

export interface list_code_definition_names {
    path: string;
}

export interface search_libraries {
    query: string;
    clientIp?: string;
}

export interface fetch_library_documentation {
    libraryId: string;
    tokens?: number;
    topic?: string;
    clientIp?: string;
}

export interface add_to_knowledge_base {
    data: any;
}

export interface query_knowledge_base {
    query: string;
    max_results?: number;
    min_similarity?: number;
    tags?: string | string[];
    type?: string | string[];
    category?: string;
}

export interface internal_google_search {
    prompt?: string;
    modelName?: string;
}

// Dependency Management Tool Interfaces
export interface analyze_dependencies {
    projectPath: string;
    depth?: 'direct' | 'all';
    checkVulnerabilities?: boolean;
    checkUpdates?: boolean;
}

export interface install_package {
    projectPath: string;
    packages: string | string[];
    version?: string;
    dev?: boolean;
    exact?: boolean;
    save?: boolean;
    checkCompatibility?: boolean;
}

export interface resolve_version_conflicts {
    projectPath: string;
    package: string;
    requestedVersion?: string;
}

export interface check_update_safety {
    projectPath: string;
    package: string;
    targetVersion?: string;
}

// Context-Aware Precise Editing Tool Interfaces
export interface analyze_file_context {
    filePath: string;
}

export interface precise_edit {
    filePath: string;
    operations: Array<{
        type: 'insert' | 'replace' | 'delete' | 'append' | 'prepend';
        location: {
            line: number;
            column?: number;
            endLine?: number;
            endColumn?: number;
        };
        content: string;
        preserveIndentation?: boolean;
        preserveFormatting?: boolean;
    }>;
    dryRun?: boolean;
    backup?: boolean;
}

export interface find_insertion_point {
    filePath: string;
    insertType: 'import' | 'function' | 'class' | 'method' | 'property' | 'statement';
    contextHint?: string;
    after?: string;
    before?: string;
}

export interface smart_refactor {
    filePath: string;
    refactorType: 'extract-function' | 'extract-variable' | 'rename' | 'inline' | 'move';
    selection: { startLine: number; endLine: number };
    newName?: string;
    targetFile?: string;
}

export interface start_thinking {
    problem_statement: string;
    initial_focus_areas?: string[];
    max_iterations?: number;
    output_detail_level?: 'summary' | 'detailed' | 'actionable' | 'actionable_sequence' | 'trace';
    enable_precog?: boolean;
}

// Phase 1: Tool Registry + Output modes + Guardrails + Parallelization
export interface list_tools {
    category?: 'cognitive' | 'file' | 'web' | 'system' | 'all';
    include_metadata?: boolean;
}

export interface get_tool_info {
    tool_name: string;
    include_schema?: boolean;
}

export interface batch_execute {
    operations: Array<{
        tool_name: string;
        args: any;
        id?: string;
    }>;
    parallel?: boolean;
    max_concurrency?: number;
    timeout_ms?: number;
}

export interface set_output_mode {
    mode: 'minimal' | 'standard' | 'verbose' | 'debug';
    include_timing?: boolean;
    include_trace?: boolean;
}

export interface configure_guardrails {
    policy: 'strict' | 'moderate' | 'permissive' | 'custom';
    allowed_paths?: string[];
    denied_tools?: string[];
    max_file_size_mb?: number;
    require_approval?: string[];
}

export interface url_context {
    urls: string | string[];
    options?: {
        maxContentLength?: number;
        includeImages?: boolean;
        extractStructure?: boolean;
        enableCitations?: boolean;
        timeout?: number;
    };
    synthesize?: boolean;
    query?: string;
}

export interface content_synthesis {
    urls: string[];
    analysis_type: 'comparison' | 'synthesis' | 'trend_analysis' | 'fact_checking' | 'sentiment_analysis';
    focus_areas?: string[];
    output_format?: 'markdown' | 'json' | 'structured_report';
    include_citations?: boolean;
    max_content_per_url?: number;
    synthesis_depth?: 'surface' | 'detailed' | 'comprehensive';
}

export interface todo_create {
 content: string;
 priority?: 'high' | 'medium' | 'low';
 due_at?: string;
 tags?: string[];
 metadata?: Record<string, any>;
}

export interface todo_list {
 status?: 'pending' | 'in_progress' | 'completed';
 priority?: 'high' | 'medium' | 'low';
 tag?: string;
 limit?: number;
 sortBy?: 'created_at' | 'updated_at' | 'due_at' | 'priority' | 'content';
 sortOrder?: 'asc' | 'desc';
}

export interface todo_get {
 id: string;
}

export interface todo_update {
 id: string;
 content?: string;
 priority?: 'high' | 'medium' | 'low';
 due_at?: string;
 tags?: string[];
 metadata?: Record<string, any>;
}

export interface todo_set_status {
 id: string;
 status: 'pending' | 'in_progress' | 'completed';
}

export interface todo_delete {
 id: string;
}

export interface todo_set_in_progress {
 id: string;
 autoPauseExisting?: boolean;
}

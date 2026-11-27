export interface execute_command {
    command: string;
    requires_approval: boolean;
}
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
export interface getPageContent {
}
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
export interface browser_action {
    action: "launch" | "click" | "type" | "scroll_down" | "scroll_up" | "close";
    url?: string;
    coordinate?: string;
    text?: string;
}
export interface web_fetch {
    url: string;
}
// use_mcp_tool and access_mcp_resource removed: all orchestration is now internal only
export interface list_code_definition_names {
    file_path: string;
}
export interface add_to_knowledge_base {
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
export interface precog_search {
    query: string;
    topK?: number;
}
export interface start_thinking {
    problem_statement: string;
    initial_focus_areas?: Array<string>;
    max_iterations?: number;
    output_detail_level?: "summary" | "detailed" | "trace" | "actionable_sequence";
    enable_precog?: boolean;
}
//# sourceMappingURL=tool_interfaces.d.ts.map
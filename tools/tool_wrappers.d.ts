import { execute_command as ExecuteCommandArgs, read_file as ReadFileArgs, write_to_file as WriteToFileArgs, replace_in_file as ReplaceInFileArgs, list_files as ListFilesArgs, search_files as SearchFilesArgs, browser_action as BrowserActionArgs, web_fetch as WebFetchArgs, list_code_definition_names as ListCodeDefinitionNamesArgs, search_libraries as SearchLibrariesArgs, fetch_library_documentation as FetchLibraryDocumentationArgs, start_thinking as StartThinkingArgs } from './tool_interfaces.js';
import { MCPClient } from 'mcp-use';
declare function initializeMcpClient(): Promise<MCPClient>;
declare function addMcpServer(serverName: string, config: {
    command: string;
    args: string[];
    env?: Record<string, string>;
}): Promise<boolean>;
declare function removeMcpServer(serverName: string): Promise<boolean>;
declare function listMcpServers(): Promise<string[]>;
declare function execute_command(command: ExecuteCommandArgs['command'], requires_approval: ExecuteCommandArgs['requires_approval']): Promise<any>;
declare function read_file(filePath: ReadFileArgs['path']): Promise<any>;
declare function write_to_file(filePath: WriteToFileArgs['path'], content: WriteToFileArgs['content']): Promise<any>;
declare function replace_in_file(filePath: ReplaceInFileArgs['path'], diff: ReplaceInFileArgs['diff']): Promise<any>;
declare function list_files(dirPath: ListFilesArgs['path'], recursive?: ListFilesArgs['recursive']): Promise<any>;
declare function search_files(searchPath: SearchFilesArgs['path'], regex: SearchFilesArgs['regex'], file_pattern?: SearchFilesArgs['file_pattern']): Promise<any>;
declare function browser_action(action: BrowserActionArgs['action'], url?: BrowserActionArgs['url'], coordinate?: BrowserActionArgs['coordinate'], text?: BrowserActionArgs['text']): Promise<any>;
declare function web_fetch(url: WebFetchArgs['url']): Promise<any>;
// use_mcp_tool and access_mcp_resource removed: all orchestration is now internal only
declare function list_code_definition_names(filePath: ListCodeDefinitionNamesArgs['path']): Promise<any>;
declare function search_libraries(query: SearchLibrariesArgs['query'], clientIp?: SearchLibrariesArgs['clientIp']): Promise<any>;
declare function fetch_library_documentation(libraryId: FetchLibraryDocumentationArgs['libraryId'], tokens?: FetchLibraryDocumentationArgs['tokens'], topic?: FetchLibraryDocumentationArgs['topic'], clientIp?: FetchLibraryDocumentationArgs['clientIp']): Promise<any>;
export { execute_command, read_file, write_to_file, replace_in_file, list_files, search_files, browser_action, web_fetch, list_code_definition_names, search_libraries, fetch_library_documentation, start_thinking, // Add the new tool here
addMcpServer, removeMcpServer, listMcpServers, initializeMcpClient };
declare function start_thinking(args: StartThinkingArgs): Promise<any>;
//# sourceMappingURL=tool_wrappers.d.ts.map
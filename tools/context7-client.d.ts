import { SearchResponse } from "./context7-types.js";
/**
 * Searches for libraries matching the given query
 * @param query The search query
 * @param clientIp Optional client IP address to include in headers
 * @returns Search results or null if the request fails
 */
export declare function searchLibraries(query: string, clientIp?: string): Promise<SearchResponse>;
/**
 * Fetches documentation context for a specific library
 * @param libraryId The library ID to fetch documentation for
 * @param options Options for the request
 * @param clientIp Optional client IP address to include in headers
 * @returns The documentation text or null if the request fails
 */
export declare function fetchLibraryDocumentation(libraryId: string, options?: {
    tokens?: number;
    topic?: string;
}, clientIp?: string): Promise<string | null>;
//# sourceMappingURL=context7-client.d.ts.map
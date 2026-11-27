export interface SearchResult {
    id: string;
    title: string;
    description?: string;
    url?: string;
    relevance?: number;
}
export interface SearchResponse {
    results: SearchResult[];
    error?: string;
    totalResults?: number;
    query?: string;
}
//# sourceMappingURL=context7-types.d.ts.map
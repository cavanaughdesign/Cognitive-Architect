/**
 * Generates headers for Context7 API requests
 * @param clientIp Optional client IP address
 * @param apiKey Optional API key for authentication
 * @param additionalHeaders Additional headers to include
 * @returns Headers object for the request
 */
export function generateHeaders(
    clientIp?: string,
    apiKey?: string,
    additionalHeaders?: Record<string, string>
): Record<string, string> {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': 'Cognitive-Architect-MCP-Server/1.0.0',
        'Accept': 'application/json'
    };

    if (clientIp) {
        headers['X-Forwarded-For'] = clientIp;
        headers['X-Client-IP'] = clientIp;
    }

    // Add API key authentication if provided
    if (apiKey) {
        headers['X-Context7-API-Key'] = apiKey;
        headers['Context7-API-Key'] = apiKey;
        headers['X-API-Key'] = apiKey;
        headers['Authorization'] = `Bearer ${apiKey}`;
    }

    if (additionalHeaders) {
        Object.assign(headers, additionalHeaders);
    }

    return headers;
}

/**
 * Generates headers for Context7 API requests
 * @param clientIp Optional client IP address
 * @param additionalHeaders Additional headers to include
 * @returns Headers object for the request
 */
export function generateHeaders(clientIp, additionalHeaders) {
    const headers = {
        'Content-Type': 'application/json',
        'User-Agent': 'Cognitive-Architect-MCP-Server/1.0.0',
        'Accept': 'application/json'
    };
    if (clientIp) {
        headers['X-Forwarded-For'] = clientIp;
        headers['X-Client-IP'] = clientIp;
    }
    if (additionalHeaders) {
        Object.assign(headers, additionalHeaders);
    }
    return headers;
}
//# sourceMappingURL=context7-encryption.js.map
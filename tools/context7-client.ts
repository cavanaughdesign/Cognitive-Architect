import type { SearchResponse } from "./context7-types.js";
import { generateHeaders } from "./context7-encryption.js";

const context7Base = "https://context7.com/api/v1";
const requestTimeoutMs = 10_000;

async function requestContext7<T>(
  url: URL,
  headers: Record<string, string>,
  read: (response: Response) => Promise<T>
): Promise<T> {
  const signal = AbortSignal.timeout(requestTimeoutMs);
  let status: number;
  try {
    const response = await fetch(url, { headers, signal });
    if (response.ok) return await read(response);
    status = response.status;
  } catch {
    if (signal.aborted) throw new Error("Context7 request timed out.");
    throw new Error("Context7 request failed.");
  }
  if (status === 401) throw new Error("Check the configured Context7 API key.");
  if (status === 429) throw new Error("Context7 rate limit reached. Retry with backoff.");
  if (status === 404) throw new Error("The requested Context7 library or documentation was not found.");
  throw new Error(`Context7 returned HTTP ${status}.`);
}

export async function searchLibraries(
  query: string,
  clientIp?: string,
  apiKey?: string
): Promise<SearchResponse> {
  const url = new URL(`${context7Base}/search`);
  url.searchParams.set("query", query);
  const result = await requestContext7(url, generateHeaders(clientIp, apiKey), (response) => response.json());
  if (result?.error) throw new Error("Context7 could not complete the library search.");
  if (!Array.isArray(result?.results)) throw new Error("Context7 returned an invalid search response.");
  return result;
}

export async function fetchLibraryDocumentation(
  libraryId: string,
  options: { tokens?: number; topic?: string } = {},
  clientIp?: string,
  apiKey?: string
): Promise<string | null> {
  const url = new URL(`${context7Base}/${libraryId.replace(/^\//, "")}`);
  if (options.tokens) url.searchParams.set("tokens", options.tokens.toString());
  if (options.topic) url.searchParams.set("topic", options.topic);
  url.searchParams.set("type", "txt");

  const text = await requestContext7(
    url,
    generateHeaders(clientIp, apiKey, { "X-Context7-Source": "mcp-server" }),
    (response) => response.text()
  );
  if (!text.trim() || text === "No content available" || text === "No context data available") return null;
  return text;
}

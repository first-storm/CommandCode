/**
 * Resolves the base URL for the CommandCode API based on environment variables and CLI arguments.
 */
export function getApiBaseUrl(): string {
  const isSandbox = process.env.COMMANDCODE_SANDBOX === "true";
  const apiUrl = process.env.COMMANDCODE_API_URL;
  if (isSandbox && apiUrl) {
    return apiUrl;
  }
  const isLocal = process.argv.includes("--local");
  const isStaging = process.argv.includes("--staging");
  if (isLocal) {
    return "http://localhost:9090";
  }
  if (isStaging) {
    return "https://staging-api.commandcode.ai";
  }
  return "https://api.commandcode.ai";
}

/**
 * Serializes an object into a URL query parameter string.
 */
export function serializeQueryParams(
  params?: Record<string, string | number | boolean | undefined | null>,
): string {
  if (!params) {
    return "";
  }
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      searchParams.append(key, String(value));
    }
  }
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : "";
}

/**
 * Builds a complete endpoint URL with optional query parameters.
 */
export function buildEndpointUrl(
  baseUrl: string,
  endpoint: string,
  queryParams?: Record<string, string | number | boolean | undefined | null>,
): string {
  const cleanBase = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const queryString = serializeQueryParams(queryParams);
  return `${cleanBase}${cleanEndpoint}${queryString}`;
}

/**
 * Parses a fetch Response into JSON or text based on Content-Type.
 */
export async function parseResponse<T = any>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return (await response.json()) as T;
  }
  return (await response.text()) as unknown as T;
}

// Backward compatibility exports
export function vS(): void {}

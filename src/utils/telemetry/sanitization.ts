export function normalizeError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }
  return new Error(String(error));
}

export function scrubSensitivePaths(input: string): string {
  return input
    .replace(
      /[A-Z]:[/\\](?:Users|Documents and Settings)[/\\][^\s:'"`,)}\]]+/gi,
      "[path]",
    )
    .replace(/\/(?:Users|home|root)\/[^\s:'"`,)}\]]+/g, "[path]")
    .replace(/~\/[^\s:'"`,)}\]]+/g, "[path]");
}

export function maskApiKey(input: string): string {
  return input
    .replace(/\b[0-9a-f]{32,}\b/gi, "[token]")
    .replace(
      /\b(?:sk|key|token|pat|ghp|gho|ghs|ghu|ghr)-[A-Za-z0-9_-]{10,}\b/g,
      "[apikey]",
    );
}

export function scrubPII(input: string): string {
  return maskApiKey(scrubSensitivePaths(input));
}

export function sanitizeEndpoint(endpoint: string): string {
  return endpoint.split("?")[0];
}

export function sanitizeTelemetryData<T>(data: T): T {
  if (typeof data === "string") {
    return scrubPII(data) as unknown as T;
  }
  if (Array.isArray(data)) {
    return data.map((item) => sanitizeTelemetryData(item)) as unknown as T;
  }
  if (data !== null && typeof data === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      result[key] = sanitizeTelemetryData(value);
    }
    return result as T;
  }
  return data;
}

export function sanitizeErrorForTelemetry({
  error,
  label = "error",
}: {
  error: Error & { code?: unknown };
  label?: string;
}): Error {
  const scrubbed = scrubPII(error.message);
  const message = scrubbed.length > 0 ? `${label}: ${scrubbed}` : label;
  const sanitized = new Error(message);
  sanitized.name = error.name || "Error";
  if (error.code !== undefined) {
    (sanitized as unknown as Record<string, unknown>).code = error.code;
  }
  return sanitized;
}

// Backward compatibility exports
export function ps(): void {}

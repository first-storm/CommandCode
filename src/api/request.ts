import { HEADERS } from "../../shared/src/constants.ts";
import { APIConnectionError, APIError } from "./errors.ts";
import { getAuthKey } from "../utils/auth/auth-file.ts";
import { getPackageJson, PackageJson } from "../utils/package.ts";
import { getTelemetryEnv } from "../utils/telemetry/config.ts";
import { trackAPICallStart } from "../utils/telemetry/events.ts";
import { getTraceId } from "../utils/telemetry/session.ts";

export interface RequestConfig {
  baseUrl: string;
  timeout?: number;
  maxRetries?: number;
}

export interface RequestOptions {
  endpoint: string;
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH" | string;
  headers?: Record<string, string>;
  body?: any;
  signal?: AbortSignal;
  stream?: boolean;
  onHeaders?: (headers: Headers) => void;
  retries?: number;
  timeout?: number;
}

export const packageJson: PackageJson = getPackageJson();
export const cliVersion: string =
  typeof packageJson.version === "string" && packageJson.version.trim()
    ? packageJson.version
    : "unknown";

export class Request {
  config: RequestConfig;

  constructor(config: RequestConfig) {
    this.config = config;
  }

  buildUrl({ endpoint }: { endpoint: string }): string {
    return `${this.config.baseUrl}${endpoint}`;
  }

  async buildHeaders({
    headers,
    span,
  }: {
    headers?: Record<string, string>;
    span?: any;
  }): Promise<Record<string, string>> {
    const authKey = await getAuthKey();
    const traceId = getTraceId();
    const spanContext = span?.spanContext();
    const traceparent =
      traceId && spanContext?.spanId
        ? `00-${traceId}-${spanContext.spanId}-01`
        : undefined;
    const telemetryEnv = getTelemetryEnv();
    const environment = telemetryEnv === "prod" ? "production" : telemetryEnv;
    const isCmdZdr = process.env.CMD_ZDR === "1";

    return {
      "Content-Type": "application/json",
      [HEADERS.CLI_ENVIRONMENT]: environment,
      ...(authKey ? { Authorization: `Bearer ${authKey}` } : {}),
      ...(traceparent ? { traceparent } : {}),
      ...headers,
      [HEADERS.CLI_VERSION]: cliVersion,
      ...(isCmdZdr ? { [HEADERS.CMD_ZDR]: "1" } : {}),
    };
  }

  async makeRequest({
    url,
    options,
    headers,
  }: {
    url: string;
    options: RequestOptions;
    headers: Record<string, string>;
  }): Promise<Response> {
    const maxRetries = options.retries ?? this.config.maxRetries ?? 0;
    const timeout = options.timeout ?? this.config.timeout;
    let attempt = 0;

    while (true) {
      const abortController = new AbortController();
      const timeoutId = timeout
        ? setTimeout(() => abortController.abort(), timeout)
        : null;

      try {
        const response = await fetch(url, {
          headers,
          method: options.method,
          body: options.body ? JSON.stringify(options.body) : undefined,
          signal: options.signal ?? abortController.signal,
        });

        if (timeoutId) {
          clearTimeout(timeoutId);
        }

        // Retry on 5xx or 429 if retries configured
        if (
          attempt < maxRetries &&
          (response.status === 429 || response.status >= 500)
        ) {
          attempt++;
          const backoffDelay = Math.min(1000 * Math.pow(2, attempt), 10000);
          await new Promise((resolve) => setTimeout(resolve, backoffDelay));
          continue;
        }

        return response;
      } catch (error) {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }

        if (attempt < maxRetries && !options.signal?.aborted) {
          attempt++;
          const backoffDelay = Math.min(1000 * Math.pow(2, attempt), 10000);
          await new Promise((resolve) => setTimeout(resolve, backoffDelay));
          continue;
        }

        throw error;
      }
    }
  }

  async handleErrorResponse({
    response,
  }: {
    response: Response;
  }): Promise<{ error: APIError; errorBody: any }> {
    let errorBody: any;
    try {
      errorBody = await response.json();
    } catch {
      errorBody = await response.text();
    }

    const headers: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      headers[key] = value;
    });

    return {
      error: APIError.generate(
        response.status,
        errorBody,
        response.statusText,
        headers,
      ),
      errorBody,
    };
  }

  async send<T = any>(options: RequestOptions): Promise<T> {
    const { endpoint } = options;
    const url = this.buildUrl({ endpoint });
    const tracker = trackAPICallStart({
      method: options.method || "GET",
      endpoint,
      cliVersion,
    });
    const headers = await this.buildHeaders({
      headers: options.headers,
      span: tracker.span,
    });

    let response: Response;
    try {
      response = await this.makeRequest({
        url,
        options,
        headers,
      });
    } catch (error) {
      const connError = new APIConnectionError({
        cause: error instanceof Error ? error : undefined,
      });
      tracker.end({
        statusCode: 0,
        error: connError,
      });
      throw connError;
    }

    if (!response.ok) {
      const { error } = await this.handleErrorResponse({ response });
      tracker.end({
        statusCode: response.status,
        error,
      });
      throw error;
    }

    tracker.end({
      statusCode: response.status,
    });

    if (options.onHeaders) {
      try {
        options.onHeaders(response.headers);
      } catch {}
    }

    if (options.stream) {
      return response.body as unknown as T;
    }

    return response.json() as Promise<T>;
  }

  async post<T = any>(options: Omit<RequestOptions, "method">): Promise<T> {
    return this.send<T>({
      ...options,
      method: "POST",
    });
  }

  async get<T = any>(options: Omit<RequestOptions, "method">): Promise<T> {
    return this.send<T>({
      ...options,
      method: "GET",
    });
  }

  async put<T = any>(options: Omit<RequestOptions, "method">): Promise<T> {
    return this.send<T>({
      ...options,
      method: "PUT",
    });
  }

  async delete<T = any>(options: Omit<RequestOptions, "method">): Promise<T> {
    return this.send<T>({
      ...options,
      method: "DELETE",
    });
  }
}

// Backward compatibility exports
export { Request as Gw, cliVersion as Ww, packageJson as Hw };
export function dS(): void {}

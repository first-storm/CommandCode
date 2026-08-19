/**
 * Default timeout for MCP fetch operations (80 seconds).
 */
export const DEFAULT_FETCH_TIMEOUT_MS = 80000;

export interface FetchWithTimeoutOptions extends RequestInit {
  timeoutMs?: number;
}

/**
 * Executes a fetch request with an automatic abort timeout.
 *
 * @param input - The resource URL or Request object.
 * @param init - Optional RequestInit configuration and timeout settings.
 * @param timeoutMs - Optional timeout in milliseconds (defaults to 80000ms).
 * @returns A Promise resolving to the Response.
 */
export async function fetchWithTimeout(
  input: string | URL | Request,
  init?: RequestInit,
  timeoutMs: number = DEFAULT_FETCH_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  if (init?.signal) {
    if (init.signal.aborted) {
      clearTimeout(timeoutId);
      controller.abort(init.signal.reason);
    } else {
      init.signal.addEventListener(
        "abort",
        () => {
          controller.abort(init.signal?.reason);
        },
        { once: true },
      );
    }
  }

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

// Backward-compatible exports
export const US = DEFAULT_FETCH_TIMEOUT_MS;
export function BS(): void {}

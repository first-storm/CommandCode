import * as crypto from "crypto";

export const ErrorCategory = {
  NETWORK: "network",
  AUTH: "auth",
  RATE_LIMIT: "rate_limit",
  TIMEOUT: "timeout",
  VALIDATION: "validation",
  NOT_FOUND: "not_found",
  PERMISSION: "permission",
  INTERNAL: "internal",
  CANCELLED: "cancelled",
  UNKNOWN: "unknown",
} as const;

export type ErrorCategory = (typeof ErrorCategory)[keyof typeof ErrorCategory];

export class NetworkError extends Error {
  override readonly name = "NetworkError";
  constructor(message: string, public override cause?: unknown) {
    super(message);
  }
}

export class AuthError extends Error {
  override readonly name = "AuthError";
  constructor(message: string, public override cause?: unknown) {
    super(message);
  }
}

export class RateLimitError extends Error {
  override readonly name = "RateLimitError";
  constructor(message: string, public override cause?: unknown) {
    super(message);
  }
}

export class ModelError extends Error {
  override readonly name = "ModelError";
  constructor(message: string, public override cause?: unknown) {
    super(message);
  }
}

export const NETWORK_ERROR_CODES = new Set([
  "ENOTFOUND",
  "ECONNRESET",
  "ECONNREFUSED",
  "EAI_AGAIN",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EPIPE",
]);

export function getStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") {
    return undefined;
  }
  const err = error as Record<string, unknown>;
  if (typeof err.status === "number") {
    return err.status;
  }
  if (typeof err.statusCode === "number") {
    return err.statusCode;
  }
  const message = typeof err.message === "string" ? err.message : "";
  const match = message.match(/\b(\d{3})\b/);
  if (match) {
    const code = Number(match[1]);
    if (code >= 400 && code < 600) {
      return code;
    }
  }
  return undefined;
}

export function categorizeError(error: unknown): ErrorCategory {
  if (!error || typeof error !== "object") {
    return ErrorCategory.UNKNOWN;
  }
  if (error instanceof NetworkError) {
    return ErrorCategory.NETWORK;
  }
  if (error instanceof AuthError) {
    return ErrorCategory.AUTH;
  }
  if (error instanceof RateLimitError) {
    return ErrorCategory.RATE_LIMIT;
  }
  if (error instanceof ModelError) {
    return ErrorCategory.INTERNAL;
  }
  const err = error as Record<string, unknown>;
  const code = typeof err.code === "string" ? err.code.toUpperCase() : undefined;
  const name = typeof err.name === "string" ? err.name.toLowerCase() : "";
  const message = typeof err.message === "string" ? err.message.toLowerCase() : "";
  const status = getStatus(err);

  if (code && NETWORK_ERROR_CODES.has(code)) {
    return ErrorCategory.NETWORK;
  }
  if (code === "ETIMEDOUT" || message.includes("timeout") || message.includes("timed out")) {
    return ErrorCategory.TIMEOUT;
  }
  if (code === "ENOENT" || status === 404) {
    return ErrorCategory.NOT_FOUND;
  }
  if (code === "EACCES" || code === "EPERM") {
    return ErrorCategory.PERMISSION;
  }
  if (code === "ABORT_ERR" || name === "aborterror" || message.includes("abort")) {
    return ErrorCategory.CANCELLED;
  }
  if (
    status === 401 ||
    status === 403 ||
    message.includes("unauthorized") ||
    message.includes("forbidden")
  ) {
    return ErrorCategory.AUTH;
  }
  if (
    status === 429 ||
    message.includes("rate limit") ||
    message.includes("too many requests")
  ) {
    return ErrorCategory.RATE_LIMIT;
  }
  if (status !== undefined && status >= 500 && status < 600) {
    return ErrorCategory.INTERNAL;
  }
  if (
    (status !== undefined && status >= 400 && status < 500) ||
    name.includes("zod") ||
    name.includes("validation") ||
    message.includes("invalid")
  ) {
    return ErrorCategory.VALIDATION;
  }
  if (
    name === "fetcherror" ||
    message.includes("fetch failed") ||
    message.includes("network")
  ) {
    return ErrorCategory.NETWORK;
  }
  return ErrorCategory.UNKNOWN;
}

export function normalizeStackFrame(frame: string): string {
  return frame
    .replace(/0x[0-9a-fA-F]+/g, "0xN")
    .replace(/:\d+:\d+/g, ":N:N")
    .replace(/file:\/\/\/[^\s)]+/g, "file:///N")
    .replace(/(\/[^\s:)]+\/)+/g, "/N/")
    .replace(/\b\d{4,}\b/g, "N");
}

export function errorFingerprint(error: unknown): string {
  const err = (error || {}) as Record<string, unknown>;
  const name = typeof err.name === "string" ? err.name : "Error";
  const stack = typeof err.stack === "string" ? err.stack : "";
  const message = typeof err.message === "string" ? err.message : "";
  const firstFrame = stack
    .split("\n")
    .slice(1)
    .map((line) => line.trim())
    .find((line) => line.startsWith("at ") && !line.includes("node:internal"));
  const fingerprintBase = firstFrame
    ? `${name}|${normalizeStackFrame(firstFrame)}`
    : `${name}|${message.slice(0, 120)}`;
  return crypto.createHash("sha1").update(fingerprintBase).digest("hex").substring(0, 16);
}

// Backward compatibility exports
export { ErrorCategory as Uo, NETWORK_ERROR_CODES as jo };
export function Bo(): void {}

import { context, trace, SpanStatusCode, type Span, type Context } from "@opentelemetry/api";
import { Rt, _t } from "./constants.ts";
import { categorizeError, errorFingerprint } from "./error-categorization.ts";
import { getSessionContext } from "./session.ts";

export function setSpanStatus(span: Span, status: "success" | "error" | string): void {
  if (status === "error") {
    span.setStatus({
      code: SpanStatusCode.ERROR,
    });
  } else {
    span.setStatus({
      code: SpanStatusCode.OK,
    });
  }
}

export function applyErrorAttributes(span: Span, error: unknown): void {
  span.setAttribute("error.type", categorizeError(error));
  span.setAttribute(Rt.ERROR_FINGERPRINT, errorFingerprint(error));
}

export function setSpanAttributes(span: Span, attributes: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== undefined && value !== null) {
      if (
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
      ) {
        span.setAttribute(key, value);
      } else if (Array.isArray(value)) {
        span.setAttribute(key, value as string[] | number[] | boolean[]);
      } else {
        span.setAttribute(key, JSON.stringify(value));
      }
    }
  }
}

export function createSpan({
  name,
  attributes,
  parentContext,
}: {
  name: string;
  attributes?: Record<string, unknown>;
  parentContext?: Context;
}): Span {
  const tracer = trace.getTracer(_t);
  const activeCtx = parentContext ?? context.active();
  const ctx = trace.getSpan(activeCtx) !== undefined ? activeCtx : getSessionContext();
  return tracer.startSpan(
    name,
    {
      attributes: attributes as Record<string, string | number | boolean>,
    },
    ctx,
  );
}

export function endSpan({
  span,
  status = "success",
}: {
  span: Span;
  status?: "success" | "error" | string;
}): void {
  setSpanStatus(span, status);
  span.end();
}

export function recordSpanError(
  span: Span,
  error: Error | unknown,
  additionalAttributes?: Record<string, unknown>,
): void {
  const err = error instanceof Error ? error : new Error(String(error));
  span.recordException(err);
  span.setStatus({
    code: SpanStatusCode.ERROR,
    message: err.message,
  });
  applyErrorAttributes(span, err);
  if (additionalAttributes) {
    setSpanAttributes(span, additionalAttributes);
  }
}

export function recordError({
  span,
  error,
  additionalAttributes,
}: {
  span: Span;
  error: Error | unknown;
  additionalAttributes?: Record<string, unknown>;
}): void {
  recordSpanError(span, error, additionalAttributes);
}

export async function withSpan<T>(
  name: string,
  fn: (span: Span) => Promise<T> | T,
  options?: {
    attributes?: Record<string, unknown>;
    parentContext?: Context;
  },
): Promise<T> {
  const span = createSpan({
    name,
    attributes: options?.attributes,
    parentContext: options?.parentContext,
  });
  const spanContext = trace.setSpan(options?.parentContext ?? context.active(), span);
  return context.with(spanContext, async () => {
    try {
      const result = await fn(span);
      setSpanStatus(span, "success");
      return result;
    } catch (error) {
      recordSpanError(span, error);
      throw error;
    } finally {
      span.end();
    }
  });
}

// Backward compatibility exports
export function Wo(): void {}

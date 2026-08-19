import type { Span } from "@opentelemetry/api";
import { trackLifecycleEvent } from "../../api/track-lifecycle-event.ts";
import { Mt, Rt } from "./constants.ts";
import { sanitizeEndpoint } from "./sanitization.ts";
import { getTraceId, updateSessionContext } from "./session.ts";
import { createSpan, endSpan, recordError } from "./spans.ts";

export interface TrackingHandle {
  span: Span;
  end: (
    result:
      | { status: "success" | "error" | string; error?: Error }
      | { statusCode: number; error?: Error },
  ) => void;
}

export function createTrackingHandle({ span }: { span: Span }): TrackingHandle {
  return {
    span,
    end: (result) => {
      if ("status" in result) {
        if (result.error) {
          recordError({
            span,
            error: result.error,
          });
        }
        endSpan({
          span,
          status: result.status,
        });
      } else {
        const { statusCode, error } = result;
        span.setAttribute("http.status_code", statusCode);
        if (error) {
          recordError({
            span,
            error,
          });
          endSpan({
            span,
            status: "error",
          });
        } else {
          endSpan({
            span,
            status: statusCode >= 400 ? "error" : "success",
          });
        }
      }
    },
  };
}

export function trackToolStart({ toolName }: { toolName: string }): TrackingHandle {
  return createTrackingHandle({
    span: createSpan({
      name: `execute_tool ${toolName}`,
      attributes: {
        [Mt.TOOL_NAME]: toolName,
      },
    }),
  });
}

export function trackToolUsage({
  toolName,
  durationMs,
  success = true,
  error,
  attributes,
}: {
  toolName: string;
  durationMs?: number;
  success?: boolean;
  error?: Error;
  attributes?: Record<string, unknown>;
}): TrackingHandle | void {
  if (durationMs !== undefined || error !== undefined) {
    const span = createSpan({
      name: `execute_tool ${toolName}`,
      attributes: {
        [Mt.TOOL_NAME]: toolName,
        ...(durationMs !== undefined ? { "tool.duration_ms": durationMs } : {}),
        "tool.success": success,
        ...attributes,
      },
    });
    if (error) {
      recordError({ span, error });
      endSpan({ span, status: "error" });
    } else {
      endSpan({ span, status: success ? "success" : "error" });
    }
    return;
  }
  return trackToolStart({ toolName });
}

export function trackCommandExecution({
  commandName,
  args,
  attributes,
}: {
  commandName: string;
  args?: string[] | string;
  attributes?: Record<string, unknown>;
}): TrackingHandle {
  const argsStr = Array.isArray(args) ? args.join(" ") : args;
  return createTrackingHandle({
    span: createSpan({
      name: `cmd:${commandName}`,
      attributes: {
        [Rt.COMMAND_NAME]: commandName,
        ...(argsStr ? { [Rt.COMMAND_ARGS]: argsStr } : {}),
        ...attributes,
      },
    }),
  });
}

export function trackEvent(name: string, attributes?: Record<string, unknown>): void {
  const span = createSpan({
    name: `event:${name}`,
    attributes,
  });
  endSpan({ span, status: "success" });
}

export { trackLifecycleEvent };

export function trackAPICallStart({
  method,
  endpoint,
  cliVersion,
}: {
  method: string;
  endpoint: string;
  cliVersion?: string;
}): TrackingHandle {
  const sanitizedUrl = sanitizeEndpoint(endpoint);
  return createTrackingHandle({
    span: createSpan({
      name: `api:${method}:${sanitizedUrl}`,
      attributes: {
        "http.method": method,
        "http.url": sanitizedUrl,
        ...(cliVersion
          ? {
              "cli.version": cliVersion,
            }
          : {}),
      },
    }),
  });
}

export function getSupportId(): string {
  const traceId = getTraceId();
  if (traceId) {
    return `req_${traceId}`;
  }
  return "unknown";
}

export function systemInfo({
  userName,
  userId,
  orgLogin,
  orgId,
  platform,
  arch,
}: {
  userName?: string;
  userId?: string;
  orgLogin?: string;
  orgId?: string;
  platform: string;
  arch: string;
}): void {
  const info: Record<string, string> = {
    "os.type": platform,
    "os.arch": arch,
  };
  if (userName) {
    info["user.name"] = userName;
  }
  if (userId) {
    info["user.id"] = userId;
  }
  if (orgLogin) {
    info[Rt.ORG_LOGIN] = orgLogin;
  }
  if (orgId) {
    info[Rt.ORG_ID] = orgId;
  }
  updateSessionContext(info);
}

// Backward compatibility exports
export function ws(): void {}

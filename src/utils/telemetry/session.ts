import * as crypto from "crypto";
import * as os from "os";
import { context, trace, SpanStatusCode, type Context, type SpanContext } from "@opentelemetry/api";
import { v4 as uuidv4 } from "uuid";
import { getCurrentBranch, getCurrentWorkingDirectory } from "../environment.ts";
import { getPackageJson } from "../package.ts";
import { COMMAND_CODE_ATTRIBUTES, SERVICE_NAME, Rt, _t } from "./constants.ts";

let currentSessionId: string | null = null;
let sessionStartTime: number | null = null;
let sessionSpanContext: SpanContext | null = null;
let activeIterationSpanContext: SpanContext | null = null;
let sessionContextAttributes: Record<string, any> = {};

// Backward-compatible alias state variables
export let Ro: string | null = null;
export let $o: number | null = null;
export let Lo: SpanContext | null = null;
export let Do: SpanContext | null = null;
export let Oo: Record<string, any> = {};

export function generateSessionId(): string {
  return `sess_${uuidv4().replace(/-/g, "").substring(0, 16)}`;
}

export function hashPath(path: string): string {
  return crypto.createHash("sha256").update(path).digest("hex").substring(0, 12);
}

export function getDeviceId(): string {
  try {
    const raw = `${os.hostname()}-${os.platform()}-${os.arch()}`;
    return crypto.createHash("sha256").update(raw).digest("hex").substring(0, 16);
  } catch {
    return "unknown";
  }
}

export function getCliVersion(): string {
  try {
    const pkg = getPackageJson();
    if (typeof pkg.version === "string" && pkg.version.trim() !== "") {
      return pkg.version;
    }
  } catch {}
  return "unknown";
}

export interface BuildSessionAttributesOptions {
  sessionId: string;
  projectPath: string;
  gitBranch?: string | null;
  cliVersion: string;
}

export function buildSessionAttributes({
  sessionId,
  projectPath,
  gitBranch,
  cliVersion,
}: BuildSessionAttributesOptions): Record<string, any> {
  const projectHashKey = COMMAND_CODE_ATTRIBUTES?.SESSION_PROJECT_HASH ?? Rt?.SESSION_PROJECT_HASH ?? "cmd.session.project_hash";
  const branchHashKey = COMMAND_CODE_ATTRIBUTES?.SESSION_BRANCH_HASH ?? Rt?.SESSION_BRANCH_HASH ?? "cmd.session.branch_hash";

  return {
    "session.id": sessionId,
    "session.start_time": new Date().toISOString(),
    [projectHashKey]: hashPath(projectPath),
    [branchHashKey]: gitBranch ? hashPath(gitBranch) : "unknown",
    "session.cli_version": cliVersion,
    "session.platform": `${os.platform()}-${os.arch()}`,
    "session.node_version": process.version,
  };
}

export function startSession(): string {
  sessionContextAttributes = {};
  activeIterationSpanContext = null;
  sessionSpanContext = null;
  currentSessionId = generateSessionId();
  sessionStartTime = Date.now();

  try {
    const tracer = trace.getTracer(SERVICE_NAME || _t);
    const cliVersion = getCliVersion();
    const projectPath = getCurrentWorkingDirectory();
    const gitBranch = getCurrentBranch();
    const attributes = buildSessionAttributes({
      sessionId: currentSessionId,
      projectPath,
      gitBranch,
      cliVersion,
    });
    const span = tracer.startSpan("session:cli", {
      attributes,
    });
    sessionSpanContext = span.spanContext();
    span.end();
  } catch {}

  Ro = currentSessionId;
  $o = sessionStartTime;
  Lo = sessionSpanContext;
  Do = activeIterationSpanContext;
  Oo = sessionContextAttributes;

  return currentSessionId;
}

export function getSessionId(): string | null {
  return currentSessionId;
}

export function setActiveIterationSpanContext(spanContext: SpanContext | null): void {
  activeIterationSpanContext = spanContext;
  Do = spanContext;
}

export function getActiveIterationSpanContext(): SpanContext | null {
  return activeIterationSpanContext;
}

export function getTraceId(): string | null {
  if (activeIterationSpanContext) {
    return activeIterationSpanContext.traceId;
  }
  return null;
}

export function getSessionContext(): Context {
  if (activeIterationSpanContext) {
    return trace.setSpanContext(context.active(), activeIterationSpanContext);
  }
  return context.active();
}

export interface EndSessionOptions {
  status?: "success" | "error" | string;
}

export function endSession({ status = "success" }: EndSessionOptions = {}): void {
  if (sessionStartTime) {
    try {
      const tracer = trace.getTracer(SERVICE_NAME || _t);
      const links = sessionSpanContext
        ? [
            {
              context: sessionSpanContext,
              attributes: {
                "cmd.session.link_kind": "session_cli",
              },
            },
          ]
        : undefined;

      const span = tracer.startSpan(
        "session:end",
        {
          attributes: {
            "session.id": currentSessionId || "unknown",
            "session.end_time": new Date().toISOString(),
            "session.status": status,
            ...sessionContextAttributes,
          },
          links,
          root: true,
        },
        trace.deleteSpan(context.active()),
      );

      span.setStatus({
        code: status === "error" ? SpanStatusCode.ERROR : SpanStatusCode.OK,
      });
      span.end();
    } catch {}
  }

  activeIterationSpanContext = null;
  sessionSpanContext = null;
  currentSessionId = null;
  sessionStartTime = null;
  sessionContextAttributes = {};

  Ro = null;
  $o = null;
  Lo = null;
  Do = null;
  Oo = {};
}

export function updateSessionContext(attributes: Record<string, any>): void {
  if (sessionStartTime) {
    sessionContextAttributes = {
      ...sessionContextAttributes,
      ...attributes,
    };
    Oo = sessionContextAttributes;
  }
}

// Compatibility no-op initializer
export function qo(): void {}

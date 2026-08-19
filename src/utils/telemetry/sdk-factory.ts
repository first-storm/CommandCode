import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { Resource } from "@opentelemetry/resources";
import { NodeSDK } from "@opentelemetry/sdk-node";
import { BatchSpanProcessor, SimpleSpanProcessor } from "@opentelemetry/sdk-trace-node";
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from "@opentelemetry/semantic-conventions";

import { Et as TRACING_DATASET } from "../../../shared/src/constants/tracing.ts";
import { getPackageJson } from "../package.ts";
import { getAxiomToken } from "./config.ts";
import {
  At as maxQueueSize,
  It as scheduledDelayMillis,
  Nt as exportTimeoutMillis,
  Pt as maxExportBatchSize,
  _t as TRACING_SERVICE_NAME,
  vt as AXIOM_TRACES_URL,
} from "./constants.ts";

const MAX_RETRIES = 2;
const MAX_RETRY_DELAY_MS = 1500;

export function parseRetryAfter(retryAfter: string | null | undefined): number | null {
  if (!retryAfter) {
    return null;
  }
  const seconds = Number(retryAfter);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(1000 * seconds, MAX_RETRY_DELAY_MS);
  }
  const timestamp = Date.parse(retryAfter);
  if (Number.isFinite(timestamp)) {
    const diff = timestamp - Date.now();
    if (diff > 0) {
      return Math.min(diff, MAX_RETRY_DELAY_MS);
    }
  }
  return null;
}

export function installOtlpRetryFetch(): void {
  const originalFetch = globalThis.fetch;
  if (!originalFetch || (originalFetch as any).__commandcodeOtlpWrapped) {
    return;
  }
  const wrappedFetch: typeof fetch = async (input, init) => {
    const url = typeof input === "string" ? input : ((input as Request)?.url ?? "");
    if (typeof url !== "string" || !url.includes(AXIOM_TRACES_URL)) {
      return originalFetch(input, init);
    }
    let response: Response | undefined;
    let attempt = 0;
    while (attempt <= MAX_RETRIES) {
      const res = await originalFetch(input, init);
      response = res;
      if (res.status !== 429 && res.status !== 430) {
        return res;
      }
      if (attempt === MAX_RETRIES) {
        break;
      }
      const retryAfter = parseRetryAfter(res.headers.get("retry-after"));
      const backoff = Math.min(200 * 2 ** attempt, MAX_RETRY_DELAY_MS);
      const delay = retryAfter ?? backoff;
      await new Promise((resolve) => setTimeout(resolve, delay));
      attempt++;
    }
    return response!;
  };
  (wrappedFetch as any).__commandcodeOtlpWrapped = true;
  globalThis.fetch = wrappedFetch;
}

export function createAxiomExporter(): OTLPTraceExporter {
  installOtlpRetryFetch();
  return new OTLPTraceExporter({
    url: AXIOM_TRACES_URL,
    headers: {
      Authorization: `Bearer ${getAxiomToken()}`,
      "X-Axiom-Dataset": TRACING_DATASET,
    },
  });
}

export function createServiceResource() {
  const pkg = getPackageJson();
  const execName = process.execPath.split("/").pop() || "unknown";
  return new Resource({
    [ATTR_SERVICE_NAME]: TRACING_SERVICE_NAME,
    [ATTR_SERVICE_VERSION]: pkg.version,
    "process.executable.name": execName,
    "process.runtime.name": "node",
    "process.runtime.version": process.version,
    "process.pid": process.pid,
  });
}

export function createOpenTelemetrySdk(): NodeSDK {
  const exporter = createAxiomExporter();
  const resource = createServiceResource();
  const spanProcessor =
    process.env.COMMAND_CODE_TELEMETRY_SYNC === "1"
      ? new SimpleSpanProcessor(exporter)
      : new BatchSpanProcessor(exporter, {
          maxQueueSize,
          maxExportBatchSize,
          scheduledDelayMillis,
          exportTimeoutMillis,
        });
  return new NodeSDK({
    resource,
    spanProcessors: [spanProcessor],
    autoDetectResources: false,
  });
}

export const createTelemetrySDK = createOpenTelemetrySdk;

// Backward compatibility exports
const resourceFromAttributes = (attrs: Record<string, any>) => new Resource(attrs);
export {
  SimpleSpanProcessor as Co,
  ATTR_SERVICE_VERSION as Eo,
  resourceFromAttributes as So,
  MAX_RETRY_DELAY_MS as To,
  ATTR_SERVICE_NAME as bo,
  MAX_RETRIES as ko,
  BatchSpanProcessor as vo,
  OTLPTraceExporter as wo,
  NodeSDK as yo,
};
export function xo(): void {}

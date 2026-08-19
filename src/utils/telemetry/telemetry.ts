import { trace, metrics, type Tracer, type Meter } from "@opentelemetry/api";
import type { NodeSDK } from "@opentelemetry/sdk-node";
import { initAxiomAITelemetry } from "./axiom-ai.ts";
import { hasAxiomToken, isTelemetryEnabled } from "./config.ts";
import { BUFFER_TIMEOUT_MS, SERVICE_NAME, xt } from "./constants.ts";
import { createTelemetrySDK } from "./sdk-factory.ts";
import { endSession } from "./session.ts";

let telemetrySdk: NodeSDK | null = null;
let isInitialized: boolean = false;
const startupTasks: Promise<any>[] = [];

// Backward-compatible alias state variables
export let hs: NodeSDK | null = null;
export let fs: boolean = false;
export const ys: Promise<any>[] = startupTasks;

export function initTelemetry(): boolean {
  if (isInitialized) {
    return true;
  }
  if (!isTelemetryEnabled()) {
    return false;
  }
  if (!hasAxiomToken()) {
    return false;
  }
  try {
    telemetrySdk = createTelemetrySDK() as unknown as NodeSDK;
    telemetrySdk.start();
    isInitialized = true;
    initAxiomAITelemetry();

    hs = telemetrySdk;
    fs = isInitialized;
    return true;
  } catch {
    telemetrySdk = null;
    isInitialized = false;
    hs = null;
    fs = false;
    return false;
  }
}

export async function shutdownTelemetry(): Promise<void> {
  if (telemetrySdk && isInitialized) {
    try {
      endSession();
      await Promise.allSettled(startupTasks);
      await Promise.race([
        telemetrySdk.shutdown(),
        new Promise((resolve) => setTimeout(resolve, BUFFER_TIMEOUT_MS || xt || 2000)),
      ]);
    } catch {
    } finally {
      telemetrySdk = null;
      isInitialized = false;
      hs = null;
      fs = false;
    }
  }
}

export function shutdownTelemetrySync(): void {
  if (isInitialized) {
    try {
      endSession();
    } catch {}
  }
}

export function isTelemetryInitialized(): boolean {
  return isInitialized;
}

export function registerStartupTask(task: Promise<any>): void {
  startupTasks.push(task);
}

export function getTracer(name: string = SERVICE_NAME): Tracer {
  return trace.getTracer(name);
}

export function getMeter(name: string = SERVICE_NAME): Meter {
  return metrics.getMeter(name);
}

export function recordMetric(
  name: string,
  value: number,
  attributes?: Record<string, any>,
): void {
  try {
    const meter = getMeter();
    const counter = meter.createCounter(name);
    counter.add(value, attributes);
  } catch {}
}

// Compatibility no-op initializer
export function Es(): void {}

import { trace } from "@opentelemetry/api";
import { dlog } from "../dlog.ts";
import { SERVICE_NAME, isContentCaptureEnabled } from "./constants.ts";

export let isAxiomAIInitialized = false;
export let axiomAIError: string | null = null;

// Backward-compatible alias exports
export let zo = isAxiomAIInitialized;
export let Ho = axiomAIError;

export async function initAxiomAITelemetry(): Promise<void> {
  if (isAxiomAIInitialized || axiomAIError) {
    return;
  }
  try {
    // @ts-ignore
    const axiomAI = await import("axiom/ai").catch((error: unknown) => {
      axiomAIError = error instanceof Error ? error.message : String(error);
      Ho = axiomAIError;
      return null;
    });

    if (!axiomAI) {
      dlog("[telemetry] axiom/ai not available — falling back to plain OTel");
      return;
    }

    const tracer = trace.getTracer(SERVICE_NAME);
    const redactionPolicy = isContentCaptureEnabled()
      ? axiomAI.RedactionPolicy?.AxiomDefault
      : (axiomAI.RedactionPolicy?.AxiomStrict ?? axiomAI.RedactionPolicy?.AxiomDefault);

    axiomAI.initAxiomAI?.({
      tracer,
      redactionPolicy,
    });

    isAxiomAIInitialized = true;
    zo = true;
  } catch (error: unknown) {
    axiomAIError = error instanceof Error ? error.message : String(error);
    Ho = axiomAIError;
  }
}

// Compatibility no-op initializer
export function ds(): void {}

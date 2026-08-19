import { appendFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { homedir } from "os";

export let isDebugEnabled = process.env.CMD_FLICKER_DEBUG === "1";
export let logFilePath =
  process.env.CMD_FLICKER_LOG ??
  join(homedir(), ".commandcode", "logs", "flicker.log");
export let sessionInitialized = false;
export let eventSequence = 0;
export let startTime = Date.now();

/**
 * Initializes the log file session header if not already initialized.
 */
export function ensureSession(): void {
  if (!sessionInitialized) {
    sessionInitialized = true;
    try {
      mkdirSync(dirname(logFilePath), {
        recursive: true,
      });
      const header = `\n=== SESSION ${new Date().toISOString()} pid=${process.pid} cols=${process.stdout.columns ?? "?"} rows=${process.stdout.rows ?? "?"} ===\n`;
      appendFileSync(logFilePath, header, "utf-8");
    } catch {
      // Ignore file writing errors in debug logger
    }
  }
}

/**
 * Emits a structured log line for resize/flicker debugging events.
 */
export function emit(
  event: string,
  details: Record<string, unknown> = {},
): void {
  if (!isDebugEnabled) {
    return;
  }
  ensureSession();
  const seq = ++eventSequence;
  const elapsed = Date.now() - startTime;
  const cols = process.stdout.columns ?? 0;
  const parts = [
    `+${elapsed.toString().padStart(7)}ms`,
    `#${seq.toString().padStart(5)}`,
    event.padEnd(14),
    `cols=${cols}`,
  ];
  for (const [key, value] of Object.entries(details)) {
    const formatted =
      typeof value === "string" ? JSON.stringify(value) : String(value);
    parts.push(`${key}=${formatted}`);
  }
  try {
    appendFileSync(logFilePath, `${parts.join(" ")}\n`, "utf-8");
  } catch {
    // Ignore file writing errors in debug logger
  }
}

export interface ResizeFlickerDebugger {
  enabled: boolean;
  logFile: string;
  resize(details?: Record<string, unknown>): void;
  clearConsole(): void;
  statusRender(details?: Record<string, unknown>): void;
  custom(event: string, details?: Record<string, unknown>): void;
}

export const resizeFlickerDebugger: ResizeFlickerDebugger = {
  get enabled() {
    return isDebugEnabled;
  },
  get logFile() {
    return logFilePath;
  },
  resize(details = {}) {
    emit("RESIZE", details);
  },
  clearConsole() {
    emit("CLEAR_CONSOLE", {});
  },
  statusRender(details = {}) {
    emit("STATUS_RENDER", details);
  },
  custom(event, details = {}) {
    emit(event, details);
  },
};

// Backward-compatible alias exports
export const AE = resizeFlickerDebugger;
export const CE = isDebugEnabled;
export const kE = logFilePath;
export const TE = sessionInitialized;
export const _E = eventSequence;
export const xE = startTime;

// Backward-compatible no-op initializer
export function ME(): void {}

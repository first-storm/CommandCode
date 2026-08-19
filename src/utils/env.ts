import dotenv from "dotenv";
import fs from "fs";
import path from "path";

export type ApiEnv = "local" | "staging" | "prod";

export function getApiEnv(): ApiEnv {
  const isLocal = process.argv.includes("--local");
  const isStaging = process.argv.includes("--staging");
  if (isLocal) {
    return "local";
  }
  if (isStaging) {
    return "staging";
  }
  return "prod";
}

export function isLocal(): boolean {
  return getApiEnv() === "local";
}

export function isStaging(): boolean {
  return getApiEnv() === "staging";
}

export function isProd(): boolean {
  return getApiEnv() === "prod";
}

export function loadDotenv(dir?: string): void {
  const targetDir = dir || process.cwd();
  const envPath = path.join(targetDir, ".env");
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

export function getEnv(key: string, defaultValue?: string): string | undefined {
  return process.env[key] ?? defaultValue;
}

// Backward compatibility exports
export { getApiEnv as Sn };
export function En(): void {}

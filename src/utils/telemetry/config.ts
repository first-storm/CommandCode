import * as fs from "fs";
import { getConfigFile } from "../auth/auth-paths.ts";
import { Sn as getApiEnv } from "../env.ts";
import { isLocalDevelopmentBuild } from "../is-local-dev.ts";
import { parseJSON } from "../utils.ts";
import {
  AXIOM_TOKEN_LOCAL,
  AXIOM_TOKEN_PROD,
  AXIOM_TOKEN_STAGING,
  Ct,
  Tt,
  kt,
} from "./constants.ts";

export function getTelemetryEnv(): "local" | "staging" | "prod" | string {
  if (isLocalDevelopmentBuild()) {
    return "local";
  }
  return typeof getApiEnv === "function" ? getApiEnv() : "prod";
}

export function getAxiomToken(): string {
  switch (getTelemetryEnv()) {
    case "staging":
      return AXIOM_TOKEN_STAGING || kt;
    case "local":
      return AXIOM_TOKEN_LOCAL || Tt;
    default:
      return AXIOM_TOKEN_PROD || Ct;
  }
}

export function isTelemetryEnabled(): boolean {
  if (
    process.env.DO_NOT_TRACK === "1" ||
    process.env.DO_NOT_TRACK === "true" ||
    process.env.COMMANDCODE_TELEMETRY_DISABLED === "1" ||
    process.env.COMMANDCODE_TELEMETRY_DISABLED === "true" ||
    process.env.COMMAND_CODE_TELEMETRY_DISABLED === "1" ||
    process.env.COMMAND_CODE_TELEMETRY_DISABLED === "true"
  ) {
    return false;
  }
  try {
    const configFile = getConfigFile();
    const parsed = parseJSON(fs.readFileSync(configFile, "utf-8")) || {};
    return (parsed as any).telemetry !== false;
  } catch {
    return true;
  }
}

export function hasAxiomToken(): boolean {
  return Boolean(getAxiomToken());
}

// Compatibility no-op initializer
export function ho(): void {}

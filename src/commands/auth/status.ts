import * as fs from "fs";
import { Command } from "commander";
import figures from "figures";
import ora from "ora";
import pc from "picocolors";
import {
  findModelById,
  getCanonicalModelId,
} from "../../../shared/src/utils/models.ts";
import { bs, checkAuthStatus } from "../../utils/auth/auth-file.ts";
import { isGenericUserName } from "../../utils/auth/auth-messages.ts";
import { getConfigFile } from "../../utils/auth/auth-paths.ts";
import { getApiEnv } from "../../utils/env.ts";
import { getPackageJson } from "../../utils/package.ts";
import { getConfiguredModel } from "../../utils/user-config.ts";
import { getConfiguredProvider, parseJSON } from "../../utils/utils.ts";

export interface StatusInfo {
  authenticated: boolean;
  version: string;
  user?: string;
  provider?: string;
  model?: string;
  context_window?: number;
  error?: string;
}

export interface StatusCommandOptions {
  json?: boolean;
}

/**
 * Detects if the user config file exists but has JSON parse errors.
 */
export function detectConfigParseError(): string | null {
  try {
    const configFile = getConfigFile();
    if (!fs.existsSync(configFile)) {
      return null;
    }
    const content = fs.readFileSync(configFile, "utf-8");
    if (content.trim() === "") {
      return null;
    }
    if (parseJSON(content) === null) {
      return `config.json at ${configFile} is not valid JSON`;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Builds a JSON status object containing authentication state, version, and model settings.
 */
export async function buildStatusJson(authStatus: {
  authenticated: boolean;
  userName?: string;
  error?: string;
  apiKey?: string | null;
  fromEnv?: boolean;
}): Promise<StatusInfo> {
  const version = getPackageJson().version || "unknown";
  if (authStatus.error) {
    return {
      authenticated: false,
      version,
      error: authStatus.error,
    };
  }
  if (!authStatus.authenticated) {
    return {
      authenticated: false,
      version,
    };
  }
  const configParseError = detectConfigParseError();
  if (configParseError) {
    return {
      authenticated: true,
      version,
      error: configParseError,
    };
  }
  const result: StatusInfo = {
    authenticated: true,
    version,
  };
  if (authStatus.userName && !isGenericUserName(authStatus.userName)) {
    result.user = authStatus.userName;
  }
  try {
    const provider = await getConfiguredProvider();
    if (provider) {
      result.provider = provider;
    }
  } catch {}
  try {
    const model = getConfiguredModel();
    if (model) {
      result.model = model;
      const contextWindow = findModelById(getCanonicalModelId(model))?.contextWindow;
      if (contextWindow) {
        result.context_window = contextWindow;
      }
    }
  } catch {}
  return result;
}

/**
 * Action handler for `cmd auth status`.
 */
export async function statusAction(options: StatusCommandOptions): Promise<void> {
  if (options.json) {
    const env = getApiEnv();
    let authStatus;
    try {
      authStatus = await checkAuthStatus(env);
    } catch (err) {
      authStatus = {
        authenticated: false,
        apiKey: null,
        error: err instanceof Error ? err.message : "Unknown error",
      };
    }
    const statusJson = await buildStatusJson(authStatus);
    const exitCode = !statusJson.authenticated || statusJson.error ? 1 : 0;
    return void process.stdout.write(
      `${JSON.stringify(statusJson)}\n`,
      () => process.exit(exitCode),
    );
  }

  const spinner = ora("Checking authentication status...").start();
  try {
    const env = getApiEnv();
    const authStatus = await checkAuthStatus(env);
    if (authStatus.error) {
      spinner.fail(pc.red(`Status check failed: ${authStatus.error}`));
      process.exit(1);
    }
    if (!authStatus.authenticated) {
      spinner.fail(pc.red("Not authenticated"));
      console.log("");
      console.log(
        `${pc.dim("Run")} ${pc.cyan("cmd auth login")} ${pc.dim("to authenticate.")}`,
      );
      console.log("");
      process.exit(1);
    }
    const userSuffix = isGenericUserName(authStatus.userName)
      ? ""
      : ` as ${pc.cyan(authStatus.userName)}`;
    spinner.succeed("Authentication verified");
    console.log(`${pc.green(figures.tick)} ${pc.bold("Authenticated")}${userSuffix}`);
    console.log(`  ${pc.dim("Provider:")} ${pc.cyan("Command Code")}`);
    if (authStatus.fromEnv) {
      console.log(
        `  ${pc.dim("Source:")}   ${pc.cyan(`$${bs || "COMMAND_CODE_API_KEY"}`)} ${pc.dim("(env var)")}`,
      );
    }
    console.log("");
    process.exit(0);
  } catch (err) {
    spinner.fail(
      pc.red(
        `Status check failed: ${err instanceof Error ? err.message : "Unknown error"}`,
      ),
    );
    process.exit(1);
  }
}

export const statusCommand = new Command("status")
  .description("Show authentication status")
  .option("--json", "Output status as JSON for automation")
  .allowUnknownOption()
  .allowExcessArguments()
  .action(statusAction);

// Backward-compatible exports
export { statusCommand as Cs };
export function Os(): void {}

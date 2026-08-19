import { confirm, isCancel } from "@clack/prompts";
import figures from "figures";
import open from "open";
import pc from "picocolors";
import { Kn as CopilotAuth } from "../../auth/copilot.ts";
import { dlog } from "../../utils/dlog.ts";

export interface AuthResult {
  success: boolean;
  error?: string;
}

/**
 * Handles the authentication flow with GitHub Copilot via device code.
 */
export async function performCopilotAuth(): Promise<AuthResult> {
  try {
    const shouldOpen = await confirm({
      message: "Open GitHub to authorize Copilot access?",
      initialValue: true,
    });

    if (isCancel(shouldOpen)) {
      return {
        success: false,
        error: "Copilot authentication cancelled",
      };
    }

    await CopilotAuth.login({
      onAuth: ({ userCode, verificationUri }: { userCode: string; verificationUri: string }) => {
        console.log();
        console.log(
          pc.yellow(`  Enter this code on GitHub: ${pc.bold(userCode)}`),
        );
        console.log();
        if (shouldOpen === true) {
          open(verificationUri).catch(() => {
            console.log(pc.dim(`  Open: ${verificationUri}`));
          });
        } else {
          console.log(pc.dim("  Open this URL in your browser:"));
          console.log(`  ${verificationUri}`);
          console.log();
        }
      },
      onProgress: (message: string) => {
        console.log(`  ${pc.dim(figures.circleFilled)} ${pc.dim(message)}`);
      },
    });

    return {
      success: true,
    };
  } catch (err) {
    const error = err instanceof Error ? err.message : "Unknown error";
    dlog("[CopilotAuth] performCopilotAuth failed", {
      error,
    });
    return {
      success: false,
      error,
    };
  }
}

// Backward-compatible alias for module initialization in unrestored files
export function rE(): void {}

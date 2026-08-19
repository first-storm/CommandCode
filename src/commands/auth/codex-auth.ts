import { confirm, isCancel } from "@clack/prompts";
import figures from "figures";
import open from "open";
import pc from "picocolors";
import { Qn as CodexAuth } from "../../auth/codex.ts";
import { dlog } from "../../utils/dlog.ts";
import { createOSC8Link } from "../../utils/osc8-link.ts";

export interface AuthResult {
  success: boolean;
  error?: string;
}

/**
 * Handles the authentication flow with ChatGPT (Codex).
 */
export async function performCodexAuth(): Promise<AuthResult> {
  try {
    const shouldOpen = await confirm({
      message: "Open browser to sign in with ChatGPT (Codex)?",
      initialValue: true,
    });

    if (isCancel(shouldOpen)) {
      return {
        success: false,
        error: "Codex authentication cancelled",
      };
    }

    await CodexAuth.login({
      onAuth: ({ authorizeUrl }: { authorizeUrl: string }) => {
        console.log();
        if (shouldOpen === true) {
          open(authorizeUrl).catch(() => {
            console.log(pc.dim("  Could not auto-open browser."));
            console.log(
              `  ${createOSC8Link(authorizeUrl, "Open auth page ↗")}`,
            );
          });
        } else {
          console.log(`  ${createOSC8Link(authorizeUrl, "Open auth page ↗")}`);
        }
        console.log();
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
    dlog("[CodexAuth] performCodexAuth failed", {
      error,
    });
    return {
      success: false,
      error,
    };
  }
}

// Backward-compatible alias for module initialization in unrestored files
export function nE(): void {}

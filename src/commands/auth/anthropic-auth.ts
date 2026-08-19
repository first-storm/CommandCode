import { confirm, isCancel, password } from "@clack/prompts";
import open from "open";
import pc from "picocolors";
import { Un as AnthropicAuth } from "../../auth/anthropic.ts";
import { createOSC8Link } from "../../utils/osc8-link.ts";

export interface AuthResult {
  success: boolean;
  error?: string;
}

/**
 * Handles the authentication flow with Anthropic using OAuth PKCE.
 */
export async function performAnthropicAuth(): Promise<AuthResult> {
  try {
    const { url, verifier, state } = AnthropicAuth.createAuthorizationUrl();
    const shouldOpen = await confirm({
      message: "Open the Anthropic auth page?",
      initialValue: true,
    });

    if (isCancel(shouldOpen)) {
      return {
        success: false,
        error: "Anthropic authentication cancelled",
      };
    }

    console.log();
    console.log(pc.dim("  Login: ") + createOSC8Link(url, "Open auth page ↗"));
    console.log();

    if (shouldOpen === true) {
      await open(url);
      console.log(
        pc.yellow("  Copy your authorization code and paste it below."),
      );
      console.log();
    } else {
      console.log(
        pc.yellow(
          "  Open the URL above and copy your authorization code below.",
        ),
      );
      console.log();
    }

    const codeInput = await password({
      message: "Paste your authorization code:",
      mask: "*",
    });

    if (isCancel(codeInput)) {
      return {
        success: false,
        error: "No API key provided",
      };
    }

    if (!codeInput.trim()) {
      return {
        success: false,
        error: "No authorization code provided",
      };
    }

    const code = codeInput.split("#")[0].trim();
    await AnthropicAuth.exchangeCodeForTokens(code, verifier, state);

    return {
      success: true,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// Backward-compatible alias for module initialization in unrestored files
export function tE(): void {}

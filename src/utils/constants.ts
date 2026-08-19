export const INSUFFICIENT_CREDITS_MESSAGE =
  "You have insufficient credits to make this request. Please purchase more credits to continue using Command Code: https://commandcode.ai/settings/billing";

export const OAUTH_REQUIRED_MESSAGE =
  "OAuth authentication required. Please use /provider command\nSelect your provider and complete the OAuth setup.";

export const PROMPT_PREFIX = ">";

export const COMMAND_CODE_DIR = ".commandcode";
export const DEFAULT_TIMEOUT_MS = 30000;
export const MAX_IMAGE_SIZE_BYTES = 32000000;

// Backward compatibility exports
export const Dn = INSUFFICIENT_CREDITS_MESSAGE;
export const On = OAUTH_REQUIRED_MESSAGE;
export const Fn = PROMPT_PREFIX;
export function Gn(): void {}

/**
 * Regular expression matching valid tool names (alphanumeric, hyphens, underscores).
 */
export const TOOL_NAME_REGEX = /^[a-zA-Z0-9_-]+$/;

/**
 * Sanitizes a name (e.g. server name, tool name, skill name) so it is safe
 * for LLM tool calling schemas by replacing any invalid characters with underscores.
 *
 * @param name - The raw string name to sanitize.
 * @returns A sanitized name containing only alphanumeric characters, underscores, and hyphens.
 */
export function sanitizeToolName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, "_");
}

/**
 * Checks whether a given tool name is already valid without requiring sanitization.
 *
 * @param name - The tool name to check.
 * @returns True if the name contains only allowed characters.
 */
export function isValidToolName(name: string): boolean {
  return TOOL_NAME_REGEX.test(name);
}

// Backward-compatible aliases and exports
export const QS = TOOL_NAME_REGEX;
export function ZS(): void {}

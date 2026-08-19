import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import { z } from "zod";
import {
  skillFrontmatterSchema,
  type SkillFrontmatter,
  type SkillParameter,
} from "../../shared/src/types/skills.ts";

/**
 * Maximum age for stale temporary directories before cleanup (24 hours).
 */
export const MAX_STALE_TEMP_DIR_AGE_MS = 86400000;

/**
 * Checks whether an error is due to a corrupted archive during download.
 */
export function isCorruptedArchiveError(error: unknown): boolean {
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    message.includes("zlib") ||
    message.includes("unexpected end") ||
    message.includes("tar_bad_archive") ||
    message.includes("unrecognized archive") ||
    message.includes("invalid tar header")
  );
}

/**
 * Clears cached giget download archives for a given repository.
 */
export async function clearGigetCache(owner: string, repo: string): Promise<void> {
  const cacheDir = path.join(os.homedir(), ".cache", "giget", "gh", `${owner}-${repo}`);
  try {
    await fs.rm(cacheDir, { recursive: true, force: true });
  } catch {
    // Ignore cache removal errors
  }
}

/**
 * Cleans up stale CommandCode temporary skill directories older than 24 hours.
 */
export async function cleanupStaleTempDirectories(): Promise<void> {
  try {
    const tmpDir = os.tmpdir();
    const entries = await fs.readdir(tmpDir, { withFileTypes: true });
    const now = Date.now();

    for (const entry of entries) {
      if (
        entry.isDirectory() &&
        (entry.name.startsWith("commandcode-skill-") ||
          entry.name.startsWith("commandcode-skill-discovery-"))
      ) {
        try {
          const entryPath = path.join(tmpDir, entry.name);
          const stats = await fs.stat(entryPath);
          if (now - stats.mtimeMs > MAX_STALE_TEMP_DIR_AGE_MS) {
            await fs.rm(entryPath, { recursive: true, force: true });
          }
        } catch {
          // Ignore errors for individual entries
        }
      }
    }
  } catch {
    // Ignore directory read errors
  }
}

/**
 * Formats and wraps errors encountered when fetching skills from remote repositories.
 */
export function wrapFetchError(error: unknown, owner: string, repo: string): Error {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const lowerMessage = rawMessage.toLowerCase();

  if (
    lowerMessage.includes("could not find commit hash") ||
    lowerMessage.includes("not found") ||
    lowerMessage.includes("404")
  ) {
    return new Error(
      `Repository "${owner}/${repo}" not found on GitHub.\nIf the repo doesn't use "main" branch, specify the branch: ${owner}/${repo}@<branch>`,
    );
  }

  if (
    lowerMessage.includes("403") ||
    lowerMessage.includes("401") ||
    lowerMessage.includes("forbidden") ||
    lowerMessage.includes("unauthorized") ||
    lowerMessage.includes("could not download")
  ) {
    return new Error(
      `Repository "${owner}/${repo}" is private or inaccessible.\nSkills can only be installed from public repositories.`,
    );
  }

  if (
    lowerMessage.includes("enotfound") ||
    lowerMessage.includes("econnrefused") ||
    lowerMessage.includes("etimedout")
  ) {
    return new Error(
      "Network error: unable to reach GitHub. Check your internet connection.",
    );
  }

  if (
    lowerMessage.includes("zlib") ||
    lowerMessage.includes("unexpected end") ||
    lowerMessage.includes("tar_bad_archive") ||
    lowerMessage.includes("unrecognized archive") ||
    lowerMessage.includes("invalid tar header")
  ) {
    return new Error(
      `Download of "${owner}/${repo}" failed (corrupted archive).\nThis is usually a transient GitHub issue. Please try again.`,
    );
  }

  return new Error(`Failed to fetch "${owner}/${repo}": ${rawMessage}`);
}

/**
 * Validates a string to ensure it contains no path traversal sequences or illegal characters.
 */
export function validateSafeString(value: string, fieldName: string): void {
  if (value.includes("..") || value.includes("\\")) {
    throw new Error(
      `Invalid ${fieldName}: path traversal sequences are not allowed.\nExpected format: owner/repo or owner/repo/path`,
    );
  }
  if (!/^[a-zA-Z0-9._/-]+$/.test(value)) {
    throw new Error(
      `Invalid ${fieldName}: contains unsupported characters.\nOnly letters, numbers, hyphens, underscores, dots, and slashes are allowed.`,
    );
  }
}

/**
 * Validates a skill name to ensure it is non-empty, contains no path separators or traversal,
 * does not start with a dot, and consists only of lowercase letters, numbers, and hyphens.
 */
export function validateSkillName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length === 0) {
    throw new Error("Invalid skill name: name cannot be empty");
  }
  if (trimmed.includes("/") || trimmed.includes("\\")) {
    throw new Error(
      `Invalid skill name: "${name}". Skill names cannot contain path separators (/ or \\).`,
    );
  }
  if (trimmed.includes("..")) {
    throw new Error(
      `Invalid skill name: "${name}". Skill names cannot contain parent directory references (..).`,
    );
  }
  if (trimmed.startsWith(".")) {
    throw new Error(
      `Invalid skill name: "${name}". Skill names cannot start with a dot.`,
    );
  }
  if (!/^[a-z0-9-]+$/.test(trimmed)) {
    throw new Error(
      `Invalid skill name: "${name}". Skill names must contain only lowercase letters, numbers, and hyphens.`,
    );
  }
  return trimmed;
}

/**
 * Validates skill frontmatter data using the Zod schema.
 */
export function validateSkillFrontmatter(data: unknown): SkillFrontmatter {
  return skillFrontmatterSchema.parse(data);
}

/**
 * Dynamically builds a Zod object schema from a skill's parameter definitions.
 */
export function buildParametersZodSchema(
  parameters?: SkillParameter[],
): z.ZodObject<Record<string, z.ZodTypeAny>> {
  const shape: Record<string, z.ZodTypeAny> = {};
  if (!parameters || parameters.length === 0) {
    return z.object(shape);
  }

  for (const param of parameters) {
    let fieldSchema: z.ZodTypeAny;
    switch (param.type) {
      case "number":
        fieldSchema = z.coerce.number();
        break;
      case "boolean":
        fieldSchema = z.coerce.boolean();
        break;
      case "array":
        fieldSchema = z.array(z.any());
        break;
      case "object":
        fieldSchema = z.record(z.string(), z.any());
        break;
      case "string":
      default:
        fieldSchema = z.string();
        break;
    }

    if (param.description) {
      fieldSchema = fieldSchema.describe(param.description);
    }

    if (param.default !== undefined) {
      fieldSchema = fieldSchema.default(param.default);
    } else if (!param.required) {
      fieldSchema = fieldSchema.optional();
    }

    shape[param.name] = fieldSchema;
  }

  return z.object(shape);
}

/**
 * Validates runtime arguments against skill parameter definitions.
 */
export function validateSkillParameters(
  parameters: SkillParameter[] | undefined,
  args: Record<string, unknown>,
): Record<string, unknown> {
  const schema = buildParametersZodSchema(parameters);
  return schema.parse(args);
}

/**
 * Interpolates variables into a prompt template.
 * Supports `{{variable}}`, `{variable}`, and `${variable}` formats.
 */
export function interpolatePrompt(
  template: string,
  variables: Record<string, unknown>,
): string {
  if (!template || typeof template !== "string") {
    return template;
  }

  return template.replace(
    /\{\{\s*([a-zA-Z0-9_-]+)\s*\}\}|\{([a-zA-Z0-9_-]+)\}|\$\{([a-zA-Z0-9_-]+)\}/g,
    (match, p1, p2, p3) => {
      const key = p1 || p2 || p3;
      if (key in variables) {
        const val = variables[key];
        if (val === null || val === undefined) {
          return "";
        }
        if (typeof val === "object") {
          return JSON.stringify(val, null, 2);
        }
        return String(val);
      }
      return match;
    },
  );
}

// Backward-compatible aliases and exports
export const DE = MAX_STALE_TEMP_DIR_AGE_MS;
export function jE(): void {}

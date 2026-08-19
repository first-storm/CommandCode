import { z } from "zod";

/**
 * Preprocesses allowed tools input into an array of string tool names.
 * Accepts a space-delimited string (e.g. "Bash(git:*) Read Write") or an array of strings.
 */
export function preprocessAllowedTools(e: unknown): string[] | undefined {
  if (e === undefined) {
    return;
  }
  if (Array.isArray(e)) {
    const t = e.filter((item): item is string => typeof item === "string");
    if (t.length > 0) {
      return t;
    }
    return undefined;
  }
  if (typeof e !== "string") {
    throw new Error(
      'allowed-tools must be a space-delimited string (e.g., "Bash(git:*) Read Write") or an array of strings',
    );
  }
  const t = e.trim();
  if (t === "") {
    return;
  }
  const n = t.split(/\s+/).filter(Boolean);
  if (n.length > 0) {
    return n;
  }
}

// Allowed tools schema
export const allowedToolsSchema = z
  .preprocess(preprocessAllowedTools, z.array(z.string()).optional())
  .optional();
export type AllowedTools = z.infer<typeof allowedToolsSchema>;

// Skill parameter schema
export const skillParameterSchema = z.object({
  name: z.string().min(1),
  type: z
    .enum(["string", "number", "boolean", "array", "object"])
    .default("string"),
  description: z.string().optional(),
  required: z.boolean().default(false),
  default: z.any().optional(),
});
export type SkillParameter = z.infer<typeof skillParameterSchema>;

// Skill frontmatter schema (SKILL.md frontmatter)
export const skillFrontmatterSchema = z.object({
  name: z
    .string()
    .min(1, "Skill name is required")
    .max(64, "Skill name must be 64 characters or less")
    .regex(
      /^[a-z0-9-]+$/,
      "Skill name must contain only lowercase letters, numbers, and hyphens",
    )
    .refine(
      (e) => !e.startsWith("-") && !e.endsWith("-"),
      "Skill name cannot start or end with a hyphen",
    )
    .refine(
      (e) => !e.includes("--"),
      "Skill name cannot contain consecutive hyphens",
    ),
  description: z
    .string()
    .min(1, "Skill description is required")
    .max(1024, "Skill description must be 1024 characters or less"),
  license: z.string().optional(),
  compatibility: z
    .string()
    .max(500, "Skill compatibility must be 500 characters or less")
    .optional(),
  metadata: z.record(z.string(), z.any()).optional(),
  "allowed-tools": allowedToolsSchema,
  parameters: z.array(skillParameterSchema).optional(),
});
export type SkillFrontmatter = z.infer<typeof skillFrontmatterSchema>;

// Full Skill definition schema
export const skillSchema = z.object({
  name: z.string(),
  description: z.string(),
  license: z.string().optional(),
  compatibility: z.string().max(500).optional(),
  metadata: z.record(z.string(), z.any()).optional(),
  "allowed-tools": allowedToolsSchema,
  content: z.string(),
  filePath: z.string(),
});
export type Skill = z.infer<typeof skillSchema>;
export type SkillDefinition = Skill;

// Skill summary schema
export const skillSummarySchema = z.object({
  name: z.string(),
  description: z.string(),
  filePath: z.string(),
});
export type SkillSummary = z.infer<typeof skillSummarySchema>;

// Legacy compatibility exports
export const Ef = skillFrontmatterSchema;
export const bf = allowedToolsSchema;
export function Ff() {}

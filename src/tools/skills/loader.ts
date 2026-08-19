import * as fs from "fs/promises";
import { existsSync } from "fs";
import * as os from "os";
import * as path from "path";
import { fileURLToPath } from "url";
import matter from "gray-matter";
import {
  skillFrontmatterSchema,
  type Skill,
  type SkillParameter,
  type SkillSummary,
  Ef,
  Ff,
} from "../../../shared/src/types/skills.ts";
import { sanitizeToolName } from "../sanitize-name.ts";

/**
 * Maximum directory depth to search when resolving paths and manifests.
 */
export const MAX_DIR_SEARCH_DEPTH = 10;

/**
 * Supported skill manifest filenames.
 */
export const SKILL_MANIFEST_FILES = ["SKILL.md", "skill.md"] as const;

let cachedBundledSkillsDir: { value: string | undefined } | undefined = undefined;

/**
 * Gets the global CommandCode skills directory (~/.commandcode/skills).
 */
export function getGlobalSkillsDir(): string {
  return path.join(os.homedir(), ".commandcode", "skills");
}

/**
 * Gets the global Agents-compatible skills directory (~/.agents/skills).
 */
export function getGlobalAgentsCompatSkillsDir(): string {
  return path.join(os.homedir(), ".agents", "skills");
}

/**
 * Gets the global Claude-compatible skills directory (~/.claude/skills).
 */
export function getGlobalClaudeSkillsDir(): string {
  return path.join(os.homedir(), ".claude", "skills");
}

/**
 * Resolves the bundled skills directory relative to the package installation.
 */
export function resolveBundledSkillsDir(): string | undefined {
  let currentDir: string;
  try {
    currentDir = path.dirname(fileURLToPath(import.meta.url));
  } catch {
    return undefined;
  }

  for (let i = 0; i < MAX_DIR_SEARCH_DEPTH; i++) {
    if (existsSync(path.join(currentDir, "package.json"))) {
      return path.join(currentDir, "skills");
    }
    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      break;
    }
    currentDir = parentDir;
  }

  return undefined;
}

/**
 * Gets the cached bundled skills directory.
 */
export function getBundledSkillsDir(): string | undefined {
  if (cachedBundledSkillsDir) {
    return cachedBundledSkillsDir.value;
  }
  const dir = resolveBundledSkillsDir();
  cachedBundledSkillsDir = { value: dir };
  return dir;
}

export interface IsBundledSkillPathOptions {
  filePath: string;
  bundledDir?: string;
}

/**
 * Checks whether a given file path is located within the bundled skills directory.
 */
export function isBundledSkillPath({
  filePath,
  bundledDir,
}: IsBundledSkillPathOptions): boolean {
  if (!bundledDir) {
    return false;
  }
  const rel = path.relative(path.resolve(bundledDir), path.resolve(filePath));
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

export interface WalkUpOptions {
  dirName: string;
}

/**
 * Walks up the directory tree starting from cwd up to the home directory looking for a given directory name.
 */
export function walkUpToFindDir({ dirName }: WalkUpOptions): string | undefined {
  const home = os.homedir();
  let current = process.cwd();

  for (let i = 0; i < MAX_DIR_SEARCH_DEPTH && current !== home; i++) {
    if (existsSync(path.join(current, dirName))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }

  return undefined;
}

/**
 * Finds the nearest Git repository root by walking up from the current directory.
 */
export function findGitRoot(): string | undefined {
  return walkUpToFindDir({ dirName: ".git" });
}

export interface ProjectSkillsDirOptions {
  gitRoot?: string | null;
}

/**
 * Gets the project-level CommandCode skills directory (.commandcode/skills).
 */
export function getProjectSkillsDir(options?: ProjectSkillsDirOptions): string {
  const root = options?.gitRoot ?? findGitRoot();
  if (root) {
    return path.join(root, ".commandcode", "skills");
  }
  const found = walkUpToFindDir({ dirName: ".commandcode" });
  if (found) {
    return path.join(found, ".commandcode", "skills");
  }
  return path.join(process.cwd(), ".commandcode", "skills");
}

/**
 * Gets the project-level Agents-compatible skills directory (.agents/skills).
 */
export function getProjectAgentsCompatSkillsDir(
  options?: ProjectSkillsDirOptions,
): string {
  const root = options?.gitRoot ?? findGitRoot();
  if (root) {
    return path.join(root, ".agents", "skills");
  }
  const found = walkUpToFindDir({ dirName: ".agents" });
  if (found) {
    return path.join(found, ".agents", "skills");
  }
  return path.join(process.cwd(), ".agents", "skills");
}

/**
 * Gets the project-level Claude-compatible skills directory (.claude/skills).
 */
export function getProjectClaudeCompatSkillsDir(
  options?: ProjectSkillsDirOptions,
): string {
  const root = options?.gitRoot ?? findGitRoot();
  if (root) {
    return path.join(root, ".claude", "skills");
  }
  const found = walkUpToFindDir({ dirName: ".claude" });
  if (found) {
    return path.join(found, ".claude", "skills");
  }
  return path.join(process.cwd(), ".claude", "skills");
}

/**
 * Checks if a given filename matches a supported skill manifest name (e.g. SKILL.md).
 */
export function isSkillManifestFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return SKILL_MANIFEST_FILES.some((f) => f.toLowerCase() === lower);
}

export interface ResolveSkillFilePathOptions {
  skillDir: string;
}

/**
 * Resolves the path to the manifest file (SKILL.md / skill.md) within a skill directory.
 */
export async function resolveSkillFilePath({
  skillDir,
}: ResolveSkillFilePathOptions): Promise<string | null> {
  for (const manifestName of SKILL_MANIFEST_FILES) {
    const candidate = path.join(skillDir, manifestName);
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // Continue to next candidate
    }
  }
  return null;
}

export interface LoadSkillSummariesOptions {
  dir: string;
}

/**
 * Scans a directory for skill subdirectories and extracts their summaries.
 */
export async function loadSkillSummariesFromDirectory({
  dir,
}: LoadSkillSummariesOptions): Promise<SkillSummary[]> {
  try {
    await fs.access(dir);
    const entries = await fs.readdir(dir, { withFileTypes: true });

    const dirEntries = (
      await Promise.all(
        entries.map(async (entry) => {
          if (entry.isDirectory()) {
            return entry;
          }
          if (entry.isSymbolicLink()) {
            try {
              const stat = await fs.stat(path.join(dir, entry.name));
              if (stat.isDirectory()) {
                return entry;
              }
            } catch {
              return null;
            }
          }
          return null;
        }),
      )
    ).filter((e): e is NonNullable<typeof e> => e !== null);

    const summaries = await Promise.all(
      dirEntries.map(async (entry): Promise<SkillSummary | null> => {
        try {
          const filePath = await resolveSkillFilePath({
            skillDir: path.join(dir, entry.name),
          });
          if (!filePath) {
            return null;
          }
          const content = await fs.readFile(filePath, "utf-8");
          const { data } = matter(content);
          const frontmatter = skillFrontmatterSchema.parse(data);

          if (frontmatter.name !== entry.name) {
            return null;
          }

          return {
            name: frontmatter.name,
            description: frontmatter.description,
            filePath,
          };
        } catch {
          return null;
        }
      }),
    );

    return summaries.filter((s): s is SkillSummary => s !== null);
  } catch {
    return [];
  }
}

export interface MergeSkillSummariesOptions {
  primary: SkillSummary[];
  secondary: SkillSummary[];
}

/**
 * Merges two skill summary lists, preserving the primary items on name collisions.
 */
export function mergeSkillSummaries({
  primary,
  secondary,
}: MergeSkillSummariesOptions): SkillSummary[] {
  const primaryNames = new Set(primary.map((s) => s.name));
  const uniqueSecondary = secondary.filter((s) => !primaryNames.has(s.name));
  return [...primary, ...uniqueSecondary];
}

export interface AllSkillSummaries {
  global: SkillSummary[];
  project: SkillSummary[];
}

/**
 * Discovers and loads skill summaries from all global and project skill directories.
 */
export async function loadAllSkillSummaries(): Promise<AllSkillSummaries> {
  const gitRoot = findGitRoot();
  const cwd = process.cwd();
  const home = os.homedir();
  const bundled = getBundledSkillsDir();

  const cwdCommandCode = path.join(cwd, ".commandcode", "skills");
  const cwdAgents = path.join(cwd, ".agents", "skills");
  const cwdClaude = path.join(cwd, ".claude", "skills");
  const projectCommandCode = getProjectSkillsDir({ gitRoot });
  const projectAgents = getProjectAgentsCompatSkillsDir({ gitRoot });
  const projectClaude = getProjectClaudeCompatSkillsDir({ gitRoot });

  const isNotHome = cwd !== home;
  const projectSearchDirs = [
    ...(isNotHome && cwdCommandCode !== projectCommandCode ? [cwdCommandCode] : []),
    ...(isNotHome && cwdAgents !== projectAgents ? [cwdAgents] : []),
    ...(isNotHome && cwdClaude !== projectClaude ? [cwdClaude] : []),
    projectCommandCode,
    projectAgents,
    projectClaude,
  ];

  const [globalCommandCode, globalAgents, globalClaude, bundledSummaries, ...projectSummariesList] =
    await Promise.all([
      loadSkillSummariesFromDirectory({ dir: getGlobalSkillsDir() }),
      loadSkillSummariesFromDirectory({ dir: getGlobalAgentsCompatSkillsDir() }),
      loadSkillSummariesFromDirectory({ dir: getGlobalClaudeSkillsDir() }),
      bundled
        ? loadSkillSummariesFromDirectory({ dir: bundled })
        : Promise.resolve([]),
      ...projectSearchDirs.map((dir) => loadSkillSummariesFromDirectory({ dir })),
    ]);

  const project = projectSummariesList.reduce(
    (acc, curr) => mergeSkillSummaries({ primary: acc, secondary: curr }),
    [],
  );

  const globalPrimary = mergeSkillSummaries({
    primary: globalCommandCode,
    secondary: globalAgents,
  });
  const globalWithClaude = mergeSkillSummaries({
    primary: globalPrimary,
    secondary: globalClaude,
  });
  const global = mergeSkillSummaries({
    primary: globalWithClaude,
    secondary: bundledSummaries,
  });

  return { global, project };
}

/**
 * Deduplicates skill summaries with project skills taking precedence over global skills.
 */
export function deduplicateSkills(skills: AllSkillSummaries): SkillSummary[] {
  const seen = new Set<string>();
  const result: SkillSummary[] = [];

  for (const skill of [...skills.project, ...skills.global]) {
    if (!seen.has(skill.name)) {
      seen.add(skill.name);
      result.push(skill);
    }
  }

  return result;
}

export interface LoadSkillOptions {
  filePath: string;
}

/**
 * Loads and parses a full skill definition from a SKILL.md file path.
 */
export async function loadSkill({ filePath }: LoadSkillOptions): Promise<Skill> {
  const raw = await fs.readFile(filePath, "utf-8");
  const parsed = matter(raw);
  const frontmatter = skillFrontmatterSchema.parse(parsed.data);

  return {
    name: frontmatter.name,
    description: frontmatter.description,
    license: frontmatter.license,
    compatibility: frontmatter.compatibility,
    metadata: frontmatter.metadata,
    "allowed-tools": frontmatter["allowed-tools"],
    content: parsed.content.trim(),
    filePath,
  };
}

export interface SkillToolInputSchema {
  type: "object";
  properties: Record<
    string,
    {
      type: string;
      description?: string;
      default?: unknown;
    }
  >;
  required?: string[];
}

export interface SkillToolSchema {
  name: string;
  description: string;
  input_schema: SkillToolInputSchema;
}

/**
 * Adapts a skill definition or summary into an LLM tool calling schema.
 */
export function skillToToolSchema(skill: {
  name: string;
  description: string;
  parameters?: SkillParameter[];
}): SkillToolSchema {
  const properties: Record<
    string,
    {
      type: string;
      description?: string;
      default?: unknown;
    }
  > = {};
  const required: string[] = [];

  if (skill.parameters) {
    for (const param of skill.parameters) {
      properties[param.name] = {
        type: param.type || "string",
        ...(param.description ? { description: param.description } : {}),
        ...(param.default !== undefined ? { default: param.default } : {}),
      };
      if (param.required) {
        required.push(param.name);
      }
    }
  }

  return {
    name: `skill__${sanitizeToolName(skill.name)}`,
    description: skill.description,
    input_schema: {
      type: "object",
      properties,
      ...(required.length > 0 ? { required } : {}),
    },
  };
}

// Backward-compatible aliases and exports
export const SS = MAX_DIR_SEARCH_DEPTH;
export const bS = cachedBundledSkillsDir;
export const ES = SKILL_MANIFEST_FILES;
export function xS(): void {}

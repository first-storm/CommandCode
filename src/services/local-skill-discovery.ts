import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import { randomUUID } from "crypto";
import matter from "gray-matter";
import {
  cleanupStaleTempDirectories,
  clearGigetCache,
  isCorruptedArchiveError,
  wrapFetchError,
} from "./skill-utils.ts";
import type { SkillParameter } from "../../shared/src/types/skills.ts";

/**
 * Maximum number of skills to discover across a single repository/directory tree.
 */
export const MAX_FOUND_SKILLS = 100;

/**
 * Maximum allowed size for SKILL.md file to parse (1 MB).
 */
export const MAX_SKILL_FILE_SIZE = 1048576;

export interface DiscoveredSkill {
  name: string;
  path: string;
  description?: string;
  parameters?: SkillParameter[];
  allowedTools?: string[];
  compatibility?: string;
}

export interface FindSkillMdFilesOptions {
  dir: string;
  maxDepth?: number;
  currentDepth?: number;
  relativePath?: string;
  foundCount?: {
    value: number;
  };
}

export interface DiscoverSkillsLocallyOptions {
  owner: string;
  repo: string;
  path?: string;
  branch?: string;
  keepTempDir?: boolean;
}

export interface DiscoverSkillsLocallyResult {
  skills: DiscoveredSkill[];
  tempDir?: string;
}

/**
 * Recursively searches a directory tree for SKILL.md or skill.md files and extracts their metadata.
 */
export async function findSkillMdFiles({
  dir,
  maxDepth = 5,
  currentDepth = 0,
  relativePath = "",
  foundCount = {
    value: 0,
  },
}: FindSkillMdFilesOptions): Promise<DiscoveredSkill[]> {
  if (currentDepth > maxDepth) {
    return [];
  }
  if (foundCount.value >= MAX_FOUND_SKILLS) {
    return [];
  }

  const results: DiscoveredSkill[] = [];

  try {
    const entries = await fs.readdir(dir, {
      withFileTypes: true,
    });

    const skillFile = entries.find(
      (entry) =>
        (entry.name === "SKILL.md" || entry.name === "skill.md") &&
        entry.isFile(),
    );

    if (skillFile) {
      const filePath = path.join(dir, skillFile.name);
      try {
        const stats = await fs.stat(filePath);
        if (stats.size <= MAX_SKILL_FILE_SIZE) {
          const content = await fs.readFile(filePath, "utf-8");
          const { data } = matter(content);
          const segments = relativePath.split("/").filter(Boolean);
          const fallbackName =
            segments[segments.length - 1] || path.basename(dir);

          results.push({
            name: (data.name as string) || fallbackName,
            path: relativePath || ".",
            description: data.description as string | undefined,
            parameters: data.parameters as SkillParameter[] | undefined,
            allowedTools: data["allowed-tools"] as string[] | undefined,
            compatibility: data.compatibility as string | undefined,
          });
          foundCount.value++;
        }
      } catch (err) {
        if (process.env.DEBUG) {
          console.error(
            `Failed to parse SKILL.md at ${relativePath || "."}: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }
    }

    const subdirectories = entries.filter((entry) => entry.isDirectory());
    for (const subDir of subdirectories) {
      if (
        subDir.name === "node_modules" ||
        subDir.name === ".git" ||
        subDir.name === "dist" ||
        subDir.name === "build" ||
        subDir.name === ".next"
      ) {
        continue;
      }

      const nextDir = path.join(dir, subDir.name);
      const nextRelativePath = relativePath
        ? `${relativePath}/${subDir.name}`
        : subDir.name;

      const subResults = await findSkillMdFiles({
        dir: nextDir,
        maxDepth,
        currentDepth: currentDepth + 1,
        relativePath: nextRelativePath,
        foundCount,
      });

      results.push(...subResults);
    }
  } catch (err) {
    if (process.env.DEBUG) {
      console.error(
        `Failed to read directory ${relativePath || "."}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  return results;
}

/**
 * Downloads a GitHub repository into a temporary directory using giget and discovers skills locally.
 */
export async function discoverSkillsLocally({
  owner,
  repo,
  path: subPath,
  branch,
  keepTempDir = false,
}: DiscoverSkillsLocallyOptions): Promise<DiscoverSkillsLocallyResult> {
  await cleanupStaleTempDirectories();
  const tempDir = path.join(
    os.tmpdir(),
    `commandcode-skill-discovery-${randomUUID()}`,
  );

  try {
    await fs.mkdir(tempDir, {
      recursive: true,
    });

    let source = `gh:${owner}/${repo}`;
    if (subPath) {
      source += `/${subPath}`;
    }
    if (branch) {
      source += `#${branch}`;
    }

    // @ts-ignore
    const { downloadTemplate } = await import("giget");
    try {
      await downloadTemplate(source, {
        dir: tempDir,
        force: true,
        silent: true,
      });
    } catch (err) {
      if (!isCorruptedArchiveError(err)) {
        throw err;
      }
      await clearGigetCache(owner, repo);
      await downloadTemplate(source, {
        dir: tempDir,
        force: true,
        silent: true,
      });
    }

    const skills = await findSkillMdFiles({
      dir: tempDir,
      maxDepth: 5,
    });

    if (keepTempDir) {
      return {
        skills,
        tempDir,
      };
    }

    await fs
      .rm(tempDir, {
        recursive: true,
        force: true,
      })
      .catch(() => {});

    return {
      skills,
    };
  } catch (err) {
    await fs
      .rm(tempDir, {
        recursive: true,
        force: true,
      })
      .catch(() => {});
    throw wrapFetchError(err, owner, repo);
  }
}

// Backward-compatible aliases and exports
export const FE = MAX_FOUND_SKILLS;
export const UE = MAX_SKILL_FILE_SIZE;
export function BE(): void {}

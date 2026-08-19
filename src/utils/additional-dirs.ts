import fs from "fs";
import os from "os";
import path from "path";
import { isPlanPath } from "./plan-path-validator.ts";

export const SENSITIVE_DIRECTORIES: Set<string> = new Set([
  "/etc",
  "/root",
  "/proc",
  "/sys",
  "/dev",
  path.join(os.homedir(), ".ssh"),
  path.join(os.homedir(), ".gnupg"),
  path.join(os.homedir(), ".aws"),
]);

export let additionalDirectories: string[] = [];
export let currentPermissionMode: string = "standard";

export function setCurrentPermissionMode(mode: string): void {
  currentPermissionMode = mode;
}

export function normalizePathForComparison(dirPath: string): string {
  const normalized = path.normalize(dirPath);
  if (process.platform === "win32") {
    return normalized.toLowerCase();
  }
  return normalized;
}

export function areSamePath(path1: string, path2: string): boolean {
  return normalizePathForComparison(path1) === normalizePathForComparison(path2);
}

export function getCanonicalPath(targetPath: string): string {
  try {
    return fs.realpathSync(targetPath);
  } catch (err: any) {
    const code = err?.code;
    if (code !== "ENOENT") {
      console.error(
        `Warning: Could not resolve canonical path for "${targetPath}" (${code}). Path comparison may be less reliable.`,
      );
    }
    return path.normalize(targetPath);
  }
}

export function canonicalizeForLookup(targetPath: string): string {
  try {
    let resolved = path.resolve(targetPath);
    const unshiftParts: string[] = [];
    while (!fs.existsSync(resolved)) {
      const parent = path.dirname(resolved);
      if (parent === resolved) {
        return path.normalize(targetPath);
      }
      unshiftParts.unshift(path.basename(resolved));
      resolved = parent;
    }
    return path.join(getCanonicalPath(resolved), ...unshiftParts);
  } catch {
    return path.normalize(targetPath);
  }
}

export function formatDirectoryForDisplay(dirPath: string): string {
  const canonicalLookup = canonicalizeForLookup(path.normalize(dirPath));
  const cwdCanonical = getCanonicalPath(process.cwd());
  const home = os.homedir();
  if (isPathInDirectory(canonicalLookup, cwdCanonical)) {
    const rel = path.relative(cwdCanonical, canonicalLookup);
    if (rel) {
      return `./${rel}`;
    }
    return ".";
  }
  if (home && isPathInDirectory(canonicalLookup, home)) {
    const rel = path.relative(home, canonicalLookup);
    if (rel) {
      return `~/${rel}`;
    }
    return "~";
  }
  return canonicalLookup;
}

export function isPathInDirectory(childPath: string, parentPath: string): boolean {
  const normalizedChild = normalizePathForComparison(childPath);
  const normalizedParent = normalizePathForComparison(parentPath);
  const parentWithSep = normalizedParent.endsWith(path.sep)
    ? normalizedParent
    : normalizedParent + path.sep;
  return normalizedChild === normalizedParent || normalizedChild.startsWith(parentWithSep);
}

export function findSensitiveDirectoryConflict(dirPath: string): string | null {
  const candidates = [path.normalize(dirPath), getCanonicalPath(dirPath)];
  for (const sensitiveDir of SENSITIVE_DIRECTORIES) {
    const sensitiveCandidates = [path.normalize(sensitiveDir), getCanonicalPath(sensitiveDir)];
    for (const cand of candidates) {
      for (const sens of sensitiveCandidates) {
        if (isPathInDirectory(cand, sens) || isPathInDirectory(sens, cand)) {
          return sens;
        }
      }
    }
  }
  return null;
}

export function resolveDirectoryPath(dirPath: string): string {
  let trimmed = dirPath.trim();
  if (trimmed.startsWith("~")) {
    trimmed = path.join(os.homedir(), trimmed.slice(1));
  }
  if (!path.isAbsolute(trimmed)) {
    trimmed = path.resolve(process.cwd(), trimmed);
  }
  return path.normalize(trimmed);
}

export interface SkippedResult {
  status: "skipped";
  inputPath: string;
  absolutePath: string;
  displayPath: string;
  code: string;
  message: string;
}

export interface ErrorResult {
  status: "error";
  inputPath: string;
  code: string;
  message: string;
}

export interface AddedResult {
  status: "added";
  inputPath: string;
  absolutePath: string;
  displayPath: string;
}

export type AddDirectoryResult = AddedResult | SkippedResult | ErrorResult;

export function createSkippedResult({
  inputPath,
  absolutePath,
  code,
}: {
  inputPath: string;
  absolutePath: string;
  code: "ALREADY_IN_WORKSPACE" | "ALREADY_ADDED" | string;
}): SkippedResult {
  const displayPath = formatDirectoryForDisplay(absolutePath);
  return {
    status: "skipped",
    inputPath,
    absolutePath,
    displayPath,
    code,
    message:
      code === "ALREADY_IN_WORKSPACE"
        ? `${displayPath} is already accessible from the current workspace`
        : `${displayPath} is already added`,
  };
}

export function createErrorResult({
  inputPath,
  code,
  message,
}: {
  inputPath: string;
  code: string;
  message: string;
}): ErrorResult {
  return {
    status: "error",
    inputPath,
    code,
    message,
  };
}

export function addDirectory(inputPath: string): AddDirectoryResult {
  const trimmed = inputPath.trim();
  if (!trimmed) {
    return createErrorResult({
      inputPath,
      code: "EMPTY_PATH",
      message: "Directory path cannot be empty",
    });
  }
  const resolved = resolveDirectoryPath(inputPath);
  let stat: fs.Stats;
  let canonical: string;
  try {
    stat = fs.statSync(resolved);
  } catch (err: any) {
    if (err?.code === "ENOENT") {
      return createErrorResult({
        inputPath,
        code: "NOT_FOUND",
        message: `Directory does not exist: ${trimmed}`,
      });
    }
    return createErrorResult({
      inputPath,
      code: "NOT_READABLE",
      message: `Directory is not readable: ${trimmed}`,
    });
  }
  if (!stat.isDirectory()) {
    return createErrorResult({
      inputPath,
      code: "NOT_A_DIRECTORY",
      message: `${formatDirectoryForDisplay(resolved)} is not a directory`,
    });
  }
  try {
    fs.accessSync(resolved, fs.constants.R_OK);
    canonical = getCanonicalPath(resolved);
  } catch {
    return createErrorResult({
      inputPath,
      code: "NOT_READABLE",
      message: `Directory is not readable: ${trimmed}`,
    });
  }
  const conflict = findSensitiveDirectoryConflict(canonical);
  if (conflict) {
    return createErrorResult({
      inputPath,
      code: "SENSITIVE_DIRECTORY",
      message: `Cannot add ${formatDirectoryForDisplay(canonical)} because it overlaps sensitive path ${formatDirectoryForDisplay(conflict)}`,
    });
  }
  const cwdCanonical = getCanonicalPath(process.cwd());
  if (isPathInDirectory(canonical, cwdCanonical)) {
    return createSkippedResult({
      inputPath,
      absolutePath: canonical,
      code: "ALREADY_IN_WORKSPACE",
    });
  }
  if (additionalDirectories.some((d) => isPathInDirectory(canonical, d) || isPathInDirectory(d, canonical))) {
    return createSkippedResult({
      inputPath,
      absolutePath: canonical,
      code: "ALREADY_ADDED",
    });
  }
  additionalDirectories.push(canonical);
  return {
    status: "added",
    inputPath,
    absolutePath: canonical,
    displayPath: formatDirectoryForDisplay(canonical),
  };
}

export function getAdditionalDirectories(): string[] {
  return [...additionalDirectories];
}

export function removeAdditionalDirectory(dirPath: string): boolean {
  if (!dirPath.trim()) {
    return false;
  }
  const canonical = getCanonicalPath(resolveDirectoryPath(dirPath));
  const index = additionalDirectories.findIndex((d) => areSamePath(canonical, d));
  if (index !== -1) {
    additionalDirectories.splice(index, 1);
    return true;
  }
  return false;
}

export function isPathInAdditionalDirs(filePath: string): boolean {
  const canonical = canonicalizeForLookup(filePath);
  return additionalDirectories.some((d) => isPathInDirectory(canonical, d));
}

export function isPathInWorkspace(filePath: string): boolean {
  const canonical = canonicalizeForLookup(filePath);
  if (currentPermissionMode === "plan" && isPlanPath({ filePath: canonical })) {
    return true;
  }
  return (
    isPathInDirectory(canonical, getCanonicalPath(process.cwd())) ||
    isPathInAdditionalDirs(canonical)
  );
}

export function getWorkspaceDirectories(): string[] {
  return [path.resolve(process.cwd()), ...getAdditionalDirectories()];
}

// Backward compatibility exports
export {
  SENSITIVE_DIRECTORIES as Ao,
  additionalDirectories as Po,
  currentPermissionMode as Io,
};
export function Mo(): void {}

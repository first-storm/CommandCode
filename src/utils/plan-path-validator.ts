import * as fs from "fs";
import * as os from "os";
import * as path from "path";

/**
 * Walks up the directory tree to find the nearest existing ancestor directory
 * and resolves its real path combined with the remaining relative path.
 */
export function resolveNearestAncestor(filePath: string): string | null {
  let currentDir = path.dirname(filePath);
  let relativePart = path.basename(filePath);

  while (currentDir !== path.dirname(currentDir)) {
    try {
      return path.join(fs.realpathSync(currentDir), relativePart);
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        (error as NodeJS.ErrnoException).code === "ENOENT"
      ) {
        relativePart = path.join(path.basename(currentDir), relativePart);
        currentDir = path.dirname(currentDir);
        continue;
      }
      return null;
    }
  }
  return null;
}

/**
 * Resolves symlinks for a path. If the target does not exist yet,
 * verifies it is not a symlink and resolves via the nearest ancestor.
 */
export function resolveSymlinks(filePath: string): string | null {
  try {
    return fs.realpathSync(filePath);
  } catch (error) {
    if (
      !(
        error instanceof Error &&
        "code" in error &&
        (error as NodeJS.ErrnoException).code === "ENOENT"
      )
    ) {
      return null;
    }
  }

  try {
    if (fs.lstatSync(filePath).isSymbolicLink()) {
      return null;
    }
  } catch {
    // Ignore lstat errors for non-existent target
  }

  return resolveNearestAncestor(filePath);
}

/**
 * Resolves the canonical path of the plans directory.
 */
export function resolvePlansDir(plansDir: string): string {
  try {
    return fs.realpathSync(plansDir);
  } catch {
    return plansDir;
  }
}

export interface IsPlanPathOptions {
  filePath?: string | null;
}

/**
 * Validates whether a file path points inside the Command Code plans directory (~/.commandcode/plans).
 */
export function isPlanPath({ filePath }: IsPlanPathOptions): boolean {
  if (!filePath || typeof filePath !== "string") {
    return false;
  }

  const home = os.homedir();
  const expandedPath = filePath.startsWith("~/")
    ? path.join(home, filePath.slice(2))
    : filePath;

  const resolved = resolveSymlinks(path.resolve(expandedPath));
  if (!resolved) {
    return false;
  }

  const plansDir = resolvePlansDir(path.join(home, ".commandcode", "plans"));
  return resolved.startsWith(plansDir + path.sep) || resolved === plansDir;
}

// Backward-compatible alias export & no-op initializer
export function No(): void {}

import * as path from "path";
import {
  getBundledSkillsDir,
  isBundledSkillPath,
  isSkillManifestFile,
} from "../skills/loader.ts";

/**
 * Formats a file path within bundled skills into a display-friendly `Skill(name)` format.
 */
export function formatBundledSkillPath(filePath: string): string | null {
  const bundledDir = getBundledSkillsDir();
  if (!bundledDir) {
    return null;
  }
  if (
    !isBundledSkillPath({
      filePath,
      bundledDir,
    })
  ) {
    return null;
  }

  const segments = path.relative(bundledDir, filePath).split(path.sep).filter(Boolean);
  const first = segments[0];
  if (first) {
    return `Skill(${segments.length === 2 && isSkillManifestFile(segments[1]) ? first : segments.join("/")})`;
  }
  return null;
}

/**
 * Converts an absolute or full path into a clean, relative path or tilde-abbreviated path for terminal display.
 */
export function toRelativePath(filePath: string): string {
  const formattedBundled = formatBundledSkillPath(filePath);
  if (formattedBundled) {
    return formattedBundled;
  }

  const cwd =
    (global as { COMMAND_CODE_CWD?: string }).COMMAND_CODE_CWD || process.cwd();
  const home = process.env.HOME || process.env.USERPROFILE || "";
  const relative = path.relative(cwd, filePath);

  if (relative.startsWith("..")) {
    if (home && filePath.startsWith(home)) {
      return filePath.replace(home, "~");
    }
    return filePath;
  }

  if (relative === "") {
    return path.basename(filePath);
  }

  return relative;
}

/**
 * Replaces absolute filesystem paths found in text (such as tool output or error messages)
 * with cleaner relative or tilde-abbreviated paths.
 */
export function replacePathsInText(text: string): string {
  if (!text || typeof text !== "string") {
    return text;
  }

  let result = text;
  // Replace Unix absolute paths
  result = result.replace(
    /\/(?:Users|home|opt|var|tmp|usr|etc)\/[^\s'"`,;)}\]]+/g,
    (match) => {
      if (path.isAbsolute(match)) {
        return toRelativePath(match);
      }
      return match;
    },
  );

  // Replace Windows absolute paths
  result = result.replace(/[A-Za-z]:\\[^\s'"`,;)}\]]+/g, (match) =>
    toRelativePath(match),
  );

  return result;
}

// Backward-compatible alias export & no-op initializer
export function Fb(): void {}

import { existsSync, readFileSync } from "fs";
import { fileURLToPath } from "url";
import { join, parse, dirname } from "path";

export interface PackageJson {
  name?: string;
  version?: string;
  description?: string;
  type?: string;
  bin?: Record<string, string> | string;
  main?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  [key: string]: unknown;
}

let cachedPackageJson: PackageJson | null = null;

/**
 * Traverses upwards from the module URL to locate and parse the nearest package.json.
 */
export function getPackageJson(): PackageJson {
  if (cachedPackageJson) {
    return cachedPackageJson;
  }
  const url = import.meta.url;
  const filePath = fileURLToPath(url);
  let currentDir = dirname(filePath);
  const { root } = parse(currentDir);

  while (true) {
    const pkgPath = join(currentDir, "package.json");
    if (existsSync(pkgPath)) {
      cachedPackageJson = JSON.parse(readFileSync(pkgPath, "utf8")) as PackageJson;
      return cachedPackageJson;
    }
    if (currentDir === root) {
      throw new Error("Could not find package.json");
    }
    currentDir = dirname(currentDir);
  }
}

/**
 * Returns the version string defined in package.json.
 */
export function getPackageVersion(): string {
  return getPackageJson().version || "unknown";
}

/**
 * Returns the package name defined in package.json.
 */
export function getPackageName(): string {
  return getPackageJson().name || "commandcode";
}

/**
 * Returns the dependencies record from package.json.
 */
export function getPackageDependencies(): Record<string, string> {
  return getPackageJson().dependencies || {};
}

// Backward-compatible alias export & no-op initializer
export function _o(): void {}

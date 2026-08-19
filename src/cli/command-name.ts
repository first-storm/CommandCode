import path from "path";
import { getPackageJson } from "../utils/package.ts";

export const DEFAULT_COMMAND_NAME = "cmd";

export function getBinNames(): string[] {
  const pkg = getPackageJson();
  if (pkg.bin && typeof pkg.bin === "object") {
    return Object.keys(pkg.bin);
  }
  if (pkg.bin && typeof pkg.bin === "string") {
    return [pkg.name || DEFAULT_COMMAND_NAME];
  }
  return [DEFAULT_COMMAND_NAME];
}

export function getInvokedCommandName(): string {
  try {
    const binNames = getBinNames();
    const invokedPath = process.argv[1];
    if (!invokedPath) {
      return binNames[0] || DEFAULT_COMMAND_NAME;
    }
    const basename = path.basename(invokedPath).replace(/\.(m?[jt]s|cjs)$/, "");
    if (binNames.includes(basename)) {
      return basename;
    }
    return binNames[0] || DEFAULT_COMMAND_NAME;
  } catch {
    return DEFAULT_COMMAND_NAME;
  }
}

// Backward compatibility exports
export const qS = DEFAULT_COMMAND_NAME;
export function WS(): void {}

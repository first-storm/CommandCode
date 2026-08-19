import fs from "fs";

export function isLocalDevelopmentBuild(): boolean {
  try {
    const scriptPath = process.argv[1];
    if (!scriptPath) {
      return false;
    }
    if (scriptPath.includes("/usr/local/bin/dmd")) {
      return true;
    }
    const realPath = fs.realpathSync(scriptPath);
    return (
      realPath.includes("/dist/index.mjs") && !realPath.includes("node_modules")
    );
  } catch {
    return false;
  }
}

// Backward compatibility exports
export function po(): void {}

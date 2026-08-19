import fs from "fs";
import os from "os";
import { execSync } from "child_process";
import {
  formatDirectoryForDisplay,
  getAdditionalDirectories,
} from "./additional-dirs.ts";

export function getCurrentWorkingDirectory(): string {
  return (global as Record<string, any>).COMMAND_CODE_CWD || process.cwd();
}

export function getCurrentDate(): string {
  return new Date().toISOString().split("T")[0];
}

export function getEnvironmentInfo(): string {
  return `${os.platform()}-${os.arch()}, Node.js ${process.version}`;
}

export function isCI(): boolean {
  return Boolean(
    process.env.CI ||
    process.env.CONTINUOUS_INTEGRATION ||
    process.env.BUILD_NUMBER ||
    process.env.GITHUB_ACTIONS ||
    process.env.GITLAB_CI ||
    process.env.CIRCLECI ||
    process.env.TRAVIS,
  );
}

export function isContainer(): boolean {
  try {
    if (fs.existsSync("/.dockerenv")) {
      return true;
    }
    if (fs.existsSync("/proc/1/cgroup")) {
      const cgroup = fs.readFileSync("/proc/1/cgroup", "utf8");
      return (
        cgroup.includes("docker") ||
        cgroup.includes("containerd") ||
        cgroup.includes("kubepods")
      );
    }
  } catch {}
  return false;
}

export function getRootDirectoryStructure(): string[] {
  const cwd = getCurrentWorkingDirectory();
  const ignoredDirs = new Set([
    "node_modules",
    "dist",
    "build",
    ".git",
    ".svn",
    ".hg",
    "coverage",
    ".nyc_output",
    ".cache",
    "tmp",
    "temp",
    ".next",
    ".nuxt",
    "out",
  ]);
  try {
    return fs
      .readdirSync(cwd, {
        withFileTypes: true,
      })
      .filter((dirent) => dirent.isDirectory())
      .filter((dirent) => !dirent.name.startsWith("."))
      .filter((dirent) => !ignoredDirs.has(dirent.name))
      .map((dirent) => dirent.name)
      .sort();
  } catch {
    return [];
  }
}

export function getAccessibleDirectoryStructure(): string[] {
  return [
    ...getRootDirectoryStructure(),
    ...getAdditionalDirectories().map(
      (dir) => `scope:${formatDirectoryForDisplay(dir)}`,
    ),
  ];
}

export function isGitRepository(): boolean {
  try {
    execSync("git rev-parse --git-dir", {
      stdio: "ignore",
      cwd: getCurrentWorkingDirectory(),
    });
    return true;
  } catch {
    return false;
  }
}

export function getCurrentBranch(): string {
  try {
    return execSync("git branch --show-current", {
      encoding: "utf8",
      cwd: getCurrentWorkingDirectory(),
      stdio: ["pipe", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

export function getMainBranch(): string {
  try {
    const remoteBranches = execSync("git branch -r", {
      encoding: "utf8",
      cwd: getCurrentWorkingDirectory(),
      stdio: ["pipe", "pipe", "ignore"],
    });
    if (remoteBranches.includes("origin/main")) {
      return "main";
    }
    if (remoteBranches.includes("origin/master")) {
      return "master";
    }
    return "main";
  } catch {
    return "";
  }
}

export function getGitStatus(): string {
  try {
    const output = execSync("git status --porcelain", {
      encoding: "utf8",
      cwd: getCurrentWorkingDirectory(),
      stdio: ["pipe", "pipe", "ignore"],
    }).trim();
    if (!output) {
      return "Working tree clean";
    }
    const lines = output.split("\n");
    const modified = lines.filter((line) => line.startsWith(" M")).length;
    const added = lines.filter((line) => line.startsWith("A ")).length;
    const deleted = lines.filter((line) => line.startsWith(" D")).length;
    const untracked = lines.filter((line) => line.startsWith("??")).length;
    const summary: string[] = [];
    if (modified > 0) {
      summary.push(`M ${modified}`);
    }
    if (added > 0) {
      summary.push(`A ${added}`);
    }
    if (deleted > 0) {
      summary.push(`D ${deleted}`);
    }
    if (untracked > 0) {
      summary.push(`?? ${untracked}`);
    }
    return summary.join(", ") || output;
  } catch {
    return "";
  }
}

export function getRecentCommits(): string[] {
  try {
    const log = execSync("git log --oneline -3", {
      encoding: "utf8",
      cwd: getCurrentWorkingDirectory(),
      stdio: ["pipe", "pipe", "ignore"],
    }).trim();
    if (log) {
      return log.split("\n");
    }
    return [];
  } catch {
    return [];
  }
}

export interface EnvironmentContext {
  workingDir: string;
  date: string;
  environment: string;
  structure: string[];
  isGitRepo: boolean;
  currentBranch: string;
  mainBranch: string;
  gitStatus: string;
  recentCommits: string[];
  additionalDirectories?: string[];
}

export function getEnvironmentContext(): EnvironmentContext {
  const isGit = isGitRepository();
  const additionalDirs = getAdditionalDirectories();
  return {
    workingDir: getCurrentWorkingDirectory(),
    date: getCurrentDate(),
    environment: getEnvironmentInfo(),
    structure: getAccessibleDirectoryStructure(),
    isGitRepo: isGit,
    currentBranch: isGit ? getCurrentBranch() : "",
    mainBranch: isGit ? getMainBranch() : "",
    gitStatus: isGit ? getGitStatus() : "",
    recentCommits: isGit ? getRecentCommits() : [],
    ...(additionalDirs.length > 0
      ? {
          additionalDirectories: additionalDirs,
        }
      : {}),
  };
}

// Backward compatibility exports
export function Fo(): void {}

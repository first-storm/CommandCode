import * as fs from "fs";
import * as path from "path";
import * as os from "os";

export const LOGS_DIR = path.join(os.homedir(), ".commandcode", "logs");
export const LOG_FILE = path.join(LOGS_DIR, "command.log");

export const CATEGORY_ICONS: Record<string, string> = {
  Startup: ">",
  CLI: "$",
  Config: "#",
  Auth: "@",
  Onboarding: "*",
  LearningAgent: "&",
  Import: "<",
  API: "~",
  Sessions: "+",
  Observer: "!",
  Flow: "^",
  Handler: ">",
  Helper: "-",
  Codex: "+",
  UI: "|",
  Hook: "%",
  ObserverAPI: "~",
  ContextEngine: "~",
  Updater: "^",
  MCP: "&",
  default: "-",
};

export let hasShownStartup = false;

export function getIcon(category: string): string {
  if (CATEGORY_ICONS[category]) {
    return CATEGORY_ICONS[category];
  }
  const prefix = category.split(":")[0];
  if (CATEGORY_ICONS[prefix]) {
    return CATEGORY_ICONS[prefix];
  }
  return CATEGORY_ICONS.default;
}

export function formatTime(date: Date): string {
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const seconds = date.getSeconds().toString().padStart(2, "0");
  const millis = date.getMilliseconds().toString().padStart(3, "0");
  return `${hours}:${minutes}:${seconds}.${millis}`;
}

export function parseMessage(message: string): {
  category: string;
  text: string;
} {
  const match = message.match(/^\[([^\]]+)\]\s*(.*)/);
  if (match) {
    return {
      category: match[1],
      text: match[2],
    };
  }
  return {
    category: "",
    text: message,
  };
}

export function showStartup(): void {
  if (!hasShownStartup) {
    hasShownStartup = true;
    try {
      fs.mkdirSync(LOGS_DIR, {
        recursive: true,
      });
      const now = new Date();
      const header = `
════════════════════════════════════════════════════════════════
  CommandCode Debug Log
  Started: ${now.toLocaleDateString()} ${formatTime(now)}
  Log: ${LOG_FILE}
════════════════════════════════════════════════════════════════

`;
      fs.appendFileSync(LOG_FILE, header, "utf-8");
    } catch {}
  }
}

export function dlog(message: string, data?: unknown): void {
  if (process.env.DEBUG === "true") {
    showStartup();
    try {
      const timeStr = formatTime(new Date());
      const { category, text } = parseMessage(message);
      let logLine: string;
      if (category) {
        logLine = `${timeStr}  ${getIcon(category)} ${`[${category}]`.padEnd(16)} ${text}`;
      } else {
        logLine = `${timeStr}  ${CATEGORY_ICONS.default} ${message}`;
      }
      if (data !== undefined) {
        logLine += `\n${(typeof data === "string" ? data : JSON.stringify(data, null, 2))
          .split("\n")
          .map((line) => `                        ${line}`)
          .join("\n")}`;
      }
      logLine += "\n";
      fs.appendFileSync(LOG_FILE, logLine, "utf-8");
    } catch {}
  }
}

export function dlogSection(title: string): void {
  if (process.env.DEBUG === "true") {
    showStartup();
    try {
      const line = `\n──── ${title} ${"─".repeat(Math.max(0, 50 - title.length))}\n`;
      fs.appendFileSync(LOG_FILE, line, "utf-8");
    } catch {}
  }
}

if (process.env.DEBUG === "true") {
  showStartup();
}

// Backward compatibility exports
export {
  LOGS_DIR as jn,
  LOG_FILE as qn,
  CATEGORY_ICONS as Bn,
  hasShownStartup as zn,
};
export function Jn(): void {}

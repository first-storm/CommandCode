import { AE, ME } from "./resize-flicker-debug.ts";

export function clearConsole(): void {
  try {
    ME?.();
    AE?.clearConsole?.();
  } catch {}
  process.stdout.write(
    process.platform === "win32" ? "\x1b[2J\x1b[0f" : "\x1b[2J\x1b[3J\x1b[H",
  );
}

// Backward-compatibility exports
export const NE = clearConsole;
export function RE(): void {
  try {
    ME?.();
  } catch {}
}

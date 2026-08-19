import { Command } from "commander";
import { mE as loginCommand } from "../../tui/auth/login.tsx";
import { EE as logoutCommand } from "../../tui/auth/logout.tsx";
import { statusCommand } from "./status.ts";

/**
 * Builds the `auth` command with `login`, `logout`, and `status` subcommands.
 */
export function createAuthCommand(): Command {
  return new Command("auth")
    .description("Manage authentication with Command Code")
    .addCommand(loginCommand)
    .addCommand(logoutCommand)
    .addCommand(statusCommand);
}

export const authCommand = createAuthCommand();

export default authCommand;

// Backward-compatible alias for module initialization in unrestored files
export function IE(): void {}
export { authCommand as IE_authCommand };

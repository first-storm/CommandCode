import React from "react";
import { Text } from "ink";
import terminalLink from "terminal-link";
import { BASE_COLORS } from "./colors.ts";

export interface TerminalLinkProps {
  url: string;
  text: string;
  dimColor?: boolean;
  color?: string;
  fallback?: boolean;
}

/**
 * Ink component to render clickable hyperlinks using OSC 8 escape sequences
 * with graceful fallback for unsupported terminals.
 */
export function TerminalLink({
  url,
  text,
  dimColor = false,
  color,
  fallback = true,
}: TerminalLinkProps): React.JSX.Element {
  let linkStr: string;

  try {
    if (typeof terminalLink === "function" && terminalLink.isSupported) {
      linkStr = terminalLink(text, url, {
        fallback: (t, u) => (fallback ? `${t} (${u})` : t),
      });
    } else {
      // OSC 8 hyperlink escape sequence: \x1b]8;;URL\x1b\TEXT\x1b]8;;\x1b\
      linkStr = `\x1b]8;;${url}\x1b\\${text}\x1b]8;;\x1b\\`;
    }
  } catch {
    linkStr = `\x1b]8;;${url}\x1b\\${text}\x1b]8;;\x1b\\`;
  }

  const resolvedColor = color ?? (dimColor ? BASE_COLORS.DIM : undefined);

  return (
    <Text dimColor={dimColor && !color} color={resolvedColor}>
      {linkStr}
    </Text>
  );
}

export default TerminalLink;

// Backward-compatibility aliases for unrestored modules
export { TerminalLink as Zr };
export function no(): void {}

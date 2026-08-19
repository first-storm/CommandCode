import chalk from "chalk";
import stripAnsi from "strip-ansi";
import pc from "picocolors";
import { BASE_COLORS } from "../colors.ts";

export const dimColorFormatter = chalk.hex(BASE_COLORS.DIM);

/**
 * Renders placeholder text with an optional inverted cursor block on the first character.
 */
export function renderPlaceholder(placeholder: string, showCursor: boolean): string {
  if (showCursor) {
    if (placeholder.length === 0) {
      return pc.inverse(" ");
    }
    return pc.inverse(placeholder[0]) + dimColorFormatter(placeholder.slice(1));
  }
  return dimColorFormatter(placeholder);
}

/**
 * Renders the input string with an inverted cursor highlight at the given cursor position.
 */
export function renderValue(value: string, cursor: number, showCursor: boolean): string {
  if (!showCursor) {
    return value;
  }
  if (value.length === 0) {
    return pc.inverse(" ");
  }

  let result = "";
  for (let i = 0; i < value.length; i++) {
    if (i === cursor) {
      if (value[i] === "\n") {
        result += `${pc.inverse(" ")}\n`;
      } else {
        result += pc.inverse(value[i]);
      }
    } else {
      result += value[i];
    }
  }

  if (cursor === value.length) {
    result += pc.inverse(" ");
  }

  return result;
}

/**
 * Word-wraps text to fit terminal column width while preserving a uniform indentation on wrapped lines.
 */
export function wrapWithIndent(text: string, columns: number, indent: number): string {
  if (columns <= indent) {
    return text;
  }

  const indentStr = " ".repeat(indent);
  const availableSubsequentWidth = columns - indent;
  const firstLineWidth = columns;

  if (stripAnsi(text).length <= firstLineWidth) {
    return text;
  }

  const tokens = text.split(/(\s+)/);
  let result = "";
  let currentLineLength = 0;
  let isFirstLine = true;

  for (const token of tokens) {
    const tokenLength = stripAnsi(token).length;
    const maxLineLength = isFirstLine ? firstLineWidth : availableSubsequentWidth;

    if (currentLineLength + tokenLength > maxLineLength && currentLineLength > 0) {
      result += `\n${indentStr}`;
      currentLineLength = indent;
      isFirstLine = false;
    }

    result += token;
    currentLineLength += tokenLength;

    if (token.includes("\n")) {
      const afterNewline = token.substring(token.lastIndexOf("\n") + 1);
      currentLineLength = stripAnsi(afterNewline).length;
      isFirstLine = true;
    }
  }

  return result;
}

/**
 * Computes the final display string (placeholder or actual value) for the text input.
 */
export function getDisplayValue(
  value: string,
  placeholder: string,
  cursor: number,
  showCursor: boolean,
  focus: boolean,
): string {
  const shouldShowCursor = focus && showCursor;
  if (placeholder && value.length === 0) {
    return renderPlaceholder(placeholder, shouldShowCursor);
  }
  return renderValue(value, cursor, shouldShowCursor);
}

/**
 * Returns a masked representation of the input text if a mask character is provided (e.g. for passwords).
 */
export function getMaskedValue(value: string, mask?: string): string {
  if (mask) {
    return mask.repeat(value.length);
  }
  return value;
}

/**
 * Renders line numbers for multiline text blocks.
 */
export function renderLineNumbers(text: string, startLine = 1): string {
  const lines = text.split("\n");
  const maxLineNumWidth = String(startLine + lines.length - 1).length;
  return lines
    .map((line, idx) => {
      const lineNum = String(startLine + idx).padStart(maxLineNumWidth, " ");
      return `${dimColorFormatter(lineNum)} ${line}`;
    })
    .join("\n");
}

// Backward-compatibility aliases for unrestored modules
export { dimColorFormatter as Mr };
export function Dr(): void {}

export const Go = 2;
export const Vo = 10;
export const Qo = 10;
export const Ko = 10;
export const Yo = 20;
export const Jo = 4;
export const Xo = 100;
export const Zo = 100;
export const es = 50;
export const ts = 100;
export const ns = 100;
export const rs = 60;
export const os = 80;
export const ss = 2;
export const as = 100000;
export const ls = 50000;
export const cs = 25000;
export const us = 1000;

export const DEFAULT_MAX_VISUAL_LINES = Go;
export const DEFAULT_PADDING = Jo;
export const DEFAULT_MAX_COMMAND_LENGTH = Xo;
export const DEFAULT_MAX_PATH_LENGTH = rs;
export const DEFAULT_MAX_FEED_LENGTH = os;
export const DEFAULT_MAX_COLLAPSED_FILES = ss;

export interface TruncateVisualLinesOptions {
  output: string;
  maxVisualLines?: number;
  padding?: number;
  maxChars?: number;
}

export interface TruncateVisualLinesResult {
  text: string;
  isTruncated: boolean;
  remainingLines: number;
}

export function dedentText(text: string): string {
  const lines = text.split("\n");
  let minIndent = Infinity;
  for (const line of lines) {
    if (line.trim().length === 0) {
      continue;
    }
    const indent = line.length - line.trimStart().length;
    if (indent > 0 && indent < minIndent) {
      minIndent = indent;
    }
  }
  if (minIndent === Infinity || minIndent === 0) {
    return text;
  }
  return lines
    .map((line) => {
      if (line.trim().length === 0) {
        return line;
      }
      if (line.length - line.trimStart().length >= minIndent) {
        return line.slice(minIndent);
      }
      return line;
    })
    .join("\n");
}

export function getEffectiveWidth({ padding = Jo }: { padding?: number } = {}): number {
  let width = 80;
  if (process.stdout.columns) {
    width = process.stdout.columns;
  } else if (process.stderr.columns) {
    width = process.stderr.columns;
  } else if (process.env.COLUMNS) {
    width = Number(process.env.COLUMNS);
  }
  return Math.max(40, width - padding);
}

export function truncateString({ text, maxChars }: { text: string; maxChars: number }): string {
  if (text.length <= maxChars) {
    return text;
  }
  if (maxChars <= 3) {
    return text.slice(0, maxChars);
  }
  return `${text.slice(0, maxChars - 3)}...`;
}

export function truncateCommand({ command }: { command: string }): string {
  const sanitized = command
    .replace(/\/Users\/[^/]+/g, "~")
    .replace(/\/home\/[^/]+/g, "~")
    .replace(/C:\\Users\\[^\\]+/g, "~");
  if (sanitized.length <= Xo) {
    return sanitized;
  }
  if (sanitized.includes(" && ")) {
    const firstPart = sanitized.split(" && ")[0].trim();
    if (firstPart.length <= Xo - 5) {
      return `${firstPart} && ...`;
    }
    return truncateString({
      text: firstPart,
      maxChars: Xo,
    });
  }
  return truncateString({
    text: sanitized,
    maxChars: Xo,
  });
}

export function truncateToVisualLines({
  output,
  maxVisualLines = Go,
  padding = Jo,
  maxChars,
}: TruncateVisualLinesOptions): TruncateVisualLinesResult {
  const effectiveWidth = getEffectiveWidth({ padding });
  const charLimit = maxChars ?? maxVisualLines * effectiveWidth;
  const lines = output
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\u00A0/g, " ")
    .trim()
    .split("\n");

  let visualLineCount = 0;
  let splitIndex = lines.length;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().length === 0) {
      continue;
    }
    const linesNeeded = Math.max(1, Math.ceil(line.length / effectiveWidth));
    if (visualLineCount + linesNeeded > maxVisualLines) {
      splitIndex = Math.max(1, i);
      break;
    }
    visualLineCount += linesNeeded;
  }

  const isTruncated = splitIndex < lines.length;
  const remainingLines = lines
    .slice(splitIndex)
    .reduce((acc, line) => acc + Math.max(1, Math.ceil(line.length / effectiveWidth)), 0);
  const truncatedText = lines
    .slice(0, splitIndex)
    .filter((line) => line.trim().length > 0)
    .join("\n");

  if (truncatedText.length > charLimit) {
    const trimmed = truncatedText.slice(0, charLimit - 3).trimEnd();
    const lastNewline = trimmed.lastIndexOf("\n");
    const resultText = lastNewline > 0 ? trimmed.slice(0, lastNewline) : trimmed;
    return {
      text: isTruncated ? resultText : `${resultText}...`,
      isTruncated: true,
      remainingLines,
    };
  }

  return {
    text: truncatedText,
    isTruncated,
    remainingLines,
  };
}

// Backward-compatibility export
export function ms(): void {}

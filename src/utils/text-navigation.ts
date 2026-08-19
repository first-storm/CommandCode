export const WORD_BOUNDARY_REGEX = /\s|[(){}[\]<>.,;:'"!?+\-=*/\\|&%^$#@~`]/;

export function isWordBoundary(char: string): boolean {
  return !char || char.length === 0 || WORD_BOUNDARY_REGEX.test(char);
}

export function findPreviousWordBoundary(text: string, cursor: number): number {
  if (!text || cursor <= 0) {
    return 0;
  }
  let pos = Math.min(cursor, text.length);
  while (pos > 0 && isWordBoundary(text[pos - 1] || "")) {
    pos--;
  }
  while (pos > 0 && !isWordBoundary(text[pos - 1] || "")) {
    pos--;
  }
  return pos;
}

export function findNextWordBoundary(text: string, cursor: number): number {
  if (!text) {
    return 0;
  }
  if (cursor >= text.length) {
    return text.length;
  }
  let pos = Math.max(0, cursor);
  while (pos < text.length && isWordBoundary(text[pos] || "")) {
    pos++;
  }
  while (pos < text.length && !isWordBoundary(text[pos] || "")) {
    pos++;
  }
  return pos;
}

export function deleteWordBackwards(
  text: string,
  cursor: number,
): { text: string; cursor: number } {
  if (!text || cursor <= 0) {
    return {
      text: text || "",
      cursor: 0,
    };
  }
  const boundary = findPreviousWordBoundary(text, cursor);
  return {
    text: text.slice(0, boundary) + text.slice(cursor),
    cursor: boundary,
  };
}

export function clampCursor(cursor: number, max: number): number {
  return Math.max(0, Math.min(cursor, max));
}

export function findLineStart(text: string, cursor: number): number {
  if (!text || cursor <= 0) {
    return 0;
  }
  for (let i = Math.min(cursor, text.length) - 1; i >= 0; i--) {
    if (text[i] === "\n") {
      return i + 1;
    }
  }
  return 0;
}

export function findLineEnd(text: string, cursor: number): number {
  if (!text) {
    return 0;
  }
  if (cursor >= text.length) {
    return text.length;
  }
  for (let i = Math.max(0, cursor); i < text.length; i++) {
    if (text[i] === "\n") {
      return i;
    }
  }
  return text.length;
}

export function moveCursorUp(text: string, cursor: number): number {
  if (!text) {
    return 0;
  }
  const lineStart = findLineStart(text, cursor);
  if (lineStart === 0) {
    return cursor;
  }
  const colOffset = cursor - lineStart;
  const prevLineEnd = lineStart - 1;
  const prevLineStart = findLineStart(text, prevLineEnd);
  const prevLineLength = prevLineEnd - prevLineStart;
  return prevLineStart + Math.min(colOffset, prevLineLength);
}

export function moveCursorDown(text: string, cursor: number): number {
  if (!text) {
    return 0;
  }
  const lineStart = findLineStart(text, cursor);
  const lineEnd = findLineEnd(text, cursor);
  if (lineEnd === text.length) {
    return cursor;
  }
  const colOffset = cursor - lineStart;
  const nextLineStart = lineEnd + 1;
  const nextLineEnd = findLineEnd(text, nextLineStart);
  const nextLineLength = nextLineEnd - nextLineStart;
  return nextLineStart + Math.min(colOffset, nextLineLength);
}

export function insertTextAt(
  text: string,
  cursor: number,
  insertText: string,
): { text: string; cursor: number } {
  const safeText = text || "";
  const clamped = clampCursor(cursor, safeText.length);
  return {
    text: safeText.slice(0, clamped) + insertText + safeText.slice(clamped),
    cursor: clamped + insertText.length,
  };
}

export function deleteCharBefore(
  text: string,
  cursor: number,
): { text: string; cursor: number } {
  if (!text || cursor <= 0) {
    return {
      text: text || "",
      cursor: 0,
    };
  }
  return {
    text: text.slice(0, cursor - 1) + text.slice(cursor),
    cursor: cursor - 1,
  };
}

export function deleteCharAt(
  text: string,
  cursor: number,
): { text: string; cursor: number } {
  if (!text || cursor >= text.length) {
    return {
      text: text || "",
      cursor,
    };
  }
  return {
    text: text.slice(0, cursor) + text.slice(cursor + 1),
    cursor,
  };
}

// Backward-compatibility aliases
export { WORD_BOUNDARY_REGEX as Yn };
export function nr(): void {}

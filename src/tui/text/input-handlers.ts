import { Key } from "ink";
import {
  isCtrlA,
  isCtrlE,
  isCtrlK,
  isCtrlU,
  isDeleteWordSequence,
  isEndSequence,
  isForwardDeleteSequence,
  isHomeSequence,
  isWordLeftSequence,
  isWordRightSequence,
  KeyDescriptor,
} from "../../utils/keyboard-sequences.ts";
import {
  deleteCharAt,
  deleteCharBefore,
  deleteWordBackwards,
  findLineEnd,
  findLineStart,
  findNextWordBoundary,
  findPreviousWordBoundary,
  insertTextAt,
  moveCursorDown,
  moveCursorUp,
} from "../../utils/text-navigation.ts";

export const BRACKETED_PASTE_START = "\x1b[200~";
export const BRACKETED_PASTE_END = "\x1b[201~";

export interface InputHandlerResult {
  value: string;
  cursor: number;
  handled: boolean;
}

export interface ProcessBracketedPasteParams {
  input: string;
  value: string;
  cursor: number;
}

/**
 * Strips bracketed paste escape delimiters from input text if present.
 */
export function stripBracketedPaste(input: string): string | null {
  if (input.includes(BRACKETED_PASTE_START) || input.includes(BRACKETED_PASTE_END)) {
    return input.replaceAll(BRACKETED_PASTE_START, "").replaceAll(BRACKETED_PASTE_END, "");
  }
  return null;
}

/**
 * Processes bracketed paste sequences in raw input.
 */
export function processBracketedPasteInput({
  input,
  value,
  cursor,
}: ProcessBracketedPasteParams): InputHandlerResult {
  const cleanInput = stripBracketedPaste(input);
  if (cleanInput === null) {
    return {
      value,
      cursor,
      handled: false,
    };
  }
  if (cleanInput.length === 0) {
    return {
      value,
      cursor,
      handled: true,
    };
  }
  const result = insertTextAt(value, cursor, cleanInput);
  return {
    value: result.text,
    cursor: result.cursor,
    handled: true,
  };
}

export function processWordLeft(value: string, cursor: number): InputHandlerResult {
  return {
    value,
    cursor: findPreviousWordBoundary(value, cursor),
    handled: true,
  };
}

export function processWordRight(value: string, cursor: number): InputHandlerResult {
  return {
    value,
    cursor: findNextWordBoundary(value, cursor),
    handled: true,
  };
}

export function processLineStart(value: string, cursor: number): InputHandlerResult {
  return {
    value,
    cursor: findLineStart(value, cursor),
    handled: true,
  };
}

export function processLineEnd(value: string, cursor: number): InputHandlerResult {
  return {
    value,
    cursor: findLineEnd(value, cursor),
    handled: true,
  };
}

export function processDeleteWord(value: string, cursor: number): InputHandlerResult {
  const result = deleteWordBackwards(value, cursor);
  return {
    value: result.text,
    cursor: result.cursor,
    handled: true,
  };
}

export function processDeleteToEnd(value: string, cursor: number): InputHandlerResult {
  const lineEnd = findLineEnd(value, cursor);
  return {
    value: value.slice(0, cursor) + value.slice(lineEnd),
    cursor,
    handled: true,
  };
}

export function processDeleteToStart(value: string, cursor: number): InputHandlerResult {
  const lineStart = findLineStart(value, cursor);
  return {
    value: value.slice(0, lineStart) + value.slice(cursor),
    cursor: lineStart,
    handled: true,
  };
}

export function processForwardDelete(value: string, cursor: number): InputHandlerResult {
  const result = deleteCharAt(value, cursor);
  return {
    value: result.text,
    cursor: result.cursor,
    handled: true,
  };
}

export function processBackspace(value: string, cursor: number): InputHandlerResult {
  const result = deleteCharBefore(value, cursor);
  return {
    value: result.text,
    cursor: result.cursor,
    handled: true,
  };
}

export function processCursorLeft(
  value: string,
  cursor: number,
  showCursor?: boolean,
): InputHandlerResult {
  if (showCursor) {
    if (cursor <= 0) {
      return {
        value,
        cursor,
        handled: true,
      };
    }
    return {
      value,
      cursor: cursor - 1,
      handled: true,
    };
  }
  return {
    value,
    cursor,
    handled: true,
  };
}

export function processCursorRight(
  value: string,
  cursor: number,
  showCursor?: boolean,
): InputHandlerResult {
  if (showCursor) {
    if (cursor >= value.length) {
      return {
        value,
        cursor,
        handled: true,
      };
    }
    return {
      value,
      cursor: cursor + 1,
      handled: true,
    };
  }
  return {
    value,
    cursor,
    handled: true,
  };
}

export function processCursorUp(
  value: string,
  cursor: number,
  showCursor?: boolean,
): InputHandlerResult {
  if (showCursor) {
    return {
      value,
      cursor: moveCursorUp(value, cursor),
      handled: true,
    };
  }
  return {
    value,
    cursor,
    handled: true,
  };
}

export function processCursorDown(
  value: string,
  cursor: number,
  showCursor?: boolean,
): InputHandlerResult {
  if (showCursor) {
    return {
      value,
      cursor: moveCursorDown(value, cursor),
      handled: true,
    };
  }
  return {
    value,
    cursor,
    handled: true,
  };
}

export function processCharacterInput(
  value: string,
  cursor: number,
  input: string,
): InputHandlerResult {
  const sanitized = input.replace(/[\x00-\x09\x0B\x0C\x0E-\x1F\x7F]|\x1b.*/g, "");
  if (sanitized.length === 0) {
    return {
      value,
      cursor,
      handled: false,
    };
  }
  const result = insertTextAt(value, cursor, sanitized);
  return {
    value: result.text,
    cursor: result.cursor,
    handled: true,
  };
}

/**
 * Handles raw escape sequences and control key sequences from stdin.
 */
export function processRawInput(
  sequence: string,
  value: string,
  cursor: number,
): InputHandlerResult {
  if (isWordLeftSequence(sequence)) {
    return processWordLeft(value, cursor);
  }
  if (isWordRightSequence(sequence)) {
    return processWordRight(value, cursor);
  }
  if (isHomeSequence(sequence)) {
    return processLineStart(value, cursor);
  }
  if (isEndSequence(sequence)) {
    return processLineEnd(value, cursor);
  }
  if (isCtrlA(sequence)) {
    return processLineStart(value, cursor);
  }
  if (isCtrlE(sequence)) {
    return processLineEnd(value, cursor);
  }
  if (isDeleteWordSequence(sequence)) {
    return processDeleteWord(value, cursor);
  }
  if (isCtrlK(sequence)) {
    return processDeleteToEnd(value, cursor);
  }
  if (isCtrlU(sequence)) {
    return processDeleteToStart(value, cursor);
  }
  if (isForwardDeleteSequence(sequence)) {
    return processForwardDelete(value, cursor);
  }
  return {
    value,
    cursor,
    handled: false,
  };
}

/**
 * Determines whether a key combination should be ignored by the text input.
 */
export function isIgnoredKey(input: string, key: KeyDescriptor | Key): boolean {
  return (
    (Boolean(key.ctrl) && input === "c") ||
    Boolean(key.tab) ||
    (Boolean(key.shift) && Boolean(key.tab))
  );
}

/**
 * Dispatches key events from Ink's useInput hook.
 */
export function processInkInput(
  input: string,
  key: Key,
  value: string,
  cursor: number,
  showCursor?: boolean,
): InputHandlerResult {
  const metaKey = key.meta;

  // Alt/Meta key combinations
  if (metaKey && key.leftArrow) {
    return processLineStart(value, cursor);
  }
  if (metaKey && key.rightArrow) {
    return processLineEnd(value, cursor);
  }
  if (metaKey && input === "b") {
    return processWordLeft(value, cursor);
  }
  if (metaKey && input === "f") {
    return processWordRight(value, cursor);
  }

  // Ctrl key combinations
  if (key.ctrl && input === "a") {
    return processLineStart(value, cursor);
  }
  if (key.ctrl && input === "e") {
    return processLineEnd(value, cursor);
  }
  if (key.ctrl && input === "w") {
    return processDeleteWord(value, cursor);
  }
  if (key.ctrl && input === "k") {
    return processDeleteToEnd(value, cursor);
  }
  if (key.ctrl && input === "u") {
    return processDeleteToStart(value, cursor);
  }

  // Navigation arrow keys
  if (key.leftArrow) {
    return processCursorLeft(value, cursor, showCursor);
  }
  if (key.rightArrow) {
    return processCursorRight(value, cursor, showCursor);
  }
  if (key.upArrow) {
    return processCursorUp(value, cursor, showCursor);
  }
  if (key.downArrow) {
    return processCursorDown(value, cursor, showCursor);
  }

  // Backspace / Delete
  if (key.backspace || key.delete) {
    return processBackspace(value, cursor);
  }

  // Normal text typing
  if (!key.ctrl && !metaKey && input.length > 0) {
    return processCharacterInput(value, cursor, input);
  }

  return {
    value,
    cursor,
    handled: false,
  };
}

// Backward-compatibility aliases for unrestored modules
export {
  BRACKETED_PASTE_START as er,
  BRACKETED_PASTE_END as tr,
};

export function ar(): void {}

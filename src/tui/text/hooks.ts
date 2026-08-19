import { useRef, useEffect, useState, useCallback, MutableRefObject } from "react";
import { useInput, Key } from "ink";
import {
  isIgnoredKey,
  processBracketedPasteInput,
  processInkInput,
  processRawInput,
  InputHandlerResult,
} from "./input-handlers.ts";
import {
  consumeBufferedInput,
  hasBufferedInput,
  stopEarlyInputCapture,
} from "../../utils/early-input-buffer.ts";
import { clampCursor } from "../../utils/text-navigation.ts";

export interface UseCursorStateOptions {
  value?: string;
  focus?: boolean;
  showCursor?: boolean;
  initialCursor?: number;
}

export interface UseCursorStateReturn {
  cursor: number;
  setCursor: (cursor: number) => void;
  cursorRef: MutableRefObject<number>;
}

/**
 * Manages the cursor index for a text input component.
 */
export function useCursorState({
  value,
  focus,
  showCursor,
  initialCursor,
}: UseCursorStateOptions): UseCursorStateReturn {
  const [cursor, setCursorInternal] = useState(initialCursor ?? (value || "").length);
  const cursorRef = useRef(cursor);
  const prevValueRef = useRef(value);

  useEffect(() => {
    cursorRef.current = cursor;
  }, [cursor]);

  useEffect(() => {
    const prevValue = prevValueRef.current;
    prevValueRef.current = value;

    if (value === prevValue || !focus || !showCursor) {
      return;
    }

    const length = (value || "").length;
    if (cursor > length) {
      setCursorInternal(length);
      cursorRef.current = length;
    }
  }, [value, focus, showCursor, cursor]);

  const setCursor = useCallback((newCursor: number) => {
    setCursorInternal(newCursor);
    cursorRef.current = newCursor;
  }, []);

  return {
    cursor,
    setCursor,
    cursorRef,
  };
}

export interface UseRawStdinHandlerOptions {
  focus?: boolean;
  valueRef: MutableRefObject<string>;
  cursorRef: MutableRefObject<number>;
  onUpdate: (value: string, cursor: number) => void;
  setHandled: (handled: boolean) => void;
  stripBracketedPaste?: boolean;
}

/**
 * Attaches a raw data listener to process.stdin to capture multi-byte escape sequences,
 * bracketed paste events, and early-buffered input.
 */
export function useRawStdinHandler({
  focus,
  valueRef,
  cursorRef,
  onUpdate,
  setHandled,
  stripBracketedPaste = false,
}: UseRawStdinHandlerOptions): void {
  const earlyConsumedRef = useRef(false);

  useEffect(() => {
    if (!focus) {
      return;
    }

    const stdin = process.stdin;

    const emitResult = (result: InputHandlerResult) => {
      setHandled(true);
      const clamped = clampCursor(result.cursor, result.value.length);
      onUpdate(result.value, clamped);
      setTimeout(() => setHandled(false), 0);
    };

    const handleRawData = (data: Buffer | string) => {
      const rawStr = data.toString();

      if (stripBracketedPaste) {
        const pasteResult = processBracketedPasteInput({
          input: rawStr,
          value: valueRef.current,
          cursor: cursorRef.current,
        });
        if (pasteResult.handled) {
          emitResult(pasteResult);
          return;
        }
      }

      const rawResult = processRawInput(rawStr, valueRef.current, cursorRef.current);
      if (rawResult.handled) {
        emitResult(rawResult);
      }
    };

    stdin.on("data", handleRawData);

    // Consume any early captured input
    if (!earlyConsumedRef.current && hasBufferedInput()) {
      earlyConsumedRef.current = true;
      const buffered = consumeBufferedInput();
      if (buffered) {
        handleRawData(Buffer.from(buffered));
      }
    }

    stopEarlyInputCapture();

    return () => {
      stdin.off("data", handleRawData);
    };
  }, [focus, valueRef, cursorRef, onUpdate, setHandled, stripBracketedPaste]);
}

export interface UseInkInputHandlerOptions {
  focus?: boolean;
  showCursor?: boolean;
  valueRef: MutableRefObject<string>;
  cursorRef: MutableRefObject<number>;
  isHandledByStdin: () => boolean;
  onUpdate: (value: string, cursor: number) => void;
  onSubmit?: (value: string) => void;
}

/**
 * Handles Ink standard keyboard input events.
 */
export function useInkInputHandler({
  focus,
  showCursor,
  valueRef,
  cursorRef,
  isHandledByStdin,
  onUpdate,
  onSubmit,
}: UseInkInputHandlerOptions): void {
  useInput(
    (input: string, key: Key) => {
      if (isHandledByStdin()) {
        return;
      }

      if (isIgnoredKey(input, key)) {
        return;
      }

      if (key.return) {
        onSubmit?.(valueRef.current);
        return;
      }

      const result = processInkInput(
        input,
        key,
        valueRef.current,
        cursorRef.current,
        showCursor,
      );

      if (!result.handled) {
        return;
      }

      const clamped = clampCursor(result.cursor, result.value.length);
      onUpdate(result.value, clamped);
    },
    {
      isActive: focus,
    },
  );
}

/**
 * Keeps a ref synchronized with the latest value across renders.
 */
export function useSyncedRef<T>(value: T): MutableRefObject<T> {
  const ref = useRef<T>(value);
  ref.current = value;
  return ref;
}

export interface UseTextInputOptions {
  value: string;
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  onCursorChange?: (cursor: number) => void;
  focus?: boolean;
  showCursor?: boolean;
  initialCursor?: number;
  history?: string[];
}

export interface UseTextInputReturn {
  value: string;
  cursor: number;
  setCursor: (cursor: number) => void;
  setValue: (value: string) => void;
  historyIndex: number;
}

/**
 * High-level hook for text input components with history navigation.
 */
export function useTextInput({
  value,
  onChange,
  onSubmit,
  onCursorChange,
  focus = true,
  showCursor = true,
  initialCursor,
  history = [],
}: UseTextInputOptions): UseTextInputReturn {
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [savedDraft, setSavedDraft] = useState("");
  const { cursor, setCursor, cursorRef } = useCursorState({
    value,
    focus,
    showCursor,
    initialCursor,
  });

  const valueRef = useSyncedRef(value);
  const onChangeRef = useSyncedRef(onChange);

  useEffect(() => {
    onCursorChange?.(cursor);
  }, [cursor, onCursorChange]);

  const handleUpdate = useCallback(
    (newValue: string, newCursor: number) => {
      setCursor(newCursor);
      if (newValue !== valueRef.current) {
        onChangeRef.current?.(newValue);
        valueRef.current = newValue;
      }
    },
    [setCursor, valueRef, onChangeRef],
  );

  return {
    value,
    cursor,
    setCursor,
    setValue: (val: string) => handleUpdate(val, val.length),
    historyIndex,
  };
}

// Backward-compatibility aliases for unrestored modules
export function Rr(): void {}

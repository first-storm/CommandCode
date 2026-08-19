import React, { useRef, useCallback, useEffect, MutableRefObject } from "react";
import { Text, useStdout } from "ink";
import pc from "picocolors";
import {
  useCursorState,
  useInkInputHandler,
  useRawStdinHandler,
  useSyncedRef,
} from "./hooks.ts";
import {
  getDisplayValue,
  getMaskedValue,
  wrapWithIndent,
} from "./render-utils.ts";

export const PREFIX_COLORS: Record<string, (text: string) => string> = {
  white: pc.white,
  green: pc.green,
  red: pc.red,
  blue: pc.blue,
  yellow: pc.yellow,
  cyan: pc.cyan,
  magenta: pc.magenta,
  gray: pc.gray,
  grey: pc.gray,
};

export interface TextInputProps {
  value: string;
  placeholder?: string;
  focus?: boolean;
  mask?: string;
  showCursor?: boolean;
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  onCursorChange?: (cursor: number) => void;
  prefix?: string;
  prefixColor?: keyof typeof PREFIX_COLORS | string;
  stripBracketedPaste?: boolean;
  initialCursor?: number;
}

/**
 * Creates an update callback for raw stdin input handling.
 */
export function createStdinUpdateHandler(
  setCursor: (cursor: number) => void,
  valueRef: MutableRefObject<string>,
  onChangeRef: MutableRefObject<((value: string) => void) | undefined>,
): (newValue: string, newCursor: number) => void {
  return (newValue: string, newCursor: number) => {
    setCursor(newCursor);
    if (newValue !== valueRef.current) {
      onChangeRef.current?.(newValue);
      valueRef.current = newValue;
    }
  };
}

/**
 * Creates an update callback for standard Ink input handling.
 */
export function createInkUpdateHandler(
  setCursor: (cursor: number) => void,
  valueRef: MutableRefObject<string>,
  onChangeRef: MutableRefObject<((value: string) => void) | undefined>,
): (newValue: string, newCursor: number) => void {
  return (newValue: string, newCursor: number) => {
    setCursor(newCursor);
    if (newValue !== valueRef.current) {
      onChangeRef.current?.(newValue);
      valueRef.current = newValue;
    }
  };
}

/**
 * Interactive React Ink text input component supporting placeholder text,
 * custom prefix styling, cursor movement, bracketed paste, and word wrapping.
 */
export function TextInput({
  value,
  placeholder = "",
  focus = true,
  mask,
  showCursor = true,
  onChange,
  onSubmit,
  onCursorChange,
  prefix = "",
  prefixColor,
  stripBracketedPaste = false,
  initialCursor,
}: TextInputProps): React.JSX.Element {
  const isHandledByStdinRef = useRef(false);
  const valueRef = useSyncedRef(value);
  const onChangeRef = useSyncedRef(onChange);

  const { cursor, setCursor, cursorRef } = useCursorState({
    value,
    focus,
    showCursor,
    initialCursor,
  });

  useEffect(() => {
    onCursorChange?.(cursor);
  }, [cursor, onCursorChange]);

  const handleStdinUpdate = useCallback(
    createStdinUpdateHandler(setCursor, valueRef, onChangeRef),
    [setCursor, valueRef, onChangeRef],
  );

  const handleInkUpdate = useCallback(
    createInkUpdateHandler(setCursor, valueRef, onChangeRef),
    [setCursor, valueRef, onChangeRef],
  );

  const setHandled = useCallback((handled: boolean) => {
    isHandledByStdinRef.current = handled;
  }, []);

  const isHandledByStdin = useCallback(() => isHandledByStdinRef.current, []);

  useRawStdinHandler({
    focus,
    valueRef,
    cursorRef,
    onUpdate: handleStdinUpdate,
    setHandled,
    stripBracketedPaste,
  });

  useInkInputHandler({
    focus,
    showCursor,
    valueRef,
    cursorRef,
    isHandledByStdin,
    onUpdate: handleInkUpdate,
    onSubmit,
  });

  const { stdout } = useStdout();
  const columns = stdout?.columns ?? 80;
  const maskedValue = getMaskedValue(value, mask);
  const prefixFormatter = prefixColor ? PREFIX_COLORS[prefixColor] : undefined;
  const formattedPrefix = prefix
    ? prefixFormatter
      ? prefixFormatter(prefix)
      : prefix
    : "";
  const displayBody = getDisplayValue(
    maskedValue,
    placeholder,
    cursor,
    showCursor,
    focus,
  );
  const wrappedContent = wrapWithIndent(
    formattedPrefix + displayBody,
    columns,
    prefix?.length ?? 0,
  );

  return <Text wrap="wrap">{wrappedContent}</Text>;
}

export default TextInput;

// Backward-compatibility aliases for unrestored modules
export {
  PREFIX_COLORS as Lr,
};

export function Or(): void {}

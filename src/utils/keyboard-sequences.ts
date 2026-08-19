export const CTRL_KEYS = {
  CTRL_A: 1,
  CTRL_B: 2,
  CTRL_E: 5,
  CTRL_F: 6,
  CTRL_G: 7,
  CTRL_K: 11,
  CTRL_U: 21,
  CTRL_W: 23,
} as const;

export const ALT_KEYS = {
  ALT_P: 112,
  ALT_P_NO_META: 960,
} as const;

export const WORD_LEFT_SEQUENCES = new Set([
  "\x1b[1;3D",
  "\x1bb",
  "\x1b[1;5D",
  "\x1b[1;9D",
  "\x1b[5D",
]);

export const WORD_RIGHT_SEQUENCES = new Set([
  "\x1b[1;3C",
  "\x1bf",
  "\x1b[1;5C",
  "\x1b[1;9C",
  "\x1b[5C",
]);

export const HOME_SEQUENCES = new Set([
  "\x1b[H",
  "\x1b[1~",
  "\x1b[7~",
  "\x1bOH",
]);

export const END_SEQUENCES = new Set([
  "\x1b[F",
  "\x1b[4~",
  "\x1b[8~",
  "\x1bOF",
]);

export const FORWARD_DELETE_SEQUENCES = new Set([
  "\x1b[3~",
]);

export const DELETE_WORD_SEQUENCES = new Set([
  "\x1b\x7f",
  "\x17",
]);

export const ALT_P_SEQUENCES = new Set([
  String.fromCharCode(27, ALT_KEYS.ALT_P),
  String.fromCharCode(ALT_KEYS.ALT_P_NO_META),
  "\x1b[112;3u",
]);

export const WORD_LEFT_REGEX = /^\x1b\[1;[359]D$/;
export const WORD_RIGHT_REGEX = /^\x1b\[1;[359]C$/;

export const NEWLINE_SEQUENCES = [
  "\n",
  "\x1b\r",
  "\x1b[13;2u",
  "\x1b[27;2;13~",
  "[27;2;13~",
  "[13;2u",
];

export function isWordLeftSequence(sequence: string): boolean {
  return WORD_LEFT_SEQUENCES.has(sequence) || WORD_LEFT_REGEX.test(sequence);
}

export function isWordRightSequence(sequence: string): boolean {
  return WORD_RIGHT_SEQUENCES.has(sequence) || WORD_RIGHT_REGEX.test(sequence);
}

export function isHomeSequence(sequence: string): boolean {
  return HOME_SEQUENCES.has(sequence);
}

export function isEndSequence(sequence: string): boolean {
  return END_SEQUENCES.has(sequence);
}

export function isForwardDeleteSequence(sequence: string): boolean {
  return FORWARD_DELETE_SEQUENCES.has(sequence);
}

export function isDeleteWordSequence(sequence: string): boolean {
  return DELETE_WORD_SEQUENCES.has(sequence);
}

export function isCtrlA(sequence: string): boolean {
  return sequence.length === 1 && sequence.charCodeAt(0) === CTRL_KEYS.CTRL_A;
}

export function isCtrlE(sequence: string): boolean {
  return sequence.length === 1 && sequence.charCodeAt(0) === CTRL_KEYS.CTRL_E;
}

export function isCtrlK(sequence: string): boolean {
  return sequence.length === 1 && sequence.charCodeAt(0) === CTRL_KEYS.CTRL_K;
}

export function isCtrlU(sequence: string): boolean {
  return sequence.length === 1 && sequence.charCodeAt(0) === CTRL_KEYS.CTRL_U;
}

export function isAltP(sequence: string): boolean {
  return ALT_P_SEQUENCES.has(sequence);
}

export interface KeyDescriptor {
  ctrl?: boolean;
  shift?: boolean;
  meta?: boolean;
  return?: boolean;
  [key: string]: unknown;
}

export interface CtrlKeyParams {
  inputChar: string;
  key: KeyDescriptor;
  letter: string;
  ctrlCode?: number;
}

export function isCtrlKey({ inputChar, key, letter, ctrlCode }: CtrlKeyParams): boolean {
  return (
    (Boolean(key.ctrl) && inputChar.toLowerCase() === letter.toLowerCase()) ||
    (ctrlCode !== undefined && inputChar.charCodeAt(0) === ctrlCode)
  );
}

export interface NewlineShortcutKeyParams {
  inputChar: string;
  key: KeyDescriptor;
  isPasting?: boolean;
}

export function isNewlineShortcutKey({ inputChar, key, isPasting }: NewlineShortcutKeyParams): boolean {
  if (isPasting) {
    return false;
  }
  return (
    (Boolean(key.return) && Boolean(key.shift)) ||
    (Boolean(key.ctrl) && Boolean(key.return)) ||
    (Boolean(key.ctrl) && inputChar === "j") ||
    (inputChar === "\r" && !key.return && !key.ctrl && !key.shift && !key.meta) ||
    NEWLINE_SEQUENCES.includes(inputChar)
  );
}

export function isModifierKeyCombination(key: KeyDescriptor): boolean {
  return Boolean(key.ctrl || key.meta || key.shift);
}

export function parseKeySequence(input: string): { isSequence: boolean; sequence?: string } {
  if (input.startsWith("\x1b")) {
    return { isSequence: true, sequence: input };
  }
  return { isSequence: false };
}

// Backward-compatibility aliases
export {
  CTRL_KEYS as An,
  ALT_KEYS as Pn,
  WORD_LEFT_SEQUENCES as vn,
  WORD_RIGHT_SEQUENCES as Cn,
  HOME_SEQUENCES as kn,
  END_SEQUENCES as Tn,
  FORWARD_DELETE_SEQUENCES as _n,
  DELETE_WORD_SEQUENCES as xn,
  ALT_P_SEQUENCES as In,
  WORD_LEFT_REGEX as Nn,
  WORD_RIGHT_REGEX as Mn,
  NEWLINE_SEQUENCES as Rn,
};

export function Hn(): void {}

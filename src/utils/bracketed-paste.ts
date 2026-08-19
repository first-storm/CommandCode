export interface ProcessedBracketedPaste {
  isPasteStart: boolean;
  isPasteEnd: boolean;
  cleanedContent: string;
  textBeforePaste?: string;
  pastedContent?: string;
  textAfterPaste?: string;
}

export function stripBracketedPasteMarkers(input: string): string {
  return input
    .replace(/\x1b\[200~/g, "")
    .replace(/\[200~/g, "")
    .replace(/\x1b\[201~/g, "")
    .replace(/\[201~/g, "");
}

export function processBracketedPaste(input: string): ProcessedBracketedPaste {
  const isPasteStart = input.includes("[200~") || input.includes("\x1b[200~");
  const isPasteEnd = input.includes("[201~") || input.includes("\x1b[201~");
  if (!isPasteStart && !isPasteEnd) {
    return {
      isPasteStart: false,
      isPasteEnd: false,
      cleanedContent: input,
    };
  }
  const cleanedContent = stripBracketedPasteMarkers(input);
  let textBeforePaste: string | undefined;
  let pastedContent: string | undefined;
  let textAfterPaste: string | undefined;

  if (isPasteStart) {
    const startMatch = input.match(/(\x1b)?\[200~/i);
    if (startMatch && startMatch.index !== undefined) {
      textBeforePaste = input.slice(0, startMatch.index);
      const remaining = input.slice(startMatch.index + startMatch[0].length);
      if (isPasteEnd) {
        const endMatch = remaining.match(/(\x1b)?\[201~/i);
        if (endMatch && endMatch.index !== undefined) {
          pastedContent = remaining.slice(0, endMatch.index);
        }
      } else {
        pastedContent = remaining;
      }
    }
  }

  if (isPasteEnd) {
    const endMatch = input.match(/(\x1b)?\[201~/i);
    if (endMatch && endMatch.index !== undefined) {
      textAfterPaste = input.slice(endMatch.index + endMatch[0].length);
    }
  }

  return {
    isPasteStart,
    isPasteEnd,
    cleanedContent,
    textBeforePaste,
    pastedContent,
    textAfterPaste,
  };
}

export function enableBracketedPasteMode(): void {
  process.stdout.write("\x1b[?2004h");
}

export function disableBracketedPasteMode(): void {
  process.stdout.write("\x1b[?2004l");
}

// Backward-compatibility stub for unrestored modules
export function Wr(): void {}

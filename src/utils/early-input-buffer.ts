let isCapturing = false;
let inputBuffer: string[] = [];
let earlyInputHandler: ((data: Buffer | string) => void) | null = null;

export function isControlSequenceToSkip(input: string): boolean {
  return (
    input.startsWith("\x1b[200~") ||
    input.startsWith("\x1b[201~") ||
    input.startsWith("\x1b[I") ||
    input.startsWith("\x1b[O")
  );
}

export function startEarlyInputCapture(): void {
  if (!isCapturing) {
    isCapturing = true;
    inputBuffer = [];
    earlyInputHandler = (data: Buffer | string) => {
      const str = data.toString();
      if (str && !isControlSequenceToSkip(str)) {
        inputBuffer.push(str);
      }
    };
    process.stdin.on("data", earlyInputHandler);
  }
}

export function stopEarlyInputCapture(): void {
  if (isCapturing && earlyInputHandler) {
    process.stdin.off("data", earlyInputHandler);
    earlyInputHandler = null;
    isCapturing = false;
  }
}

export function consumeBufferedInput(): string {
  const buffered = inputBuffer.join("");
  inputBuffer = [];
  return buffered;
}

export function hasBufferedInput(): boolean {
  return inputBuffer.length > 0;
}

// Backward-compatibility exports
export {
  isCapturing as rr,
  inputBuffer as sr,
  earlyInputHandler as ir,
};
export function lr(): void {}

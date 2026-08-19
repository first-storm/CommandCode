export function createOSC8Link(
  url: string,
  text?: string,
  colored: boolean = true,
): string {
  const displayText = text || url;
  const link = `\x1b]8;;${url}\x1b\\${displayText}\x1b]8;;\x1b\\`;
  return colored ? `\x1b[33m${link}\x1b[0m` : link;
}

// Backward-compatibility export
export function ao(): void {}

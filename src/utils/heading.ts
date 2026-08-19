import pc from "picocolors";

export interface HeadingOptions {
  text: string;
  sub?: string;
  dim?: boolean;
  green?: boolean;
}

export function heading({ text, sub, dim, green }: HeadingOptions): string {
  const subText = sub ? ` ${sub}` : "";
  if (green) {
    return `${pc.bgGreen(pc.black(` ${text} `))}${subText}`;
  }
  if (dim) {
    return `${pc.bgBlack(pc.white(` ${text} `))}${subText}`;
  }
  return `${pc.bold(pc.bgCyan(pc.black(` ${text} `)))}${subText}`;
}

// Backward-compatibility export
export function eE(): void {}

import fs from "fs";
import { resolve, extname } from "path";
import { compressImageForSharing } from "./image-compression.ts";

let clipboardAvailableCache: boolean | undefined;

export const SUPPORTED_IMAGE_EXTENSIONS: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".bmp": "image/png",
  ".tiff": "image/png",
};

export function isLinuxClipboardAvailable(): boolean {
  const display = process.env.DISPLAY;
  if (display) {
    const match = display.match(/^:(\d+)/);
    return !match || fs.existsSync(`/tmp/.X11-unix/X${match[1]}`);
  }
  return false;
}

export function isClipboardAvailable(): boolean {
  if (clipboardAvailableCache !== undefined) {
    return clipboardAvailableCache;
  }
  const platform = process.platform;
  clipboardAvailableCache =
    platform === "darwin" ||
    platform === "win32" ||
    (platform === "linux" && isLinuxClipboardAvailable());
  return clipboardAvailableCache;
}

export async function detectDroppedImageFile(
  filePathInput: string,
): Promise<{ data: string; mediaType: string } | null> {
  try {
    if (!filePathInput || filePathInput.trim().length === 0) {
      return null;
    }
    let filePath = filePathInput.trim();
    if (
      (filePath.startsWith("'") && filePath.endsWith("'")) ||
      (filePath.startsWith('"') && filePath.endsWith('"'))
    ) {
      filePath = filePath.slice(1, -1);
    }
    if (filePath.startsWith("file://")) {
      filePath = decodeURIComponent(filePath.slice(7));
    }
    filePath = filePath.replace(/\\(.)/g, "$1");
    if (filePath.includes("\n") || filePath.includes("\r")) {
      return null;
    }
    const ext = extname(filePath).toLowerCase();
    const mediaType = SUPPORTED_IMAGE_EXTENSIONS[ext];
    if (!mediaType) {
      return null;
    }
    const resolvedPath = resolve(filePath);
    if (!fs.existsSync(resolvedPath)) {
      return null;
    }
    const base64Data = fs.readFileSync(resolvedPath).toString("base64");
    if (!base64Data || base64Data.length === 0) {
      return null;
    }
    if (base64Data.length > 32_000_000) {
      return null;
    }
    const compressed = await compressImageForSharing(base64Data, mediaType);
    if (compressed) {
      return {
        data: compressed.compressedBase64,
        mediaType: compressed.mediaType,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function detectClipboardImage(): Promise<{
  data: string;
  mediaType: string;
} | null> {
  try {
    if (!isClipboardAvailable()) {
      return null;
    }
    // @ts-ignore
    const clipboard = await import("@crosscopy/clipboard");
    if (!clipboard.default.hasImage()) {
      return null;
    }
    let imageBase64: string | null = null;
    try {
      imageBase64 = await clipboard.default.getImageBase64();
      if (!imageBase64) {
        const res = clipboard.default.getImageBase64();
        imageBase64 =
          res && typeof (res as Promise<string>).then === "function"
            ? await res
            : (res as unknown as string);
      }
    } catch {
      return null;
    }
    if (!imageBase64 || imageBase64.length === 0) {
      return null;
    }
    if (imageBase64.length > 32_000_000) {
      console.log("Image too large:", imageBase64.length, "bytes");
      return null;
    }
    try {
      const compressed = await compressImageForSharing(
        imageBase64,
        "image/png",
      );
      if (compressed) {
        return {
          data: compressed.compressedBase64,
          mediaType: compressed.mediaType,
        };
      }
      console.log("Failed to compress clipboard image");
      return null;
    } catch (err) {
      console.log("Failed to process clipboard image:", err);
      return null;
    }
  } catch {
    return null;
  }
}

export async function detectClipboardText(): Promise<string | null> {
  try {
    if (!isClipboardAvailable()) {
      return null;
    }
    // @ts-ignore
    const clipboard = await import("@crosscopy/clipboard");
    if (!clipboard.default.hasText()) {
      return null;
    }
    let text: string | null = null;
    try {
      text = await clipboard.default.getText();
      if (!text) {
        const res = clipboard.default.getText();
        text =
          res && typeof (res as Promise<string>).then === "function"
            ? await res
            : (res as unknown as string);
      }
    } catch {
      return null;
    }
    if (text && text.length !== 0) {
      return text;
    }
    return null;
  } catch {
    return null;
  }
}

// Backward compatibility exports
export {
  clipboardAvailableCache as Fr,
  SUPPORTED_IMAGE_EXTENSIONS as Ur,
};
export function qr(): void {}

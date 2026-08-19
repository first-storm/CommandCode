import sharp from "sharp";

export interface CompressedImageResult {
  compressedBase64: string;
  mediaType: string;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  compressionRatio: number;
}

export async function compressImageForSharing(
  base64Data: string,
  mediaType: string = "image/png",
): Promise<CompressedImageResult | null> {
  try {
    const inputBuffer = Buffer.from(base64Data, "base64");
    const originalSizeBytes = inputBuffer.length;
    const image = sharp(inputBuffer);
    const metadata = await image.metadata();
    if (!metadata.width || !metadata.height) {
      console.warn("[ImageCompression] Could not determine image dimensions");
      return null;
    }
    const maxDimension = 1200;
    let compressedBuffer: Buffer;
    let outputMediaType: string;
    let { width, height } = metadata;
    if (width > maxDimension || height > maxDimension) {
      if (width > height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }
    if (mediaType.includes("png") && metadata.hasAlpha) {
      compressedBuffer = await image
        .resize(width, height, {
          fit: "inside",
          withoutEnlargement: true,
        })
        .png({
          quality: 95,
          compressionLevel: 4,
        })
        .toBuffer();
      outputMediaType = "image/png";
    } else {
      compressedBuffer = await image
        .resize(width, height, {
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg({
          quality: 95,
          progressive: true,
        })
        .toBuffer();
      outputMediaType = "image/jpeg";
    }
    const compressedSizeBytes = compressedBuffer.length;
    return {
      compressedBase64: compressedBuffer.toString("base64"),
      mediaType: outputMediaType,
      originalSizeBytes,
      compressedSizeBytes,
      compressionRatio: originalSizeBytes / compressedSizeBytes,
    };
  } catch (error) {
    console.error("[ImageCompression] Failed to compress image:", error);
    return null;
  }
}

// Backward compatibility exports
export function jr(): void {}

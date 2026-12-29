import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';

let sharpLoader = null;
const getSharp = async () => {
  if (!sharpLoader) {
    try {
      const mod = await import('sharp');
      const sharp = mod.default || mod;
      if (typeof sharp?.cache === 'function') sharp.cache(false);
      if (typeof sharp?.concurrency === 'function') sharp.concurrency(1);
      sharpLoader = sharp;
    } catch {
      sharpLoader = null;
    }
  }
  return sharpLoader;
};

/**
 * Computes pixel dimensions for a target PDF box (in points) at a given DPI (~200 DPI default).
 * 1 inch = 72 points.
 */
export const computeTargetPixelsForDpi = (boxWidthPt, boxHeightPt, dpi = 200) => {
  const scale = Math.max(72, Number(dpi) || 200) / 72;
  return {
    maxWidth: Math.max(200, Math.round((Number(boxWidthPt) || 240) * scale)),
    maxHeight: Math.max(200, Math.round((Number(boxHeightPt) || 240) * scale))
  };
};

/**
 * Creates an isolated scratch directory strictly inside the OS temporary directory.
 */
export const createPdfTempWorkspace = () => {
  const dir = path.join(
    os.tmpdir(),
    `aws-sbg-pdf-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`
  );
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

export const cleanupPdfTempWorkspace = (dirPath) => {
  if (!dirPath) return;
  try {
    fs.rmSync(dirPath, { recursive: true, force: true });
  } catch {
    // Best-effort temp directory cleanup
  }
};

/**
 * Processes a single image sequentially (auto-orient, resize to ~200 DPI target box,
 * flatten alpha on white for JPEG, and compress) using an OS temp file so large source buffers
 * are released immediately to keep memory footprint minimal.
 */
export const processImageOneByOneForPdf = async (
  rawBuffer,
  {
    tempDir,
    label = 'img',
    maxWidth = 900,
    maxHeight = 900,
    quality = 82,
    preservePngTransparency = false
  } = {}
) => {
  if (!rawBuffer || !Buffer.isBuffer(rawBuffer) || rawBuffer.length === 0) {
    return null;
  }

  const sharp = await getSharp();
  if (!sharp) {
    return {
      buffer: rawBuffer,
      width: 0,
      height: 0,
      sizeBytes: rawBuffer.length
    };
  }

  const workDir = tempDir || os.tmpdir();
  const safeSlug = String(label || 'img').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
  const token = crypto.randomBytes(4).toString('hex');
  const tmpIn = path.join(workDir, `in-${safeSlug}-${token}.bin`);
  const tmpOut = path.join(workDir, `out-${safeSlug}-${token}.${preservePngTransparency ? 'png' : 'jpg'}`);

  try {
    fs.writeFileSync(tmpIn, rawBuffer);
    // Drop caller reference hints early; sharp reads directly from temp file
    const pipeline = sharp(tmpIn, { failOn: 'none', sequentialRead: true })
      .rotate()
      .resize(maxWidth, maxHeight, {
        fit: 'inside',
        withoutEnlargement: true
      });

    if (preservePngTransparency) {
      await pipeline
        .png({ palette: true, quality: Math.min(95, quality), compressionLevel: 9 })
        .toFile(tmpOut);
    } else {
      await pipeline
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: Math.min(92, Math.max(45, quality)), mozjpeg: true })
        .toFile(tmpOut);
    }

    const compressedBuf = fs.readFileSync(tmpOut);
    const meta = await sharp(tmpOut).metadata().catch(() => ({}));

    return {
      buffer: compressedBuf,
      width: Number(meta.width || 0),
      height: Number(meta.height || 0),
      sizeBytes: compressedBuf.length
    };
  } finally {
    try {
      if (fs.existsSync(tmpIn)) fs.unlinkSync(tmpIn);
    } catch {
      // Ignore cleanup failure
    }
    try {
      if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
    } catch {
      // Ignore cleanup failure
    }
  }
};

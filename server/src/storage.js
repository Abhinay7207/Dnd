import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { del, put } from '@vercel/blob';

function buildFilename(originalname) {
  const ext = path.extname(originalname || '').toLowerCase() || '.png';
  const safeExt = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'].includes(ext) ? ext : '.png';
  return `upload-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${safeExt}`;
}

export function createStorage({ uploadsDir, blobToken = process.env.BLOB_READ_WRITE_TOKEN } = {}) {
  const useBlob = Boolean(blobToken);

  if (!useBlob && uploadsDir) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  async function saveImageFile(file) {
    if (!file || !file.buffer) return '';
    const filename = buildFilename(file.originalname);

    if (useBlob) {
      const blob = await put(`carls-dnd/${filename}`, file.buffer, {
        access: 'public',
        token: blobToken,
        contentType: file.mimetype || 'image/png',
      });
      return blob.url;
    }

    fs.mkdirSync(uploadsDir, { recursive: true });
    const target = path.join(uploadsDir, filename);
    fs.writeFileSync(target, file.buffer);
    return `/uploads/${filename}`;
  }

  async function deleteImageFile(imageUrl) {
    if (!imageUrl) return;
    if (useBlob && imageUrl.startsWith('https://') && imageUrl.includes('blob.vercel-storage.com')) {
      try {
        await del(imageUrl, { token: blobToken });
      } catch {
        // Ignore missing blob errors
      }
      return;
    }

    if (uploadsDir && imageUrl.startsWith('/uploads/')) {
      const filename = path.basename(imageUrl);
      const filePath = path.join(uploadsDir, filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  }

  return {
    useBlob,
    saveImageFile,
    deleteImageFile,
  };
}

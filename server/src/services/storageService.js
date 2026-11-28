import { Readable } from 'stream';
import mongoose from 'mongoose';
import { getGridFSBucket } from '../config/db.js';

export const storageService = {
  async uploadPDF(buffer, filename, metadata = {}) {
    return new Promise((resolve, reject) => {
      const bucket = getGridFSBucket();
      const readable = new Readable();
      readable.push(buffer);
      readable.push(null);

      const uploadStream = bucket.openUploadStream(filename, {
        contentType: 'application/pdf',
        metadata: {
          ...metadata,
          uploadedAt: new Date(),
        }
      });

      readable.pipe(uploadStream)
        .on('error', (err) => reject(err))
        .on('finish', () => resolve(uploadStream.id));
    });
  },

  createDownloadStream(fileId) {
    const bucket = getGridFSBucket();
    const id = typeof fileId === 'string' ? new mongoose.Types.ObjectId(fileId) : fileId;
    return bucket.openDownloadStream(id);
  },

  async deleteFile(fileId) {
    const bucket = getGridFSBucket();
    const id = typeof fileId === 'string' ? new mongoose.Types.ObjectId(fileId) : fileId;
    try {
      await bucket.delete(id);
      return true;
    } catch (err) {
      console.warn(`[GridFS] Warning deleting file ${fileId}: ${err.message}`);
      return false;
    }
  },

  async fileExists(fileId) {
    const bucket = getGridFSBucket();
    const id = typeof fileId === 'string' ? new mongoose.Types.ObjectId(fileId) : fileId;
    const files = await bucket.find({ _id: id }).toArray();
    return files.length > 0;
  }
};

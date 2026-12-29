import mongoose from 'mongoose';

const ragChunkSchema = new mongoose.Schema(
  {
    sourceKey: { type: String, required: true, index: true },
    sourceType: {
      type: String,
      enum: ['doc', 'event', 'team', 'achievement', 'gallery', 'quiz', 'settings'],
      required: true,
    },
    title: { type: String, required: true },
    url: { type: String, default: '' },
    chunkIndex: { type: Number, required: true },
    contentHash: { type: String, required: true },
    text: { type: String, required: true },
    embedding: { type: [Number], default: [] },
  },
  { timestamps: true }
);

ragChunkSchema.index({ sourceKey: 1, chunkIndex: 1 }, { unique: true });

export default mongoose.models.RagChunk || mongoose.model('RagChunk', ragChunkSchema);

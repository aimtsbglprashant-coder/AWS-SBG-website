import mongoose from 'mongoose';

const auditEntrySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ['ISSUED', 'DUPLICATE_BLOCKED', 'ADMIN_OVERRIDE'],
      required: true
    },
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    reason: { type: String, default: '' },
    at: { type: Date, default: Date.now }
  },
  { _id: false }
);

const refreshmentSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    registrationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EventRegistration',
      required: true,
      unique: true
    },
    refreshmentStatus: {
      type: String,
      enum: ['PENDING', 'RECEIVED'],
      default: 'PENDING',
      index: true
    },
    receivedAt: { type: Date, default: null },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    duplicateAttempts: { type: Number, default: 0 },
    auditLogs: { type: [auditEntrySchema], default: [] }
  },
  { timestamps: true }
);

refreshmentSchema.index({ eventId: 1, refreshmentStatus: 1 });

export const Refreshment = mongoose.model('Refreshment', refreshmentSchema);
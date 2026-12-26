import mongoose from 'mongoose';

const portalStateSchema = new mongoose.Schema(
  {
    portal: { type: String, enum: ['admin', 'desk'], required: true, index: true },
    kind: { type: String, enum: ['session', 'overflow'], required: true, index: true },
    key: { type: String, required: true },
    expiresAt: { type: Date, required: true }
  },
  { timestamps: false }
);

portalStateSchema.index({ portal: 1, kind: 1, key: 1 }, { unique: true });
portalStateSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PortalState =
  mongoose.models.PortalState || mongoose.model('PortalState', portalStateSchema);
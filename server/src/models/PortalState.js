import mongoose from 'mongoose';

const portalStateSchema = new mongoose.Schema(
  {
    portal: {
      type: String,
      enum: ['admin', 'desk'],
      required: true,
      index: true
    },
    kind: {
      type: String,
      enum: [
        'session',
        'overflow',
        'device_lock',
        'ip_cap',
        // Existing DB records ke saath compatibility ke liye
        'admin_device_lock',
        'desk_device_lock'
      ],
      required: true,
      index: true
    },
    key: {
      type: String,
      required: true
    },
    // Fixed slot (slot:0 .. slot:max-1) par active exact sessionId store karta hai
    sessionId: {
      type: String,
      default: null
    },
    // Persistent per-device wrong-password lockout fields
    attempts: {
      type: Number,
      default: 0
    },
    lockUntil: {
      type: Date,
      default: null
    },
    expiresAt: {
      type: Date,
      required: true
    }
  },
  {
    timestamps: false
  }
);

// Unique compound index (standalone MongoDB par bhi atomic slot locking ke liye)
portalStateSchema.index({ portal: 1, kind: 1, key: 1 }, { unique: true });

// Logout par exact session slot turant release karne ke liye fast index
portalStateSchema.index({ portal: 1, kind: 1, sessionId: 1 });

// Expired slots aur locks ki automatic TTL cleanup
portalStateSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PortalState =
  mongoose.models.PortalState || mongoose.model('PortalState', portalStateSchema);
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const PASSWORD_MIN_LENGTH = 10;

export const validateDeskPassword = (password) => {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN_LENGTH) {
    return {
      valid: false,
      message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`
    };
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return {
      valid: false,
      message: 'Password must include at least one uppercase letter, one lowercase letter, and one number.'
    };
  }
  return { valid: true };
};

const deskAccountSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Desk operator name is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Desk operator email is required'],
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: [true, 'Password is required']
    },
    role: {
      type: String,
      enum: ['desk_operator'],
      default: 'desk_operator'
    },
    isActive: {
      type: Boolean,
      default: true
    },
    tokenVersion: {
      type: Number,
      default: 0
    },
    allowedEventIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
      default: []
    },
    lastLoginAt: {
      type: Date,
      default: null
    },
    lastLoginIp: {
      type: String,
      default: ''
    }
  },
  {
    collection: 'desk_accounts',
    timestamps: true
  }
);

deskAccountSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

deskAccountSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

deskAccountSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    return ret;
  }
});

deskAccountSchema.set('toObject', {
  transform: (_doc, ret) => {
    delete ret.password;
    return ret;
  }
});

export const DeskAccount = mongoose.model('DeskAccount', deskAccountSchema);
export default DeskAccount;

import mongoose from 'mongoose';

/**
 * Team Member Model
 * STRICT REQUIREMENT: Only 3 leadership roles (Faculty Advisor, Deputy HOD, HOD)
 * No Mentors or general team members.
 */
const teamMemberSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  designation: {
    type: String,
    required: [true, 'Designation is required'],
    trim: true,
  },
  department: {
    type: String,
    default: 'Department of Computer Science & Engineering',
    trim: true,
  },
  biography: {
    type: String,
    default: '',
    trim: true,
  },
  profileImage: {
    type: String,
    default: '',
  },
  linkedIn: {
    type: String,
    default: '',
    trim: true,
  },
  displayOrder: {
    type: Number,
    default: 0,
  },
  isPublished: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

export const TeamMember = mongoose.model('TeamMember', teamMemberSchema);

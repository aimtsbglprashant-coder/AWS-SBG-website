import mongoose from 'mongoose';

/**
 * Team Member Model
 * Supports:
 * - Institutional Leadership (Faculty Advisor, Deputy HOD, HOD - strictly 3 for Test 3)
 * - Student Chapter Leader (Prashant Singh)
 * - Functional Department Teams (Heads, Co-Heads, Members for 6 departments)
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
  category: {
    type: String,
    enum: ['institutional', 'student_leader', 'student_team'],
    default: 'student_team',
    index: true,
  },
  teamId: {
    type: String,
    default: '',
    trim: true,
    index: true,
  },
  roleType: {
    type: String,
    enum: ['head', 'co-head', 'member', 'leader', 'mentor'],
    default: 'member',
  },
  year: {
    type: String,
    default: '',
    trim: true,
  },
  branch: {
    type: String,
    default: '',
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
    trim: true,
  },
  linkedIn: {
    type: String,
    default: '',
    trim: true,
  },
  email: {
    type: String,
    default: '',
    trim: true,
  },
  badge: {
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

teamMemberSchema.index({ isPublished: 1, category: 1, displayOrder: 1 });
teamMemberSchema.index({ category: 1, teamId: 1, displayOrder: 1 });

export const TeamMember = mongoose.model('TeamMember', teamMemberSchema);

import mongoose from 'mongoose';

const achievementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Achievement title is required'],
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
  },
  date: {
    type: Date,
    default: Date.now,
  },
  image: {
    type: String,
    default: '',
  },
  category: {
    type: String,
    enum: [
      'Community Milestones',
      'Event Achievements',
      'Student Accomplishments',
      'Learning Milestones',
      'Technical Recognitions'
    ],
    default: 'Community Milestones',
  },
  featured: {
    type: Boolean,
    default: false,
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

achievementSchema.index({ isPublished: 1, date: -1 });

export const Achievement = mongoose.model('Achievement', achievementSchema);

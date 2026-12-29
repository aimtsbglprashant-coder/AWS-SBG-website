import mongoose from 'mongoose';

const websiteSettingsSchema = new mongoose.Schema({
  organizationName: {
    type: String,
    default: 'AWS Student Builder Group',
  },
  institutionName: {
    type: String,
    default: 'Ambalika Institute of Management & Technology (AIMT), Lucknow',
  },
  heroHeadline: {
    type: String,
    default: 'BUILD YOUR FUTURE IN THE CLOUD.',
  },
  heroSubheadline: {
    type: String,
    default: 'Learn AWS. Explore Cloud Technologies. Build Real-World Solutions. Grow Together.',
  },
  aboutText: {
    type: String,
    default: 'AWS Student Builder Group at Ambalika Institute of Management & Technology (AIMT), Lucknow, is a student-led technical community focused on AWS technologies, Cloud Computing, Artificial Intelligence, Cloud Security, Business Analytics, technical workshops, practical learning and student development.',
  },
  contactEmail: {
    type: String,
    default: 'aws.sbg@ambalika.co.in',
  },
  contactPhone: {
    type: String,
    default: '+91 522 281 7600',
  },
  campusAddress: {
    type: String,
    default: 'Mohanlalganj, Raebareli Road, Lucknow, Uttar Pradesh 226301, India',
  },
  socialLinks: {
    meetup: { type: String, default: 'https://www.meetup.com/aws-student-builder-group-aimt/' },
    linkedin: { type: String, default: 'https://www.linkedin.com/company/aws-sbg-aimt/' },
    twitter: { type: String, default: 'https://twitter.com/awssbg_aimt' },
    instagram: { type: String, default: 'https://instagram.com/awssbg.aimt' },
    github: { type: String, default: 'https://github.com/awssbg-aimt' }
  },
  reportBranding: {
    instituteName: {
      type: String,
      default: 'Ambalika Institute of Management and Technology (AIMT), Lucknow'
    },
    departmentName: {
      type: String,
      default: 'Department of Computer Science and Engineering'
    },
    chapterName: {
      type: String,
      default: 'AWS Student Builder Group (AIMT)'
    },
    instituteLogo: {
      filename: { type: String, default: '' },
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      sizeBytes: { type: Number, default: 0 },
      gridFsFileId: { type: mongoose.Schema.Types.ObjectId, default: null },
      url: { type: String, default: '' }
    },
    usePlaceholderSlot: { type: Boolean, default: false },
    instituteLogoWidth: { type: Number, default: 50 },
    instituteLogoHeight: { type: Number, default: 50 }
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  }
});

export const WebsiteSettings = mongoose.model('WebsiteSettings', websiteSettingsSchema);

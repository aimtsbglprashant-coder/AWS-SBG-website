import mongoose from 'mongoose';

const galleryAlbumSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Album title is required'],
    trim: true,
  },
  description: {
    type: String,
    default: '',
    trim: true,
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    default: null,
  },
  coverImage: {
    type: String,
    default: '',
  },
  category: {
    type: String,
    default: 'Workshop',
  },
  isPublished: {
    type: Boolean,
    default: true,
  },
  imageCount: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

const galleryImageSchema = new mongoose.Schema({
  albumId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GalleryAlbum',
    required: [true, 'Album ID is required'],
    index: true,
  },
  title: {
    type: String,
    default: '',
    trim: true,
  },
  caption: {
    type: String,
    default: '',
    trim: true,
  },
  imageUrl: {
    type: String,
    required: [true, 'Image URL is required'],
  },
  category: {
    type: String,
    default: 'Session',
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  }
});

galleryAlbumSchema.index({ isPublished: 1, createdAt: -1 });
galleryImageSchema.index({ albumId: 1, uploadedAt: -1 });

export const GalleryAlbum = mongoose.model('GalleryAlbum', galleryAlbumSchema);
export const GalleryImage = mongoose.model('GalleryImage', galleryImageSchema);

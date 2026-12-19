import mongoose from 'mongoose';
import { GalleryAlbum, GalleryImage } from '../models/Gallery.js';
import { responseCache } from '../utils/responseCache.js';

const MAX_BULK_GALLERY_IMAGES = 50;

const attachImagesToAlbums = async (albums, maxPerAlbum = null) => {
  if (!albums.length) return [];
  const albumIds = albums.map((a) => a._id);
  const allImages = await GalleryImage.find({ albumId: { $in: albumIds } })
    .select('albumId title caption imageUrl category uploadedAt')
    .sort({ uploadedAt: -1 })
    .lean();

  const imagesByAlbum = new Map();
  for (const img of allImages) {
    const key = String(img.albumId);
    const bucket = imagesByAlbum.get(key);
    if (!bucket) {
      imagesByAlbum.set(key, [img]);
    } else if (maxPerAlbum === null || bucket.length < maxPerAlbum) {
      bucket.push(img);
    }
  }

  return albums.map((album) => {
    const images = imagesByAlbum.get(String(album._id)) || [];
    return {
      ...album,
      images
    };
  });
};

export const galleryController = {
  /**
   * Public: List published albums with batched image loading (no N+1 queries)
   */
  async getGallery(req, res) {
    try {
      const isSummary = req.query.summary === '1';
      const cacheKey = isSummary ? 'gallery:public:summary' : 'gallery:public:full';
      const cached = responseCache.get(cacheKey);
      if (cached) {
        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
        return res.status(200).json(cached);
      }

      const albums = await GalleryAlbum.find({ isPublished: true })
        .select('title description coverImage category imageCount eventId createdAt')
        .populate('eventId', 'title eventDate')
        .sort({ createdAt: -1 })
        .limit(isSummary ? 6 : 50)
        .lean();

      const albumsWithImages = isSummary
        ? albums
        : await attachImagesToAlbums(albums, 60);

      const payload = { success: true, count: albums.length, albums: albumsWithImages };
      responseCache.set(cacheKey, payload, 60000);
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
      return res.status(200).json(payload);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Public: Get single album images
   */
  async getAlbumImages(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ success: false, message: 'Invalid album ID' });
      }

      const cacheKey = `gallery:album:${id}`;
      const cached = responseCache.get(cacheKey);
      if (cached) {
        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
        return res.status(200).json(cached);
      }

      const album = await GalleryAlbum.findById(id)
        .populate('eventId', 'title eventDate slug')
        .lean();
      if (!album || album.isPublished === false) {
        return res.status(404).json({ success: false, message: 'Album not found' });
      }

      const images = await GalleryImage.find({ albumId: id })
        .select('albumId title caption imageUrl category uploadedAt')
        .sort({ uploadedAt: -1 })
        .lean();

      const payload = { success: true, album, images };
      responseCache.set(cacheKey, payload, 60000);
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
      return res.status(200).json(payload);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: List albums with attached images and optional linked event metadata
   */
  async adminListAlbums(req, res) {
    try {
      const albums = await GalleryAlbum.find()
        .populate('eventId', 'title eventDate')
        .sort({ createdAt: -1 })
        .lean();

      const albumsWithImages = await attachImagesToAlbums(albums, null);
      return res.status(200).json({ success: true, albums: albumsWithImages });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Create album
   */
  async createAlbum(req, res) {
    try {
      const { title, description, eventId, coverImage, category, isPublished } = req.body;
      if (!title || !String(title).trim()) {
        return res.status(400).json({ success: false, message: 'Album title required' });
      }

      if (eventId && !mongoose.Types.ObjectId.isValid(eventId)) {
        return res.status(400).json({ success: false, message: 'Invalid event ID' });
      }

      const album = await GalleryAlbum.create({
        title: String(title).trim(),
        description: description ? String(description).trim() : '',
        eventId: eventId || null,
        coverImage: coverImage ? String(coverImage).trim() : '',
        category: category || 'Workshop',
        isPublished: isPublished !== undefined ? isPublished : true
      });

      responseCache.invalidateByPrefix('gallery:', 'home:');
      return res.status(201).json({ success: true, message: 'Album created', album });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Update album details & cover image
   */
  async updateAlbum(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ success: false, message: 'Invalid album ID' });
      }

      const album = await GalleryAlbum.findById(id);
      if (!album) {
        return res.status(404).json({ success: false, message: 'Album not found' });
      }

      const { title, description, eventId, coverImage, category, isPublished } = req.body || {};

      if (title !== undefined) {
        const cleanTitle = String(title).trim();
        if (!cleanTitle) {
          return res.status(400).json({ success: false, message: 'Album title cannot be empty' });
        }
        album.title = cleanTitle;
      }
      if (description !== undefined) {
        album.description = String(description).trim();
      }
      if (eventId !== undefined) {
        if (eventId && !mongoose.Types.ObjectId.isValid(eventId)) {
          return res.status(400).json({ success: false, message: 'Invalid event ID' });
        }
        album.eventId = eventId || null;
      }
      if (coverImage !== undefined) {
        album.coverImage = String(coverImage).trim();
      }
      if (category !== undefined && String(category).trim()) {
        album.category = String(category).trim();
      }
      if (isPublished !== undefined) {
        album.isPublished = Boolean(isPublished);
      }

      await album.save();
      responseCache.invalidateByPrefix('gallery:', 'home:');

      return res.status(200).json({
        success: true,
        message: 'Album cover & details updated successfully',
        album
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Add single image to album
   */
  async addImage(req, res) {
    try {
      const albumId = req.params.albumId || req.body.albumId;
      const { title, caption, imageUrl, category, takenAt } = req.body;

      if (!albumId || !mongoose.Types.ObjectId.isValid(albumId)) {
        return res.status(400).json({ success: false, message: 'Valid album ID is required' });
      }
      if (!imageUrl || !String(imageUrl).trim()) {
        return res.status(400).json({ success: false, message: 'Image URL is required' });
      }

      const album = await GalleryAlbum.findById(albumId);
      if (!album) {
        return res.status(404).json({ success: false, message: 'Album not found' });
      }

      const cleanUrl = String(imageUrl).trim();
      const image = await GalleryImage.create({
        albumId,
        title: title ? String(title).trim() : '',
        caption: caption ? String(caption).trim() : '',
        imageUrl: cleanUrl,
        category: category || 'Session',
        ...(takenAt ? { uploadedAt: new Date(takenAt) } : {})
      });

      const count = await GalleryImage.countDocuments({ albumId });
      const updateFields = { imageCount: count };
      if (!album.coverImage) {
        updateFields.coverImage = cleanUrl;
      }
      await GalleryAlbum.findByIdAndUpdate(albumId, updateFields);
      responseCache.invalidateByPrefix('gallery:', 'home:');

      return res.status(201).json({ success: true, message: 'Image added', image });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Add multiple images to an album in one batch
   */
  async addImagesBulk(req, res) {
    try {
      const albumId = req.params.albumId || req.body.albumId;
      const { images } = req.body || {};

      if (!albumId || !mongoose.Types.ObjectId.isValid(albumId)) {
        return res.status(400).json({ success: false, message: 'Valid album ID is required' });
      }
      if (!Array.isArray(images) || images.length === 0) {
        return res.status(400).json({ success: false, message: 'At least one image is required' });
      }
      if (images.length > MAX_BULK_GALLERY_IMAGES) {
        return res.status(400).json({
          success: false,
          message: `Cannot add more than ${MAX_BULK_GALLERY_IMAGES} images in one batch`
        });
      }

      const album = await GalleryAlbum.findById(albumId);
      if (!album) {
        return res.status(404).json({ success: false, message: 'Album not found' });
      }

      const docs = [];
      for (const item of images) {
        const cleanUrl = typeof item?.imageUrl === 'string' ? item.imageUrl.trim() : '';
        if (!cleanUrl) continue;
        docs.push({
          albumId,
          title: typeof item.title === 'string' ? item.title.trim() : '',
          caption: typeof item.caption === 'string' ? item.caption.trim() : '',
          imageUrl: cleanUrl,
          category: typeof item.category === 'string' && item.category.trim() ? item.category.trim() : 'Session',
          uploadedAt: item.takenAt ? new Date(item.takenAt) : new Date()
        });
      }

      if (docs.length === 0) {
        return res.status(400).json({ success: false, message: 'No valid image URLs provided' });
      }

      const inserted = await GalleryImage.insertMany(docs);
      const count = await GalleryImage.countDocuments({ albumId });
      const updateFields = { imageCount: count };
      if (!album.coverImage && inserted[0]?.imageUrl) {
        updateFields.coverImage = inserted[0].imageUrl;
      }
      await GalleryAlbum.findByIdAndUpdate(albumId, updateFields);
      responseCache.invalidateByPrefix('gallery:', 'home:');

      return res.status(201).json({
        success: true,
        message: `${inserted.length} photo${inserted.length === 1 ? '' : 's'} added to album`,
        count: inserted.length,
        images: inserted
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Delete image
   */
  async deleteImage(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ success: false, message: 'Invalid image ID' });
      }
      const img = await GalleryImage.findById(id);
      if (!img) return res.status(404).json({ success: false, message: 'Image not found' });

      const albumId = img.albumId;
      await GalleryImage.findByIdAndDelete(id);

      const count = await GalleryImage.countDocuments({ albumId });
      await GalleryAlbum.findByIdAndUpdate(albumId, { imageCount: count });
      responseCache.invalidateByPrefix('gallery:', 'home:');

      return res.status(200).json({ success: true, message: 'Image removed' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Delete album and all images
   */
  async deleteAlbum(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ success: false, message: 'Invalid album ID' });
      }
      const deleted = await GalleryAlbum.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Album not found' });
      }
      await GalleryImage.deleteMany({ albumId: id });
      responseCache.invalidateByPrefix('gallery:', 'home:');
      return res.status(200).json({ success: true, message: 'Album and all photos deleted' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};

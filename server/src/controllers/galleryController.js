import { GalleryAlbum, GalleryImage } from '../models/Gallery.js';

export const galleryController = {
  /**
   * Public: List published albums with image preview
   */
  async getGallery(req, res) {
    try {
      const albums = await GalleryAlbum.find({ isPublished: true })
        .populate('eventId', 'title eventDate')
        .sort({ createdAt: -1 })
        .lean();

      // Attach photos for each album
      const albumsWithImages = await Promise.all(
        albums.map(async (album) => {
          const images = await GalleryImage.find({ albumId: album._id }).sort({ uploadedAt: -1 }).limit(12).lean();
          return { ...album, images };
        })
      );

      return res.status(200).json({ success: true, count: albums.length, albums: albumsWithImages });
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
      const album = await GalleryAlbum.findById(id).populate('eventId', 'title');
      if (!album) return res.status(404).json({ success: false, message: 'Album not found' });

      const images = await GalleryImage.find({ albumId: id }).sort({ uploadedAt: -1 });
      return res.status(200).json({ success: true, album, images });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: List albums
   */
  async adminListAlbums(req, res) {
    try {
      const albums = await GalleryAlbum.find().sort({ createdAt: -1 });
      return res.status(200).json({ success: true, albums });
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
      if (!title) return res.status(400).json({ success: false, message: 'Album title required' });

      const album = await GalleryAlbum.create({
        title: title.trim(),
        description: description || '',
        eventId: eventId || null,
        coverImage: coverImage || '',
        category: category || 'Workshop',
        isPublished: isPublished !== undefined ? isPublished : true
      });

      return res.status(201).json({ success: true, message: 'Album created', album });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Add image to album
   */
  async addImage(req, res) {
    try {
      const { albumId, title, caption, imageUrl, category } = req.body;
      if (!albumId || !imageUrl) {
        return res.status(400).json({ success: false, message: 'Album ID and image URL required' });
      }

      const image = await GalleryImage.create({
        albumId,
        title: title || '',
        caption: caption || '',
        imageUrl,
        category: category || 'Session'
      });

      const count = await GalleryImage.countDocuments({ albumId });
      await GalleryAlbum.findByIdAndUpdate(albumId, { imageCount: count });

      return res.status(201).json({ success: true, message: 'Image added', image });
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
      const img = await GalleryImage.findById(id);
      if (!img) return res.status(404).json({ success: false, message: 'Image not found' });

      const albumId = img.albumId;
      await GalleryImage.findByIdAndDelete(id);

      const count = await GalleryImage.countDocuments({ albumId });
      await GalleryAlbum.findByIdAndUpdate(albumId, { imageCount: count });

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
      await GalleryImage.deleteMany({ albumId: id });
      await GalleryAlbum.findByIdAndDelete(id);
      return res.status(200).json({ success: true, message: 'Album and all photos deleted' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};

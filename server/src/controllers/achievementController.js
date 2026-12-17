import { Achievement } from '../models/Achievement.js';
import { responseCache } from '../utils/responseCache.js';

export const achievementController = {
  /**
   * Public: List achievements
   */
  async getAchievements(req, res) {
    try {
      const { category } = req.query;
      const cacheKey = `achievements:${category || 'ALL'}`;
      const cached = responseCache.get(cacheKey);
      if (cached) {
        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
        return res.status(200).json(cached);
      }

      const query = { isPublished: true };
      if (category && category !== 'ALL') query.category = category;

      const achievements = await Achievement.find(query).sort({ date: -1 }).lean();
      const payload = { success: true, count: achievements.length, achievements };
      responseCache.set(cacheKey, payload, 60000);
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
      return res.status(200).json(payload);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: List all achievements
   */
  async adminListAchievements(req, res) {
    try {
      const achievements = await Achievement.find().sort({ date: -1 });
      return res.status(200).json({ success: true, count: achievements.length, achievements });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Create achievement
   */
  async createAchievement(req, res) {
    try {
      const { title, description, date, image, category, featured, isPublished } = req.body;
      if (!title || !description) {
        return res.status(400).json({ success: false, message: 'Title and description required' });
      }

      const achievement = await Achievement.create({
        title: title.trim(),
        description: description.trim(),
        date: date ? new Date(date) : new Date(),
        image: image || '',
        category: category || 'Community Milestones',
        featured: !!featured,
        isPublished: isPublished !== undefined ? isPublished : true
      });

      responseCache.invalidateByPrefix('achievements:');
      return res.status(201).json({ success: true, message: 'Achievement created', achievement });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Update achievement
   */
  async updateAchievement(req, res) {
    try {
      const { id } = req.params;
      const achievement = await Achievement.findByIdAndUpdate(id, req.body, { new: true });
      if (!achievement) return res.status(404).json({ success: false, message: 'Achievement not found' });
      responseCache.invalidateByPrefix('achievements:');
      return res.status(200).json({ success: true, message: 'Achievement updated', achievement });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Delete achievement
   */
  async deleteAchievement(req, res) {
    try {
      const { id } = req.params;
      await Achievement.findByIdAndDelete(id);
      responseCache.invalidateByPrefix('achievements:');
      return res.status(200).json({ success: true, message: 'Achievement deleted' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};

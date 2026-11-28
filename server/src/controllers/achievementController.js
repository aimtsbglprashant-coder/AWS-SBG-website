import { Achievement } from '../models/Achievement.js';

export const achievementController = {
  /**
   * Public: List achievements
   */
  async getAchievements(req, res) {
    try {
      const { category } = req.query;
      const query = { isPublished: true };
      if (category && category !== 'ALL') query.category = category;

      const achievements = await Achievement.find(query).sort({ date: -1 });
      return res.status(200).json({ success: true, count: achievements.length, achievements });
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
      return res.status(200).json({ success: true, message: 'Achievement deleted' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};

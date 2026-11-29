import { TeamMember } from '../models/TeamMember.js';

export const teamController = {
  /**
   * Public: List Leadership Profiles (ONLY 3: Faculty Advisor, Deputy HOD, HOD)
   */
  async getTeam(req, res) {
    try {
      const team = await TeamMember.find({ isPublished: true }).sort({ displayOrder: 1 });
      return res.status(200).json({ success: true, count: team.length, team });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Public: List Student Builder Core Teams (Heads, Co-Heads, Members & Leader)
   */
  async getStudentTeams(req, res) {
    try {
      const { studentLeader, coreTeams } = await import('../data/teamData.js');
      return res.status(200).json({
        success: true,
        leader: studentLeader,
        teams: coreTeams,
        summary: {
          totalDepartments: coreTeams.length,
          totalMembers: coreTeams.reduce((acc, t) => acc + t.members.length + 2, 1)
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: List all team profiles
   */
  async adminListTeam(req, res) {
    try {
      const team = await TeamMember.find().sort({ displayOrder: 1 });
      return res.status(200).json({ success: true, count: team.length, team });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Create/Add leadership profile
   */
  async createTeamMember(req, res) {
    try {
      const { name, designation, department, biography, profileImage, linkedIn, displayOrder, isPublished } = req.body;
      if (!name || !designation) {
        return res.status(400).json({ success: false, message: 'Name and designation are required' });
      }

      const member = await TeamMember.create({
        name: name.trim(),
        designation: designation.trim(),
        department: department || 'Department of Computer Science & Engineering',
        biography: biography || '',
        profileImage: profileImage || '',
        linkedIn: linkedIn || '',
        displayOrder: displayOrder !== undefined ? displayOrder : 0,
        isPublished: isPublished !== undefined ? isPublished : true
      });

      return res.status(201).json({ success: true, message: 'Profile created', member });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Update profile
   */
  async updateTeamMember(req, res) {
    try {
      const { id } = req.params;
      const member = await TeamMember.findByIdAndUpdate(id, req.body, { new: true });
      if (!member) return res.status(404).json({ success: false, message: 'Profile not found' });
      return res.status(200).json({ success: true, message: 'Profile updated', member });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Delete profile
   */
  async deleteTeamMember(req, res) {
    try {
      const { id } = req.params;
      await TeamMember.findByIdAndDelete(id);
      return res.status(200).json({ success: true, message: 'Profile deleted' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};

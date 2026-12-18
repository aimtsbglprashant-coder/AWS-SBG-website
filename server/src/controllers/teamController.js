import { TeamMember } from '../models/TeamMember.js';
import { studentLeader as defaultLeader, coreTeams as defaultCoreTeams } from '../data/teamData.js';
import { responseCache } from '../utils/responseCache.js';

let studentTeamsBootstrapped = false;
let bootstrapPromise = null;

/**
 * Helper to ensure student leader and core team members exist in DB.
 * Runs at most once per server process lifecycle to avoid 30+ Atlas roundtrips per request.
 */
async function ensureStudentTeamsSeeded() {
  if (studentTeamsBootstrapped) return;
  if (bootstrapPromise) return bootstrapPromise;

  bootstrapPromise = (async () => {
    try {
    // 1. Keep event-discipline removed if still present
    await TeamMember.deleteMany({
      teamId: 'event-discipline'
    });

    // 2. Ensure institutional leadership is flagged as institutional
    await TeamMember.updateMany(
      { designation: { $in: ['Faculty Advisor', 'Deputy HOD – CSE Department', 'HOD – CSE Department'] } },
      { $set: { category: 'institutional', roleType: 'mentor' } }
    );

    // 3. Check if student members already exist
    const studentCount = await TeamMember.countDocuments({
      category: { $in: ['student_leader', 'student_team'] }
    });

    if (studentCount === 0) {
      console.log('[TeamController] Seeding student leader and 6 core teams into MongoDB...');

      // Seed Student Leader
      await TeamMember.create({
        name: defaultLeader.name,
        designation: defaultLeader.role,
        category: 'student_leader',
        roleType: 'leader',
        department: defaultLeader.institution,
        year: defaultLeader.year || '4th Year',
        branch: defaultLeader.branch || 'CSE',
        biography: defaultLeader.description,
        profileImage: defaultLeader.profileImage,
        linkedIn: defaultLeader.linkedIn,
        displayOrder: 1,
        isPublished: true
      });

      // Seed 6 core teams
      let order = 10;
      for (const team of defaultCoreTeams) {
        // Head
        await TeamMember.create({
          name: team.head.name,
          designation: team.head.designation || `${team.name} Head`,
          category: 'student_team',
          teamId: team.id,
          roleType: 'head',
          department: team.name,
          year: team.head.year,
          branch: team.head.branch,
          profileImage: team.head.profileImage,
          linkedIn: team.head.linkedIn || '',
          badge: 'Team Head',
          displayOrder: order++,
          isPublished: true
        });

        // Co-Head
        await TeamMember.create({
          name: team.coHead.name,
          designation: team.coHead.designation || `${team.name} Co-Head`,
          category: 'student_team',
          teamId: team.id,
          roleType: 'co-head',
          department: team.name,
          year: team.coHead.year,
          branch: team.coHead.branch,
          profileImage: team.coHead.profileImage,
          linkedIn: team.coHead.linkedIn || '',
          badge: 'Co-Head',
          displayOrder: order++,
          isPublished: true
        });

        // Members
        for (const member of team.members) {
          await TeamMember.create({
            name: member.name,
            designation: member.designation || 'Core Member',
            category: 'student_team',
            teamId: team.id,
            roleType: 'member',
            department: team.name,
            year: member.year,
            branch: member.branch,
            profileImage: member.profileImage || '',
            linkedIn: member.linkedIn || '',
            displayOrder: order++,
            isPublished: true
          });
        }
      }
      console.log('[TeamController] Successfully seeded student leader and functional teams.');
    } else {
      // Seed Event & Logistics Team if it was not present yet, and backfill LinkedIn URLs when empty
      let order = 100;
      for (const team of defaultCoreTeams) {
        const teamPeople = [
          { ...team.head, roleType: 'head', badge: 'Team Head', designation: team.head.designation || `${team.name} Head` },
          { ...team.coHead, roleType: 'co-head', badge: 'Co-Head', designation: team.coHead.designation || `${team.name} Co-Head` },
          ...team.members.map((m) => ({
            ...m,
            roleType: 'member',
            badge: '',
            designation: m.designation || 'Core Member'
          }))
        ];

        const existingCount = await TeamMember.countDocuments({ category: 'student_team', teamId: team.id });
        if (existingCount === 0) {
          for (const person of teamPeople) {
            await TeamMember.create({
              name: person.name,
              designation: person.designation,
              category: 'student_team',
              teamId: team.id,
              roleType: person.roleType,
              department: team.name,
              year: person.year,
              branch: person.branch,
              profileImage: person.profileImage || '',
              linkedIn: person.linkedIn || '',
              badge: person.badge || '',
              displayOrder: order++,
              isPublished: true
            });
          }
        } else {
          for (const person of teamPeople) {
            if (person.linkedIn) {
              await TeamMember.updateOne(
                { category: 'student_team', teamId: team.id, name: person.name, linkedIn: { $in: ['', null] } },
                { $set: { linkedIn: person.linkedIn } }
              );
            }
          }
        }
      }
    }
    studentTeamsBootstrapped = true;
  } catch (err) {
    console.error('[TeamController] Error during student team seeding:', err.message);
  } finally {
    bootstrapPromise = null;
  }
  })();

  return bootstrapPromise;
}

export const sortInstitutionalLeadership = (members = []) => {
  const getRank = (designation = '') => {
    const d = designation.toLowerCase();
    if (d.includes('deputy')) return 2;
    if (d.includes('hod')) return 1;
    if (d.includes('advisor') || d.includes('faculty')) return 3;
    return 4;
  };
  return [...members].sort((a, b) => {
    const rankDiff = getRank(a.designation) - getRank(b.designation);
    if (rankDiff !== 0) return rankDiff;
    return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
  });
};

export const teamController = {
  /**
   * Public: List Leadership Profiles (STRICT REQUIREMENT: ONLY 3: HOD, Deputy HOD, Faculty Advisor)
   */
  async getTeam(req, res) {
    try {
      const cached = responseCache.get('team:leadership');
      if (cached) {
        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
        return res.status(200).json(cached);
      }

      const rawTeam = await TeamMember.find({
        isPublished: true,
        $or: [
          { category: 'institutional' },
          { designation: { $in: ['Faculty Advisor', 'Deputy HOD – CSE Department', 'HOD – CSE Department'] } }
        ]
      })
        .select('name designation department biography profileImage linkedIn displayOrder')
        .sort({ displayOrder: 1 })
        .lean();

      const team = sortInstitutionalLeadership(rawTeam);

      const payload = { success: true, count: team.length, team };
      responseCache.set('team:leadership', payload, 60000);
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
      return res.status(200).json(payload);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Public: List Student Builder Core Teams (Leader, Heads, Co-Heads, Members for all core departments)
   */
  async getStudentTeams(req, res) {
    try {
      const cached = responseCache.get('team:student-teams');
      if (cached) {
        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
        return res.status(200).json(cached);
      }

      await ensureStudentTeamsSeeded();

      const [dbLeader, dbMembers] = await Promise.all([
        TeamMember.findOne({
          category: 'student_leader',
          isPublished: true
        }).lean(),
        TeamMember.find({
          category: 'student_team',
          isPublished: true
        })
          .select('name designation teamId roleType year branch profileImage linkedIn displayOrder')
          .sort({ displayOrder: 1 })
          .lean()
      ]);
      const leader = dbLeader ? {
        _id: dbLeader._id,
        name: dbLeader.name,
        role: dbLeader.designation,
        organization: 'AWS Builder Group at AIMT',
        institution: dbLeader.department || defaultLeader.institution,
        location: 'Lucknow',
        badge: 'Student Leader',
        year: dbLeader.year || '4th Year',
        branch: dbLeader.branch || 'CSE',
        profileImage: dbLeader.profileImage || defaultLeader.profileImage,
        linkedIn: dbLeader.linkedIn || defaultLeader.linkedIn,
        description: dbLeader.biography || defaultLeader.description
      } : defaultLeader;

      // Group into core functional departments
      const teams = defaultCoreTeams.map(baseTeam => {
        const teamDocs = dbMembers.filter(m => m.teamId === baseTeam.id);
        
        const headDoc = teamDocs.find(m => m.roleType === 'head');
        const coHeadDoc = teamDocs.find(m => m.roleType === 'co-head');
        const memberDocs = teamDocs.filter(m => m.roleType === 'member');

        const head = headDoc ? {
          _id: headDoc._id,
          name: headDoc.name,
          role: 'Head',
          designation: headDoc.designation,
          year: headDoc.year,
          branch: headDoc.branch,
          badge: 'Team Head',
          profileImage: headDoc.profileImage || baseTeam.head.profileImage,
          linkedIn: headDoc.linkedIn || ''
        } : baseTeam.head;

        const coHead = coHeadDoc ? {
          _id: coHeadDoc._id,
          name: coHeadDoc.name,
          role: 'Co-Head',
          designation: coHeadDoc.designation,
          year: coHeadDoc.year,
          branch: coHeadDoc.branch,
          badge: 'Co-Head',
          profileImage: coHeadDoc.profileImage || baseTeam.coHead.profileImage,
          linkedIn: coHeadDoc.linkedIn || ''
        } : baseTeam.coHead;

        const members = memberDocs.length > 0
          ? memberDocs.map(m => ({
              _id: m._id,
              name: m.name,
              role: 'Member',
              designation: m.designation,
              year: m.year,
              branch: m.branch,
              profileImage: m.profileImage,
              linkedIn: m.linkedIn || ''
            }))
          : baseTeam.members;

        return {
          ...baseTeam,
          head,
          coHead,
          members
        };
      });

      const totalMembers = teams.reduce((acc, t) => acc + t.members.length + 2, 1);

      const payload = {
        success: true,
        leader,
        teams,
        summary: {
          totalDepartments: teams.length,
          totalMembers
        }
      };

      responseCache.set('team:student-teams', payload, 60000);
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
      return res.status(200).json(payload);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: List all team profiles (Mentors, Leader, Department Teams)
   */
  async adminListTeam(req, res) {
    try {
      await ensureStudentTeamsSeeded();
      const team = await TeamMember.find().sort({ category: 1, teamId: 1, displayOrder: 1, createdAt: 1 });
      return res.status(200).json({ success: true, count: team.length, team });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Create/Add team profile
   */
  async createTeamMember(req, res) {
    try {
      const {
        name,
        designation,
        category,
        teamId,
        roleType,
        department,
        year,
        branch,
        biography,
        bio,
        profileImage,
        avatarUrl,
        linkedIn,
        linkedinUrl,
        email,
        badge,
        displayOrder,
        order,
        isPublished
      } = req.body;

      if (!name || !designation) {
        return res.status(400).json({ success: false, message: 'Name and designation are required' });
      }

      const member = await TeamMember.create({
        name: name.trim(),
        designation: designation.trim(),
        category: category || 'student_team',
        teamId: teamId || '',
        roleType: roleType || 'member',
        department: department || 'Department of Computer Science & Engineering',
        year: year || '',
        branch: branch || '',
        biography: biography || bio || '',
        profileImage: profileImage || avatarUrl || '',
        linkedIn: linkedIn || linkedinUrl || '',
        email: email || '',
        badge: badge || '',
        displayOrder: displayOrder !== undefined ? displayOrder : (order !== undefined ? order : 10),
        isPublished: isPublished !== undefined ? isPublished : true
      });

      responseCache.invalidateByPrefix('team:', 'home:');
      return res.status(201).json({ success: true, message: 'Profile created successfully', member });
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
      const updates = { ...req.body };

      // Normalize frontend aliases
      if (updates.avatarUrl && !updates.profileImage) {
        updates.profileImage = updates.avatarUrl;
      }
      if (updates.bio && !updates.biography) {
        updates.biography = updates.bio;
      }
      if (updates.linkedinUrl && !updates.linkedIn) {
        updates.linkedIn = updates.linkedinUrl;
      }
      if (updates.order !== undefined && updates.displayOrder === undefined) {
        updates.displayOrder = updates.order;
      }

      const member = await TeamMember.findByIdAndUpdate(id, updates, { new: true });
      if (!member) return res.status(404).json({ success: false, message: 'Profile not found' });
      responseCache.invalidateByPrefix('team:', 'home:');
      return res.status(200).json({ success: true, message: 'Profile updated successfully', member });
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
      const member = await TeamMember.findByIdAndDelete(id);
      if (!member) return res.status(404).json({ success: false, message: 'Profile not found' });
      responseCache.invalidateByPrefix('team:', 'home:');
      return res.status(200).json({ success: true, message: 'Profile deleted successfully' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};

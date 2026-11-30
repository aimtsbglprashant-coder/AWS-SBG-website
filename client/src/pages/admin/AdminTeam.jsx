import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Edit2,
  Trash2,
  Plus,
  CheckCircle2,
  AlertCircle,
  Linkedin,
  Mail,
  ShieldCheck,
  X,
  Search,
  Filter,
  Image as ImageIcon,
  Users,
  Crown,
  ExternalLink
} from 'lucide-react';
import api from '../../api/axios';

const TEAMS_LIST = [
  { id: 'events-management', name: 'Events & Management Team' },
  { id: 'technical', name: 'Technical Team' },
  { id: 'content-design', name: 'Content & Design Team' },
  { id: 'marketing-sponsorship', name: 'Marketing & Sponsorship Team' },
  { id: 'community-outreach', name: 'Community & Outreach Team' },
  { id: 'social-media', name: 'Social Media Team' }
];

export const AdminTeam = () => {
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters & Search
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Edit / Create modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    designation: '',
    category: 'student_team',
    teamId: 'events-management',
    roleType: 'member',
    department: 'Events & Management Team',
    year: '3rd Year',
    branch: 'CSE',
    biography: '',
    email: '',
    linkedIn: '',
    profileImage: '',
    displayOrder: 10,
    isPublished: true
  });

  const fetchTeam = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/team/admin/list');
      if (res.data?.success) {
        setTeamMembers(res.data.team || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load team members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeam();
  }, []);

  const openCreateModal = () => {
    setEditingMember(null);
    setFormData({
      name: '',
      designation: 'Core Member',
      category: 'student_team',
      teamId: 'events-management',
      roleType: 'member',
      department: 'Events & Management Team',
      year: '3rd Year',
      branch: 'CSE',
      biography: '',
      email: '',
      linkedIn: '',
      profileImage: '',
      displayOrder: teamMembers.length + 1,
      isPublished: true
    });
    setIsModalOpen(true);
  };

  const openEditModal = (member) => {
    setEditingMember(member);
    setFormData({
      name: member.name || '',
      designation: member.designation || '',
      category: member.category || (member.designation?.includes('Advisor') || member.designation?.includes('HOD') ? 'institutional' : 'student_team'),
      teamId: member.teamId || '',
      roleType: member.roleType || 'member',
      department: member.department || '',
      year: member.year || '',
      branch: member.branch || '',
      biography: member.biography || member.bio || '',
      email: member.email || '',
      linkedIn: member.linkedIn || member.linkedinUrl || '',
      profileImage: member.profileImage || member.avatarUrl || '',
      displayOrder: member.displayOrder !== undefined ? member.displayOrder : (member.order || 1),
      isPublished: member.isPublished !== undefined ? member.isPublished : true
    });
    setIsModalOpen(true);
  };

  const handleCategoryChange = (cat) => {
    let dept = formData.department;
    let team = formData.teamId;
    let role = formData.roleType;

    if (cat === 'institutional') {
      dept = 'Department of Computer Science & Engineering';
      team = '';
      role = 'mentor';
    } else if (cat === 'student_leader') {
      dept = 'Ambalika Institute of Management & Technology';
      team = '';
      role = 'leader';
    } else {
      team = team || 'events-management';
      const found = TEAMS_LIST.find(t => t.id === team);
      dept = found ? found.name : 'Events & Management Team';
      if (role === 'mentor' || role === 'leader') role = 'member';
    }

    setFormData(prev => ({
      ...prev,
      category: cat,
      teamId: team,
      department: dept,
      roleType: role
    }));
  };

  const handleTeamChange = (teamId) => {
    const found = TEAMS_LIST.find(t => t.id === teamId);
    setFormData(prev => ({
      ...prev,
      teamId,
      department: found ? found.name : prev.department
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.designation.trim()) {
      setError('Please provide member name and designation.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      if (editingMember) {
        const res = await api.put(`/api/team/admin/${editingMember._id}`, formData);
        if (res.data?.success) {
          setSuccess(`Updated details for ${formData.name}`);
          setIsModalOpen(false);
          fetchTeam();
        }
      } else {
        const res = await api.post('/api/team/admin', formData);
        if (res.data?.success) {
          setSuccess(`Added ${formData.name} to team roster`);
          setIsModalOpen(false);
          fetchTeam();
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save team member');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete profile for ${name}?`)) return;
    try {
      const res = await api.delete(`/api/team/admin/${id}`);
      if (res.data?.success) {
        setSuccess(`Removed profile for ${name}`);
        fetchTeam();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove member');
    }
  };

  // Filtered members
  const filteredMembers = teamMembers.filter(member => {
    if (selectedCategory === 'institutional' && member.category !== 'institutional') return false;
    if (selectedCategory === 'student_leader' && member.category !== 'student_leader') return false;
    if (selectedCategory.startsWith('team-') && member.teamId !== selectedCategory.replace('team-', '')) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = member.name?.toLowerCase().includes(q);
      const matchDesig = member.designation?.toLowerCase().includes(q);
      const matchDept = member.department?.toLowerCase().includes(q);
      const matchBranch = member.branch?.toLowerCase().includes(q);
      if (!matchName && !matchDesig && !matchDept && !matchBranch) return false;
    }

    return true;
  });

  return (
    <div className="space-y-6 font-mono text-xs">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
            Roster Governance
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight mt-1">
            Team & Leadership CMS
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Manage governing faculty advisors, chapter leader, department heads, co-heads, and builder portraits.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="btn-primary py-2.5 px-4"
        >
          <Plus className="w-4 h-4" />
          <span>Add Team Member</span>
        </button>
      </div>

      {success && (
        <div className="p-4 bg-[#A855F7]/10 border border-[#A855F7]/30 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#A855F7]" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-[#1B2230] border border-white/15 p-4 space-y-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by person name, designation, department, branch..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-[#11151D] border border-white/15 text-white placeholder-text-muted focus:outline-none focus:border-[#A855F7]"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 border transition-all shrink-0 cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#A855F7] border-[#A855F7] text-white font-bold'
                : 'bg-[#11151D] border-white/15 text-text-secondary hover:text-white'
            }`}
          >
            All Members ({teamMembers.length})
          </button>

          <button
            onClick={() => setSelectedCategory('institutional')}
            className={`px-3 py-1.5 border transition-all shrink-0 cursor-pointer ${
              selectedCategory === 'institutional'
                ? 'bg-[#A855F7] border-[#A855F7] text-white font-bold'
                : 'bg-[#11151D] border-white/15 text-text-secondary hover:text-white'
            }`}
          >
            Faculty Mentors
          </button>

          <button
            onClick={() => setSelectedCategory('student_leader')}
            className={`px-3 py-1.5 border transition-all shrink-0 cursor-pointer ${
              selectedCategory === 'student_leader'
                ? 'bg-[#A855F7] border-[#A855F7] text-white font-bold'
                : 'bg-[#11151D] border-white/15 text-text-secondary hover:text-white'
            }`}
          >
            Student Leader
          </button>

          {TEAMS_LIST.map(team => (
            <button
              key={team.id}
              onClick={() => setSelectedCategory(`team-${team.id}`)}
              className={`px-3 py-1.5 border transition-all shrink-0 cursor-pointer ${
                selectedCategory === `team-${team.id}`
                  ? 'bg-[#A855F7] border-[#A855F7] text-white font-bold'
                  : 'bg-[#11151D] border-white/15 text-text-secondary hover:text-white'
              }`}
            >
              {team.name.replace(' Team', '')}
            </button>
          ))}
        </div>
      </div>

      {/* Team Roster Grid with Image Thumbnails */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-44 bg-[#1B2230] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="text-center py-10 bg-[#1B2230] border border-white/15 p-6 text-text-muted">
          No members found matching the search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMembers.map((member) => {
            const isMentor = member.category === 'institutional';
            const isLeader = member.category === 'student_leader';
            const isHead = member.roleType === 'head';
            const isCoHead = member.roleType === 'co-head';

            let roleTag = 'Member';
            let roleColor = '#B8C0CC';
            if (isMentor) { roleTag = 'Faculty Mentor'; roleColor = '#FF9800'; }
            else if (isLeader) { roleTag = 'Chapter Lead'; roleColor = '#EC45E8'; }
            else if (isHead) { roleTag = 'Team Head'; roleColor = '#A855F7'; }
            else if (isCoHead) { roleTag = 'Co-Head'; roleColor = '#EC45E8'; }

            return (
              <div
                key={member._id}
                className="bg-[#1B2230] border border-white/15 p-5 flex flex-col justify-between hover:border-white/30 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <span
                      className="text-[9px] uppercase font-bold px-2 py-0.5 border"
                      style={{ color: roleColor, borderColor: `${roleColor}40`, backgroundColor: `${roleColor}10` }}
                    >
                      {roleTag}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEditModal(member)}
                        className="p-1.5 bg-[#11151D] border border-white/15 hover:border-yellow-400 text-yellow-400"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(member._id, member.name)}
                        className="p-1.5 bg-[#11151D] border border-white/15 hover:border-red-400 text-red-400"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-14 h-14 bg-[#11151D] border border-white/15 overflow-hidden shrink-0 relative">
                      {member.profileImage ? (
                        <img
                          src={member.profileImage}
                          alt={member.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div
                        className={`w-full h-full flex items-center justify-center font-bold text-white ${
                          member.profileImage ? 'hidden' : 'flex'
                        }`}
                        style={{ backgroundColor: `${roleColor}20` }}
                      >
                        {member.name.charAt(0)}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-sm text-white uppercase truncate">
                        {member.name}
                      </h3>
                      <div className="text-[11px] text-[#A855F7] truncate">
                        {member.designation}
                      </div>
                      <div className="text-[10px] text-text-muted truncate mt-0.5">
                        {member.department}
                      </div>
                      {(member.year || member.branch) && (
                        <div className="text-[10px] text-text-secondary mt-1">
                          {member.year} {member.branch && `• ${member.branch}`}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 mt-3 flex items-center justify-between text-[10px] text-text-muted">
                  <span className="truncate">{member.teamId || 'Core'}</span>
                  {member.linkedIn && (
                    <a href={member.linkedIn} target="_blank" rel="noreferrer" className="text-[#A855F7] hover:underline flex items-center gap-1">
                      <Linkedin className="w-3 h-3" />
                      <span>Profile</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* EDIT / CREATE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 sm:p-8 max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-bold text-sm text-white uppercase">
                {editingMember ? `Edit ${editingMember.name}` : 'Add Member to Roster'}
              </h2>
              <button onClick={() => setIsModalOpen(false)}><X className="w-4 h-4 text-text-muted" /></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Category */}
              <div>
                <label className="block uppercase text-text-secondary mb-1">Roster Category</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('student_team')}
                    className={`py-1.5 px-2 border uppercase text-[11px] ${
                      formData.category === 'student_team'
                        ? 'bg-[#A855F7] border-[#A855F7] text-white font-bold'
                        : 'bg-[#11151D] border-white/15 text-text-secondary'
                    }`}
                  >
                    Department Team
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('student_leader')}
                    className={`py-1.5 px-2 border uppercase text-[11px] ${
                      formData.category === 'student_leader'
                        ? 'bg-[#A855F7] border-[#A855F7] text-white font-bold'
                        : 'bg-[#11151D] border-white/15 text-text-secondary'
                    }`}
                  >
                    Student Leader
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('institutional')}
                    className={`py-1.5 px-2 border uppercase text-[11px] ${
                      formData.category === 'institutional'
                        ? 'bg-[#A855F7] border-[#A855F7] text-white font-bold'
                        : 'bg-[#11151D] border-white/15 text-text-secondary'
                    }`}
                  >
                    Faculty Mentor
                  </button>
                </div>
              </div>

              {formData.category === 'student_team' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block uppercase text-text-secondary mb-1">Department Team</label>
                    <select
                      value={formData.teamId}
                      onChange={(e) => handleTeamChange(e.target.value)}
                      className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                    >
                      {TEAMS_LIST.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block uppercase text-text-secondary mb-1">Role Position</label>
                    <select
                      value={formData.roleType}
                      onChange={(e) => setFormData({ ...formData, roleType: e.target.value })}
                      className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                    >
                      <option value="head">Team Head</option>
                      <option value="co-head">Co-Head</option>
                      <option value="member">Core Member</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-text-secondary mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-text-secondary mb-1">Designation / Role Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-text-secondary mb-1">Academic Year</label>
                  <input
                    type="text"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    placeholder="e.g. 3rd Year"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-text-secondary mb-1">Branch</label>
                  <input
                    type="text"
                    value={formData.branch}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                    placeholder="e.g. CSE"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
              </div>

              {/* Photo Preview Box */}
              <div className="p-3 bg-[#11151D] border border-white/15 space-y-2">
                <label className="block uppercase text-text-secondary text-[11px] flex items-center justify-between">
                  <span>Photo URL & Live Preview</span>
                  <span className="text-text-muted">Direct Image Link</span>
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 bg-[#171C26] border border-white/15 overflow-hidden shrink-0 flex items-center justify-center">
                    {formData.profileImage ? (
                      <img
                        src={formData.profileImage}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : (
                      <span className="text-text-muted font-bold">?</span>
                    )}
                  </div>
                  <input
                    type="url"
                    value={formData.profileImage}
                    onChange={(e) => setFormData({ ...formData, profileImage: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full px-3 py-2 bg-[#171C26] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
              </div>

              <div>
                <label className="block uppercase text-text-secondary mb-1">LinkedIn Profile</label>
                <input
                  type="url"
                  value={formData.linkedIn}
                  onChange={(e) => setFormData({ ...formData, linkedIn: e.target.value })}
                  placeholder="https://linkedin.com/in/username"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div className="pt-2 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-secondary py-2 px-4 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary py-2 px-5 text-xs"
                >
                  {submitting ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminTeam;

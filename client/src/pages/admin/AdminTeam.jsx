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
  Sparkles,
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
    // Category match
    if (selectedCategory === 'institutional' && member.category !== 'institutional') return false;
    if (selectedCategory === 'student_leader' && member.category !== 'student_leader') return false;
    if (selectedCategory.startsWith('team-') && member.teamId !== selectedCategory.replace('team-', '')) return false;

    // Search query match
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
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-dark/20">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-[#B7FF26] text-dark text-[10px] font-black uppercase px-2.5 py-0.5 rounded border border-dark mb-1 shadow-neo-sm">
            <Users className="w-3.5 h-3.5 text-primary" />
            Complete Team & Leadership Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">
            Team & <span className="text-primary">Leadership Roster</span>
          </h1>
          <p className="text-xs sm:text-sm text-dark/70 font-medium">
            Manage institutional mentors, student leader, department heads, co-heads, members, and photos.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-primary hover:bg-primary-dark text-white font-black text-xs uppercase px-4 py-3 rounded-xl border-2 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-accent-lime" />
          Add Team Member
        </button>
      </div>

      {success && (
        <div className="bg-accent-lime/20 border-2 border-dark p-3.5 rounded-xl flex items-center justify-between shadow-neo-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-dark">
            <CheckCircle2 className="w-4 h-4 text-green-700" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')} className="text-dark/70 hover:text-dark">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="bg-red-100 border-2 border-dark p-3.5 rounded-xl flex items-center justify-between shadow-neo-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-red-700 hover:text-red-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white border-2 border-dark rounded-2xl p-4 shadow-neo space-y-4">
        
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-dark/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by person name, designation, department, branch..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs font-bold border-2 border-dark rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-black uppercase">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl border-2 border-dark transition-all shrink-0 cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-primary text-white shadow-neo-sm'
                : 'bg-bg-offwhite text-dark hover:bg-gray-100'
            }`}
          >
            All Members ({teamMembers.length})
          </button>

          <button
            onClick={() => setSelectedCategory('institutional')}
            className={`px-3 py-1.5 rounded-xl border-2 border-dark transition-all shrink-0 cursor-pointer ${
              selectedCategory === 'institutional'
                ? 'bg-[#FFD329] text-dark shadow-neo-sm'
                : 'bg-bg-offwhite text-dark hover:bg-gray-100'
            }`}
          >
            Academic Mentors
          </button>

          <button
            onClick={() => setSelectedCategory('student_leader')}
            className={`px-3 py-1.5 rounded-xl border-2 border-dark transition-all shrink-0 cursor-pointer ${
              selectedCategory === 'student_leader'
                ? 'bg-[#B7FF26] text-dark shadow-neo-sm'
                : 'bg-bg-offwhite text-dark hover:bg-gray-100'
            }`}
          >
            Student Leader
          </button>

          {TEAMS_LIST.map(team => (
            <button
              key={team.id}
              onClick={() => setSelectedCategory(`team-${team.id}`)}
              className={`px-3 py-1.5 rounded-xl border-2 border-dark transition-all shrink-0 cursor-pointer ${
                selectedCategory === `team-${team.id}`
                  ? 'bg-dark text-white shadow-neo-sm'
                  : 'bg-bg-offwhite text-dark hover:bg-gray-100'
              }`}
            >
              {team.name.replace(' Team', '')}
            </button>
          ))}
        </div>
      </div>

      {/* Team Roster Grid with Image Thumbnails */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-48 bg-white border-2 border-dark rounded-2xl animate-pulse shadow-neo-sm" />
          ))}
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="text-center py-12 bg-white border-2 border-dark rounded-2xl p-6 shadow-neo">
          <p className="font-black text-dark text-lg">No members found matching your search.</p>
          <p className="text-xs text-dark/70 font-semibold mt-1">Try resetting the filter or search term.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMembers.map((member) => {
            const isMentor = member.category === 'institutional';
            const isLeader = member.category === 'student_leader';
            const isHead = member.roleType === 'head';
            const isCoHead = member.roleType === 'co-head';

            let roleBadgeClass = 'bg-gray-100 text-dark border-gray-400';
            let roleBadgeLabel = 'Member';

            if (isMentor) {
              roleBadgeClass = 'bg-[#FFD329] text-dark border-dark';
              roleBadgeLabel = 'Institutional Mentor';
            } else if (isLeader) {
              roleBadgeClass = 'bg-[#B7FF26] text-dark border-dark';
              roleBadgeLabel = 'Student Leader';
            } else if (isHead) {
              roleBadgeClass = 'bg-primary text-white border-dark';
              roleBadgeLabel = 'Team Head';
            } else if (isCoHead) {
              roleBadgeClass = 'bg-[#FFD329] text-dark border-dark';
              roleBadgeLabel = 'Co-Head';
            }

            return (
              <div
                key={member._id}
                className="bg-white border-3 border-dark rounded-2xl p-5 shadow-neo flex flex-col justify-between hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
              >
                <div>
                  {/* Card Top Strip */}
                  <div className="flex items-start justify-between mb-3.5">
                    <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-md border ${roleBadgeClass}`}>
                      {roleBadgeLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEditModal(member)}
                        className="p-1.5 rounded-lg border border-dark bg-accent-yellow hover:bg-yellow-400 text-dark cursor-pointer shadow-neo-sm"
                        title="Edit Member"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(member._id, member.name)}
                        className="p-1.5 rounded-lg border border-dark bg-red-100 hover:bg-red-200 text-red-700 cursor-pointer shadow-neo-sm"
                        title="Delete Member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Profile Layout with Image Thumbnail */}
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-bg-offwhite border-2 border-dark overflow-hidden shrink-0 shadow-neo-sm relative">
                      {member.profileImage || member.avatarUrl ? (
                        <img
                          src={member.profileImage || member.avatarUrl}
                          alt={member.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div
                        className={`w-full h-full flex items-center justify-center font-black text-lg text-white ${
                          member.profileImage || member.avatarUrl ? 'hidden' : 'flex'
                        } ${isMentor ? 'bg-primary' : isHead ? 'bg-primary' : 'bg-dark'}`}
                      >
                        {member.name.charAt(0)}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-black text-base text-dark uppercase tracking-tight truncate">
                        {member.name}
                      </h3>
                      <div className="text-xs font-black text-primary uppercase truncate">
                        {member.designation}
                      </div>
                      <div className="text-[11px] font-semibold text-dark/70 truncate mt-0.5">
                        {member.department}
                      </div>
                      {(member.year || member.branch) && (
                        <div className="flex items-center gap-1.5 mt-1">
                          {member.year && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-gray-100 border border-gray-300 text-dark">
                              {member.year}
                            </span>
                          )}
                          {member.branch && (
                            <span className="text-[9px] font-black text-primary">
                              {member.branch}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Biography / Notes */}
                  {(member.biography || member.bio) && (
                    <p className="text-xs text-dark/70 font-medium mt-3 line-clamp-2">
                      {member.biography || member.bio}
                    </p>
                  )}
                </div>

                {/* Footer details */}
                <div className="pt-3 border-t-2 border-dark/10 mt-3 flex items-center justify-between text-[11px] font-bold text-dark/70">
                  <span className="truncate max-w-[140px]">
                    {member.teamId ? member.teamId : (member.category || 'Core')}
                  </span>
                  {(member.linkedIn || member.linkedinUrl) && (
                    <a
                      href={member.linkedIn || member.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline flex items-center gap-1 font-black"
                    >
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

      {/* Create / Edit Modal with Image Preview */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-dark/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border-3 border-dark rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-neo max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between pb-4 border-b-2 border-dark mb-6">
              <div>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-accent-lime text-dark border border-dark">
                  {editingMember ? 'Edit Mode' : 'New Member'}
                </span>
                <h2 className="text-2xl font-black text-dark uppercase tracking-tight mt-1">
                  {editingMember ? `Edit ${editingMember.name}` : 'Add Team Member'}
                </h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl border-2 border-dark bg-bg-offwhite hover:bg-gray-200 text-dark"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Category Selector */}
              <div>
                <label className="block text-xs font-black uppercase text-dark mb-1">
                  Member Category
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('student_team')}
                    className={`py-2 px-2 text-[11px] font-black uppercase rounded-xl border-2 border-dark cursor-pointer ${
                      formData.category === 'student_team'
                        ? 'bg-primary text-white shadow-neo-sm'
                        : 'bg-bg-offwhite text-dark hover:bg-gray-100'
                    }`}
                  >
                    Department Team
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('student_leader')}
                    className={`py-2 px-2 text-[11px] font-black uppercase rounded-xl border-2 border-dark cursor-pointer ${
                      formData.category === 'student_leader'
                        ? 'bg-[#B7FF26] text-dark shadow-neo-sm'
                        : 'bg-bg-offwhite text-dark hover:bg-gray-100'
                    }`}
                  >
                    Student Leader
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('institutional')}
                    className={`py-2 px-2 text-[11px] font-black uppercase rounded-xl border-2 border-dark cursor-pointer ${
                      formData.category === 'institutional'
                        ? 'bg-[#FFD329] text-dark shadow-neo-sm'
                        : 'bg-bg-offwhite text-dark hover:bg-gray-100'
                    }`}
                  >
                    Academic Mentor
                  </button>
                </div>
              </div>

              {/* Department selection for student_team */}
              {formData.category === 'student_team' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black uppercase text-dark mb-1">
                      Department / Functional Team
                    </label>
                    <select
                      value={formData.teamId}
                      onChange={(e) => handleTeamChange(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-bold border-2 border-dark rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      {TEAMS_LIST.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase text-dark mb-1">
                      Role Position
                    </label>
                    <select
                      value={formData.roleType}
                      onChange={(e) => setFormData({ ...formData, roleType: e.target.value })}
                      className="w-full px-3 py-2 text-xs font-bold border-2 border-dark rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="head">Team Head</option>
                      <option value="co-head">Co-Head</option>
                      <option value="member">Core Member</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Full Name & Designation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Lokesh Sharma"
                    className="w-full px-3 py-2 text-xs font-bold border-2 border-dark rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Designation / Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    placeholder="e.g. Events & Management Head"
                    className="w-full px-3 py-2 text-xs font-bold border-2 border-dark rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              {/* Year & Branch */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Academic Year
                  </label>
                  <select
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-bold border-2 border-dark rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">N/A</option>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Branch / Discipline
                  </label>
                  <input
                    type="text"
                    value={formData.branch}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                    placeholder="e.g. CSE, DS, AIML, IT"
                    className="w-full px-3 py-2 text-xs font-bold border-2 border-dark rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              {/* Photo Image URL & Live Preview */}
              <div className="p-4 bg-bg-offwhite border-2 border-dark rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-black uppercase text-dark flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-primary" />
                    Person Profile Photo (URL)
                  </label>
                  <span className="text-[10px] font-bold text-dark/60">Live Preview Enabled</span>
                </div>

                <div className="flex items-start gap-4">
                  {/* Photo Preview Thumbnail */}
                  <div className="w-20 h-20 rounded-2xl bg-white border-2 border-dark overflow-hidden shrink-0 shadow-neo-sm flex items-center justify-center relative">
                    {formData.profileImage ? (
                      <img
                        src={formData.profileImage}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          e.currentTarget.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div
                      className={`w-full h-full flex items-center justify-center font-black text-xl text-primary bg-primary/10 ${
                        formData.profileImage ? 'hidden' : 'flex'
                      }`}
                    >
                      {formData.name ? formData.name.charAt(0) : '?'}
                    </div>
                  </div>

                  <div className="flex-1 space-y-2">
                    <input
                      type="url"
                      value={formData.profileImage}
                      onChange={(e) => setFormData({ ...formData, profileImage: e.target.value })}
                      placeholder="https://images.unsplash.com/... or any photo URL"
                      className="w-full px-3 py-2 text-xs font-bold border-2 border-dark rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />

                    {/* Quick Avatar Preset Helpers */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold text-dark/70">Sample Avatars:</span>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80' })}
                        className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-dark hover:bg-gray-100"
                      >
                        Photo 1
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, profileImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80' })}
                        className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-dark hover:bg-gray-100"
                      >
                        Photo 2
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80' })}
                        className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-dark hover:bg-gray-100"
                      >
                        Photo 3
                      </button>
                      {formData.profileImage && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, profileImage: '' })}
                          className="text-[10px] font-bold text-red-600 hover:underline ml-1"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* LinkedIn & Biography */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    LinkedIn Profile URL
                  </label>
                  <input
                    type="url"
                    value={formData.linkedIn}
                    onChange={(e) => setFormData({ ...formData, linkedIn: e.target.value })}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full px-3 py-2 text-xs font-bold border-2 border-dark rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={formData.displayOrder}
                    onChange={(e) => setFormData({ ...formData, displayOrder: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-xs font-bold border-2 border-dark rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-dark mb-1">
                  Biography / Role Summary
                </label>
                <textarea
                  rows={2}
                  value={formData.biography}
                  onChange={(e) => setFormData({ ...formData, biography: e.target.value })}
                  placeholder="Short note about their leadership contribution..."
                  className="w-full px-3 py-2 text-xs font-bold border-2 border-dark rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t-2 border-dark/20">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-black uppercase rounded-xl border-2 border-dark bg-bg-offwhite hover:bg-gray-200 text-dark"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-black uppercase rounded-xl border-2 border-dark bg-primary hover:bg-primary-dark text-white shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingMember ? 'Save Changes' : 'Create Profile'}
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

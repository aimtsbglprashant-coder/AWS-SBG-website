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
  X
} from 'lucide-react';
import api from '../../api/axios';

const AdminTeam = () => {
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Edit / Create modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    designation: 'Faculty Advisor',
    department: 'Department of Computer Science & Engineering',
    bio: '',
    email: '',
    linkedinUrl: '',
    avatarUrl: '',
    order: 1
  });
  const [submitting, setSubmitting] = useState(false);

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
      designation: 'Faculty Advisor',
      department: 'Department of Computer Science & Engineering',
      bio: '',
      email: '',
      linkedinUrl: '',
      avatarUrl: '',
      order: teamMembers.length + 1
    });
    setIsModalOpen(true);
  };

  const openEditModal = (member) => {
    setEditingMember(member);
    setFormData({
      name: member.name || '',
      designation: member.designation || 'Faculty Advisor',
      department: member.department || 'Department of Computer Science & Engineering',
      bio: member.bio || '',
      email: member.email || '',
      linkedinUrl: member.linkedinUrl || '',
      avatarUrl: member.avatarUrl || '',
      order: member.order || 1
    });
    setIsModalOpen(true);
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
          setSuccess(`Added ${formData.name} to leadership profile`);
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

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-dark/20">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-accent-yellow text-dark text-[10px] font-black uppercase px-2.5 py-0.5 rounded border border-dark mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Strict Leadership Constraint (3 Positions Only)
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">
            Institutional <span className="text-primary">Leadership</span>
          </h1>
          <p className="text-xs sm:text-sm text-dark/70 font-medium">
            Manage the Faculty Advisor, Deputy HOD – CSE, and HOD – CSE Department profiles.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-primary hover:bg-primary-dark text-white font-black text-xs uppercase px-4 py-3 rounded-xl border-2 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-accent-lime" />
          Add / Update Leadership Profile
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

      {/* Leadership Profile Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {teamMembers.map((member) => (
          <div
            key={member._id}
            className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between mb-4">
                <span className="bg-primary text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-md border border-dark">
                  Order #{member.order}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(member)}
                    className="p-1.5 rounded-lg border border-dark bg-accent-yellow hover:bg-yellow-400 text-dark cursor-pointer shadow-neo-sm"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(member._id, member.name)}
                    className="p-1.5 rounded-lg border border-dark bg-red-100 hover:bg-red-200 text-red-700 cursor-pointer shadow-neo-sm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="w-20 h-20 rounded-2xl bg-bg-offwhite border-2 border-dark overflow-hidden mb-4 shadow-neo-sm">
                {member.avatarUrl ? (
                  <img src={member.avatarUrl} alt={member.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-black text-xl text-primary bg-primary/10">
                    {member.name.charAt(0)}
                  </div>
                )}
              </div>

              <div className="font-black text-lg text-dark uppercase tracking-tight">{member.name}</div>
              <div className="text-xs font-black text-primary uppercase mt-0.5">{member.designation}</div>
              <div className="text-[11px] font-semibold text-dark/70 mt-0.5">{member.department}</div>

              <p className="text-xs text-dark/70 font-medium mt-3 line-clamp-3">
                {member.bio || 'Advising and supporting student initiatives in cloud computing and AWS.'}
              </p>
            </div>

            <div className="pt-4 border-t-2 border-dark/10 mt-4 flex items-center gap-3">
              {member.email && (
                <a
                  href={`mailto:${member.email}`}
                  className="text-xs text-dark font-bold hover:text-primary flex items-center gap-1"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{member.email}</span>
                </a>
              )}
              {member.linkedinUrl && (
                <a
                  href={member.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-primary font-bold hover:underline flex items-center gap-1 ml-auto"
                >
                  <Linkedin className="w-3.5 h-3.5" />
                  <span>LinkedIn</span>
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Edit / Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-dark/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border-4 border-dark rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-neo-lg my-8">
            <div className="flex justify-between items-center mb-6 pb-3 border-b-2 border-dark">
              <div>
                <h2 className="text-xl font-black text-dark uppercase">
                  {editingMember ? 'Edit Leadership Profile' : 'Add Leadership Profile'}
                </h2>
                <p className="text-xs text-dark/60 font-semibold">
                  Ensure role matches Faculty Advisor, Deputy HOD, or HOD CSE.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg border border-dark hover:bg-bg-offwhite"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase text-dark mb-1">
                  Full Name & Honorific *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Priya Verma"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-dark mb-1">
                  Designation / Role * (Strictly 3 positions)
                </label>
                <select
                  value={formData.designation}
                  onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm cursor-pointer"
                >
                  <option value="Faculty Advisor">Faculty Advisor</option>
                  <option value="Deputy HOD – CSE Department">Deputy HOD – CSE Department</option>
                  <option value="HOD – CSE Department">HOD – CSE Department</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-dark mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-dark mb-1">
                  Short Leadership Bio
                </label>
                <textarea
                  rows={3}
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  placeholder="Brief biography and role guiding AWS Student Builder Group..."
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl p-3 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                ></textarea>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="advisor@aimt.edu.in"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    LinkedIn Profile URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://linkedin.com/in/..."
                    value={formData.linkedinUrl}
                    onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Avatar Image URL
                  </label>
                  <input
                    type="text"
                    placeholder="https://images.unsplash.com/..."
                    value={formData.avatarUrl}
                    onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 1 })}
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t-2 border-dark/20">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-bg-offwhite border-2 border-dark rounded-xl text-xs font-black uppercase text-dark hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-primary hover:bg-primary-dark text-white border-2 border-dark rounded-xl text-xs font-black uppercase shadow-neo flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Saving Profile...' : editingMember ? 'Update Profile' : 'Save Profile'}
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

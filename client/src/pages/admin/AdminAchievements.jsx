import React, { useState, useEffect } from 'react';
import { Award, Plus, Edit2, Trash2, X, CheckCircle2, AlertCircle, Calendar } from 'lucide-react';
import api from '../../api/axios';

export const AdminAchievements = () => {
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Community Milestones',
    date: new Date().toISOString().split('T')[0],
    image: '',
    featured: false,
    isPublished: true
  });

  const categories = [
    'Community Milestones',
    'Event Achievements',
    'Student Accomplishments',
    'Learning Milestones',
    'Technical Recognitions'
  ];

  const fetchAchievements = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/achievements/admin/list');
      if (res.data?.success) {
        setAchievements(res.data.achievements || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load achievements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAchievements();
  }, []);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({
      title: '',
      description: '',
      category: 'Community Milestones',
      date: new Date().toISOString().split('T')[0],
      image: '',
      featured: false,
      isPublished: true
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      title: item.title || '',
      description: item.description || '',
      category: item.category || 'Community Milestones',
      date: item.date ? item.date.split('T')[0] : new Date().toISOString().split('T')[0],
      image: item.image || '',
      featured: !!item.featured,
      isPublished: item.isPublished !== undefined ? item.isPublished : true
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      if (editingItem) {
        const res = await api.put(`/api/achievements/admin/${editingItem._id}`, formData);
        if (res.data?.success) {
          setSuccess(`Updated achievement: ${formData.title}`);
          setIsModalOpen(false);
          fetchAchievements();
        }
      } else {
        const res = await api.post('/api/achievements/admin', formData);
        if (res.data?.success) {
          setSuccess(`Created achievement: ${formData.title}`);
          setIsModalOpen(false);
          fetchAchievements();
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save achievement');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete achievement "${title}"?`)) return;
    try {
      const res = await api.delete(`/api/achievements/admin/${id}`);
      if (res.data?.success) {
        setSuccess(`Deleted achievement: ${title}`);
        fetchAchievements();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete achievement');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="font-mono text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
            Honors CMS
          </span>
          <h1 className="font-mono text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight mt-1">
            Community Achievements
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Manage honors, certifications, awards, and milestones.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          <span>New Achievement</span>
        </button>
      </div>

      {success && (
        <div className="p-4 bg-[#A855F7]/10 border border-[#A855F7]/30 text-white flex items-center justify-between font-mono text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#A855F7]" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-white flex items-center justify-between font-mono text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Roster Table / Cards */}
      {loading ? (
        <div className="h-40 bg-[#1B2230] border border-white/10 animate-pulse" />
      ) : achievements.length === 0 ? (
        <div className="p-10 bg-[#1B2230] border border-white/15 text-center font-mono text-sm text-text-secondary">
          No achievements recorded yet. Click "New Achievement" to publish one.
        </div>
      ) : (
        <div className="space-y-3">
          {achievements.map((item) => (
            <div
              key={item._id}
              className="bg-[#1B2230] border border-white/15 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-[#A855F7] px-2 py-0.5 bg-[#A855F7]/10 border border-[#A855F7]/30 uppercase font-bold">
                    {item.category}
                  </span>
                  <span className="font-mono text-xs text-text-muted">
                    {item.date ? new Date(item.date).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
                <h3 className="font-mono font-bold text-base text-white uppercase">{item.title}</h3>
                <p className="text-xs text-text-secondary line-clamp-1 max-w-xl">{item.description}</p>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  onClick={() => openEditModal(item)}
                  className="p-2 bg-[#11151D] border border-white/15 hover:border-[#A855F7] text-white"
                  title="Edit"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(item._id, item.title)}
                  className="p-2 bg-[#11151D] border border-white/15 hover:border-red-500 text-red-400"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 sm:p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-mono font-bold text-lg text-white uppercase">
                {editingItem ? 'Edit Achievement' : 'New Achievement'}
              </h2>
              <button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5 text-text-secondary" /></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block font-mono text-xs uppercase text-text-secondary mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-xs uppercase text-text-secondary mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  >
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-xs uppercase text-text-secondary mb-1">Date</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-xs uppercase text-text-secondary mb-1">Image URL (Optional)</label>
                <input
                  type="url"
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-xs font-mono bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div>
                <label className="block font-mono text-xs uppercase text-text-secondary mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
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
                  {submitting ? 'Saving...' : 'Save Achievement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminAchievements;

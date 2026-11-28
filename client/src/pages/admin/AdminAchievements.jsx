import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Sparkles
} from 'lucide-react';
import api from '../../api/axios';

const AdminAchievements = () => {
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    category: 'Community Milestone',
    metricValue: '',
    metricLabel: '',
    description: '',
    year: '2026',
    order: 1
  });
  const [submitting, setSubmitting] = useState(false);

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
      category: 'Community Milestone',
      metricValue: '',
      metricLabel: '',
      description: '',
      year: '2026',
      order: achievements.length + 1
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      title: item.title || '',
      category: item.category || 'Community Milestone',
      metricValue: item.metricValue || '',
      metricLabel: item.metricLabel || '',
      description: item.description || '',
      year: item.year || '2026',
      order: item.order || 1
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) {
      setError('Please provide title and description');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      if (editingItem) {
        const res = await api.put(`/api/achievements/admin/${editingItem._id}`, formData);
        if (res.data?.success) {
          setSuccess(`Achievement updated: ${formData.title}`);
          setIsModalOpen(false);
          fetchAchievements();
        }
      } else {
        const res = await api.post('/api/achievements/admin', formData);
        if (res.data?.success) {
          setSuccess(`New achievement created: ${formData.title}`);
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
        setSuccess(`Achievement removed: ${title}`);
        fetchAchievements();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete achievement');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-dark/20">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">
            Community <span className="text-primary">Achievements</span>
          </h1>
          <p className="text-xs sm:text-sm text-dark/70 font-medium">
            Showcase AWS milestones, certifications earned, and student builder accolades.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-primary hover:bg-primary-dark text-white font-black text-xs uppercase px-4 py-3 rounded-xl border-2 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-accent-lime" />
          Add Milestone / Achievement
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

      {/* Grid of Achievements */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {achievements.map((item) => (
          <div
            key={item._id}
            className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between mb-3">
                <span className="bg-accent-lime text-dark text-[10px] font-black uppercase px-2.5 py-1 rounded-md border border-dark">
                  {item.category}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(item)}
                    className="p-1.5 rounded-lg border border-dark bg-accent-yellow hover:bg-yellow-400 text-dark cursor-pointer shadow-neo-sm"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(item._id, item.title)}
                    className="p-1.5 rounded-lg border border-dark bg-red-100 hover:bg-red-200 text-red-700 cursor-pointer shadow-neo-sm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {item.metricValue && (
                <div className="text-3xl font-black text-primary mb-1">
                  {item.metricValue}{' '}
                  <span className="text-xs font-bold text-dark uppercase">{item.metricLabel}</span>
                </div>
              )}

              <h3 className="font-black text-base text-dark uppercase tracking-tight mb-2">
                {item.title}
              </h3>

              <p className="text-xs text-dark/70 font-medium leading-relaxed">
                {item.description}
              </p>
            </div>

            <div className="pt-3 border-t border-dark/15 mt-4 flex items-center justify-between text-[11px] font-bold text-dark/60">
              <span>Year: {item.year}</span>
              <span>Priority Order: #{item.order}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-dark/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border-4 border-dark rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-neo-lg my-8">
            <div className="flex justify-between items-center mb-6 pb-3 border-b-2 border-dark">
              <h2 className="text-xl font-black text-dark uppercase">
                {editingItem ? 'Edit Achievement' : 'New Achievement'}
              </h2>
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
                  Achievement Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 100+ Cloud Quest Certified Builders"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm cursor-pointer"
                  >
                    <option value="Community Milestone">Community Milestone</option>
                    <option value="AWS Certification">AWS Certification</option>
                    <option value="Hackathon Triumph">Hackathon Triumph</option>
                    <option value="Institutional Accolade">Institutional Accolade</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Year
                  </label>
                  <input
                    type="text"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Highlight Metric Value
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 100+, 1st, 15+"
                    value={formData.metricValue}
                    onChange={(e) => setFormData({ ...formData, metricValue: e.target.value })}
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Metric Label
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Certified Builders"
                    value={formData.metricLabel}
                    onChange={(e) => setFormData({ ...formData, metricLabel: e.target.value })}
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-dark mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Details of the achievement, impact on AIMT student community..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl p-3 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                ></textarea>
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
                  {submitting ? 'Saving...' : editingItem ? 'Update Milestone' : 'Save Milestone'}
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

import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  QrCode,
  Eye,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Download,
  AlertCircle,
  Clock,
  MapPin,
  X
} from 'lucide-react';
import api from '../../api/axios';

export const AdminEvents = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);
  const [qrModalEvent, setQrModalEvent] = useState(null);

  // Form State
  const initialForm = {
    title: '',
    slug: '',
    description: '',
    category: 'Cloud Architecture',
    eventDate: '',
    time: '',
    venue: 'Seminar Hall 1, CSE Dept, AIMT Lucknow',
    mode: 'Offline',
    meetupUrl: '',
    capacity: 100,
    publicationStatus: 'published',
    bannerUrl: '',
    speaker: {
      name: '',
      title: '',
      company: '',
      bio: '',
      avatarUrl: ''
    }
  };
  const [formData, setFormData] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/events/admin/all');
      if (res.data?.success) {
        setEvents(res.data.events || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const openCreateModal = () => {
    setEditingEventId(null);
    setFormData(initialForm);
    setIsModalOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingEventId(ev._id);
    setFormData({
      title: ev.title || '',
      slug: ev.slug || '',
      description: ev.description || '',
      category: ev.category || 'Cloud Architecture',
      eventDate: ev.eventDate ? ev.eventDate.split('T')[0] : '',
      time: ev.time || '',
      venue: ev.venue || '',
      mode: ev.mode || 'Offline',
      meetupUrl: ev.meetupUrl || '',
      capacity: ev.capacity || 100,
      publicationStatus: ev.publicationStatus || 'published',
      bannerUrl: ev.bannerUrl || '',
      speaker: {
        name: ev.speaker?.name || '',
        title: ev.speaker?.title || '',
        company: ev.speaker?.company || '',
        bio: ev.speaker?.bio || '',
        avatarUrl: ev.speaker?.avatarUrl || ''
      }
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setError('Event title is required.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      if (editingEventId) {
        const res = await api.put(`/api/events/admin/${editingEventId}`, formData);
        if (res.data?.success) {
          setSuccess(`Event "${formData.title}" updated successfully.`);
          setIsModalOpen(false);
          fetchEvents();
        }
      } else {
        const res = await api.post('/api/events/admin', formData);
        if (res.data?.success) {
          setSuccess(`Event "${formData.title}" published successfully.`);
          setIsModalOpen(false);
          fetchEvents();
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete event "${title}"?`)) return;
    try {
      const res = await api.delete(`/api/events/admin/${id}`);
      if (res.data?.success) {
        setSuccess(`Event "${title}" deleted.`);
        fetchEvents();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete event');
    }
  };

  const filteredEvents = events.filter((ev) => {
    const matchesSearch =
      ev.title.toLowerCase().includes(search.toLowerCase()) ||
      (ev.category && ev.category.toLowerCase().includes(search.toLowerCase()));
    const matchesStatus =
      statusFilter === 'all' || ev.publicationStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 font-mono text-xs">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
            Curriculum Operations
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight mt-1">
            Events & Workshops
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Create, schedule, and manage technical sessions, Meetup URLs, and QR check-in assets.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="btn-primary py-2.5 px-4"
        >
          <Plus className="w-4 h-4" />
          <span>New Session</span>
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

      {/* Filter / Search Bar */}
      <div className="bg-[#1B2230] border border-white/15 p-4 flex flex-col sm:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events by title or category..."
            className="w-full pl-9 pr-4 py-2 bg-[#11151D] border border-white/15 text-white placeholder-text-muted focus:outline-none focus:border-[#A855F7]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-text-secondary shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#11151D] border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-[#A855F7] cursor-pointer w-full sm:w-auto"
          >
            <option value="all">All Events ({events.length})</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
        </div>
      </div>

      {/* Events Table */}
      <div className="bg-[#1B2230] border border-white/15 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-text-secondary">
            Fetching Session Catalog...
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="p-8 text-center text-text-muted">
            No events match your criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#11151D] border-b border-white/10 text-[10px] uppercase text-text-muted tracking-wider">
                  <th className="py-3 px-4">Event Details</th>
                  <th className="py-3 px-4">Date & Mode</th>
                  <th className="py-3 px-4">Speaker</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-text-secondary">
                {filteredEvents.map((ev) => (
                  <tr key={ev._id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-white text-sm">{ev.title}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-[#A855F7] px-1.5 py-0.2 border border-[#A855F7]/30 bg-[#A855F7]/10">
                          {ev.category}
                        </span>
                        {ev.meetupUrl && (
                          <a
                            href={ev.meetupUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-text-muted hover:text-white flex items-center gap-1"
                          >
                            Meetup <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-white font-bold">
                        {ev.eventDate ? new Date(ev.eventDate).toLocaleDateString() : 'TBD'}
                      </div>
                      <div className="text-[10px] text-text-muted">{ev.mode} • {ev.time || 'TBD'}</div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-white">{ev.speaker?.name || 'TBD'}</div>
                      <div className="text-[10px] text-text-muted">{ev.speaker?.title || 'Instructor'}</div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`px-2 py-0.5 text-[9px] uppercase font-bold border ${
                        ev.publicationStatus === 'published'
                          ? 'border-green-500/40 text-green-400 bg-green-950/20'
                          : 'border-yellow-500/40 text-yellow-400 bg-yellow-950/20'
                      }`}>
                        {ev.publicationStatus}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setQrModalEvent(ev)}
                          className="p-1.5 bg-[#11151D] border border-white/15 hover:border-[#A855F7] text-[#A855F7]"
                          title="View Attendance QR"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEditModal(ev)}
                          className="p-1.5 bg-[#11151D] border border-white/15 hover:border-yellow-400 text-yellow-400"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(ev._id, ev.title)}
                          className="p-1.5 bg-[#11151D] border border-white/15 hover:border-red-400 text-red-400"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* QR MODAL */}
      {qrModalEvent && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 max-w-sm w-full text-center space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h3 className="font-bold text-white uppercase text-sm">Attendance QR Code</h3>
              <button onClick={() => setQrModalEvent(null)}><X className="w-4 h-4 text-text-muted" /></button>
            </div>
            <p className="text-[11px] text-text-secondary">{qrModalEvent.title}</p>
            {qrModalEvent.qrCode ? (
              <div className="p-3 bg-white inline-block">
                <img src={qrModalEvent.qrCode} alt="Attendance QR" className="w-48 h-48 mx-auto" />
              </div>
            ) : (
              <div className="p-6 bg-[#11151D] border border-white/10 text-text-muted text-xs">
                QR Code Not Generated
              </div>
            )}
            <button
              onClick={() => setQrModalEvent(null)}
              className="btn-secondary w-full justify-center py-2 text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-bold text-base text-white uppercase">
                {editingEventId ? 'Edit Session Dossier' : 'Schedule New Session'}
              </h2>
              <button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5 text-text-muted" /></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block uppercase text-text-secondary mb-1">Session Title *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Serverless Architecture on AWS"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-text-secondary mb-1">Category</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-text-secondary mb-1">Format Mode</label>
                  <select
                    value={formData.mode}
                    onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  >
                    <option value="Offline">Offline / Campus Hall</option>
                    <option value="Online">Online / Cloud Lab</option>
                    <option value="Hybrid">Hybrid Masterclass</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-text-secondary mb-1">Event Date</label>
                  <input
                    type="date"
                    value={formData.eventDate}
                    onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-text-secondary mb-1">Time Range</label>
                  <input
                    type="text"
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    placeholder="02:00 PM - 04:30 PM"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
              </div>

              <div>
                <label className="block uppercase text-text-secondary mb-1">Venue / Physical Location</label>
                <input
                  type="text"
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div>
                <label className="block uppercase text-text-secondary mb-1">Official Meetup RSVP URL</label>
                <input
                  type="url"
                  value={formData.meetupUrl}
                  onChange={(e) => setFormData({ ...formData, meetupUrl: e.target.value })}
                  placeholder="https://www.meetup.com/aws-student-builder-group-aimt/..."
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div>
                <label className="block uppercase text-text-secondary mb-1">Session Description</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7] resize-none"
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
                  {submitting ? 'Saving...' : 'Save Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminEvents;

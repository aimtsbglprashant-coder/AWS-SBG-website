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

const AdminEvents = () => {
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
      eventDate: ev.eventDate ? new Date(ev.eventDate).toISOString().split('T')[0] : '',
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

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete event "${title}"? This cannot be undone.`)) return;
    try {
      const res = await api.delete(`/api/events/admin/${id}`);
      if (res.data?.success) {
        setSuccess(`Event "${title}" successfully removed.`);
        fetchEvents();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete event');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      if (editingEventId) {
        const res = await api.put(`/api/events/admin/${editingEventId}`, formData);
        if (res.data?.success) {
          setSuccess('Event updated successfully!');
          setIsModalOpen(false);
          fetchEvents();
        }
      } else {
        const res = await api.post('/api/events/admin/create', formData);
        if (res.data?.success) {
          setSuccess('New event created successfully with generated attendance QR!');
          setIsModalOpen(false);
          fetchEvents();
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredEvents = events.filter((ev) => {
    const matchesSearch = ev.title?.toLowerCase().includes(search.toLowerCase()) ||
      ev.category?.toLowerCase().includes(search.toLowerCase());
    if (statusFilter === 'all') return matchesSearch;
    if (statusFilter === 'published') return matchesSearch && ev.publicationStatus === 'published';
    if (statusFilter === 'draft') return matchesSearch && ev.publicationStatus === 'draft';
    return matchesSearch;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-dark/20">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">
            Event <span className="text-primary">Management</span>
          </h1>
          <p className="text-xs sm:text-sm text-dark/70 font-medium">
            Manage AWS technical sessions, Meetup URLs, and attendance QR tokens.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-primary hover:bg-primary-dark text-white font-black text-xs uppercase px-4 py-3 rounded-xl border-2 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-accent-lime" />
          Create New Event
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

      {/* Filter / Search Bar */}
      <div className="bg-white border-3 border-dark rounded-2xl p-4 shadow-neo flex flex-col sm:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-dark/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events by title or category..."
            className="w-full pl-10 pr-4 py-2 bg-bg-offwhite border-2 border-dark rounded-xl font-bold text-xs text-dark focus:outline-none focus:border-primary shadow-neo-sm"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-dark/60 shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 font-bold text-xs text-dark focus:outline-none focus:border-primary shadow-neo-sm cursor-pointer w-full sm:w-auto"
          >
            <option value="all">All Events ({events.length})</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
        </div>
      </div>

      {/* Events Table / Card List */}
      <div className="bg-white border-3 border-dark rounded-2xl shadow-neo overflow-hidden">
        {loading ? (
          <div className="p-8 text-center font-bold text-xs uppercase text-dark/70">
            Fetching Event Catalog...
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="p-8 text-center text-dark/60 font-medium text-xs">
            No events match your criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-bg-offwhite border-b-2 border-dark text-[11px] font-black uppercase text-dark tracking-wider">
                  <th className="py-3 px-4">Event Details</th>
                  <th className="py-3 px-4">Date & Mode</th>
                  <th className="py-3 px-4">Speaker</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-dark/10 text-xs">
                {filteredEvents.map((ev) => (
                  <tr key={ev._id} className="hover:bg-yellow-50/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-black text-dark text-sm">{ev.title}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold px-2 py-0.5 rounded">
                          {ev.category}
                        </span>
                        {ev.meetupUrl && (
                          <a
                            href={ev.meetupUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-primary underline flex items-center gap-0.5 font-bold"
                          >
                            Meetup Link <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-dark">
                        {new Date(ev.eventDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </div>
                      <div className="text-[11px] text-dark/60 font-semibold">{ev.time} • {ev.mode}</div>
                    </td>

                    <td className="py-3 px-4">
                      {ev.speaker?.name ? (
                        <div>
                          <div className="font-bold text-dark">{ev.speaker.name}</div>
                          <div className="text-[10px] text-dark/60">{ev.speaker.title} ({ev.speaker.company})</div>
                        </div>
                      ) : (
                        <span className="text-dark/40 font-semibold">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-1 rounded-md border ${
                          ev.publicationStatus === 'published'
                            ? 'bg-accent-lime text-dark border-dark'
                            : 'bg-dark/10 text-dark/70 border-dark/30'
                        }`}
                      >
                        {ev.publicationStatus}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setQrModalEvent(ev)}
                          title="View Attendance QR Code"
                          className="p-1.5 rounded-lg border border-dark bg-accent-yellow hover:bg-yellow-400 text-dark transition-all cursor-pointer shadow-neo-sm"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEditModal(ev)}
                          title="Edit Event"
                          className="p-1.5 rounded-lg border border-dark bg-white hover:bg-bg-offwhite text-dark transition-all cursor-pointer shadow-neo-sm"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(ev._id, ev.title)}
                          title="Delete Event"
                          className="p-1.5 rounded-lg border border-dark bg-red-100 hover:bg-red-200 text-red-700 transition-all cursor-pointer shadow-neo-sm"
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

      {/* QR Code Inspection Modal */}
      {qrModalEvent && (
        <div className="fixed inset-0 z-50 bg-dark/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border-4 border-dark rounded-3xl max-w-sm w-full p-6 shadow-neo-lg text-center animate-fade-in">
            <div className="flex justify-between items-center mb-4 pb-2 border-b-2 border-dark">
              <span className="text-xs font-black uppercase tracking-wider text-primary">Attendance QR</span>
              <button
                onClick={() => setQrModalEvent(null)}
                className="p-1 rounded-lg border border-dark hover:bg-bg-offwhite"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h3 className="font-black text-dark text-base uppercase mb-1">{qrModalEvent.title}</h3>
            <p className="text-[11px] font-semibold text-dark/60 mb-4">
              Scan this code during the session at AIMT Lucknow to verify attendance.
            </p>

            <div className="p-4 bg-bg-offwhite border-3 border-dark rounded-2xl inline-block shadow-neo-sm mb-4">
              {qrModalEvent.qrCodeDataUrl ? (
                <img
                  src={qrModalEvent.qrCodeDataUrl}
                  alt={`QR for ${qrModalEvent.title}`}
                  className="w-48 h-48 mx-auto"
                />
              ) : (
                <div className="w-48 h-48 flex items-center justify-center text-xs font-bold text-dark/50">
                  QR Not Generated
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {qrModalEvent.qrCodeDataUrl && (
                <a
                  href={qrModalEvent.qrCodeDataUrl}
                  download={`aws-sbg-${qrModalEvent.slug}-attendance-qr.png`}
                  className="flex-1 bg-accent-lime text-dark font-black text-xs uppercase py-2.5 rounded-xl border-2 border-dark shadow-neo-sm flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Image
                </a>
              )}
              <button
                onClick={() => setQrModalEvent(null)}
                className="bg-dark text-white font-bold text-xs uppercase px-4 py-2.5 rounded-xl border-2 border-dark"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Event Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-dark/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border-4 border-dark rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-neo-lg my-8">
            <div className="flex justify-between items-center mb-6 pb-3 border-b-2 border-dark">
              <div>
                <h2 className="text-xl font-black text-dark uppercase">
                  {editingEventId ? 'Edit AWS Event' : 'Create AWS Event'}
                </h2>
                <p className="text-xs text-dark/60 font-semibold">
                  Configure event details and external Meetup integration.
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Event Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. AWS Cloud Quest Workshop"
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  >
                    <option value="Cloud Architecture">Cloud Architecture</option>
                    <option value="AI & Machine Learning">AI & Machine Learning</option>
                    <option value="Hands-on Workshop">Hands-on Workshop</option>
                    <option value="Certification Bootcamp">Certification Bootcamp</option>
                    <option value="Hackathon">Hackathon</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-dark mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Event agenda, topics covered, prerequisites..."
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl p-3 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                ></textarea>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.eventDate}
                    onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Time
                  </label>
                  <input
                    type="text"
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    placeholder="10:00 AM - 1:00 PM IST"
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Mode
                  </label>
                  <select
                    value={formData.mode}
                    onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  >
                    <option value="Offline">Offline (Campus)</option>
                    <option value="Online">Online</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    Venue
                  </label>
                  <input
                    type="text"
                    value={formData.venue}
                    onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                    placeholder="Seminar Hall 1, AIMT Lucknow"
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1">
                    External AWS Meetup URL *
                  </label>
                  <input
                    type="url"
                    required
                    value={formData.meetupUrl}
                    onChange={(e) => setFormData({ ...formData, meetupUrl: e.target.value })}
                    placeholder="https://www.meetup.com/aws-student-builder-group-aimt-lucknow/events/..."
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                  />
                </div>
              </div>

              {/* Speaker Details */}
              <div className="p-4 bg-bg-offwhite border-2 border-dark rounded-xl space-y-3">
                <div className="text-xs font-black uppercase text-dark tracking-wide">
                  Featured Speaker Details
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <input
                      type="text"
                      placeholder="Speaker Name"
                      value={formData.speaker.name}
                      onChange={(e) => setFormData({ ...formData, speaker: { ...formData.speaker, name: e.target.value } })}
                      className="w-full bg-white border border-dark rounded-lg px-2.5 py-1.5 text-xs font-bold text-dark"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Title (e.g. Cloud Support Eng)"
                      value={formData.speaker.title}
                      onChange={(e) => setFormData({ ...formData, speaker: { ...formData.speaker, title: e.target.value } })}
                      className="w-full bg-white border border-dark rounded-lg px-2.5 py-1.5 text-xs font-bold text-dark"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Company (e.g. AWS)"
                      value={formData.speaker.company}
                      onChange={(e) => setFormData({ ...formData, speaker: { ...formData.speaker, company: e.target.value } })}
                      className="w-full bg-white border border-dark rounded-lg px-2.5 py-1.5 text-xs font-bold text-dark"
                    />
                  </div>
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
                  {submitting ? 'Saving...' : editingEventId ? 'Update Event' : 'Create Event'}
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

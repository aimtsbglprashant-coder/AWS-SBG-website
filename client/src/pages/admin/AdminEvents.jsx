import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
  Lock,
  Unlock,
  User,
  Users,
  X
} from 'lucide-react';
import api, { eventService } from '../../services/api';
import { ImageUploadField } from '../../components/common/ImageUploadField';
import { optimizeImageUrl } from '../../utils/imageOptimize';
import { classifyEventLifecycle, formatEventCalendarDate } from '../../utils/eventLifecycle';

const createEmptySpeaker = () => ({
  name: '',
  designation: '',
  organization: '',
  bio: '',
  photoUrl: '',
  profileUrl: ''
});

const mapEventSpeakersToForm = (ev) => {
  if (Array.isArray(ev.speakers) && ev.speakers.length > 0) {
    return ev.speakers.map((s) => ({
      name: s?.name || '',
      designation: s?.designation || s?.title || '',
      organization: s?.organization || s?.company || '',
      bio: s?.bio || '',
      photoUrl: s?.photoUrl || s?.avatarUrl || '',
      profileUrl: s?.profileUrl || s?.linkedinUrl || ''
    }));
  }

  const legacyName = ev.speakerName || ev.speaker?.name || '';
  const legacyDesignation = ev.speakerDesignation || ev.speaker?.title || ev.speaker?.designation || '';
  const legacyOrganization = ev.speaker?.company || ev.speaker?.organization || '';
  const legacyBio = ev.speaker?.bio || '';
  const legacyPhoto = ev.speakerImage || ev.speaker?.avatarUrl || ev.speaker?.photoUrl || '';
  const legacyProfile = ev.speaker?.linkedinUrl || ev.speaker?.profileUrl || '';

  if (
    legacyName ||
    legacyDesignation ||
    legacyOrganization ||
    legacyBio ||
    legacyPhoto ||
    legacyProfile
  ) {
    return [
      {
        name: legacyName,
        designation: legacyDesignation,
        organization: legacyOrganization,
        bio: legacyBio,
        photoUrl: legacyPhoto,
        profileUrl: legacyProfile
      }
    ];
  }

  return [createEmptySpeaker()];
};

const formatTime24To12 = (time24) => {
  if (!time24 || !/^([01]?\d|2[0-3]):([0-5]\d)$/.test(time24)) return '';
  const [hStr, mStr] = time24.split(':');
  let h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${mStr} ${period}`;
};

const parseTimeTo24 = (raw) => {
  const s = (raw || '').trim();
  if (!s) return '';
  const match24 = s.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (match24) {
    return `${String(match24[1]).padStart(2, '0')}:${match24[2]}`;
  }
  const match12 = s.match(/^(\d{1,2})(?::([0-5]\d))?\s*(AM|PM)$/i);
  if (match12) {
    let h = Number(match12[1]);
    const m = match12[2] || '00';
    const period = match12[3].toUpperCase();
    if (h >= 1 && h <= 12) {
      if (h === 12) h = period === 'AM' ? 0 : 12;
      else if (period === 'PM') h += 12;
      return `${String(h).padStart(2, '0')}:${m}`;
    }
  }
  return '';
};

const extractStartEnd24 = (startRaw, endRaw) => {
  const startStr = (startRaw || '').trim();
  const rangeParts = startStr.split(/\s*(?:[-–—]|\bto\b)\s*/i);
  if (rangeParts.length === 2 && rangeParts[0] && rangeParts[1]) {
    return {
      startTime: parseTimeTo24(rangeParts[0]) || '14:00',
      endTime: parseTimeTo24(rangeParts[1]) || parseTimeTo24(endRaw) || '16:30'
    };
  }
  return {
    startTime: parseTimeTo24(startStr) || '14:00',
    endTime: parseTimeTo24(endRaw) || '16:30'
  };
};

const formatTableTimeRange = (startRaw, endRaw) => {
  const start = (startRaw || '').trim();
  const end = (endRaw || '').trim();
  if (!start && !end) return 'TBD';
  if (start && /(?:\s(?:[-–—]|to)\s|\d\s*[-–—]\s*\d)/i.test(start)) {
    return start;
  }
  return end ? `${start || 'TBD'} - ${end}` : start || 'TBD';
};

const openNativePicker = (e) => {
  try {
    e.currentTarget.showPicker?.();
  } catch {
    // Fallback: browser native icon click
  }
};

export const AdminEvents = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [togglingEventId, setTogglingEventId] = useState(null);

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
    startTime: '14:00',
    endTime: '16:30',
    venue: 'Seminar Hall 1, CSE Dept, AIMT Lucknow',
    mode: 'Offline',
    meetupUrl: '',
    capacity: 100,
    registrationStatus: 'open',
    registrationMode: 'open',
    publicationStatus: 'published',
    coverImage: '',
    innerPosterImage: '',
    speakers: [createEmptySpeaker()],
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
    setError('');
    setEditingEventId(null);
    setFormData({
      ...initialForm,
      speakers: [createEmptySpeaker()],
      speaker: { ...initialForm.speaker }
    });
    setIsModalOpen(true);
  };

  const openEditModal = (ev) => {
    setError('');
    setEditingEventId(ev._id);
    const mappedSpeakers = mapEventSpeakersToForm(ev);
    const primary = mappedSpeakers[0] || createEmptySpeaker();
    const { startTime, endTime } = extractStartEnd24(
      ev.startTime || ev.time,
      ev.endTime
    );

    setFormData({
      title: ev.title || '',
      slug: ev.slug || '',
      description: ev.description || '',
      category: ev.category || 'Cloud Architecture',
      eventDate: ev.eventDate ? ev.eventDate.split('T')[0] : '',
      startTime,
      endTime,
      venue: ev.venue || '',
      mode: ev.eventMode || ev.mode || 'Offline',
      meetupUrl: ev.meetupRegistrationUrl || ev.meetupUrl || '',
      capacity: ev.capacity || 100,
      registrationStatus: ev.registrationStatus || 'open',
      registrationMode: ev.registrationMode || 'open',
      publicationStatus: ev.publicationStatus || 'published',
      coverImage: ev.coverImage || ev.bannerUrl || '',
      innerPosterImage: ev.innerPosterImage || '',
      speakers: mappedSpeakers,
      speaker: {
        name: primary.name,
        title: primary.designation,
        company: primary.organization,
        bio: primary.bio,
        avatarUrl: primary.photoUrl
      }
    });
    setIsModalOpen(true);
  };

  const updateSpeakerField = (idx, field, value) => {
    setFormData((prev) => {
      const nextSpeakers = (prev.speakers || []).map((spk, i) =>
        i === idx ? { ...spk, [field]: value } : spk
      );
      const primary = nextSpeakers[0] || createEmptySpeaker();
      return {
        ...prev,
        speakers: nextSpeakers,
        speaker: {
          name: primary.name,
          title: primary.designation,
          company: primary.organization,
          bio: primary.bio,
          avatarUrl: primary.photoUrl
        }
      };
    });
  };

  const addSpeakerRow = () => {
    setFormData((prev) => ({
      ...prev,
      speakers: [...(prev.speakers || []), createEmptySpeaker()]
    }));
  };

  const removeSpeakerRow = (idx) => {
    setFormData((prev) => {
      const filtered = (prev.speakers || []).filter((_, i) => i !== idx);
      const nextSpeakers = filtered.length > 0 ? filtered : [createEmptySpeaker()];
      const primary = nextSpeakers[0] || createEmptySpeaker();
      return {
        ...prev,
        speakers: nextSpeakers,
        speaker: {
          name: primary.name,
          title: primary.designation,
          company: primary.organization,
          bio: primary.bio,
          avatarUrl: primary.photoUrl
        }
      };
    });
  };

  const handleToggleRegistration = async (ev) => {
    const currentStatus = ev.registrationStatus === 'closed' ? 'closed' : 'open';
    const nextStatus = currentStatus === 'closed' ? 'open' : 'closed';

    try {
      setTogglingEventId(ev._id);
      setError('');
      const res = await eventService.toggleRegistrationStatus(ev._id, {
        registrationStatus: nextStatus
      });
      if (res.data?.success) {
        const resolvedStatus = res.data.registrationStatus || nextStatus;
        setEvents((prev) =>
          prev.map((item) =>
            item._id === ev._id ? { ...item, registrationStatus: resolvedStatus } : item
          )
        );
        setSuccess(
          `Registrations ${resolvedStatus === 'closed' ? 'closed' : 're-opened'} for "${ev.title}".`
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to toggle registration status');
    } finally {
      setTogglingEventId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setError('Event title is required.');
      return;
    }

    if (!formData.startTime || !formData.endTime) {
      setError('Please select both start time and end time.');
      return;
    }

    if (formData.endTime <= formData.startTime) {
      setError('End time must be after start time.');
      return;
    }

    const formattedStart = formatTime24To12(formData.startTime) || '11:00 AM';
    const formattedEnd = formatTime24To12(formData.endTime) || '01:00 PM';

    const cleanedSpeakers = (formData.speakers || [])
      .map((s) => ({
        name: (s.name || '').trim(),
        designation: (s.designation || '').trim(),
        organization: (s.organization || '').trim(),
        bio: (s.bio || '').trim(),
        photoUrl: (s.photoUrl || '').trim(),
        profileUrl: (s.profileUrl || '').trim()
      }))
      .filter(
        (s) =>
          s.name ||
          s.designation ||
          s.organization ||
          s.bio ||
          s.photoUrl ||
          s.profileUrl
      );

    const primary = cleanedSpeakers[0] || {
      name: '',
      designation: '',
      organization: '',
      bio: '',
      photoUrl: '',
      profileUrl: ''
    };

    const payload = {
      ...formData,
      startTime: formattedStart,
      endTime: formattedEnd,
      time: formattedStart,
      speakers: cleanedSpeakers,
      speakerName: primary.name,
      speakerDesignation: primary.designation,
      speakerImage: primary.photoUrl,
      speaker: {
        name: primary.name,
        title: primary.designation,
        company: primary.organization,
        bio: primary.bio,
        avatarUrl: primary.photoUrl,
        linkedinUrl: primary.profileUrl
      }
    };

    try {
      setSubmitting(true);
      setError('');
      if (editingEventId) {
        const res = await api.put(`/api/events/admin/${editingEventId}`, payload);
        if (res.data?.success) {
          setSuccess(`Event "${formData.title}" updated successfully.`);
          setIsModalOpen(false);
          fetchEvents();
        }
      } else {
        const res = await api.post('/api/events/admin/create', payload);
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
    <div className="space-y-6 font-sans text-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-xs text-[#A855F7] font-semibold">
            Curriculum operations
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Events &amp; workshops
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
          <span>New session</span>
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
          <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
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

      {/* Events Vertical Grid */}
      {loading ? (
        <div className="bg-[#1B2230] border border-white/15 p-8 text-center text-text-secondary">
          Fetching Session Catalog...
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="bg-[#1B2230] border border-white/15 p-8 text-center text-text-muted">
          No events match your criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredEvents.map((ev) => {
            const primarySpeaker =
              Array.isArray(ev.speakers) && ev.speakers.length > 0
                ? ev.speakers[0]
                : null;
            const speakerDisplayName =
              primarySpeaker?.name || ev.speakerName || ev.speaker?.name || 'TBD';
            const speakerDisplayRole =
              primarySpeaker?.designation ||
              ev.speakerDesignation ||
              ev.speaker?.title ||
              primarySpeaker?.organization ||
              '';
            const extraSpeakerCount =
              Array.isArray(ev.speakers) && ev.speakers.length > 1
                ? ev.speakers.length - 1
                : 0;
            const isRegClosed = ev.registrationStatus === 'closed';
            const phase = ev.eventDate ? classifyEventLifecycle(ev.eventDate) : 'upcoming';
            const topAccentClass =
              phase === 'live'
                ? 'bg-emerald-500'
                : phase === 'upcoming'
                  ? 'bg-[#A855F7]'
                  : 'bg-white/25';
            const meetupHref = ev.meetupRegistrationUrl || ev.meetupUrl;
            const timeLabel = formatTableTimeRange(ev.startTime || ev.time, ev.endTime);

            return (
              <div
                key={ev._id}
                className="bg-[#1B2230] border border-white/15 hover:border-[#A855F7]/50 transition-colors flex flex-col justify-between relative overflow-hidden"
              >
                <div className={`h-[2px] w-full ${topAccentClass}`} />

                {ev.coverImage && (
                  <div className="aspect-[3/1] w-full bg-[#11151D] border-b border-white/10 overflow-hidden">
                    <img
                      src={optimizeImageUrl(ev.coverImage, { width: 720, height: 240, crop: 'fill' })}
                      alt={ev.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover opacity-90"
                    />
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  {/* Top Status Pills & Title */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {phase === 'live' ? (
                        <span className="text-[11px] px-2 py-0.5 border border-emerald-500/40 text-emerald-300 bg-emerald-950/30 font-semibold">
                          Live today
                        </span>
                      ) : phase === 'upcoming' ? (
                        <span className="text-[11px] px-2 py-0.5 border border-[#A855F7]/40 text-[#C084FC] bg-[#A855F7]/10 font-semibold">
                          Upcoming
                        </span>
                      ) : (
                        <span className="text-[11px] px-2 py-0.5 border border-white/15 text-text-muted bg-[#11151D]">
                          Completed
                        </span>
                      )}

                      <span
                        className={`text-[11px] px-2 py-0.5 font-semibold capitalize border ${
                          ev.publicationStatus === 'published'
                            ? 'border-green-500/40 text-green-400 bg-green-950/20'
                            : 'border-yellow-500/40 text-yellow-400 bg-yellow-950/20'
                        }`}
                      >
                        {ev.publicationStatus}
                      </span>

                      <span
                        className={`text-[11px] px-2 py-0.5 font-semibold border ${
                          isRegClosed
                            ? 'border-rose-500/40 text-rose-300 bg-rose-950/30'
                            : 'border-emerald-500/40 text-emerald-300 bg-emerald-950/20'
                        }`}
                      >
                        Reg: {isRegClosed ? 'Closed' : 'Open'}
                      </span>

                      <span
                        className={`text-[11px] px-2 py-0.5 border ${
                          ev.registrationMode === 'approval_required'
                            ? 'border-amber-500/40 text-amber-300 bg-amber-950/30'
                            : 'border-[#A855F7]/30 text-[#C084FC] bg-[#A855F7]/10'
                        }`}
                      >
                        {ev.registrationMode === 'approval_required' ? 'Subject to approval' : 'Open for all'}
                      </span>

                      {ev.category && ev.category.trim() !== '' && (
                        <span className="text-[11px] px-2 py-0.5 border border-white/15 text-text-secondary bg-[#11151D]">
                          {ev.category}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display font-bold text-base sm:text-lg text-white leading-snug">
                      {ev.title}
                    </h3>
                  </div>

                  {/* Structured Vertical Event Specs */}
                  <div className="bg-[#11151D] border border-white/10 p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-start gap-2.5 text-text-secondary">
                      <Calendar className="w-3.5 h-3.5 text-[#A855F7] shrink-0 mt-0.5" />
                      <div>
                        <span className="text-white font-semibold">
                          {ev.eventDate ? formatEventCalendarDate(ev.eventDate) : 'TBD'}
                        </span>
                        <span className="text-text-muted"> • {timeLabel}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 text-text-secondary">
                      <MapPin className="w-3.5 h-3.5 text-[#FF9800] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-white font-medium">{ev.eventMode || ev.mode || 'TBD'}</span>
                        {ev.venue && (
                          <span className="text-text-muted break-words"> • {ev.venue}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 text-text-secondary pt-1 border-t border-white/5">
                      <User className="w-3.5 h-3.5 text-[#EC45E8] shrink-0 mt-0.5" />
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-white font-medium flex flex-wrap items-center gap-1.5">
                          <span>{speakerDisplayName}</span>
                          {extraSpeakerCount > 0 && (
                            <span className="text-[11px] px-1.5 py-0.5 border border-[#A855F7]/30 text-[#C084FC] bg-[#A855F7]/10">
                              +{extraSpeakerCount}
                            </span>
                          )}
                        </div>
                        {speakerDisplayRole && (
                          <p className="text-[11px] text-text-muted line-clamp-2 leading-relaxed">
                            {speakerDisplayRole}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Quick Links / Meta Row */}
                  <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#A855F7]" />
                      <span>{ev.registrationCount || 0} registered</span>
                    </span>

                    {meetupHref && (
                      <a
                        href={meetupHref}
                        target="_blank"
                        rel="noreferrer"
                        className="text-text-secondary hover:text-white inline-flex items-center gap-1"
                      >
                        <span>Meetup</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Bottom Card Action Bar */}
                <div className="px-4 py-3 bg-[#11151D] border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleRegistration(ev)}
                      disabled={togglingEventId === ev._id}
                      className={`px-2 py-1.5 border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors disabled:opacity-50 ${
                        isRegClosed
                          ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300 hover:bg-emerald-950/70'
                          : 'bg-rose-950/40 border-rose-500/40 text-rose-300 hover:bg-rose-950/70'
                      }`}
                      title={isRegClosed ? 'Re-open Registrations' : 'Close Registrations'}
                    >
                      {isRegClosed ? (
                        <>
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Open Reg</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Close Reg</span>
                        </>
                      )}
                    </button>

                    {ev.slug && (
                      <Link
                        to={`/events/${ev.slug}`}
                        className="text-xs font-medium text-text-secondary hover:text-white inline-flex items-center gap-1 px-1.5 py-1"
                        title="Preview public page"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#A855F7]" />
                        <span>View</span>
                      </Link>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setQrModalEvent(ev)}
                      className="px-2 py-1.5 bg-[#1B2230] border border-white/15 hover:border-[#A855F7] text-[#C084FC] inline-flex items-center gap-1 text-xs"
                      title="View Attendance QR"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>QR</span>
                    </button>
                    <button
                      onClick={() => openEditModal(ev)}
                      className="px-2 py-1.5 bg-[#1B2230] border border-white/15 hover:border-yellow-400 text-yellow-400 inline-flex items-center gap-1 text-xs"
                      title="Edit event"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => handleDelete(ev._id, ev.title)}
                      className="p-1.5 bg-[#1B2230] border border-white/15 hover:border-red-400 text-red-400"
                      title="Delete event"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QR MODAL */}
      {qrModalEvent && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 max-w-sm w-full text-center space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h3 className="font-display font-bold text-white text-sm">Attendance QR code</h3>
              <button onClick={() => setQrModalEvent(null)}><X className="w-4 h-4 text-text-muted" /></button>
            </div>
            <p className="text-xs text-text-secondary">{qrModalEvent.title}</p>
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
              <h2 className="font-display font-bold text-base text-white">
                {editingEventId ? 'Edit session overview' : 'Schedule new session'}
              </h2>
              <button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5 text-text-muted" /></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 flex items-center gap-2 text-xs">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block font-medium text-text-secondary mb-1">Session title *</label>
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
                  <label className="block font-medium text-text-secondary mb-1">Category</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-text-secondary mb-1">Format mode</label>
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

              {/* Event date + Native Start/End Time Pickers */}
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-medium text-text-secondary mb-1">Event date</label>
                    <input
                      type="date"
                      value={formData.eventDate}
                      onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                      onClick={openNativePicker}
                      className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white [color-scheme:dark] cursor-pointer focus:outline-none focus:border-[#A855F7]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-text-secondary mb-1">Start time *</label>
                    <input
                      type="time"
                      required
                      value={formData.startTime}
                      onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                      onClick={openNativePicker}
                      className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white [color-scheme:dark] cursor-pointer focus:outline-none focus:border-[#A855F7]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-text-secondary mb-1">End time *</label>
                    <input
                      type="time"
                      required
                      value={formData.endTime}
                      onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                      onClick={openNativePicker}
                      className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white [color-scheme:dark] cursor-pointer focus:outline-none focus:border-[#A855F7]"
                    />
                  </div>
                </div>
                {formData.startTime && formData.endTime && (
                  <p className="text-[11px] text-text-muted">
                    Selected slot:{' '}
                    <span className="text-[#C084FC] font-medium">
                      {formatTime24To12(formData.startTime)} - {formatTime24To12(formData.endTime)}
                    </span>
                  </p>
                )}
              </div>

              <div>
                <label className="block font-medium text-text-secondary mb-1">Venue / physical location</label>
                <input
                  type="text"
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div>
                <label className="block font-medium text-text-secondary mb-1">Official Meetup RSVP URL</label>
                <input
                  type="url"
                  value={formData.meetupUrl}
                  onChange={(e) => setFormData({ ...formData, meetupUrl: e.target.value })}
                  placeholder="https://www.meetup.com/aws-student-builder-group-aimt/..."
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              {/* Dynamic Speaker Details Section */}
              <div className="space-y-3 border border-white/15 bg-[#11151D] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-white">Speaker details</h3>
                    <p className="text-[11px] text-text-muted">
                      Add one or more speakers. If left empty, the event detail page shows an announcement placeholder.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addSpeakerRow}
                    className="px-2.5 py-1 bg-[#A855F7]/15 border border-[#A855F7]/40 text-[#C084FC] hover:bg-[#A855F7]/25 text-xs font-semibold flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add speaker</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {(formData.speakers || []).map((spk, idx) => (
                    <div
                      key={idx}
                      className="space-y-3 border-t border-white/10 pt-3 first:border-t-0 first:pt-0"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#A855F7]">
                          Speaker #{idx + 1}
                        </span>
                        {(formData.speakers || []).length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSpeakerRow(idx)}
                            className="text-[11px] text-red-400 hover:underline flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-medium text-text-secondary mb-1">Full name</label>
                          <input
                            type="text"
                            value={spk.name}
                            onChange={(e) => updateSpeakerField(idx, 'name', e.target.value)}
                            placeholder="e.g. Ananya Sharma"
                            className="w-full px-3 py-2 bg-[#1B2230] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                          />
                        </div>
                        <div>
                          <label className="block font-medium text-text-secondary mb-1">Designation / role</label>
                          <input
                            type="text"
                            value={spk.designation}
                            onChange={(e) => updateSpeakerField(idx, 'designation', e.target.value)}
                            placeholder="e.g. Senior Cloud Architect"
                            className="w-full px-3 py-2 bg-[#1B2230] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-medium text-text-secondary mb-1">Organization / company</label>
                          <input
                            type="text"
                            value={spk.organization}
                            onChange={(e) => updateSpeakerField(idx, 'organization', e.target.value)}
                            placeholder="e.g. AWS Community / AIMT"
                            className="w-full px-3 py-2 bg-[#1B2230] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                          />
                        </div>
                        <div>
                          <label className="block font-medium text-text-secondary mb-1">LinkedIn / profile URL</label>
                          <input
                            type="url"
                            value={spk.profileUrl}
                            onChange={(e) => updateSpeakerField(idx, 'profileUrl', e.target.value)}
                            placeholder="https://www.linkedin.com/in/..."
                            className="w-full px-3 py-2 bg-[#1B2230] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-medium text-text-secondary mb-1">Professional bio / talk summary</label>
                        <textarea
                          rows={2}
                          value={spk.bio}
                          onChange={(e) => updateSpeakerField(idx, 'bio', e.target.value)}
                          placeholder="Short background, certifications, or session focus..."
                          className="w-full px-3 py-2 bg-[#1B2230] border border-white/15 text-white focus:outline-none focus:border-[#A855F7] resize-none"
                        />
                      </div>

                      <ImageUploadField
                        label="Speaker avatar / photo URL (optional)"
                        hint="Square 1:1 recommended"
                        folderKey="speakers"
                        value={spk.photoUrl}
                        onChange={(url) => updateSpeakerField(idx, 'photoUrl', url)}
                        placeholder="https://res.cloudinary.com/..."
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Registration Access Policy */}
              <div className="space-y-2">
                <label className="block font-medium text-text-secondary">
                  Registration access option
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, registrationMode: 'open' })}
                    className={`p-3 border text-left transition-colors ${
                      formData.registrationMode !== 'approval_required'
                        ? 'bg-[#A855F7]/15 border-[#A855F7] text-white'
                        : 'bg-[#11151D] border-white/15 text-text-secondary hover:border-white/30'
                    }`}
                  >
                    <div className="font-semibold text-xs text-white">Option A: Open for all</div>
                    <p className="text-xs text-text-muted mt-1">
                      Standard 2-step registration. Auto-confirmed with instant QR pass after Meetup check.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, registrationMode: 'approval_required' })}
                    className={`p-3 border text-left transition-colors ${
                      formData.registrationMode === 'approval_required'
                        ? 'bg-[#A855F7]/15 border-[#A855F7] text-white'
                        : 'bg-[#11151D] border-white/15 text-text-secondary hover:border-white/30'
                    }`}
                  >
                    <div className="font-semibold text-xs text-white">Option B: Subject to approval</div>
                    <p className="text-xs text-text-muted mt-1">
                      Collects Department, Branch, Year &amp; Section. Admin approves before QR pass is issued.
                    </p>
                  </button>
                </div>
              </div>

              {/* Event Posters (Outer & Inner) */}
              <div className="space-y-4">
                <div className="text-xs font-semibold text-white">Event posters</div>

                <ImageUploadField
                  label="Outer poster URL (Events list card)"
                  hint="1200 × 400 px (3:1)"
                  folderKey="banners"
                  value={formData.coverImage}
                  onChange={(url) => setFormData((prev) => ({ ...prev, coverImage: url }))}
                  placeholder="https://res.cloudinary.com/... (recommended 1200 x 400 px wide banner)"
                  previewLayout="wide-3-1"
                />

                <ImageUploadField
                  label="Inner poster URL (Event detail page)"
                  hint="1600 × 800 px (2:1)"
                  folderKey="events"
                  value={formData.innerPosterImage}
                  onChange={(url) => setFormData((prev) => ({ ...prev, innerPosterImage: url }))}
                  placeholder="https://res.cloudinary.com/... (recommended 1600 x 800 px landscape poster)"
                  previewLayout="wide-2-1"
                />
              </div>

              <div>
                <label className="block font-medium text-text-secondary mb-1">Session description</label>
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
                  {submitting ? 'Saving...' : 'Save session'}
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

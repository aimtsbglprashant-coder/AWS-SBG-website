import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  ArrowLeft,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Check,
  QrCode
} from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../api/axios';
import { EventQrPassCard } from '../components/events/EventQrPassCard';
import { optimizeImageUrl } from '../utils/imageOptimize';
import { classifyEventLifecycle, formatEventCalendarDate } from '../utils/eventLifecycle';

const EVENT_SILENT_SYNC_MS = 45000;
const APPROVAL_SILENT_SYNC_MS = 15000;
const ERROR_BACKOFF_MS = 45000;

const getRegStorageKey = (eventId) => `aws_sbg_reg_${eventId}`;

const loadStoredRegSession = (eventId) => {
  if (!eventId) return null;
  const key = getRegStorageKey(eventId);
  const raw = sessionStorage.getItem(key) || localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const persistRegSession = (eventId, sessionObj) => {
  if (!eventId || !sessionObj) return;
  const key = getRegStorageKey(eventId);
  const serialized = JSON.stringify(sessionObj);
  sessionStorage.setItem(key, serialized);
  localStorage.setItem(key, serialized);
};

const clearStoredRegSession = (eventId) => {
  if (!eventId) return;
  const key = getRegStorageKey(eventId);
  sessionStorage.removeItem(key);
  localStorage.removeItem(key);
};

const formatEventTimeRange = (startTime, endTime) => {
  const start = (startTime || '').trim();
  const end = (endTime || '').trim();
  if (!start && !end) return 'TBD';
  if (start && (/\s[-–—to]+\s/i.test(start) || /\d\s*[-–—]\s*\d/.test(start))) {
    return start;
  }
  return end ? `${start || 'TBD'} - ${end}` : start || 'TBD';
};

const sanitizeSingleSection = (rawValue) => {
  const match = String(rawValue || '').toUpperCase().match(/[A-Z]/);
  return match ? match[0] : '';
};

const isRegistrationClosedError = (err) => {
  const status = err?.response?.status;
  const code = err?.response?.data?.code;
  return status === 403 && code === 'REGISTRATION_CLOSED';
};

const normalizeEventSpeakers = (event) => {
  if (!event) return [];
  if (Array.isArray(event.speakers) && event.speakers.length > 0) {
    return event.speakers
      .map((s) => ({
        name: (s?.name || '').trim(),
        designation: (s?.designation || s?.title || '').trim(),
        organization: (s?.organization || s?.company || '').trim(),
        bio: (s?.bio || '').trim(),
        photoUrl: (s?.photoUrl || s?.avatarUrl || '').trim(),
        profileUrl: (s?.profileUrl || s?.linkedinUrl || '').trim()
      }))
      .filter((s) => s.name || s.designation || s.organization || s.bio || s.photoUrl);
  }

  const legacyName = (event.speakerName || event.speaker?.name || '').trim();
  const legacyDesignation = (event.speakerDesignation || event.speaker?.title || '').trim();
  const legacyOrganization = (event.speaker?.company || event.speaker?.organization || '').trim();
  const legacyBio = (event.speaker?.bio || '').trim();
  const legacyPhoto = (event.speakerImage || event.speaker?.avatarUrl || '').trim();
  const legacyProfile = (event.speaker?.linkedinUrl || event.speaker?.profileUrl || '').trim();

  if (legacyName || legacyDesignation || legacyOrganization || legacyBio || legacyPhoto) {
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

  return [];
};

export const EventDetail = () => {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // 2-Step Registration Workflow state
  const [showRegModal, setShowRegModal] = useState(false);
  const [regStep, setRegStep] = useState(1);
  const [participantName, setParticipantName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [branch, setBranch] = useState('');
  const [year, setYear] = useState('');
  const [section, setSection] = useState('');
  const [meetupConfirmed, setMeetupConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [regSession, setRegSession] = useState(null);
  const [regError, setRegError] = useState('');
  const [regPass, setRegPass] = useState(null);
  const [showPassLookup, setShowPassLookup] = useState(false);
  const [passLookupEmail, setPassLookupEmail] = useState('');
  const [passLookupRoll, setPassLookupRoll] = useState('');
  const [passLookupLoading, setPassLookupLoading] = useState(false);
  const [passLookupError, setPassLookupError] = useState('');
  const [statusFeedback, setStatusFeedback] = useState('');
  const [clockTick, setClockTick] = useState(() => Date.now());

  const mountedRef = useRef(true);
  const eventFetchInFlightRef = useRef(false);
  const statusSyncInFlightRef = useRef(false);
  const eventBackoffUntilRef = useRef(0);
  const statusBackoffUntilRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setClockTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (event?.registrationStatus === 'closed' && showRegModal && regSession?.status !== 'PARTICIPANT_CONFIRMED') {
      setShowRegModal(false);
      setRegError('Registrations for this event are currently closed.');
    }
  }, [event?.registrationStatus, showRegModal, regSession?.status]);

  const syncRegistrationStatus = useCallback(async (targetEventId, sessionCandidate, { silent = true } = {}) => {
    if (!targetEventId || !sessionCandidate) return null;
    if (statusSyncInFlightRef.current) return null;

    const payload =
      sessionCandidate.registrationId && sessionCandidate.continuationToken
        ? {
            registrationId: sessionCandidate.registrationId,
            continuationToken: sessionCandidate.continuationToken
          }
        : sessionCandidate.email && sessionCandidate.rollNumber
          ? {
              email: sessionCandidate.email,
              rollNumber: sessionCandidate.rollNumber
            }
          : null;

    if (!payload) return null;

    statusSyncInFlightRef.current = true;
    try {
      const statusRes = await api.post(`/api/events/${targetEventId}/registration/status`, payload);
      if (statusRes.data?.success && mountedRef.current) {
        const nextStatus = statusRes.data.registrationStatus;
        const merged = {
          ...sessionCandidate,
          registrationId: statusRes.data.registrationId || sessionCandidate.registrationId,
          participantName: statusRes.data.participantName || sessionCandidate.participantName,
          email: statusRes.data.email || sessionCandidate.email,
          phone: statusRes.data.phone ?? sessionCandidate.phone ?? '',
          rollNumber: statusRes.data.rollNumber || sessionCandidate.rollNumber,
          department: statusRes.data.department ?? sessionCandidate.department ?? '',
          branch: statusRes.data.branch ?? sessionCandidate.branch ?? '',
          year: statusRes.data.year ?? sessionCandidate.year ?? '',
          section: sanitizeSingleSection(statusRes.data.section ?? sessionCandidate.section ?? ''),
          status: nextStatus
        };

        persistRegSession(targetEventId, merged);
        setRegSession(merged);
        statusBackoffUntilRef.current = 0;

        if (nextStatus === 'PARTICIPANT_CONFIRMED' && statusRes.data.pass) {
          setRegPass(statusRes.data.pass);
          setRegStep(3);
          setShowPassLookup(false);
          setStatusFeedback('');
        } else if (
          nextStatus === 'PENDING_ADMIN_APPROVAL' ||
          nextStatus === 'REJECTED' ||
          nextStatus === 'CANCELLED'
        ) {
          setRegPass(null);
          setRegStep(3);
          if (!silent && nextStatus === 'PENDING_ADMIN_APPROVAL') {
            setStatusFeedback('Still pending organizer approval. We check automatically for updates.');
          } else {
            setStatusFeedback('');
          }
        } else if (nextStatus === 'PENDING_MEETUP_CONFIRMATION') {
          setRegPass(null);
          if (merged.continuationToken) {
            setRegStep(2);
          }
        }

        return statusRes.data;
      }
    } catch (err) {
      if (err.response?.status === 404 && mountedRef.current) {
        clearStoredRegSession(targetEventId);
        setRegSession(null);
        setRegPass(null);
        setRegStep(1);
      } else if (silent) {
        statusBackoffUntilRef.current = Date.now() + ERROR_BACKOFF_MS;
      }
      if (!silent) {
        throw err;
      }
    } finally {
      statusSyncInFlightRef.current = false;
    }
    return null;
  }, []);

  const fetchEvent = useCallback(
    async ({ silent = false, fromAutoSync = false } = {}) => {
      if (!slug) return;
      if (eventFetchInFlightRef.current) return;
      if (fromAutoSync && document.visibilityState === 'hidden') return;

      eventFetchInFlightRef.current = true;
      try {
        const res = await api.get(`/api/events/${slug}`);
        if (res.data?.success && mountedRef.current) {
          const loadedEvent = res.data.event;
          setEvent(loadedEvent);
          setErrorMsg('');
          eventBackoffUntilRef.current = 0;

          if (!silent) {
            const savedSession = loadStoredRegSession(loadedEvent._id);
            if (savedSession) {
              setRegSession(savedSession);
              if (savedSession.email) setPassLookupEmail(savedSession.email);
              if (savedSession.rollNumber) setPassLookupRoll(savedSession.rollNumber);

              if (
                ['PARTICIPANT_CONFIRMED', 'PENDING_ADMIN_APPROVAL', 'REJECTED', 'CANCELLED'].includes(
                  savedSession.status
                )
              ) {
                setRegStep(3);
              } else if (savedSession.continuationToken) {
                setRegStep(2);
              }

              syncRegistrationStatus(loadedEvent._id, savedSession, { silent: true });
            } else {
              setRegSession(null);
              setRegPass(null);
              setRegStep(1);
            }
          }
        }
      } catch {
        if (!mountedRef.current) return;
        if (fromAutoSync) {
          eventBackoffUntilRef.current = Date.now() + ERROR_BACKOFF_MS;
        } else if (!silent) {
          setErrorMsg('Failed to retrieve event information.');
        }
      } finally {
        eventFetchInFlightRef.current = false;
        if (!silent && mountedRef.current) {
          setLoading(false);
        }
      }
    },
    [slug, syncRegistrationStatus]
  );

  useEffect(() => {
    setLoading(true);
    fetchEvent({ silent: false });
  }, [fetchEvent]);

  // Silent 45s event-detail sync for 500-user spikes (skips modal/form typing/hidden tab)
  useEffect(() => {
    if (!slug) return undefined;

    const runEventSync = () => {
      if (document.visibilityState === 'hidden') return;
      if (showRegModal || showPassLookup || submitting || eventFetchInFlightRef.current) return;
      if (Date.now() < eventBackoffUntilRef.current) return;

      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
      if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;

      fetchEvent({ silent: true, fromAutoSync: true });
    };

    const timer = setInterval(runEventSync, EVENT_SILENT_SYNC_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') runEventSync();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [slug, showRegModal, showPassLookup, submitting, fetchEvent]);

  useEffect(() => {
    if (!event?._id || !regSession) return undefined;
    const needsSync =
      regSession.status === 'PENDING_ADMIN_APPROVAL' ||
      (regSession.status === 'PARTICIPANT_CONFIRMED' && !regPass);

    if (!needsSync) return undefined;

    const handleVisibilityOrFocus = () => {
      if (
        document.visibilityState === 'visible' &&
        !statusSyncInFlightRef.current &&
        Date.now() >= statusBackoffUntilRef.current
      ) {
        syncRegistrationStatus(event._id, regSession, { silent: true });
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const pollTimer =
      regSession.status === 'PENDING_ADMIN_APPROVAL'
        ? setInterval(() => {
            if (
              document.visibilityState === 'visible' &&
              !statusSyncInFlightRef.current &&
              Date.now() >= statusBackoffUntilRef.current
            ) {
              syncRegistrationStatus(event._id, regSession, { silent: true });
            }
          }, APPROVAL_SILENT_SYNC_MS)
        : null;

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [event?._id, regSession, regPass, syncRegistrationStatus]);

  const handleInitiateRegistration = async (e) => {
    e.preventDefault();
    setRegError('');

    if (event?.registrationStatus === 'closed') {
      setShowRegModal(false);
      setRegError('Registrations for this event are currently closed.');
      return;
    }

    const isApprovalMode = event?.registrationMode === 'approval_required';
    const cleanPhone = phone.replace(/\D/g, '').trim();
    const rollDigits = rollNumber.replace(/\D/g, '').trim();
    const cleanSection = sanitizeSingleSection(section);

    if (!participantName.trim() || !email.trim() || !cleanPhone || !rollDigits) {
      setRegError('Full Name, Email, Phone Number, and College Roll Number are required.');
      return;
    }

    if (!/^\d{10}$/.test(cleanPhone)) {
      setRegError('Phone number must be a valid 10-digit number.');
      return;
    }

    if (!/^\d{13}$/.test(rollDigits)) {
      setRegError('College roll number must be exactly 13 digits.');
      return;
    }

    if (
      isApprovalMode &&
      (!department.trim() || !branch.trim() || !year.trim() || !cleanSection)
    ) {
      setRegError('Course, Branch, Year, and Section are required for this event.');
      return;
    }

    if (isApprovalMode && !/^[A-Z]$/.test(cleanSection)) {
      setRegError('Section must be a single letter (e.g. A, B, C).');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        participantName: participantName.trim(),
        email: email.trim(),
        phone: cleanPhone,
        rollNumber: rollDigits,
        ...(isApprovalMode
          ? {
              department: department.trim(),
              branch: branch.trim(),
              year: year.trim(),
              section: cleanSection
            }
          : {})
      };

      const res = await api.post(`/api/events/${event._id}/register`, payload);

      if (res.data?.success && mountedRef.current) {
        const sessionData = {
          registrationId: res.data.registrationId,
          continuationToken: res.data.continuationToken,
          meetupUrl: res.data.meetupUrl,
          participantName: participantName.trim(),
          email: email.trim(),
          phone: cleanPhone,
          rollNumber: rollDigits,
          department: department.trim(),
          branch: branch.trim(),
          year: year.trim(),
          section: cleanSection,
          status: 'PENDING_MEETUP_CONFIRMATION'
        };

        setRegSession(sessionData);
        persistRegSession(event._id, sessionData);
        setRegStep(2);
      }
    } catch (err) {
      if (isRegistrationClosedError(err) && mountedRef.current) {
        setEvent((prev) => (prev ? { ...prev, registrationStatus: 'closed' } : prev));
        setShowRegModal(false);
        setRegError(err.response?.data?.message || 'Registrations for this event are currently closed.');
        return;
      }

      const errData = err.response?.data;
      if ((err.response?.status === 409 || err.response?.status === 400) && errData?.identityMatched && errData?.registrationStatus) {
        try {
          const synced = await syncRegistrationStatus(
            event._id,
            { email: email.trim(), rollNumber: rollDigits },
            { silent: false }
          );
          if (synced?.registrationStatus === 'REJECTED' || synced?.registrationStatus === 'CANCELLED') {
            setRegError(errData.message || 'This registration cannot be re-initiated.');
          } else {
            setRegError('');
          }
          return;
        } catch {}
      }
      if (mountedRef.current) {
        setRegError(errData?.message || 'Failed to initiate event registration.');
      }
    } finally {
      if (mountedRef.current) {
        setSubmitting(false);
      }
    }
  };

  const handleConfirmMeetup = async () => {
    if (!meetupConfirmed) {
      setRegError("Please confirm that you have RSVP'd on the official Meetup page.");
      return;
    }

    setSubmitting(true);
    setRegError('');
    try {
      const res = await api.post(`/api/events/${event._id}/register/confirm`, {
        registrationId: regSession.registrationId,
        continuationToken: regSession.continuationToken,
        meetupConfirmed: true
      });

      if (res.data?.success && mountedRef.current) {
        const nextStatus =
          res.data.registration?.registrationStatus ||
          (res.data.pendingApproval ? 'PENDING_ADMIN_APPROVAL' : 'PARTICIPANT_CONFIRMED');
        const updated = {
          ...regSession,
          registrationId: res.data.registration?._id || regSession?.registrationId,
          status: nextStatus
        };
        setRegSession(updated);
        if (res.data.pass) {
          setRegPass(res.data.pass);
        }
        persistRegSession(event._id, updated);
        setRegStep(3);

        if (nextStatus === 'PARTICIPANT_CONFIRMED') {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 }
          });
        }
      }
    } catch (err) {
      if (isRegistrationClosedError(err) && mountedRef.current) {
        setEvent((prev) => (prev ? { ...prev, registrationStatus: 'closed' } : prev));
        setShowRegModal(false);
        setRegError(err.response?.data?.message || 'Registrations are closed. New confirmations are not being accepted.');
        return;
      }
      if (mountedRef.current) {
        setRegError(err.response?.data?.message || 'Could not confirm Meetup registration.');
      }
    } finally {
      if (mountedRef.current) {
        setSubmitting(false);
      }
    }
  };

  const handlePassLookup = async (e, overrideEmail, overrideRoll) => {
    if (e) e.preventDefault();
    const targetEmail = (overrideEmail ?? passLookupEmail).trim();
    const targetRoll = (overrideRoll ?? passLookupRoll).trim();
    if (!targetEmail || !targetRoll) {
      setPassLookupError('Enter both registered email and college roll number.');
      return;
    }

    setPassLookupLoading(true);
    setPassLookupError('');
    setStatusFeedback('');
    setRegError('');
    try {
      const synced = await syncRegistrationStatus(
        event._id,
        { email: targetEmail, rollNumber: targetRoll },
        { silent: false }
      );
      if (synced?.registrationStatus === 'PENDING_MEETUP_CONFIRMATION') {
        setPassLookupError(
          'Meetup confirmation is still incomplete for this registration. Re-open "Initiate registration" with the same email and roll number to complete Step 2.'
        );
      } else if (
        ['PENDING_ADMIN_APPROVAL', 'REJECTED', 'CANCELLED'].includes(synced?.registrationStatus)
      ) {
        setShowPassLookup(false);
      }
    } catch (err) {
      setPassLookupError(
        err.response?.data?.message || 'No matching registration found for those details.'
      );
    } finally {
      if (mountedRef.current) {
        setPassLookupLoading(false);
      }
    }
  };

  if (loading) {
    return (
      <div className="py-20 max-w-7xl mx-auto px-4 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-2 border-white/20 border-t-[#A855F7] rounded-full animate-spin" />
        <p className="font-sans text-xs text-text-secondary">Loading session overview...</p>
      </div>
    );
  }

  if (errorMsg || !event) {
    return (
      <div className="py-20 max-w-xl mx-auto px-4 text-center space-y-6">
        <div className="p-8 bg-[#1B2230] border border-white/15 space-y-3 font-sans">
          <p className="text-red-400 font-semibold">{errorMsg || 'Event dossier not located'}</p>
          <Link to="/events" className="btn-secondary text-xs inline-flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            <span>Return to events directory</span>
          </Link>
        </div>
      </div>
    );
  }

  const dateStr = formatEventCalendarDate(event.eventDate, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  const speakers = normalizeEventSpeakers(event);
  const speakerNamesHeader = speakers.map((s) => s.name).filter(Boolean).join(', ');

  const lifecyclePhase = classifyEventLifecycle(event.eventDate, new Date(clockTick));
  const isLiveToday = lifecyclePhase === 'live';
  const isFinished = lifecyclePhase === 'past';
  const isClosed = event.registrationStatus === 'closed';
  const isApprovalRequired = event.registrationMode === 'approval_required';
  const isPendingApproval = regSession?.status === 'PENDING_ADMIN_APPROVAL';
  const isRejected = regSession?.status === 'REJECTED';
  const isCancelled = regSession?.status === 'CANCELLED';
  const isConfirmed = regSession?.status === 'PARTICIPANT_CONFIRMED';

  return (
    <div className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 bg-grid-subtle">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 font-sans text-xs font-medium text-text-secondary hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4 text-[#A855F7]" />
        <span>Return to session directory</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-10 space-y-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#A855F7]" />

            <div className="flex flex-wrap items-center gap-2 font-sans text-xs">
              <span className="px-2.5 py-1 bg-[#A855F7]/15 border border-[#A855F7]/40 text-[#C084FC] font-semibold">
                {event.eventMode || 'Masterclass'}
              </span>
              {isApprovalRequired && (
                <span className="px-2.5 py-1 bg-amber-950/30 border border-amber-500/40 text-amber-300 font-semibold">
                  Subject to approval
                </span>
              )}
              <span className="px-2.5 py-1 bg-white/[0.04] border border-white/15 text-text-secondary font-medium">
                {isFinished
                  ? 'Event finished'
                  : isLiveToday
                    ? event.registrationStatus === 'open'
                      ? 'Live today • Registration active'
                      : 'Live today • Registrations closed'
                    : event.registrationStatus === 'open'
                      ? 'Registration active'
                      : 'Registrations closed'}
              </span>
            </div>

            <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-tight">
              {event.title}
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/10 font-sans text-xs text-text-secondary">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#A855F7]" />
                <span className="text-white">{dateStr}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#EC45E8]" />
                <span>{formatEventTimeRange(event.startTime, event.endTime)}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#FF9800]" />
                <span>{event.venue || 'Virtual lab'}</span>
              </div>
              {speakerNamesHeader && (
                <div className="flex items-center gap-2.5">
                  <User className="w-4 h-4 text-white" />
                  <span className="text-white font-semibold">{speakerNamesHeader}</span>
                </div>
              )}
            </div>
          </div>

          {(event.innerPosterImage || event.coverImage) && (
            <div className="aspect-[2/1] bg-[#11151D] border border-white/15 overflow-hidden">
              <img
                src={optimizeImageUrl(event.innerPosterImage || event.coverImage, {
                  width: 1200,
                  height: 600,
                  crop: 'limit'
                })}
                alt={event.title}
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-4">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <span className="w-2 h-2 bg-[#A855F7]" />
              <span>Session overview</span>
            </h2>
            <p className="text-text-secondary text-sm leading-relaxed whitespace-pre-line font-normal">
              {event.description}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {event.topics && event.topics.length > 0 && (
              <div className="bg-[#1B2230] border border-white/15 p-6 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#A855F7]">
                  Architecture syllabus
                </h3>
                <ul className="space-y-2 text-xs font-sans text-text-secondary">
                  {event.topics.map((t, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#A855F7] font-bold">&gt;</span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {event.learningOutcomes && event.learningOutcomes.length > 0 && (
              <div className="bg-[#1B2230] border border-white/15 p-6 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#EC45E8]">
                  Learning outcomes
                </h3>
                <ul className="space-y-2 text-xs font-sans text-text-secondary">
                  {event.learningOutcomes.map((o, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#EC45E8] shrink-0 mt-0.5" />
                      <span>{o}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-7 space-y-5 sticky top-24">
            <div className="border-b border-white/10 pb-4">
              <span className="font-sans text-xs text-[#A855F7] font-semibold">
                {isFinished ? 'Session archive' : 'Builder enrollment'}
              </span>
              <h3 className="font-display font-bold text-xl text-white mt-1">
                {isFinished ? 'Event finished' : 'Secure your spot'}
              </h3>
              <p className="text-xs text-text-secondary mt-1">
                {isFinished
                  ? 'This session has concluded. Attendees can verify and download their certificates.'
                  : isApprovalRequired
                    ? 'Two-step registration with organizer review. Approved participants receive a check-in QR pass.'
                    : 'Official two-step registration workflow via AIMT Meetup group.'}
              </p>
            </div>

            {regError && !showRegModal && isClosed && (
              <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 font-sans text-xs text-center">
                {regError}
              </div>
            )}

            {regPass ? (
              <div className="space-y-3">
                <EventQrPassCard pass={regPass} compact />
                {isFinished && (
                  <Link
                    to="/certifications"
                    className="w-full btn-primary justify-center py-2.5 text-xs"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Claim certificate</span>
                  </Link>
                )}
              </div>
            ) : isFinished ? (
              <div className="space-y-3">
                <div className="p-4 bg-[#A855F7]/10 border border-[#A855F7]/30 text-white font-sans text-xs text-center">
                  This event has finished. Thank you for joining us!
                </div>
                <Link
                  to="/certifications"
                  className="w-full btn-primary justify-center py-3 text-sm"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Claim certificate</span>
                </Link>
              </div>
            ) : isClosed ? (
              <div className="p-4 bg-red-950/30 border border-red-500/30 text-red-300 font-sans text-xs text-center">
                Registrations are currently closed for this session.
              </div>
            ) : isRejected ? (
              <div className="p-4 bg-red-950/30 border border-red-500/30 text-red-300 font-sans text-xs text-center space-y-1">
                <p className="font-bold">Application not approved</p>
                <p>Your registration application for this event was declined by the organizers.</p>
              </div>
            ) : isCancelled ? (
              <div className="p-4 bg-zinc-900/60 border border-zinc-500/40 text-zinc-300 font-sans text-xs text-center space-y-1">
                <p className="font-bold">Registration cancelled</p>
                <p>This event registration has been cancelled. Contact organizers if you need assistance.</p>
              </div>
            ) : isPendingApproval || (regStep === 3 && !isConfirmed) ? (
              <div className="p-4 bg-amber-950/30 border border-amber-500/40 text-white font-sans text-xs space-y-3 text-center">
                <Clock className="w-6 h-6 text-amber-400 mx-auto" />
                <div className="space-y-1">
                  <p className="font-bold text-amber-300">Pending admin approval</p>
                  <p className="text-xs text-text-secondary">
                    Your registration has been submitted and is currently pending approval. Once approved, your QR pass will appear here automatically.
                  </p>
                </div>
                {statusFeedback && (
                  <p className="text-[11px] text-amber-200/90">{statusFeedback}</p>
                )}
                {(regSession?.registrationId || (regSession?.email && regSession?.rollNumber)) && (
                  <button
                    type="button"
                    disabled={passLookupLoading}
                    onClick={async () => {
                      setPassLookupLoading(true);
                      try {
                        await syncRegistrationStatus(event._id, regSession, { silent: false });
                      } catch {} finally {
                        setPassLookupLoading(false);
                      }
                    }}
                    className="btn-secondary w-full justify-center py-2 text-xs disabled:opacity-50"
                  >
                    {passLookupLoading ? 'Checking status...' : 'Refresh approval & QR pass'}
                  </button>
                )}
              </div>
            ) : isConfirmed || regStep === 3 ? (
              <div className="p-4 bg-[#A855F7]/15 border border-[#A855F7]/40 text-white font-sans text-xs space-y-3 text-center">
                <CheckCircle2 className="w-6 h-6 text-[#A855F7] mx-auto" />
                <p className="font-bold">Registration confirmed — syncing QR pass</p>
                <p className="text-xs text-text-secondary">
                  Fetching your unique check-in QR pass from the server...
                </p>
                {(regSession?.registrationId || (regSession?.email && regSession?.rollNumber)) && (
                  <button
                    type="button"
                    disabled={passLookupLoading}
                    onClick={async () => {
                      setPassLookupLoading(true);
                      try {
                        await syncRegistrationStatus(event._id, regSession, { silent: false });
                      } catch {} finally {
                        setPassLookupLoading(false);
                      }
                    }}
                    className="btn-secondary w-full justify-center py-2 text-xs disabled:opacity-50"
                  >
                    {passLookupLoading ? 'Loading QR pass...' : 'Load QR pass now'}
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setRegError('');
                  setShowRegModal(true);
                }}
                className="w-full btn-primary justify-center py-3 text-sm"
              >
                <span>{regStep === 2 ? 'Resume registration (Step 2)' : 'Initiate registration'}</span>
                <ExternalLink className="w-4 h-4" />
              </button>
            )}

            {!regPass && !isPendingApproval && !isRejected && !isCancelled && !isConfirmed && (
              <div className="pt-3 border-t border-white/10 space-y-3 font-sans">
                <button
                  type="button"
                  onClick={() => {
                    setShowPassLookup((prev) => !prev);
                    setPassLookupError('');
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 border border-white/15 bg-[#11151D] text-xs font-medium text-text-secondary hover:text-white hover:border-[#A855F7] transition-colors"
                >
                  <QrCode className="w-3.5 h-3.5 text-[#A855F7]" />
                  <span>{showPassLookup ? 'Hide status & QR pass lookup' : 'Already registered? Check status / QR pass'}</span>
                </button>

                {showPassLookup && (
                  <form onSubmit={handlePassLookup} className="p-3 bg-[#11151D] border border-white/15 space-y-2.5 text-xs">
                    <p className="text-text-secondary">
                      Enter the email and roll number you used to register for this event.
                    </p>
                    {passLookupError && (
                      <div className="p-2 bg-red-950/40 border border-red-500/30 text-red-300">
                        {passLookupError}
                      </div>
                    )}
                    <input
                      type="email"
                      required
                      value={passLookupEmail}
                      onChange={(e) => setPassLookupEmail(e.target.value)}
                      placeholder="Registered email address"
                      className="w-full px-3 py-2 bg-[#171C26] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                    />
                    <input
                      type="text"
                      required
                      value={passLookupRoll}
                      onChange={(e) => setPassLookupRoll(e.target.value)}
                      placeholder="College roll number"
                      className="w-full px-3 py-2 bg-[#171C26] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                    />
                    <button
                      type="submit"
                      disabled={passLookupLoading}
                      className="w-full btn-primary justify-center py-2 text-xs disabled:opacity-50"
                    >
                      {passLookupLoading ? 'Checking registration...' : 'Check status / Retrieve QR pass'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {!isFinished && (
              <div className="space-y-2.5 pt-4 border-t border-white/10 font-sans text-xs text-text-secondary">
                <div className="flex items-start gap-2">
                  <span className="text-[#A855F7] font-bold">01.</span>
                  <span>
                    {isApprovalRequired
                      ? 'Submit full name, email, phone, roll no & academic details'
                      : 'Enter AIMT roll number, phone & details'}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-[#EC45E8] font-bold">02.</span>
                  <span>Confirm RSVP on official Meetup</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-[#FF9800] font-bold">03.</span>
                  <span>
                    {isApprovalRequired
                      ? 'Admin approves application & issues check-in QR pass'
                      : 'Receive QR code for verified attendance'}
                  </span>
                </div>
              </div>
            )}

            {/* Dynamic Speaker Card(s) */}
            <div className="mt-6 pt-6 border-t border-white/10 space-y-3 font-sans">
              <span className="text-xs text-text-muted font-medium">
                {speakers.length > 1 ? 'Featured instructors' : 'Featured instructor'}
              </span>
              {speakers.length > 0 ? (
                <div className="space-y-3">
                  {speakers.map((spk, idx) => (
                    <div
                      key={`${spk.name || 'speaker'}-${idx}`}
                      className="p-3 bg-[#11151D] border border-white/10 space-y-2"
                    >
                      <div className="flex items-center gap-3">
                        {spk.photoUrl ? (
                          <img
                            src={optimizeImageUrl(spk.photoUrl, {
                              width: 120,
                              height: 120,
                              crop: 'fill'
                            })}
                            alt={spk.name || 'Speaker'}
                            width="40"
                            height="40"
                            loading="lazy"
                            decoding="async"
                            className="w-10 h-10 object-cover border border-white/15 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-[#1B2230] border border-white/15 flex items-center justify-center font-display font-bold text-white text-sm shrink-0">
                            {(spk.name || 'S').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          {spk.name && (
                            <h4 className="font-display font-bold text-sm text-white truncate">
                              {spk.name}
                            </h4>
                          )}
                          {(spk.designation || spk.organization) && (
                            <p className="text-xs text-text-secondary truncate">
                              {[spk.designation, spk.organization].filter(Boolean).join(' • ')}
                            </p>
                          )}
                        </div>
                      </div>
                      {spk.bio && (
                        <p className="text-xs text-text-secondary leading-relaxed">
                          {spk.bio}
                        </p>
                      )}
                      {spk.profileUrl && (
                        <a
                          href={spk.profileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#C084FC] hover:underline"
                        >
                          <span>View profile</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-text-muted">Speaker details to be announced.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* REGISTRATION MODAL */}
      {showRegModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#1B2230] border border-white/20 p-6 sm:p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-6 shadow-card-dark my-auto">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div>
                <span className="font-sans text-xs text-[#A855F7] font-semibold">
                  {regStep === 3
                    ? isPendingApproval
                      ? 'Application submitted'
                      : isRejected
                        ? 'Application declined'
                        : 'Verified entry pass'
                    : `Step ${regStep} of 2`}
                </span>
                <h3 className="font-display font-bold text-xl text-white mt-0.5">
                  {regStep === 1
                    ? 'Attendee verification'
                    : regStep === 2
                      ? 'Meetup synchronization'
                      : isPendingApproval
                        ? 'Pending admin approval'
                        : isRejected
                          ? 'Application not approved'
                          : 'Registration complete'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRegModal(false)}
                className="font-sans text-xs text-text-secondary hover:text-white px-2 py-1"
              >
                Close
              </button>
            </div>

            {regError && (
              <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 font-sans text-xs space-y-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{regError}</span>
                </div>
                {regError.toLowerCase().includes('already') && email.trim() && rollNumber.trim() && (
                  <button
                    type="button"
                    disabled={passLookupLoading}
                    onClick={() => {
                      setPassLookupEmail(email.trim());
                      setPassLookupRoll(rollNumber.trim());
                      handlePassLookup(null, email.trim(), rollNumber.trim());
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A855F7] hover:underline"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>{passLookupLoading ? 'Checking status...' : 'Check my existing registration / QR pass'}</span>
                  </button>
                )}
              </div>
            )}

            {regStep === 1 && (
              <form onSubmit={handleInitiateRegistration} className="space-y-4 font-sans">
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Full name <span className="text-[#A855F7]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-3 py-2 text-sm bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Email address <span className="text-[#A855F7]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rahul@aimt.edu.in"
                    className="w-full px-3 py-2 text-sm bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Phone number <span className="text-[#A855F7]">*</span>
                  </label>
                  <input
                    type="tel"
                    name="event-phone"
                    autoComplete="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="\d{10}"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3 py-2 text-sm bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    College roll number <span className="text-[#A855F7]">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={13}
                    pattern="\d{13}"
                    required
                    value={rollNumber}
                    onChange={(e) =>
                      setRollNumber(e.target.value.replace(/\D/g, '').slice(0, 13))
                    }
                    placeholder="e.g. 2101230100001"
                    className="w-full px-3 py-2 text-sm bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                  <p className="text-xs text-text-muted mt-1">Used to verify and issue your CertifyHub e-certificate.</p>
                </div>

                {isApprovalRequired && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Course <span className="text-[#A855F7]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g. Engineering / B.Tech"
                        className="w-full px-3 py-2 text-sm bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Branch <span className="text-[#A855F7]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        placeholder="e.g. CSE, AIML, DS"
                        className="w-full px-3 py-2 text-sm bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Year <span className="text-[#A855F7]">*</span>
                      </label>
                      <select
                        required
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                      >
                        <option value="">Select year</option>
                        <option value="1st Year">1st Year</option>
                        <option value="2nd Year">2nd Year</option>
                        <option value="3rd Year">3rd Year</option>
                        <option value="4th Year">4th Year</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1">
                        Section <span className="text-[#A855F7]">*</span>
                      </label>
                      <input
                        type="text"
                        name="event-section-code"
                        autoComplete="new-password"
                        data-form-type="other"
                        maxLength={1}
                        pattern="[A-Za-z]"
                        required
                        value={section}
                        readOnly={!showRegModal}
                        onFocus={(e) => {
                          e.currentTarget.readOnly = false;
                        }}
                        onKeyDown={(e) => {
                          if (
                            e.key.length === 1 &&
                            !e.ctrlKey &&
                            !e.metaKey &&
                            !e.altKey &&
                            !/^[a-zA-Z]$/.test(e.key)
                          ) {
                            e.preventDefault();
                          }
                        }}
                        onPaste={(e) => {
                          e.preventDefault();
                          const pasted = e.clipboardData?.getData('text') || '';
                          setSection(sanitizeSingleSection(pasted));
                        }}
                        onChange={(e) => setSection(sanitizeSingleSection(e.target.value))}
                        placeholder="e.g. A"
                        className="w-full px-3 py-2 text-sm bg-[#11151D] border border-white/15 text-white uppercase focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowRegModal(false)}
                    className="btn-secondary py-2 px-4 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary py-2 px-5 text-xs"
                  >
                    {submitting ? 'Validating...' : 'Continue to step 2'}
                  </button>
                </div>
              </form>
            )}

            {regStep === 2 && (
              <div className="space-y-5 font-sans text-xs">
                <div className="p-4 bg-[#11151D] border border-white/10 space-y-2">
                  <p className="text-white font-bold">Official Meetup confirmation required</p>
                  <p className="text-text-secondary leading-relaxed">
                    To maintain AWS Student Builder Group community compliance, please RSVP on our official Meetup session page using the <strong>exact same name, email, and roll number</strong> you entered in Step 1. If your Meetup details do not match, admins will not approve your registration and you will need to complete Step 2 again.
                  </p>
                  <a
                    href={regSession?.meetupUrl || event.meetupRegistrationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary py-2 px-4 inline-flex items-center gap-2 mt-2"
                  >
                    <span>Open official Meetup page</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="flex items-start gap-3 p-3 bg-white/[0.02] border border-white/15">
                  <input
                    type="checkbox"
                    id="meetupCheck"
                    checked={meetupConfirmed}
                    onChange={(e) => setMeetupConfirmed(e.target.checked)}
                    className="w-4 h-4 accent-[#A855F7] mt-0.5 shrink-0"
                  />
                  <label htmlFor="meetupCheck" className="text-text-secondary cursor-pointer leading-tight">
                    I confirm that I have registered / clicked RSVP on the Meetup event page for "{event.title}".
                  </label>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={() => setRegStep(1)}
                    className="text-text-muted hover:text-white"
                  >
                    &lt; Back to step 1
                  </button>

                  <button
                    type="button"
                    disabled={submitting || !meetupConfirmed}
                    onClick={handleConfirmMeetup}
                    className="btn-primary py-2 px-5 text-xs disabled:opacity-50"
                  >
                    {submitting ? 'Confirming...' : 'Finalize registration'}
                  </button>
                </div>
              </div>
            )}

            {regStep === 3 && (
              <div className="space-y-4 font-sans text-center">
                {isPendingApproval && !regPass ? (
                  <>
                    <div className="w-12 h-12 bg-amber-500/20 border border-amber-400 flex items-center justify-center mx-auto">
                      <Clock className="w-6 h-6 text-amber-400" />
                    </div>

                    <h4 className="font-display text-lg font-bold text-white">
                      Registration submitted — pending approval
                    </h4>
                    <p className="text-xs text-text-secondary leading-relaxed">
                      Your registration for <strong>{event.title}</strong> has been submitted and is currently pending approval. Once an organizer approves your application, your unique check-in QR code will automatically be generated.
                    </p>

                    <div className="p-3 bg-[#11151D] border border-white/15 text-left text-xs space-y-1">
                      <div>
                        <span className="text-text-muted">Applicant:</span>{' '}
                        <span className="text-white">{participantName || regSession?.participantName}</span>
                      </div>
                      {(phone || regSession?.phone) && (
                        <div>
                          <span className="text-text-muted">Phone:</span>{' '}
                          <span className="text-white">{phone || regSession?.phone}</span>
                        </div>
                      )}
                      <div>
                        <span className="text-text-muted">Roll no:</span>{' '}
                        <span className="text-white">{rollNumber || regSession?.rollNumber}</span>
                      </div>
                      {(department || regSession?.department) && (
                        <div>
                          <span className="text-text-muted">Academic:</span>{' '}
                          <span className="text-white">
                            {[
                              department || regSession?.department,
                              branch || regSession?.branch,
                              year || regSession?.year,
                              (section || regSession?.section)
                                ? `Sec ${sanitizeSingleSection(section || regSession?.section)}`
                                : ''
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </span>
                        </div>
                      )}
                      <div>
                        <span className="text-text-muted">Status:</span>{' '}
                        <span className="text-amber-300 font-semibold">Pending admin approval</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 bg-[#A855F7]/20 border border-[#A855F7] flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-6 h-6 text-[#A855F7]" />
                    </div>
                    <h4 className="font-display text-lg font-bold text-white">
                      Registration confirmed
                    </h4>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default EventDetail;
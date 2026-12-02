import React, { useState, useEffect } from 'react';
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
  Award,
  ShieldCheck,
  Check
} from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../api/axios';

export const EventDetail = () => {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // 2-Step Registration Workflow state
  const [showRegModal, setShowRegModal] = useState(false);
  const [regStep, setRegStep] = useState(1); // 1 = form, 2 = meetup redirect & checkbox, 3 = confirmed success
  const [participantName, setParticipantName] = useState('');
  const [email, setEmail] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [meetupConfirmed, setMeetupConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [regSession, setRegSession] = useState(null);
  const [regError, setRegError] = useState('');

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const res = await api.get(`/api/events/${slug}`);
        if (res.data?.success) {
          setEvent(res.data.event);

          const savedSession = sessionStorage.getItem(`aws_sbg_reg_${res.data.event._id}`);
          if (savedSession) {
            try {
              const parsed = JSON.parse(savedSession);
              setRegSession(parsed);
              if (parsed.status === 'PARTICIPANT_CONFIRMED') {
                setRegStep(3);
              } else {
                setRegStep(2);
              }
            } catch (e) {}
          }
        }
      } catch (err) {
        setErrorMsg('Failed to retrieve event information.');
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();
  }, [slug]);

  // STEP 1: Submit preliminary details
  const handleInitiateRegistration = async (e) => {
    e.preventDefault();
    setRegError('');

    if (!participantName.trim() || !email.trim() || !rollNumber.trim()) {
      setRegError('All fields (Full Name, Email, College Roll Number) are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post(`/api/events/${event._id}/register`, {
        participantName: participantName.trim(),
        email: email.trim(),
        rollNumber: rollNumber.trim()
      });

      if (res.data?.success) {
        const sessionData = {
          registrationId: res.data.registrationId,
          continuationToken: res.data.continuationToken,
          meetupUrl: res.data.meetupUrl,
          participantName: participantName.trim(),
          email: email.trim(),
          rollNumber: rollNumber.trim(),
          status: 'PENDING_MEETUP_CONFIRMATION'
        };

        setRegSession(sessionData);
        sessionStorage.setItem(`aws_sbg_reg_${event._id}`, JSON.stringify(sessionData));
        setRegStep(2);
      }
    } catch (err) {
      setRegError(err.response?.data?.message || 'Failed to initiate event registration.');
    } finally {
      setSubmitting(false);
    }
  };

  // STEP 2: Finalize registration after Meetup confirmation
  const handleConfirmMeetup = async () => {
    if (!meetupConfirmed) {
      setRegError('Please confirm that you have RSVP\'d on the official Meetup page.');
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

      if (res.data?.success) {
        const updated = {
          ...regSession,
          status: 'PARTICIPANT_CONFIRMED'
        };
        setRegSession(updated);
        sessionStorage.setItem(`aws_sbg_reg_${event._id}`, JSON.stringify(updated));
        setRegStep(3);

        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    } catch (err) {
      setRegError(err.response?.data?.message || 'Could not confirm Meetup registration.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 max-w-7xl mx-auto px-4 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-2 border-white/20 border-t-[#A855F7] rounded-full animate-spin" />
        <p className="font-mono text-xs uppercase text-text-secondary">Loading Session Dossier...</p>
      </div>
    );
  }

  if (errorMsg || !event) {
    return (
      <div className="py-20 max-w-xl mx-auto px-4 text-center space-y-6">
        <div className="p-8 bg-[#1B2230] border border-white/15 space-y-3 font-mono">
          <p className="text-red-400 font-bold uppercase">{errorMsg || 'Event Dossier Not Located'}</p>
          <Link to="/events" className="btn-secondary text-xs inline-flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Events Directory</span>
          </Link>
        </div>
      </div>
    );
  }

  const dateStr = event.eventDate
    ? new Date(event.eventDate).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      })
    : 'Date TBD';

  const isClosed = event.registrationStatus === 'closed';

  return (
    <div className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 bg-grid-subtle">
      
      {/* Top Back Link */}
      <Link
        to="/events"
        className="inline-flex items-center gap-2 font-mono text-xs uppercase text-text-secondary hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4 text-[#A855F7]" />
        <span>Return to Session Directory</span>
      </Link>

      {/* Main Dossier Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        
        {/* Left Column: Event Metadata & Content (Col 1-8) */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Header Block */}
          <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-10 space-y-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#A855F7]" />
            
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span className="px-2.5 py-1 bg-[#A855F7]/15 border border-[#A855F7]/40 text-[#C084FC] uppercase font-bold">
                {event.eventMode || 'Masterclass'}
              </span>
              <span className="px-2.5 py-1 bg-white/[0.04] border border-white/15 text-text-secondary uppercase">
                {event.registrationStatus === 'open' ? '🟢 Registration Active' : '🔴 Registrations Closed'}
              </span>
            </div>

            <h1 className="font-mono font-bold text-3xl sm:text-4xl lg:text-5xl text-white uppercase tracking-tight leading-tight">
              {event.title}
            </h1>

            {/* Quick Metadata Matrix */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/10 font-mono text-xs text-text-secondary">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#A855F7]" />
                <span className="text-white">{dateStr}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#EC45E8]" />
                <span>{event.startTime || 'TBD'} - {event.endTime || 'TBD'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#FF9800]" />
                <span>{event.venue || 'Virtual Lab'}</span>
              </div>
              {event.speakerName && (
                <div className="flex items-center gap-2.5">
                  <User className="w-4 h-4 text-white" />
                  <span className="text-white font-bold">{event.speakerName}</span>
                </div>
              )}
            </div>
          </div>

          {/* Banner Photo if available */}
          {event.coverImage && (
            <div className="h-80 sm:h-[28rem] bg-[#11151D] border border-white/15 overflow-hidden">
              <img
                src={event.coverImage}
                alt={event.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Description Block */}
          <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-4">
            <h2 className="font-mono font-bold text-lg text-white uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 bg-[#A855F7]" />
              <span>Session Overview</span>
            </h2>
            <p className="text-text-secondary text-sm leading-relaxed whitespace-pre-line font-normal">
              {event.description}
            </p>
          </div>

          {/* Topics & Learning Outcomes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {event.topics && event.topics.length > 0 && (
              <div className="bg-[#1B2230] border border-white/15 p-6 space-y-3">
                <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-[#A855F7]">
                  Architecture Syllabus
                </h3>
                <ul className="space-y-2 text-xs font-mono text-text-secondary">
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
                <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-[#EC45E8]">
                  Learning Outcomes
                </h3>
                <ul className="space-y-2 text-xs font-mono text-text-secondary">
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

        {/* Right Column: Registration CTA & Speaker Box (Col 9-12) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Registration Action Card */}
          <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-7 space-y-5 sticky top-24">
            <div className="border-b border-white/10 pb-4">
              <span className="font-mono text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
                Builder Enrollment
              </span>
              <h3 className="font-mono font-bold text-xl text-white uppercase mt-1">
                Secure Your Spot
              </h3>
              <p className="text-xs text-text-secondary mt-1">
                Official Two-Step Registration Workflow via AIMT Meetup Group.
              </p>
            </div>

            {/* Registration Status Button */}
            {isClosed ? (
              <div className="p-4 bg-red-950/30 border border-red-500/30 text-red-300 font-mono text-xs text-center">
                Registrations are currently closed for this session.
              </div>
            ) : regStep === 3 ? (
              <div className="p-4 bg-[#A855F7]/15 border border-[#A855F7]/40 text-white font-mono text-xs space-y-2 text-center">
                <CheckCircle2 className="w-6 h-6 text-[#A855F7] mx-auto" />
                <p className="font-bold uppercase">Registration Confirmed</p>
                <p className="text-[11px] text-text-secondary">Attendee verified. Scan your QR code at the hall to claim your e-certificate.</p>
              </div>
            ) : (
              <button
                onClick={() => setShowRegModal(true)}
                className="w-full btn-primary justify-center py-3 text-xs"
              >
                <span>Initiate Registration</span>
                <ExternalLink className="w-4 h-4" />
              </button>
            )}

            {/* Workflow Explainer */}
            <div className="space-y-2.5 pt-4 border-t border-white/10 font-mono text-[11px] text-text-secondary">
              <div className="flex items-start gap-2">
                <span className="text-[#A855F7] font-bold">01.</span>
                <span>Enter AIMT Roll Number & details</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-[#EC45E8] font-bold">02.</span>
                <span>Confirm RSVP on official Meetup</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-[#FF9800] font-bold">03.</span>
                <span>Receive QR code for verified attendance</span>
              </div>
            </div>

            {/* Speaker Card */}
            {event.speakerName && (
              <div className="mt-6 pt-6 border-t border-white/10 space-y-3">
                <span className="font-mono text-[10px] uppercase tracking-widest text-text-muted">
                  Featured Instructor
                </span>
                <div className="flex items-center gap-3">
                  {event.speakerImage ? (
                    <img
                      src={event.speakerImage}
                      alt={event.speakerName}
                      className="w-12 h-12 object-cover object-top bg-[#11151D] border border-white/15 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 bg-[#11151D] border border-white/15 flex items-center justify-center font-mono font-bold text-white text-sm shrink-0">
                      {event.speakerName.charAt(0)}
                    </div>
                  )}
                  <div>
                    <h4 className="font-mono font-bold text-sm text-white uppercase">{event.speakerName}</h4>
                    <p className="text-[11px] text-text-secondary">{event.speakerDesignation || 'Cloud Specialist'}</p>
                  </div>
                </div>
                {event.speakerBio && (
                  <p className="text-xs text-text-secondary leading-relaxed whitespace-pre-line pt-1">
                    {event.speakerBio}
                  </p>
                )}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* REGISTRATION MODAL */}
      {showRegModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 sm:p-8 max-w-lg w-full space-y-6 shadow-card-dark">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div>
                <span className="font-mono text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
                  Step {regStep} of 2
                </span>
                <h3 className="font-mono font-bold text-xl text-white uppercase mt-0.5">
                  {regStep === 1 ? 'Attendee Verification' : regStep === 2 ? 'Meetup Synchronization' : 'Registration Complete'}
                </h3>
              </div>
              <button
                onClick={() => setShowRegModal(false)}
                className="font-mono text-xs text-text-secondary hover:text-white p-1"
              >
                [CLOSE]
              </button>
            </div>

            {regError && (
              <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 font-mono text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{regError}</span>
              </div>
            )}

            {/* STEP 1: Candidate Information */}
            {regStep === 1 && (
              <form onSubmit={handleInitiateRegistration} className="space-y-4 font-mono">
                <div>
                  <label className="block text-xs uppercase text-text-secondary mb-1">
                    Full Name <span className="text-[#A855F7]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-3 py-2 text-xs bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase text-text-secondary mb-1">
                    Email Address <span className="text-[#A855F7]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rahul@aimt.edu.in"
                    className="w-full px-3 py-2 text-xs bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase text-text-secondary mb-1">
                    College Roll Number <span className="text-[#A855F7]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="e.g. 210123010001"
                    className="w-full px-3 py-2 text-xs bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                  <p className="text-[10px] text-text-muted mt-1">Used to verify and issue your CertifyHub e-certificate.</p>
                </div>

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
                    {submitting ? 'Validating...' : 'Continue to Step 2'}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: External Meetup Sync */}
            {regStep === 2 && (
              <div className="space-y-5 font-mono text-xs">
                <div className="p-4 bg-[#11151D] border border-white/10 space-y-2">
                  <p className="text-white font-bold uppercase">Official Meetup Confirmation Required</p>
                  <p className="text-text-secondary leading-relaxed">
                    To maintain AWS Student Builder Group community compliance, please RSVP on our official Meetup session page:
                  </p>
                  <a
                    href={regSession?.meetupUrl || event.meetupRegistrationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary py-2 px-4 inline-flex items-center gap-2 mt-2"
                  >
                    <span>Open Official Meetup Page</span>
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
                    &lt; Back to Step 1
                  </button>

                  <button
                    type="button"
                    disabled={submitting || !meetupConfirmed}
                    onClick={handleConfirmMeetup}
                    className="btn-primary py-2 px-5 text-xs disabled:opacity-50"
                  >
                    {submitting ? 'Confirming...' : 'Finalize Registration'}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Success Confirmation */}
            {regStep === 3 && (
              <div className="space-y-4 font-mono text-center">
                <div className="w-12 h-12 bg-[#A855F7]/20 border border-[#A855F7] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6 text-[#A855F7]" />
                </div>

                <h4 className="text-lg font-bold text-white uppercase">You're Registered!</h4>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Your seat for <strong>{event.title}</strong> is locked in. Attend the session and scan the hall QR code to mark verified attendance and unlock your e-certificate on CertifyHub.
                </p>

                <div className="p-3 bg-[#11151D] border border-white/15 text-left text-xs space-y-1">
                  <div><span className="text-text-muted">Attendee:</span> {participantName || regSession?.participantName}</div>
                  <div><span className="text-text-muted">Roll No:</span> {rollNumber || regSession?.rollNumber}</div>
                  <div><span className="text-text-muted">Format:</span> {event.eventMode}</div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRegModal(false)}
                  className="btn-primary w-full justify-center py-2.5 text-xs"
                >
                  Done
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};

export default EventDetail;

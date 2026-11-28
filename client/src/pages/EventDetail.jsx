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
  Sparkles,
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
  const [regSession, setRegSession] = useState(null); // { registrationId, continuationToken, meetupUrl }
  const [regError, setRegError] = useState('');

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const res = await api.get(`/api/events/${slug}`);
        if (res.data?.success) {
          setEvent(res.data.event);

          // Check if there is an active session in sessionStorage for this event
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
      setRegError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // STEP 2: Open External Meetup in New Browser Tab
  const handleOpenMeetup = () => {
    const targetUrl = regSession?.meetupUrl || event.meetupRegistrationUrl || 'https://www.meetup.com/aws-student-builder-group-aimt/';
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  // STEP 4: Confirm Registration with Self-Declaration Checkbox
  const handleConfirmRegistration = async () => {
    if (!meetupConfirmed) {
      setRegError('Please check the confirmation box indicating you completed Meetup registration.');
      return;
    }

    setSubmitting(true);
    setRegError('');
    try {
      const res = await api.post('/api/events/registration/confirm', {
        registrationId: regSession.registrationId,
        continuationToken: regSession.continuationToken,
        meetupConfirmed: true
      });

      if (res.data?.success) {
        const updated = {
          ...regSession,
          status: 'PARTICIPANT_CONFIRMED',
          confirmedAt: new Date().toISOString()
        };
        setRegSession(updated);
        sessionStorage.setItem(`aws_sbg_reg_${event._id}`, JSON.stringify(updated));
        setRegStep(3);

        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#6325E8', '#B7FF26', '#FFD329', '#17131F']
        });
      }
    } catch (err) {
      setRegError(err.response?.data?.message || 'Confirmation failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 max-w-4xl mx-auto px-4 text-center">
        <div className="w-12 h-12 border-4 border-[#6325E8] border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  if (errorMsg || !event) {
    return (
      <div className="py-20 max-w-2xl mx-auto px-4 text-center space-y-4">
        <div className="p-8 bg-white border-[3px] border-[#17131F] rounded-2xl shadow-[6px_6px_0px_0px_#17131F]">
          <h2 className="font-display font-black text-2xl text-[#17131F]">Event Not Found</h2>
          <p className="text-gray-600 text-sm mt-1">{errorMsg || 'The requested event is not available.'}</p>
          <Link to="/events" className="mt-4 inline-block btn-brutal-purple px-4 py-2 rounded-xl text-xs uppercase">
            Return to Events
          </Link>
        </div>
      </div>
    );
  }

  const isCompleted = new Date(event.eventDate) < new Date();

  return (
    <div className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      
      {/* Back Button */}
      <Link to="/events" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6325E8] hover:underline">
        <ArrowLeft className="w-4 h-4" />
        Back to Events Directory
      </Link>

      {/* Main Event Banner Header */}
      <div className="bg-white border-[3px] border-[#17131F] rounded-3xl overflow-hidden shadow-[8px_8px_0px_0px_#17131F]">
        
        {/* Cover Image Banner */}
        <div className="h-64 sm:h-80 w-full bg-[#6325E8] border-b-2 border-[#17131F] relative overflow-hidden">
          {event.coverImage ? (
            <img src={event.coverImage} alt={event.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Calendar className="w-20 h-20 text-[#B7FF26] opacity-40" />
            </div>
          )}
          
          <div className="absolute top-4 left-4 flex gap-2">
            <span className="bg-[#B7FF26] text-[#17131F] font-black text-xs px-3 py-1 rounded-lg border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F] uppercase">
              {event.eventMode}
            </span>
            {isCompleted ? (
              <span className="bg-[#FFD329] text-[#17131F] font-black text-xs px-3 py-1 rounded-lg border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F] uppercase">
                Completed Milestone
              </span>
            ) : (
              <span className="bg-[#6325E8] text-white font-black text-xs px-3 py-1 rounded-lg border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F] uppercase">
                Upcoming
              </span>
            )}
          </div>
        </div>

        {/* Event Content Header */}
        <div className="p-6 sm:p-10 space-y-6">
          <div className="space-y-3">
            <h1 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl text-[#17131F] leading-tight">
              {event.title}
            </h1>

            {/* Quick Meta Row */}
            <div className="flex flex-wrap items-center gap-6 text-xs sm:text-sm font-bold text-gray-700 pt-2 border-t border-gray-100">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#6325E8]" />
                <span>{new Date(event.eventDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#6325E8]" />
                <span>{event.startTime} - {event.endTime}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#6325E8]" />
                <span>{event.venue}</span>
              </div>
            </div>
          </div>

          {/* Registration CTA Bar */}
          <div className="bg-[#FFFEFA] border-2 border-[#17131F] rounded-2xl p-5 shadow-[4px_4px_0px_0px_#17131F] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-gray-500 uppercase block">Registration Status</span>
              <span className="font-display font-black text-lg text-[#17131F]">
                {isCompleted ? 'Session Concluded' : (event.registrationStatus === 'open' ? 'Registrations Open' : 'Registrations Closed')}
              </span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              {isCompleted ? (
                <Link
                  to="/certifications"
                  className="w-full sm:w-auto btn-brutal-lime px-6 py-3 rounded-xl text-xs uppercase font-black text-center flex items-center justify-center gap-2"
                >
                  <Award className="w-4 h-4 text-[#17131F]" />
                  Retrieve Event Certificate
                </Link>
              ) : (
                <button
                  onClick={() => setShowRegModal(true)}
                  disabled={event.registrationStatus === 'closed'}
                  className="w-full sm:w-auto btn-brutal-purple px-6 py-3 rounded-xl text-xs uppercase tracking-wider font-black flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <span>Register Now (2-Step Meetup)</span>
                  <ExternalLink className="w-4 h-4 text-[#B7FF26]" />
                </button>
              )}
            </div>
          </div>

          {/* Speaker Details */}
          {event.speakerName && (
            <div className="bg-white border-2 border-[#17131F] rounded-2xl p-5 shadow-[3px_3px_0px_0px_#17131F] flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl border-2 border-[#17131F] overflow-hidden bg-gray-100 shrink-0">
                <img
                  src={event.speakerImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80'}
                  alt={event.speakerName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#6325E8] tracking-wider block">Featured Speaker</span>
                <h4 className="font-display font-black text-lg text-[#17131F]">{event.speakerName}</h4>
                <p className="text-xs text-gray-600 font-semibold">{event.speakerDesignation}</p>
              </div>
            </div>
          )}

          {/* Description */}
          <div className="space-y-3 pt-2">
            <h3 className="font-display font-black text-xl text-[#17131F]">About this Session</h3>
            <p className="text-gray-700 text-sm sm:text-base leading-relaxed whitespace-pre-line font-medium">
              {event.description}
            </p>
          </div>

          {/* Topics Covered */}
          {event.topics && event.topics.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-gray-100">
              <h3 className="font-display font-black text-lg text-[#17131F]">AWS Services & Topics Explored</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {event.topics.map((topic, i) => (
                  <div key={i} className="flex items-start gap-2 bg-[#FFFEFA] border border-[#17131F] p-3 rounded-xl text-xs font-bold text-[#17131F]">
                    <span className="text-[#6325E8] text-base leading-none">⚡</span>
                    <span>{topic}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Learning Outcomes */}
          {event.learningOutcomes && event.learningOutcomes.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-gray-100">
              <h3 className="font-display font-black text-lg text-[#17131F]">What You Will Gain</h3>
              <div className="space-y-2">
                {event.learningOutcomes.map((outcome, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-700">
                    <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0" />
                    <span>{outcome}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* TWO-STEP MEETUP REGISTRATION MODAL */}
      {showRegModal && (
        <div className="fixed inset-0 z-50 bg-[#17131F]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFEFA] border-[3px] border-[#17131F] rounded-2xl w-full max-w-lg shadow-[10px_10px_0px_0px_#17131F] p-6 sm:p-8 space-y-6 relative max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b-2 border-[#17131F] pb-3">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#B7FF26] border border-black" />
                <h3 className="font-display font-black text-lg text-[#17131F]">
                  AWS SBG Event Registration
                </h3>
              </div>
              <button
                onClick={() => setShowRegModal(false)}
                className="text-xs font-black px-2 py-1 bg-white border-2 border-[#17131F] rounded-lg shadow-[1px_1px_0px_0px_#17131F]"
              >
                ✕ Close
              </button>
            </div>

            {/* Error banner */}
            {regError && (
              <div className="bg-[#FFEBEE] border-2 border-[#D32F2F] text-[#D32F2F] p-3 rounded-xl text-xs font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{regError}</span>
              </div>
            )}

            {/* STEP 1: Form */}
            {regStep === 1 && (
              <form onSubmit={handleInitiateRegistration} className="space-y-4">
                <div className="bg-purple-50 p-3 rounded-xl border border-purple-200 text-xs text-purple-950 font-semibold">
                  Step 1 of 2: Enter your student details. You will then be directed to complete registration on the official AWS Meetup page.
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-[#17131F] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lokesh Sharma"
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    className="w-full p-2.5 bg-white border-2 border-[#17131F] rounded-xl text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-[#17131F] mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. your.email@aimt.edu.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-2.5 bg-white border-2 border-[#17131F] rounded-xl text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-[#17131F] mb-1">College Roll Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2101650100001"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    className="w-full p-2.5 bg-white border-2 border-[#17131F] rounded-xl text-sm font-semibold"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full btn-brutal-purple py-3 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submitting ? 'Saving Details...' : 'Continue to AWS Meetup →'}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: External Meetup Redirect & Self-Declaration */}
            {regStep === 2 && (
              <div className="space-y-5 text-center sm:text-left">
                <div className="text-center space-y-1">
                  <div className="inline-block bg-[#FFD329] text-[#17131F] px-3 py-0.5 rounded-full text-[10px] font-black uppercase border border-black mb-1">
                    Step 2 of 2
                  </div>
                  <h3 className="font-display font-black text-2xl text-[#17131F]">
                    ONE MORE STEP!
                  </h3>
                  <p className="text-xs text-gray-600 font-semibold">
                    Complete your registration on the official AWS Meetup event page.
                  </p>
                </div>

                {/* External Meetup Button */}
                <div className="p-4 bg-white border-2 border-[#17131F] rounded-2xl shadow-[3px_3px_0px_0px_#17131F] space-y-3 text-center">
                  <p className="text-xs font-bold text-gray-700">
                    Click below to open the official AWS Meetup page in a new tab:
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenMeetup}
                    className="w-full btn-brutal-lime py-3 rounded-xl text-xs font-black uppercase flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>REGISTER ON MEETUP</span>
                    <ExternalLink className="w-4 h-4 text-[#17131F]" />
                  </button>
                  <p className="text-[10px] text-gray-500 font-medium">
                    (Keep this tab open while you register on Meetup, then return here to confirm).
                  </p>
                </div>

                {/* Return Confirmation Checkbox */}
                <div className="p-4 bg-yellow-50 border-2 border-[#17131F] rounded-2xl space-y-3">
                  <h4 className="font-bold text-xs text-[#17131F]">
                    Have you successfully registered on AWS Meetup?
                  </h4>

                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={meetupConfirmed}
                      onChange={(e) => setMeetupConfirmed(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#6325E8] border-2 border-[#17131F] rounded cursor-pointer"
                    />
                    <span className="text-xs font-bold text-gray-900 leading-snug">
                      I have successfully completed my registration on AWS Meetup.
                    </span>
                  </label>
                </div>

                {/* Complete Button */}
                <button
                  type="button"
                  onClick={handleConfirmRegistration}
                  disabled={!meetupConfirmed || submitting}
                  className="w-full btn-brutal-purple py-3.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Verifying...' : 'CONFIRM & COMPLETE REGISTRATION'}
                </button>
              </div>
            )}

            {/* STEP 3: YOU'RE ALL SET! */}
            {regStep === 3 && (
              <div className="text-center space-y-5 py-4">
                <div className="w-16 h-16 rounded-2xl bg-[#B7FF26] border-2 border-[#17131F] shadow-[3px_3px_0px_0px_#17131F] mx-auto flex items-center justify-center">
                  <Check className="w-9 h-9 text-[#17131F]" />
                </div>

                <div className="space-y-1">
                  <h3 className="font-display font-black text-3xl text-[#17131F]">
                    YOU'RE ALL SET!
                  </h3>
                  <p className="text-xs text-gray-600 font-semibold max-w-sm mx-auto">
                    Your AWS SBG event registration details have been submitted successfully.
                  </p>
                </div>

                <div className="bg-white border-2 border-[#17131F] rounded-2xl p-4 text-left text-xs font-semibold space-y-2 shadow-[2px_2px_0px_0px_#17131F]">
                  <div className="flex justify-between border-b pb-1.5">
                    <span className="text-gray-500">Participant:</span>
                    <span className="font-bold text-[#17131F]">{regSession?.participantName}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1.5">
                    <span className="text-gray-500">Event:</span>
                    <span className="font-bold text-[#17131F]">{event.title}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1.5">
                    <span className="text-gray-500">Date & Venue:</span>
                    <span className="font-bold text-[#17131F]">{event.venue}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Status:</span>
                    <span className="font-black text-[#2E7D32] bg-green-100 px-2 py-0.5 rounded border border-green-300 uppercase text-[10px]">
                      PARTICIPANT_CONFIRMED
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRegModal(false)}
                  className="w-full btn-brutal-purple py-3 rounded-xl text-xs font-black uppercase"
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

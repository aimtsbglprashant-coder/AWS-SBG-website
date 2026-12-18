import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { QrCode, CheckCircle2, AlertCircle, Calendar, User, Mail, Hash, ShieldCheck, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../api/axios';

export const QRVerifyAttendance = () => {
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get('eventId');
  const token = searchParams.get('token');

  const [event, setEvent] = useState(null);
  const [loadingEvent, setLoadingEvent] = useState(true);

  const [participantName, setParticipantName] = useState('');
  const [email, setEmail] = useState('');
  const [rollNumber, setRollNumber] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const fetchEvent = async () => {
      if (!eventId) {
        setErrorMsg('No event ID specified in the scanned QR link.');
        setLoadingEvent(false);
        return;
      }
      try {
        const res = await api.get(`/api/events/${eventId}`);
        if (res.data?.success) {
          setEvent(res.data.event);
        }
      } catch (err) {
        setErrorMsg('Invalid or expired attendance QR event.');
      } finally {
        setLoadingEvent(false);
      }
    };
    fetchEvent();
  }, [eventId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!participantName.trim() || !email.trim() || !rollNumber.trim()) {
      setErrorMsg('Full Name, Email, and College Roll Number are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/api/attendance/verify', {
        eventId,
        token,
        participantName: participantName.trim(),
        email: email.trim(),
        rollNumber: rollNumber.trim()
      });

      if (res.data?.success) {
        setSuccessData(res.data);
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to verify attendance.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-16 max-w-xl mx-auto px-4 sm:px-6 space-y-8 bg-grid-pattern min-h-[75vh] flex flex-col justify-center">
      
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#A855F7]/10 border border-[#A855F7]/30 text-[#C084FC] font-sans text-xs font-semibold">
          <QrCode className="w-3.5 h-3.5" />
          <span>Real-time attendance verification</span>
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight">
          Verify presence
        </h1>
        <p className="text-xs text-text-secondary font-sans">
          AWS Student Builder Group • Ambalika Institute of Management & Technology
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-300 font-sans text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successData ? (
        <div className="bg-[#1B2230] border border-white/15 p-8 text-center space-y-5 font-sans">
          <div className="w-12 h-12 bg-[#A855F7]/20 border border-[#A855F7] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6 text-[#A855F7]" />
          </div>
          <h2 className="font-display text-xl font-bold text-white">Attendance logged</h2>
          <p className="text-sm text-text-secondary">
            Thank you, <strong>{successData.participantName || participantName}</strong>! Your presence at{' '}
            <strong>{event?.title || 'the event'}</strong> is officially recorded.
          </p>

          <div className="p-4 bg-[#11151D] border border-white/10 text-left text-xs space-y-1">
            <div><span className="text-text-muted">Attendee:</span> {participantName}</div>
            <div><span className="text-text-muted">Roll number:</span> {rollNumber}</div>
            <div><span className="text-text-muted">Status:</span> <span className="text-[#A855F7] font-semibold">Verified</span></div>
          </div>

          <Link
            to="/certifications"
            className="btn-primary w-full justify-center py-2.5 text-sm inline-flex items-center gap-2"
          >
            <span>Go to CertifyHub</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-5">
          {event && (
            <div className="p-3 bg-[#11151D] border border-white/10 font-sans text-xs space-y-1">
              <div className="text-[#A855F7] font-bold">{event.title}</div>
              <div className="text-text-secondary">{event.venue} • {event.startTime}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 font-sans text-xs">
            <div>
              <label className="block text-text-secondary font-medium mb-1">Full name</label>
              <input
                type="text"
                required
                value={participantName}
                onChange={(e) => setParticipantName(e.target.value)}
                placeholder="e.g. Priyanshu Singh"
                className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white text-sm focus:outline-none focus:border-[#A855F7]"
              />
            </div>

            <div>
              <label className="block text-text-secondary font-medium mb-1">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priyanshu@aimt.edu.in"
                className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white text-sm focus:outline-none focus:border-[#A855F7]"
              />
            </div>

            <div>
              <label className="block text-text-secondary font-medium mb-1">College roll number</label>
              <input
                type="text"
                required
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. 210123010045"
                className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white text-sm focus:outline-none focus:border-[#A855F7]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-primary justify-center py-2.5 text-sm font-semibold"
            >
              {submitting ? 'Verifying...' : 'Submit attendance'}
            </button>
          </form>
        </div>
      )}

    </div>
  );
};

export default QRVerifyAttendance;

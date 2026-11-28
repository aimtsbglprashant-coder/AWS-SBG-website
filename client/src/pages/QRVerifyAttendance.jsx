import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { QrCode, CheckCircle2, AlertCircle, Calendar, User, Mail, Hash, ShieldCheck } from 'lucide-react';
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
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#6325E8', '#B7FF26', '#FFD329', '#17131F']
        });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Attendance verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-[#FFFEFA]">
      <div className="w-full max-w-md">
        
        <div className="bg-white border-[3px] border-[#17131F] rounded-2xl p-6 sm:p-8 shadow-[8px_8px_0px_0px_#17131F] space-y-6">
          
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#B7FF26] border-2 border-[#17131F] shadow-[3px_3px_0px_0px_#17131F] mx-auto flex items-center justify-center">
              <QrCode className="w-7 h-7 text-[#17131F]" />
            </div>
            <div className="inline-block bg-[#FFD329] text-[#17131F] px-3 py-0.5 rounded-full text-[10px] font-black uppercase border border-black">
              ★ Event QR Attendance Check-In
            </div>
            <h1 className="font-display font-black text-2xl text-[#17131F]">
              Verify Your Attendance
            </h1>
            {event && (
              <p className="text-xs font-bold text-[#6325E8]">
                {event.title}
              </p>
            )}
          </div>

          {errorMsg && (
            <div className="bg-[#FFEBEE] border-2 border-[#D32F2F] text-[#D32F2F] p-3 rounded-xl text-xs font-bold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successData ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-14 h-14 rounded-full bg-[#E8F5E9] border-2 border-[#2E7D32] mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-[#2E7D32]" />
              </div>
              <h3 className="font-display font-black text-xl text-[#2E7D32]">
                Attendance Verified!
              </h3>
              <p className="text-xs text-gray-700 font-semibold">
                Your attendance has been recorded for <strong>{successData.attendance.participantName}</strong> ({successData.attendance.rollNumber}).
              </p>
              <div className="pt-2">
                <Link to="/" className="btn-brutal-purple px-5 py-2 rounded-xl text-xs uppercase inline-block">
                  Return to Home
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase text-[#17131F] mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lokesh Sharma"
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#FFFEFA] border-2 border-[#17131F] rounded-xl text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-[#17131F] mb-1">Registered Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    placeholder="e.g. your.email@aimt.edu.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#FFFEFA] border-2 border-[#17131F] rounded-xl text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-[#17131F] mb-1">College Roll Number</label>
                <div className="relative">
                  <Hash className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2101650100001"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#FFFEFA] border-2 border-[#17131F] rounded-xl text-sm font-semibold"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || loadingEvent}
                className="w-full btn-brutal-purple py-3 rounded-xl text-xs uppercase tracking-wider font-black flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {submitting ? 'Checking In...' : 'Verify Attendance Check-In'}
              </button>
            </form>
          )}

        </div>

      </div>
    </div>
  );
};

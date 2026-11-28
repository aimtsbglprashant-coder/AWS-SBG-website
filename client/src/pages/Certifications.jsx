import React, { useState, useEffect } from 'react';
import { Search, Award, CheckCircle2, AlertCircle, Eye, Download, X, FileText, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../api/axios';

export const Certifications = () => {
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  const [selectedEventId, setSelectedEventId] = useState('');
  const [email, setEmail] = useState('');
  const [rollNumber, setRollNumber] = useState('');

  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await api.get('/api/events');
        if (res.data?.events) {
          setEvents(res.data.events);
          if (res.data.events.length > 0) {
            setSelectedEventId(res.data.events[0]._id);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingEvents(false);
      }
    };
    fetchEvents();
  }, []);

  const handleLookup = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setResult(null);

    if (!selectedEventId) {
      setErrorMsg('Please select an event');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid registered email address');
      return;
    }
    if (!rollNumber.trim()) {
      setErrorMsg('Please enter your college roll number');
      return;
    }

    setSearching(true);
    try {
      const res = await api.post('/api/certificates/lookup', {
        eventId: selectedEventId,
        email: email.trim(),
        rollNumber: rollNumber.trim()
      });

      if (res.data?.success) {
        setResult(res.data);
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#6325E8', '#B7FF26', '#FFD329', '#17131F']
        });
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
        "We couldn't find a certificate matching those details. Please check your information and try again."
      );
    } finally {
      setSearching(false);
    }
  };

  const handleDownload = (certId, token) => {
    window.location.href = `/api/certificates/${certId}/download?token=${encodeURIComponent(token)}`;
  };

  return (
    <div className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      
      {/* Mandatory Page Heading from Specification */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-block bg-[#B7FF26] text-[#17131F] border-2 border-[#17131F] px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_0px_#17131F]">
          ★ Integrated CertifyHub Module
        </div>
        <h1 className="font-display font-black text-3xl sm:text-5xl text-[#17131F]">
          YOUR LEARNING. YOUR ACHIEVEMENT. YOUR CERTIFICATE.
        </h1>
        <p className="text-gray-700 text-sm sm:text-base font-semibold leading-relaxed">
          Find and download your AWS SBG event certificates using your registered email and college roll number.
        </p>
      </div>

      {/* Main Search Card */}
      <div className="bg-white border-[3px] border-[#17131F] rounded-3xl p-6 sm:p-10 shadow-[8px_8px_0px_0px_#17131F] space-y-6">
        
        <div className="border-b-2 border-[#17131F] pb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#6325E8] border-2 border-[#17131F] flex items-center justify-center shadow-[2px_2px_0px_0px_#17131F]">
              <Award className="w-6 h-6 text-[#B7FF26]" />
            </div>
            <div>
              <h3 className="font-display font-black text-xl text-[#17131F]">
                Participant Certificate Retrieval
              </h3>
              <p className="text-xs text-gray-500 font-semibold">
                Instant streaming straight from persistent MongoDB GridFS storage.
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-block bg-[#FFD329] text-[#17131F] px-3 py-1 rounded-full text-[10px] font-black uppercase border border-black">
            Compound Verified
          </span>
        </div>

        <form onSubmit={handleLookup} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            <div>
              <label className="block text-xs font-black uppercase text-[#17131F] mb-1.5">
                1. Select Event
              </label>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                disabled={loadingEvents}
                className="w-full bg-[#FFFEFA] border-2 border-[#17131F] rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#17131F] shadow-[2px_2px_0px_0px_#17131F]"
              >
                {loadingEvents ? (
                  <option>Loading events...</option>
                ) : (
                  events.map((evt) => (
                    <option key={evt._id} value={evt._id}>
                      {evt.title}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-black uppercase text-[#17131F] mb-1.5">
                2. Registered Email
              </label>
              <input
                type="email"
                required
                placeholder="e.g. your.email@aimt.edu.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#FFFEFA] border-2 border-[#17131F] rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#17131F] shadow-[2px_2px_0px_0px_#17131F]"
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase text-[#17131F] mb-1.5">
                3. College Roll Number
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 2101650100001"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                className="w-full bg-[#FFFEFA] border-2 border-[#17131F] rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#17131F] shadow-[2px_2px_0px_0px_#17131F]"
              />
            </div>

          </div>

          {errorMsg && (
            <div className="bg-[#FFEBEE] border-2 border-[#D32F2F] text-[#D32F2F] p-4 rounded-xl text-xs font-bold flex items-start gap-2 shadow-[2px_2px_0px_0px_#D32F2F]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={searching}
              className="w-full sm:w-auto btn-brutal-purple py-3.5 px-8 rounded-xl text-xs uppercase tracking-wider font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {searching ? (
                <>Verifying Details...</>
              ) : (
                <>
                  <Search className="w-4 h-4 text-[#B7FF26]" />
                  Find My Certificate
                </>
              )}
            </button>
          </div>
        </form>

      </div>

      {/* RESULT CARD */}
      {result && (
        <div className="bg-[#FFFEFA] border-[3px] border-[#17131F] rounded-3xl p-6 sm:p-8 shadow-[8px_8px_0px_0px_#17131F] space-y-6 animate-fade-in">
          
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#17131F] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#B7FF26] border-2 border-[#17131F] flex items-center justify-center shadow-[3px_3px_0px_0px_#17131F]">
                <CheckCircle2 className="w-7 h-7 text-[#17131F]" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#6325E8] tracking-wider">
                  Verified Certificate Match
                </span>
                <h3 className="font-display font-black text-2xl text-[#17131F]">
                  {result.certificate.participantName}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPreviewModal(true)}
                className="btn-brutal-white px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 font-bold"
              >
                <Eye className="w-4 h-4 text-[#6325E8]" />
                Preview PDF
              </button>
              <button
                onClick={() => handleDownload(result.certificate.id, result.accessToken)}
                className="btn-brutal-lime px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 font-black uppercase"
              >
                <Download className="w-4 h-4 text-[#17131F]" />
                Download PDF
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold">
            <div className="bg-white p-3.5 rounded-xl border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F]">
              <span className="text-[10px] font-bold text-gray-500 uppercase block">Event</span>
              <span className="font-bold text-sm text-[#17131F]">{result.certificate.event?.title}</span>
            </div>
            <div className="bg-white p-3.5 rounded-xl border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F]">
              <span className="text-[10px] font-bold text-gray-500 uppercase block">Certificate Type</span>
              <span className="font-bold text-sm text-[#6325E8]">{result.certificate.certificateType}</span>
            </div>
            <div className="bg-white p-3.5 rounded-xl border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F]">
              <span className="text-[10px] font-bold text-gray-500 uppercase block">Roll Number</span>
              <span className="font-bold text-sm text-[#17131F]">{result.certificate.rollNumber}</span>
            </div>
            <div className="bg-white p-3.5 rounded-xl border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F]">
              <span className="text-[10px] font-bold text-gray-500 uppercase block">Issue Date</span>
              <span className="font-bold text-sm text-[#17131F]">{new Date(result.certificate.issueDate).toLocaleDateString()}</span>
            </div>
          </div>

        </div>
      )}

      {/* PDF PREVIEW MODAL */}
      {showPreviewModal && result && (
        <div className="fixed inset-0 z-50 bg-[#17131F]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFEFA] border-[3px] border-[#17131F] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-[10px_10px_0px_0px_#17131F] overflow-hidden">
            <div className="flex items-center justify-between p-4 bg-[#6325E8] text-white border-b-2 border-[#17131F]">
              <span className="font-display font-bold text-sm">
                Preview: {result.certificate.participantName} — {result.certificate.event?.title}
              </span>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="w-8 h-8 rounded-lg bg-white text-[#17131F] border-2 border-[#17131F] flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 bg-gray-100 p-2 min-h-[480px]">
              <iframe
                src={`/api/certificates/${result.certificate.id}/preview?token=${encodeURIComponent(result.accessToken)}`}
                className="w-full h-full min-h-[480px] border-2 border-[#17131F] rounded-xl bg-white"
                title="Preview"
              />
            </div>
            <div className="p-3 bg-white border-t-2 border-[#17131F] flex justify-between items-center text-xs">
              <span className="text-gray-500">Original binary stored persistently on MongoDB GridFS.</span>
              <button
                onClick={() => handleDownload(result.certificate.id, result.accessToken)}
                className="btn-brutal-lime px-4 py-2 rounded-xl text-xs font-black uppercase flex items-center gap-1.5"
              >
                <Download className="w-4 h-4 text-[#17131F]" />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

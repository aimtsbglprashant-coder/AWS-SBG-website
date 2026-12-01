import React, { useState, useEffect } from 'react';
import { Search, Award, CheckCircle2, AlertCircle, Eye, Download, X, FileText, Sparkles, Terminal } from 'lucide-react';
import confetti from 'canvas-confetti';
import api, { buildApiUrl } from '../api/axios';
import { SectionHeading } from '../components/common/grid/SectionHeading';
import { GridBlock } from '../components/common/grid/GridBlock';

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
      setErrorMsg('Please select an event.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid registered email address.');
      return;
    }
    if (!rollNumber.trim()) {
      setErrorMsg('Please enter your college roll number.');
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
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
        "No verified certificate found matching those credentials. Please check your details and try again."
      );
    } finally {
      setSearching(false);
    }
  };

  const handleDownload = (certId, token) => {
    window.location.href = buildApiUrl(`/api/certificates/${certId}/download?token=${encodeURIComponent(token)}`);
  };

  return (
    <div className="py-12 sm:py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 bg-grid-subtle">
      
      {/* Header */}
      <SectionHeading
        badge="CertifyHub Engine"
        title="YOUR ACHIEVEMENTS. YOUR CERTIFICATES."
        subtitle="Find and download your AWS SBG event certificates using your registered email and college roll number."
        tag="Cryptographically Verified"
      />

      {/* Main Search Interface */}
      <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-10 space-y-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#A855F7]" />

        <div className="border-b border-white/10 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#11151D] border border-white/15 flex items-center justify-center">
              <Award className="w-5 h-5 text-[#A855F7]" />
            </div>
            <div>
              <h3 className="font-mono font-bold text-lg text-white uppercase tracking-tight">
                Participant Certificate Retrieval
              </h3>
              <p className="text-xs text-text-secondary">
                Persistent PDF generation streamed directly from MongoDB GridFS.
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#A855F7] px-2 py-0.5 border border-[#A855F7]/30 bg-[#A855F7]/10">
            <span>Verified Storage</span>
          </div>
        </div>

        <form onSubmit={handleLookup} className="space-y-5 font-mono text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* 1. Select Event */}
            <div>
              <label className="block uppercase text-text-secondary mb-1.5 font-bold">
                1. Select Event
              </label>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                disabled={loadingEvents}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#A855F7]"
              >
                {loadingEvents ? (
                  <option>Loading active events...</option>
                ) : (
                  events.map((evt) => (
                    <option key={evt._id} value={evt._id}>
                      {evt.title}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* 2. Registered Email */}
            <div>
              <label className="block uppercase text-text-secondary mb-1.5 font-bold">
                2. Registered Email
              </label>
              <input
                type="email"
                required
                placeholder="your.email@aimt.edu.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#A855F7]"
              />
            </div>

            {/* 3. College Roll Number */}
            <div>
              <label className="block uppercase text-text-secondary mb-1.5 font-bold">
                3. College Roll Number
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 2101650100001"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#A855F7]"
              />
            </div>

          </div>

          {errorMsg && (
            <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={searching}
              className="btn-primary py-2.5 px-6 text-xs"
            >
              <Search className="w-4 h-4" />
              <span>{searching ? 'Querying GridFS...' : 'Locate Certificate'}</span>
            </button>
          </div>
        </form>

      </div>

      {/* RESULT CARD */}
      {result?.certificate && (
        <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-6 animate-fade-in relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#A855F7]" />
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-[#A855F7]/15 border border-[#A855F7]/40 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-[#A855F7]" />
              </div>
              <div>
                <span className="font-mono text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
                  Verified Credential
                </span>
                <h3 className="font-mono font-bold text-2xl text-white uppercase tracking-tight">
                  {result.certificate.participantName}
                </h3>
              </div>
            </div>

            <span className="font-mono text-xs text-text-muted self-start sm:self-auto">
              ID: {result.certificate.certificateNumber || result.certificate._id}
            </span>
          </div>

          {/* Details Table */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
            <div className="p-3 bg-[#11151D] border border-white/10 space-y-1">
              <span className="text-text-muted uppercase text-[10px]">Session Event</span>
              <p className="text-white font-bold truncate">{result.certificate.eventTitle}</p>
            </div>
            <div className="p-3 bg-[#11151D] border border-white/10 space-y-1">
              <span className="text-text-muted uppercase text-[10px]">Roll Number</span>
              <p className="text-white font-bold">{result.certificate.rollNumber}</p>
            </div>
            <div className="p-3 bg-[#11151D] border border-white/10 space-y-1">
              <span className="text-text-muted uppercase text-[10px]">Issue Date</span>
              <p className="text-white font-bold">
                {result.certificate.issueDate ? new Date(result.certificate.issueDate).toLocaleDateString() : 'Active'}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-white/10 font-mono text-xs">
            <button
              onClick={() => setShowPreviewModal(true)}
              className="btn-secondary py-2 px-4"
            >
              <Eye className="w-4 h-4 text-[#A855F7]" />
              <span>Preview Certificate</span>
            </button>

            <button
              onClick={() => handleDownload(result.certificate._id, result.certificate.previewToken)}
              className="btn-primary py-2 px-5"
            >
              <Download className="w-4 h-4" />
              <span>Download Official PDF</span>
            </button>
          </div>
        </div>
      )}

      {/* PDF PREVIEW MODAL */}
      {showPreviewModal && result?.certificate && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 max-w-4xl w-full h-[85vh] flex flex-col justify-between space-y-4">
            
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#A855F7]" />
                <h4 className="font-mono font-bold text-sm text-white uppercase">
                  PDF Preview: {result.certificate.participantName}
                </h4>
              </div>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="font-mono text-xs text-text-secondary hover:text-white p-1"
              >
                [CLOSE]
              </button>
            </div>

            {/* iFrame for GridFS preview streaming */}
            <div className="flex-1 w-full bg-[#11151D] border border-white/15 overflow-hidden">
              <iframe
                src={buildApiUrl(`/api/certificates/${result.certificate._id}/preview?token=${encodeURIComponent(result.certificate.previewToken)}`)}
                title="Certificate Preview"
                className="w-full h-full border-0"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => handleDownload(result.certificate._id, result.certificate.previewToken)}
                className="btn-primary py-2 px-5 text-xs"
              >
                <Download className="w-4 h-4" />
                <span>Save to Disk</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default Certifications;

import React, { useState, useEffect } from 'react';
import { Search, Award, CheckCircle2, AlertCircle, Eye, Download, X, FileText, Sparkles, Terminal } from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../api/axios';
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
  const [previewBlobUrl, setPreviewBlobUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const revokePreviewUrl = (url) => {
    if (url && url.startsWith('blob:')) {
      window.URL.revokeObjectURL(url);
    }
  };

  useEffect(() => {
    return () => revokePreviewUrl(previewBlobUrl);
  }, [previewBlobUrl]);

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

    const trimmedEmail = email.trim();
    const trimmedRoll = rollNumber.trim();

    if (!selectedEventId) {
      setErrorMsg('Please select an event.');
      return;
    }
    if (!trimmedEmail && !trimmedRoll) {
      setErrorMsg('Please enter either your registered email or your college roll number.');
      return;
    }
    if (trimmedEmail && !trimmedEmail.includes('@')) {
      setErrorMsg('Please enter a valid registered email address.');
      return;
    }

    const payload = { eventId: selectedEventId };
    if (trimmedEmail) payload.email = trimmedEmail;
    if (trimmedRoll) payload.rollNumber = trimmedRoll;

    setSearching(true);
    try {
      const res = await api.post('/api/certificates/lookup', payload);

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

  const certId = result?.certificate?.id || result?.certificate?._id;
  const certToken = result?.accessToken || result?.certificate?.previewToken;
  const certEventTitle =
    result?.certificate?.event?.title || result?.certificate?.eventTitle || 'AWS SBG Event';
  const externalCertUrl = result?.certificate?.externalUrl || '';

  const extractBlobErrorMessage = async (err, fallback) => {
    try {
      if (err.response?.data instanceof Blob) {
        const text = await err.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed?.message) return parsed.message;
      }
    } catch {
      // Ignore parse errors
    }
    return err.response?.data?.message || err.message || fallback;
  };

  const handleOpenPreview = async () => {
    if (!certId || !certToken) {
      setErrorMsg('Certificate access token is missing. Please re-verify your details.');
      return;
    }

    setErrorMsg('');
    setShowPreviewModal(true);
    setPreviewLoading(true);
    revokePreviewUrl(previewBlobUrl);
    setPreviewBlobUrl('');

    try {
      const res = await api.get(
        `/api/certificates/${certId}/preview?token=${encodeURIComponent(certToken)}`,
        { responseType: 'blob' }
      );
      const blobUrl = window.URL.createObjectURL(
        new Blob([res.data], { type: 'application/pdf' })
      );
      setPreviewBlobUrl(blobUrl);
    } catch (err) {
      setShowPreviewModal(false);
      const msg = await extractBlobErrorMessage(
        err,
        'Failed to load certificate PDF preview. Please try locating your certificate again.'
      );
      setErrorMsg(msg);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleClosePreview = () => {
    setShowPreviewModal(false);
    revokePreviewUrl(previewBlobUrl);
    setPreviewBlobUrl('');
  };

  const handleDownload = async () => {
    if (!certId || !certToken) {
      setErrorMsg('Certificate access token is missing. Please re-verify your details.');
      return;
    }

    setErrorMsg('');
    setDownloading(true);
    try {
      const res = await api.get(
        `/api/certificates/${certId}/download?token=${encodeURIComponent(certToken)}`,
        { responseType: 'blob' }
      );
      const blobUrl = window.URL.createObjectURL(
        new Blob([res.data], { type: 'application/pdf' })
      );
      const safeName = (result.certificate.participantName || 'Certificate').replace(/[^a-zA-Z0-9_-]/g, '_');
      const safeEvent = certEventTitle.replace(/[^a-zA-Z0-9_-]/g, '_');
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', `${safeName}_${safeEvent}_Certificate.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      const msg = await extractBlobErrorMessage(
        err,
        'Failed to download certificate PDF. Please retry.'
      );
      setErrorMsg(msg);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="py-12 sm:py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 bg-grid-subtle">
      
      {/* Header */}
      <SectionHeading
        badge="CertifyHub Engine"
        title="Your achievements. Your certificates."
        subtitle="Find and download your AWS SBG event certificates using your registered email or college roll number."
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
              <h3 className="font-display font-bold text-lg text-white tracking-tight">
                Participant certificate retrieval
              </h3>
              <p className="text-xs text-text-secondary">
                Persistent PDF generation streamed directly from MongoDB GridFS.
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 font-sans text-xs font-medium text-[#A855F7] px-2.5 py-0.5 border border-[#A855F7]/30 bg-[#A855F7]/10">
            <span>Verified storage</span>
          </div>
        </div>

        <form onSubmit={handleLookup} noValidate className="space-y-5 font-sans text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* 1. Select Event */}
            <div>
              <label className="block text-text-secondary mb-1.5 font-semibold">
                1. Select event
              </label>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                disabled={loadingEvents}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#A855F7]"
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
              <label className="block text-text-secondary mb-1.5 font-semibold">
                2. Registered email (optional)
              </label>
              <input
                type="email"
                placeholder="your.email@aimt.edu.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#A855F7]"
              />
            </div>

            {/* 3. College Roll Number */}
            <div>
              <label className="block text-text-secondary mb-1.5 font-semibold">
                3. College roll number (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 2101650100001"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#A855F7]"
              />
            </div>

          </div>

          <p className="text-[11px] text-text-muted">
            Enter either your registered email OR your college roll number — you don&apos;t need to fill both.
          </p>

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
              className="btn-primary py-2.5 px-6 text-sm"
            >
              <Search className="w-4 h-4" />
              <span>{searching ? 'Querying GridFS...' : 'Locate certificate'}</span>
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
                <span className="font-sans text-xs text-[#A855F7] font-semibold">
                  Verified credential
                </span>
                <h3 className="font-display font-bold text-2xl text-white tracking-tight">
                  {result.certificate.participantName}
                </h3>
              </div>
            </div>

            <span className="font-sans text-xs text-text-muted self-start sm:self-auto">
              ID: {result.certificate.certificateNumber || certId}
            </span>
          </div>

          {/* Details Table */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-sans text-xs">
            <div className="p-3 bg-[#11151D] border border-white/10 space-y-1">
              <span className="text-text-muted text-xs">Session event</span>
              <p className="text-white font-semibold truncate text-sm">{certEventTitle}</p>
            </div>
            <div className="p-3 bg-[#11151D] border border-white/10 space-y-1">
              <span className="text-text-muted text-xs">Roll number</span>
              <p className="text-white font-semibold text-sm">{result.certificate.rollNumber || 'Not available'}</p>
            </div>
            <div className="p-3 bg-[#11151D] border border-white/10 space-y-1">
              <span className="text-text-muted text-xs">Issue date</span>
              <p className="text-white font-semibold text-sm">
                {result.certificate.issueDate ? new Date(result.certificate.issueDate).toLocaleDateString() : 'Active'}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-white/10 font-sans text-xs">
            {externalCertUrl ? (
              <a
                href={externalCertUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary py-2 px-4 inline-flex items-center gap-2"
              >
                <Eye className="w-4 h-4 text-[#A855F7]" />
                <span>Open certificate</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={handleOpenPreview}
                className="btn-secondary py-2 px-4"
              >
                <Eye className="w-4 h-4 text-[#A855F7]" />
                <span>Preview certificate</span>
              </button>
            )}

            {externalCertUrl && !result.certificate.hasGridFsFile ? (
              <a
                href={externalCertUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary py-2 px-5 inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Download / View PDF</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                className="btn-primary py-2 px-5 disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{downloading ? 'Preparing PDF...' : 'Download official PDF'}</span>
              </button>
            )}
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
                <h4 className="font-display font-bold text-sm text-white">
                  PDF preview: {result.certificate.participantName}
                </h4>
              </div>
              <button
                type="button"
                onClick={handleClosePreview}
                className="font-sans text-xs text-text-secondary hover:text-white px-2 py-1"
              >
                Close
              </button>
            </div>

            {/* iFrame for GridFS preview streaming */}
            <div className="flex-1 w-full bg-[#11151D] border border-white/15 overflow-hidden flex items-center justify-center">
              {previewLoading ? (
                <div className="flex flex-col items-center gap-3 text-xs text-text-secondary">
                  <div className="w-8 h-8 border-2 border-white/20 border-t-[#A855F7] rounded-full animate-spin" />
                  <span>Loading official certificate PDF...</span>
                </div>
              ) : previewBlobUrl ? (
                <iframe
                  src={previewBlobUrl}
                  title="Certificate Preview"
                  className="w-full h-full border-0"
                />
              ) : (
                <p className="text-xs text-text-muted">Unable to render PDF preview.</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                className="btn-primary py-2 px-5 text-xs disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{downloading ? 'Saving...' : 'Save to disk'}</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default Certifications;
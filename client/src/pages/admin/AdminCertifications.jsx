import React, { useState, useEffect } from 'react';
import {
  Award,
  Upload,
  Archive,
  Search,
  Download,
  Trash2,
  RefreshCw,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Eye,
  FileUp,
  X,
  ExternalLink
} from 'lucide-react';
import api, { buildApiUrl } from '../../api/axios';

export const AdminCertifications = () => {
  const [certificates, setCertificates] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Active Tab: 'registry' | 'single' | 'bulk'
  const [activeTab, setActiveTab] = useState('registry');

  // Single Upload State
  const [singleEventId, setSingleEventId] = useState('');
  const [singleRoll, setSingleRoll] = useState('');
  const [singleName, setSingleName] = useState('');
  const [singleEmail, setSingleEmail] = useState('');
  const [singleType, setSingleType] = useState('Certificate of Participation');
  const [singlePdfFile, setSinglePdfFile] = useState(null);
  const [singleUploading, setSingleUploading] = useState(false);

  // Bulk Upload State
  const [bulkEventId, setBulkEventId] = useState('');
  const [bulkZipFile, setBulkZipFile] = useState(null);
  const [bulkCsvFile, setBulkCsvFile] = useState(null);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkReport, setBulkReport] = useState(null);

  // Replace PDF modal
  const [replaceCert, setReplaceCert] = useState(null);
  const [replaceFile, setReplaceFile] = useState(null);
  const [replacing, setReplacing] = useState(false);

  const fetchCertificatesAndEvents = async () => {
    try {
      setLoading(true);
      setError('');
      const [certRes, eventsRes] = await Promise.all([
        api.get('/api/certificates/admin/list'),
        api.get('/api/events/admin/all')
      ]);

      if (certRes.data?.success) {
        setCertificates(certRes.data.certificates || []);
      }
      if (eventsRes.data?.success) {
        const evs = eventsRes.data.events || [];
        setEvents(evs);
        if (evs.length > 0) {
          if (!singleEventId) setSingleEventId(evs[0]._id);
          if (!bulkEventId) setBulkEventId(evs[0]._id);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch certificate records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificatesAndEvents();
  }, []);

  const handleSingleUpload = async (e) => {
    e.preventDefault();
    if (!singleEventId || !singleRoll.trim() || !singleName.trim() || !singleEmail.trim()) {
      setError('Please fill in all mandatory fields');
      return;
    }

    try {
      setSingleUploading(true);
      setError('');
      const formData = new FormData();
      formData.append('eventId', singleEventId);
      formData.append('rollNumber', singleRoll.trim());
      formData.append('participantName', singleName.trim());
      formData.append('email', singleEmail.trim());
      formData.append('certificateType', singleType);
      if (singlePdfFile) {
        formData.append('pdfFile', singlePdfFile);
      }

      const res = await api.post('/api/certificates/admin/upload-single', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        setSuccess(`Certificate generated and uploaded for ${singleName}`);
        setSingleRoll('');
        setSingleName('');
        setSingleEmail('');
        setSinglePdfFile(null);
        setActiveTab('registry');
        fetchCertificatesAndEvents();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload certificate');
    } finally {
      setSingleUploading(false);
    }
  };

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    if (!bulkEventId || !bulkZipFile) {
      setError('Event selection and a ZIP archive of certificates are required');
      return;
    }

    try {
      setBulkUploading(true);
      setError('');
      setBulkReport(null);
      const formData = new FormData();
      formData.append('eventId', bulkEventId);
      formData.append('zipFile', bulkZipFile);
      if (bulkCsvFile) {
        formData.append('csvFile', bulkCsvFile);
      }

      const res = await api.post('/api/certificates/admin/bulk-upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        setBulkReport(res.data.report || null);
        setSuccess(`Bulk certificate batch processed successfully`);
        setBulkZipFile(null);
        setBulkCsvFile(null);
        fetchCertificatesAndEvents();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Bulk certificate ingestion failed');
    } finally {
      setBulkUploading(false);
    }
  };

  const handleDeleteCertificate = async (id, name) => {
    if (!window.confirm(`Delete certificate record for ${name}?`)) return;
    try {
      const res = await api.delete(`/api/certificates/admin/${id}`);
      if (res.data?.success) {
        setSuccess(`Certificate removed for ${name}`);
        fetchCertificatesAndEvents();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete certificate');
    }
  };

  const handleReplacePDF = async (e) => {
    e.preventDefault();
    if (!replaceCert || !replaceFile) {
      setError('Please select a new PDF replacement');
      return;
    }

    try {
      setReplacing(true);
      setError('');
      const formData = new FormData();
      formData.append('pdfFile', replaceFile);

      const res = await api.put(`/api/certificates/admin/${replaceCert._id}/replace`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        setSuccess(`PDF file replaced in GridFS for ${replaceCert.participantName}`);
        setReplaceCert(null);
        setReplaceFile(null);
        fetchCertificatesAndEvents();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to replace PDF file');
    } finally {
      setReplacing(false);
    }
  };

  const filteredCertificates = certificates.filter((c) => {
    const matchesEvent =
      selectedEventId === 'all' ||
      (c.eventId && (c.eventId._id === selectedEventId || c.eventId === selectedEventId));
    const matchesSearch =
      (c.participantName && c.participantName.toLowerCase().includes(search.toLowerCase())) ||
      (c.rollNumber && c.rollNumber.toLowerCase().includes(search.toLowerCase())) ||
      (c.certificateNumber && c.certificateNumber.toLowerCase().includes(search.toLowerCase()));
    return matchesEvent && matchesSearch;
  });

  return (
    <div className="space-y-6 font-mono text-xs">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
            CertifyHub Core Engine
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight mt-1">
            E-Certificates Registry
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Issue, replace, verify, and stream PDF credentials directly from MongoDB GridFS.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('registry')}
            className={`px-3 py-2 border transition-all ${
              activeTab === 'registry'
                ? 'bg-[#A855F7] border-[#A855F7] text-white font-bold'
                : 'bg-[#1B2230] border-white/15 text-text-secondary hover:text-white'
            }`}
          >
            Registry ({certificates.length})
          </button>
          <button
            onClick={() => setActiveTab('single')}
            className={`px-3 py-2 border transition-all ${
              activeTab === 'single'
                ? 'bg-[#A855F7] border-[#A855F7] text-white font-bold'
                : 'bg-[#1B2230] border-white/15 text-text-secondary hover:text-white'
            }`}
          >
            Issue Single
          </button>
          <button
            onClick={() => setActiveTab('bulk')}
            className={`px-3 py-2 border transition-all ${
              activeTab === 'bulk'
                ? 'bg-[#A855F7] border-[#A855F7] text-white font-bold'
                : 'bg-[#1B2230] border-white/15 text-text-secondary hover:text-white'
            }`}
          >
            Bulk ZIP/CSV
          </button>
        </div>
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

      {/* TAB 1: REGISTRY TABLE */}
      {activeTab === 'registry' && (
        <div className="space-y-4">
          <div className="bg-[#1B2230] border border-white/15 p-4 flex flex-col md:flex-row items-center gap-4">
            <div className="relative flex-1 w-full">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search certificate by name, roll number, or credential ID..."
                className="w-full pl-9 pr-4 py-2 bg-[#11151D] border border-white/15 text-white placeholder-text-muted focus:outline-none focus:border-[#A855F7]"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="bg-[#11151D] border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-[#A855F7] w-full md:w-auto"
              >
                <option value="all">All Events ({certificates.length})</option>
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.title}
                  </option>
                ))}
              </select>

              <button
                onClick={fetchCertificatesAndEvents}
                className="btn-secondary py-2 px-3 text-xs"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#A855F7]" />
              </button>
            </div>
          </div>

          <div className="bg-[#1B2230] border border-white/15 overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-text-secondary">
                Interrogating GridFS Certificate Buckets...
              </div>
            ) : filteredCertificates.length === 0 ? (
              <div className="p-8 text-center text-text-muted">
                No certificate credentials match current filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#11151D] border-b border-white/10 text-[10px] uppercase text-text-muted tracking-wider">
                      <th className="py-3 px-4">Recipient</th>
                      <th className="py-3 px-4">Event</th>
                      <th className="py-3 px-4">Roll Number</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-text-secondary">
                    {filteredCertificates.map((cert) => (
                      <tr key={cert._id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-white text-sm">{cert.participantName}</div>
                          <div className="text-[10px] text-text-muted">{cert.email}</div>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="text-white font-bold truncate max-w-xs">
                            {cert.eventId?.title || 'AWS Session'}
                          </div>
                        </td>

                        <td className="py-3 px-4 font-bold text-white whitespace-nowrap">
                          {cert.rollNumber}
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="text-[10px] text-[#A855F7] px-1.5 py-0.5 border border-[#A855F7]/30 bg-[#A855F7]/10">
                            {cert.certificateType || 'Participation'}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Preview in GridFS */}
                            <a
                              href={buildApiUrl(`/api/certificates/${cert._id}/preview?token=${encodeURIComponent(cert.previewToken || '')}`)}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 bg-[#11151D] border border-white/15 hover:border-[#A855F7] text-[#A855F7]"
                              title="Preview PDF"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </a>

                            {/* Download */}
                            <a
                              href={buildApiUrl(`/api/certificates/${cert._id}/download?token=${encodeURIComponent(cert.previewToken || '')}`)}
                              download
                              className="p-1.5 bg-[#11151D] border border-white/15 hover:border-[#FF9800] text-[#FF9800]"
                              title="Download PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>

                            {/* Replace */}
                            <button
                              onClick={() => setReplaceCert(cert)}
                              className="p-1.5 bg-[#11151D] border border-white/15 hover:border-white text-text-secondary hover:text-white"
                              title="Replace PDF file"
                            >
                              <FileUp className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete */}
                            <button
                              onClick={() => handleDeleteCertificate(cert._id, cert.participantName)}
                              className="p-1.5 bg-[#11151D] border border-white/15 hover:border-red-400 text-red-400"
                              title="Delete Record"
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
        </div>
      )}

      {/* TAB 2: ISSUE SINGLE */}
      {activeTab === 'single' && (
        <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 max-w-2xl space-y-5">
          <div className="pb-3 border-b border-white/10">
            <h2 className="font-bold text-base text-white uppercase">Issue Individual Credential</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Generates or uploads an official certificate document stored directly in MongoDB GridFS.
            </p>
          </div>

          <form onSubmit={handleSingleUpload} className="space-y-4">
            <div>
              <label className="block uppercase text-text-secondary mb-1">Target Event *</label>
              <select
                value={singleEventId}
                onChange={(e) => setSingleEventId(e.target.value)}
                className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
              >
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>{ev.title}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block uppercase text-text-secondary mb-1">Recipient Name *</label>
                <input
                  type="text"
                  required
                  value={singleName}
                  onChange={(e) => setSingleName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div>
                <label className="block uppercase text-text-secondary mb-1">College Roll Number *</label>
                <input
                  type="text"
                  required
                  value={singleRoll}
                  onChange={(e) => setSingleRoll(e.target.value)}
                  placeholder="e.g. 2101650100001"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>
            </div>

            <div>
              <label className="block uppercase text-text-secondary mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={singleEmail}
                onChange={(e) => setSingleEmail(e.target.value)}
                placeholder="priya@aimt.edu.in"
                className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
              />
            </div>

            <div>
              <label className="block uppercase text-text-secondary mb-1">Certificate Type</label>
              <select
                value={singleType}
                onChange={(e) => setSingleType(e.target.value)}
                className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
              >
                <option value="Certificate of Participation">Certificate of Participation</option>
                <option value="Certificate of Excellence">Certificate of Excellence</option>
                <option value="Certificate of Appreciation">Certificate of Appreciation</option>
              </select>
            </div>

            <div>
              <label className="block uppercase text-text-secondary mb-1">
                Custom PDF File (Optional - Will Auto-Generate if Omitted)
              </label>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setSinglePdfFile(e.target.files[0] || null)}
                className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white text-xs file:mr-4 file:py-1 file:px-3 file:border-0 file:text-xs file:bg-[#A855F7] file:text-white"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={singleUploading}
                className="btn-primary py-2.5 px-6 text-xs"
              >
                {singleUploading ? 'Generating Credential...' : 'Publish Credential'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: BULK INGESTION */}
      {activeTab === 'bulk' && (
        <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 max-w-2xl space-y-5">
          <div className="pb-3 border-b border-white/10">
            <h2 className="font-bold text-base text-white uppercase">Batch Certificate Ingestion</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Upload a ZIP archive of pre-generated PDFs matching roll numbers, with an optional metadata CSV.
            </p>
          </div>

          <form onSubmit={handleBulkUpload} className="space-y-4">
            <div>
              <label className="block uppercase text-text-secondary mb-1">Target Event *</label>
              <select
                value={bulkEventId}
                onChange={(e) => setBulkEventId(e.target.value)}
                className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
              >
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>{ev.title}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block uppercase text-text-secondary mb-1">ZIP File Archive *</label>
              <input
                type="file"
                required
                accept=".zip"
                onChange={(e) => setBulkZipFile(e.target.files[0] || null)}
                className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white text-xs file:mr-4 file:py-1 file:px-3 file:border-0 file:text-xs file:bg-[#A855F7] file:text-white"
              />
              <p className="text-[10px] text-text-muted mt-1">Files inside ZIP must be named: ROLLNUMBER.pdf (e.g. 210165010001.pdf)</p>
            </div>

            <div>
              <label className="block uppercase text-text-secondary mb-1">Metadata CSV (Optional)</label>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => setBulkCsvFile(e.target.files[0] || null)}
                className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white text-xs file:mr-4 file:py-1 file:px-3 file:border-0 file:text-xs file:bg-white/10 file:text-white"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={bulkUploading}
                className="btn-primary py-2.5 px-6 text-xs"
              >
                {bulkUploading ? 'Processing Batch Ingestion...' : 'Upload Certificate Archive'}
              </button>
            </div>
          </form>

          {bulkReport && (
            <div className="p-4 bg-[#11151D] border border-white/15 space-y-1 font-mono text-xs">
              <div className="font-bold text-white uppercase">Batch Summary:</div>
              <div className="text-green-400">Successfully Ingested: {bulkReport.successful || 0}</div>
              <div className="text-red-400">Failed Records: {bulkReport.failed || 0}</div>
            </div>
          )}
        </div>
      )}

      {/* REPLACE PDF MODAL */}
      {replaceCert && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 sm:p-8 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-bold text-sm text-white uppercase">Replace PDF Document</h2>
              <button onClick={() => setReplaceCert(null)}><X className="w-4 h-4 text-text-muted" /></button>
            </div>

            <p className="text-xs text-text-secondary">
              Replacing PDF file in MongoDB GridFS for <strong>{replaceCert.participantName}</strong> ({replaceCert.rollNumber}).
            </p>

            <form onSubmit={handleReplacePDF} className="space-y-4">
              <div>
                <label className="block uppercase text-text-secondary mb-1">New PDF File *</label>
                <input
                  type="file"
                  required
                  accept="application/pdf"
                  onChange={(e) => setReplaceFile(e.target.files[0] || null)}
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white text-xs file:mr-4 file:py-1 file:px-3 file:border-0 file:text-xs file:bg-[#A855F7] file:text-white"
                />
              </div>

              <div className="pt-2 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReplaceCert(null)}
                  className="btn-secondary py-2 px-4 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={replacing}
                  className="btn-primary py-2 px-5 text-xs"
                >
                  {replacing ? 'Updating...' : 'Confirm Replacement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminCertifications;

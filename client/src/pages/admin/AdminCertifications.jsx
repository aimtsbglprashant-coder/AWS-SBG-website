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
  Sparkles,
  ExternalLink
} from 'lucide-react';
import api from '../../api/axios';

const AdminCertifications = () => {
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
      setError(err.response?.data?.message || 'Failed to fetch certificates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificatesAndEvents();
  }, []);

  const handleSingleUpload = async (e) => {
    e.preventDefault();
    if (!singlePdfFile) {
      setError('Please select a certificate PDF file.');
      return;
    }
    if (!singleEventId || !singleRoll.trim() || !singleName.trim() || !singleEmail.trim()) {
      setError('Please complete all required certificate fields.');
      return;
    }

    try {
      setSingleUploading(true);
      setError('');
      const formData = new FormData();
      formData.append('eventId', singleEventId);
      formData.append('rollNumber', singleRoll.trim());
      formData.append('participantName', singleName.trim());
      formData.append('email', singleEmail.trim().toLowerCase());
      formData.append('certificateType', singleType);
      formData.append('pdf', singlePdfFile);

      const res = await api.post('/api/certificates/admin/upload-single', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        setSuccess(`Certificate successfully issued for ${singleName} (${singleRoll})`);
        setSingleRoll('');
        setSingleName('');
        setSingleEmail('');
        setSinglePdfFile(null);
        setActiveTab('registry');
        fetchCertificatesAndEvents();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Single certificate upload failed');
    } finally {
      setSingleUploading(false);
    }
  };

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    if (!bulkZipFile || !bulkCsvFile) {
      setError('Both a ZIP archive of PDFs and a CSV metadata file are required.');
      return;
    }
    if (!bulkEventId) {
      setError('Please select an event for the bulk certificate batch.');
      return;
    }

    try {
      setBulkUploading(true);
      setError('');
      setBulkReport(null);

      const formData = new FormData();
      formData.append('eventId', bulkEventId);
      formData.append('zip', bulkZipFile);
      formData.append('csv', bulkCsvFile);

      const res = await api.post('/api/certificates/admin/upload-bulk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        setBulkReport(res.data.summary);
        setSuccess(`Bulk certificate batch processed! Imported: ${res.data.summary?.imported || 0} certificates.`);
        setBulkZipFile(null);
        setBulkCsvFile(null);
        fetchCertificatesAndEvents();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Bulk upload failed');
    } finally {
      setBulkUploading(false);
    }
  };

  const handleDelete = async (id, name, roll) => {
    if (!window.confirm(`Delete certificate for ${name} (${roll})? This will permanently delete the GridFS PDF.`)) return;
    try {
      const res = await api.delete(`/api/certificates/admin/${id}`);
      if (res.data?.success) {
        setSuccess(`Certificate for ${name} deleted.`);
        fetchCertificatesAndEvents();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete certificate');
    }
  };

  const handleReplaceSubmit = async (e) => {
    e.preventDefault();
    if (!replaceFile || !replaceCert) return;

    try {
      setReplacing(true);
      const formData = new FormData();
      formData.append('pdf', replaceFile);

      const res = await api.put(`/api/certificates/admin/${replaceCert._id}/replace`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        setSuccess(`PDF replaced for ${replaceCert.participantName}`);
        setReplaceCert(null);
        setReplaceFile(null);
        fetchCertificatesAndEvents();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to replace certificate PDF');
    } finally {
      setReplacing(false);
    }
  };

  const handleExportCSV = () => {
    const query = selectedEventId !== 'all' ? `?eventId=${selectedEventId}` : '';
    window.open(`/api/certificates/admin/export${query}`, '_blank');
  };

  const filteredCerts = certificates.filter((c) => {
    const matchesEvent = selectedEventId === 'all' || c.event?._id === selectedEventId || c.event === selectedEventId;
    const matchesSearch =
      c.participantName?.toLowerCase().includes(search.toLowerCase()) ||
      c.rollNumber?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase()) ||
      c.certificateNumber?.toLowerCase().includes(search.toLowerCase());
    return matchesEvent && matchesSearch;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-dark/20">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-accent-lime text-dark text-[10px] font-black uppercase px-2.5 py-0.5 rounded border border-dark mb-1">
            <Sparkles className="w-3 h-3" />
            CertifyHub Integrated Engine
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">
            E-Certificate <span className="text-primary">Management</span>
          </h1>
          <p className="text-xs sm:text-sm text-dark/70 font-medium">
            Persistent MongoDB GridFS storage, single issuing, and bulk ZIP+CSV ingestion.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchCertificatesAndEvents}
            className="p-2.5 bg-white border-2 border-dark rounded-xl shadow-neo-sm hover:bg-yellow-50 text-dark"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleExportCSV}
            className="bg-accent-lime hover:bg-lime-400 text-dark font-black text-xs uppercase px-4 py-2.5 rounded-xl border-2 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-dark" />
            Export Certificate Registry
          </button>
        </div>
      </div>

      {success && (
        <div className="bg-accent-lime/20 border-2 border-dark p-3.5 rounded-xl flex items-center justify-between shadow-neo-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-dark">
            <CheckCircle2 className="w-4 h-4 text-green-700" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')} className="text-dark/70 hover:text-dark">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="bg-red-100 border-2 border-dark p-3.5 rounded-xl flex items-center justify-between shadow-neo-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-red-700 hover:text-red-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b-2 border-dark pb-2">
        <button
          onClick={() => setActiveTab('registry')}
          className={`px-4 py-2 font-black text-xs uppercase rounded-xl border-2 transition-all cursor-pointer ${
            activeTab === 'registry'
              ? 'bg-primary text-white border-dark shadow-neo-sm'
              : 'bg-white text-dark/70 border-transparent hover:border-dark/30 hover:text-dark'
          }`}
        >
          Certificate Registry ({certificates.length})
        </button>
        <button
          onClick={() => setActiveTab('single')}
          className={`px-4 py-2 font-black text-xs uppercase rounded-xl border-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'single'
              ? 'bg-primary text-white border-dark shadow-neo-sm'
              : 'bg-white text-dark/70 border-transparent hover:border-dark/30 hover:text-dark'
          }`}
        >
          <Upload className="w-3.5 h-3.5 text-accent-lime" />
          Single PDF Upload
        </button>
        <button
          onClick={() => setActiveTab('bulk')}
          className={`px-4 py-2 font-black text-xs uppercase rounded-xl border-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'bulk'
              ? 'bg-primary text-white border-dark shadow-neo-sm'
              : 'bg-white text-dark/70 border-transparent hover:border-dark/30 hover:text-dark'
          }`}
        >
          <Archive className="w-3.5 h-3.5 text-accent-yellow" />
          Bulk ZIP + CSV Ingestion
        </button>
      </div>

      {/* Tab 1: Certificate Registry */}
      {activeTab === 'registry' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white border-3 border-dark rounded-2xl p-4 shadow-neo flex flex-col sm:flex-row items-center gap-4">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-dark/40" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search participant name, roll number, email, or cert ID..."
                className="w-full pl-10 pr-4 py-2 bg-bg-offwhite border-2 border-dark rounded-xl font-bold text-xs text-dark focus:outline-none focus:border-primary shadow-neo-sm"
              />
            </div>

            <div className="w-full sm:w-64">
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 font-bold text-xs text-dark focus:outline-none focus:border-primary shadow-neo-sm cursor-pointer"
              >
                <option value="all">All Events</option>
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white border-3 border-dark rounded-2xl shadow-neo overflow-hidden">
            {loading ? (
              <div className="p-8 text-center font-bold text-xs uppercase text-dark/70">
                Loading Certificate Registry...
              </div>
            ) : filteredCerts.length === 0 ? (
              <div className="p-8 text-center text-dark/60 font-medium text-xs">
                No certificates match the selected query.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-bg-offwhite border-b-2 border-dark text-[11px] font-black uppercase text-dark tracking-wider">
                      <th className="py-3 px-4">Participant & Roll</th>
                      <th className="py-3 px-4">Event & Type</th>
                      <th className="py-3 px-4">Cert Number</th>
                      <th className="py-3 px-4">Downloads</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-dark/10 text-xs">
                    {filteredCerts.map((c) => (
                      <tr key={c._id} className="hover:bg-yellow-50/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-black text-dark text-sm">{c.participantName}</div>
                          <div className="font-mono text-dark/70 font-bold text-[11px]">{c.rollNumber}</div>
                          <div className="text-[10px] text-dark/50">{c.email}</div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-bold text-dark">{c.event?.title || 'AWS Event'}</div>
                          <span className="inline-block bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold px-2 py-0.5 rounded mt-0.5">
                            {c.certificateType}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-mono text-[11px] font-bold text-dark">{c.certificateNumber}</div>
                          <div className="text-[10px] text-dark/50">
                            Issued: {new Date(c.issueDate || c.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </div>
                        </td>

                        <td className="py-3 px-4 font-bold text-dark">
                          {c.downloadCount || 0} times
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={`/api/certificates/${c._id}/preview?token=${c.signedAccessToken}`}
                              target="_blank"
                              rel="noreferrer"
                              title="Preview PDF"
                              className="p-1.5 rounded-lg border border-dark bg-accent-yellow hover:bg-yellow-400 text-dark transition-all shadow-neo-sm"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </a>
                            <a
                              href={`/api/certificates/${c._id}/download?token=${c.signedAccessToken}`}
                              download
                              title="Download PDF"
                              className="p-1.5 rounded-lg border border-dark bg-accent-lime hover:bg-lime-400 text-dark transition-all shadow-neo-sm"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                            <button
                              onClick={() => {
                                setReplaceCert(c);
                                setReplaceFile(null);
                              }}
                              title="Replace PDF File"
                              className="p-1.5 rounded-lg border border-dark bg-white hover:bg-gray-100 text-dark transition-all shadow-neo-sm cursor-pointer"
                            >
                              <FileUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(c._id, c.participantName, c.rollNumber)}
                              title="Delete Certificate"
                              className="p-1.5 rounded-lg border border-dark bg-red-100 hover:bg-red-200 text-red-700 transition-all shadow-neo-sm cursor-pointer"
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

      {/* Tab 2: Single PDF Upload */}
      {activeTab === 'single' && (
        <div className="bg-white border-4 border-dark rounded-3xl p-6 sm:p-8 shadow-neo-lg max-w-2xl">
          <h2 className="text-xl font-black text-dark uppercase mb-1">
            Issue Single E-Certificate
          </h2>
          <p className="text-xs text-dark/70 font-semibold mb-6">
            Upload an authentic PDF certificate directly to GridFS with participant verification attributes.
          </p>

          <form onSubmit={handleSingleUpload} className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase text-dark mb-1">
                Associated Event *
              </label>
              <select
                value={singleEventId}
                onChange={(e) => setSingleEventId(e.target.value)}
                required
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2.5 font-bold text-xs text-dark focus:outline-none focus:border-primary shadow-neo-sm cursor-pointer"
              >
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-black uppercase text-dark mb-1">
                  Participant Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Abhishek Singh"
                  value={singleName}
                  onChange={(e) => setSingleName(e.target.value)}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-dark mb-1">
                  College Roll Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2101650100045"
                  value={singleRoll}
                  onChange={(e) => setSingleRoll(e.target.value)}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-black uppercase text-dark mb-1">
                  Registered Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="abhishek@example.com"
                  value={singleEmail}
                  onChange={(e) => setSingleEmail(e.target.value)}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-dark mb-1">
                  Certificate Type
                </label>
                <select
                  value={singleType}
                  onChange={(e) => setSingleType(e.target.value)}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm cursor-pointer"
                >
                  <option value="Certificate of Participation">Certificate of Participation</option>
                  <option value="Certificate of Appreciation">Certificate of Appreciation</option>
                  <option value="Certificate of Excellence">Certificate of Excellence</option>
                  <option value="Speaker Certificate">Speaker Certificate</option>
                  <option value="Organizer Certificate">Organizer Certificate</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-black uppercase text-dark mb-1">
                Certificate PDF File * (Magic-Byte Checked)
              </label>
              <input
                type="file"
                accept=".pdf,application/pdf"
                required
                onChange={(e) => setSinglePdfFile(e.target.files[0] || null)}
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl p-2.5 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-2 file:border-dark file:bg-accent-yellow file:text-xs file:font-black file:uppercase cursor-pointer"
              />
            </div>

            <button
              type="submit"
              disabled={singleUploading}
              className="w-full bg-primary hover:bg-primary-dark text-white font-black uppercase text-xs tracking-wider py-3.5 rounded-xl border-3 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-4"
            >
              {singleUploading ? 'Storing PDF into MongoDB GridFS...' : 'Issue & Persist Certificate'}
            </button>
          </form>
        </div>
      )}

      {/* Tab 3: Bulk ZIP + CSV Ingestion */}
      {activeTab === 'bulk' && (
        <div className="bg-white border-4 border-dark rounded-3xl p-6 sm:p-8 shadow-neo-lg max-w-2xl">
          <h2 className="text-xl font-black text-dark uppercase mb-1">
            Bulk Certificate Ingestion
          </h2>
          <p className="text-xs text-dark/70 font-semibold mb-6">
            Upload hundreds of event certificates in seconds using an archive ZIP and CSV mapping roster.
          </p>

          <form onSubmit={handleBulkUpload} className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase text-dark mb-1">
                Target Event *
              </label>
              <select
                value={bulkEventId}
                onChange={(e) => setBulkEventId(e.target.value)}
                required
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2.5 font-bold text-xs text-dark focus:outline-none focus:border-primary shadow-neo-sm cursor-pointer"
              >
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-4 bg-bg-offwhite border-2 border-dark rounded-xl space-y-3">
              <div className="text-xs font-black uppercase text-dark">
                CSV Roster Format Requirement
              </div>
              <p className="text-[11px] text-dark/70 font-medium">
                Your CSV file must include headers: <br />
                <code className="bg-white px-1.5 py-0.5 rounded border border-dark/20 text-dark font-mono text-[10px]">
                  Roll Number, Participant Name, Email, Certificate Type, Filename
                </code>
              </p>
            </div>

            <div>
              <label className="block text-xs font-black uppercase text-dark mb-1">
                ZIP Archive of PDFs * (.zip)
              </label>
              <input
                type="file"
                accept=".zip,application/zip"
                required
                onChange={(e) => setBulkZipFile(e.target.files[0] || null)}
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl p-2.5 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-2 file:border-dark file:bg-accent-yellow file:text-xs file:font-black file:uppercase cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase text-dark mb-1">
                Metadata CSV Mapping File * (.csv)
              </label>
              <input
                type="file"
                accept=".csv,text/csv"
                required
                onChange={(e) => setBulkCsvFile(e.target.files[0] || null)}
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl p-2.5 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-2 file:border-dark file:bg-accent-lime file:text-xs file:font-black file:uppercase cursor-pointer"
              />
            </div>

            <button
              type="submit"
              disabled={bulkUploading}
              className="w-full bg-primary hover:bg-primary-dark text-white font-black uppercase text-xs tracking-wider py-3.5 rounded-xl border-3 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-4"
            >
              {bulkUploading ? 'Decompressing & Streaming to GridFS...' : 'Ingest Bulk Certificate Archive'}
            </button>
          </form>

          {/* Bulk Report Summary */}
          {bulkReport && (
            <div className="mt-6 p-4 bg-yellow-50 border-2 border-dark rounded-2xl shadow-neo-sm">
              <h4 className="font-black text-xs uppercase text-dark mb-2">Ingestion Execution Report</h4>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 bg-white rounded-lg border border-dark">
                  <div className="font-black text-dark">{bulkReport.totalRows}</div>
                  <div className="text-[10px] text-dark/60 uppercase">Total Rows</div>
                </div>
                <div className="p-2 bg-white rounded-lg border border-dark">
                  <div className="font-black text-green-700">{bulkReport.imported}</div>
                  <div className="text-[10px] text-dark/60 uppercase">Imported</div>
                </div>
                <div className="p-2 bg-white rounded-lg border border-dark">
                  <div className="font-black text-red-600">{bulkReport.failed || bulkReport.errors?.length || 0}</div>
                  <div className="text-[10px] text-dark/60 uppercase">Failed</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Replace PDF Modal */}
      {replaceCert && (
        <div className="fixed inset-0 z-50 bg-dark/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border-4 border-dark rounded-3xl max-w-md w-full p-6 shadow-neo-lg animate-fade-in">
            <div className="flex justify-between items-center mb-4 pb-2 border-b-2 border-dark">
              <span className="text-xs font-black uppercase tracking-wider text-primary">Replace Certificate PDF</span>
              <button
                onClick={() => setReplaceCert(null)}
                className="p-1 rounded-lg border border-dark hover:bg-bg-offwhite"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mb-4 text-xs font-semibold text-dark/80">
              Replacing PDF document for: <br />
              <strong className="text-dark font-black text-sm">{replaceCert.participantName}</strong> ({replaceCert.rollNumber})
            </div>

            <form onSubmit={handleReplaceSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-black uppercase text-dark mb-1">
                  New PDF File *
                </label>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  required
                  onChange={(e) => setReplaceFile(e.target.files[0] || null)}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl p-2 text-xs font-bold text-dark"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReplaceCert(null)}
                  className="px-3 py-1.5 bg-bg-offwhite border border-dark rounded-lg text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={replacing}
                  className="px-4 py-1.5 bg-primary text-white border-2 border-dark rounded-lg text-xs font-black uppercase shadow-neo-sm cursor-pointer disabled:opacity-50"
                >
                  {replacing ? 'Updating GridFS...' : 'Update PDF'}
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

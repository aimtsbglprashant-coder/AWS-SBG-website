import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  QrCode,
  Search,
  Filter,
  Download,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import api from '../../api/axios';

const AdminAttendance = () => {
  const [attendanceList, setAttendanceList] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');

  // Manual mark form state
  const [manualForm, setManualForm] = useState({
    rollNumber: '',
    fullName: '',
    email: '',
    branch: 'CSE',
    yearOfStudy: '3rd'
  });
  const [marking, setMarking] = useState(false);

  const fetchEventsAndAttendance = async () => {
    try {
      setLoading(true);
      setError('');
      const eventsRes = await api.get('/api/events/admin/all');
      if (eventsRes.data?.success) {
        const evs = eventsRes.data.events || [];
        setEvents(evs);
        if (evs.length > 0 && !selectedEventId) {
          setSelectedEventId(evs[0]._id);
          setSelectedEvent(evs[0]);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch events');
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendanceForEvent = async (eventId) => {
    if (!eventId) return;
    try {
      setLoading(true);
      const res = await api.get(`/api/attendance/admin/list?eventId=${eventId}`);
      if (res.data?.success) {
        setAttendanceList(res.data.attendance || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEventsAndAttendance();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      const ev = events.find((e) => e._id === selectedEventId);
      setSelectedEvent(ev || null);
      fetchAttendanceForEvent(selectedEventId);
    }
  }, [selectedEventId, events]);

  const handleManualMark = async (e) => {
    e.preventDefault();
    if (!selectedEventId) {
      setError('Please select an event first');
      return;
    }
    if (!manualForm.rollNumber.trim() || !manualForm.fullName.trim() || !manualForm.email.trim()) {
      setError('Please provide roll number, name, and email');
      return;
    }

    try {
      setMarking(true);
      setError('');
      const res = await api.post('/api/attendance/admin/manual', {
        eventId: selectedEventId,
        ...manualForm
      });
      if (res.data?.success) {
        setSuccess(`Attendance marked for ${manualForm.fullName} (${manualForm.rollNumber})`);
        setManualForm({
          rollNumber: '',
          fullName: '',
          email: '',
          branch: 'CSE',
          yearOfStudy: '3rd'
        });
        fetchAttendanceForEvent(selectedEventId);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to manually mark attendance');
    } finally {
      setMarking(false);
    }
  };

  const handleExportCSV = () => {
    if (!selectedEventId) return;
    window.open(`/api/attendance/admin/export?eventId=${selectedEventId}`, '_blank');
  };

  const filteredAttendance = attendanceList.filter((a) => {
    const matchesSearch =
      a.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      a.rollNumber?.toLowerCase().includes(search.toLowerCase()) ||
      a.email?.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  const qrScanUrl = selectedEvent
    ? `${window.location.origin}/attendance/verify?eventId=${selectedEvent._id}&token=${selectedEvent.attendanceSecretToken || ''}`
    : '';

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-dark/20">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">
            Event <span className="text-primary">Attendance & QR</span>
          </h1>
          <p className="text-xs sm:text-sm text-dark/70 font-medium">
            Generate on-screen verification QR codes, track verified student check-ins, or manually mark attendance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchAttendanceForEvent(selectedEventId)}
            className="p-2.5 bg-white border-2 border-dark rounded-xl shadow-neo-sm hover:bg-yellow-50 text-dark"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleExportCSV}
            disabled={!selectedEventId}
            className="bg-accent-lime hover:bg-lime-400 text-dark font-black text-xs uppercase px-4 py-2.5 rounded-xl border-2 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-dark" />
            Export Attendance CSV
          </button>
        </div>
      </div>

      {success && (
        <div className="bg-accent-lime/20 border-2 border-dark p-3 rounded-xl flex items-center gap-2 text-xs font-bold text-dark shadow-neo-sm">
          <CheckCircle2 className="w-4 h-4 text-green-700" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="bg-red-100 border-2 border-dark p-3 rounded-xl flex items-center gap-2 text-xs font-bold text-red-800 shadow-neo-sm">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Select Event */}
      <div className="bg-white border-3 border-dark rounded-2xl p-4 shadow-neo flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="w-full sm:w-80">
          <label className="block text-[11px] font-black uppercase text-dark mb-1">
            Active Event
          </label>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 font-bold text-xs text-dark focus:outline-none focus:border-primary shadow-neo-sm cursor-pointer"
          >
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.title} ({new Date(ev.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})
              </option>
            ))}
          </select>
        </div>

        {selectedEvent && (
          <div className="text-right text-xs font-bold text-dark">
            <span className="text-primary font-black">{attendanceList.length}</span> Verified Attendees / {selectedEvent.capacity} Capacity
          </div>
        )}
      </div>

      {/* Grid: QR Projection Screen + Manual Mark Entry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* QR Display Card (5 Cols) */}
        <div className="lg:col-span-5 bg-white border-3 border-dark rounded-2xl p-6 shadow-neo text-center">
          <div className="inline-flex items-center gap-2 bg-accent-yellow border-2 border-dark px-3 py-1 rounded-full font-black text-xs uppercase mb-3">
            <QrCode className="w-4 h-4" />
            Live Session Attendance QR
          </div>
          <h3 className="text-lg font-black text-dark uppercase mb-1">
            {selectedEvent?.title || 'Select Event'}
          </h3>
          <p className="text-xs text-dark/70 font-semibold mb-4">
            Display this QR on projector screen at AIMT Lucknow during event.
          </p>

          <div className="p-4 bg-bg-offwhite border-3 border-dark rounded-2xl inline-block shadow-neo-sm mb-4">
            {selectedEvent?.qrCodeDataUrl ? (
              <img
                src={selectedEvent.qrCodeDataUrl}
                alt="Attendance QR"
                className="w-52 h-52 mx-auto"
              />
            ) : (
              <div className="w-52 h-52 flex items-center justify-center text-xs font-bold text-dark/50">
                QR Not Available
              </div>
            )}
          </div>

          <div className="text-left bg-dark text-white p-3 rounded-xl border-2 border-dark mb-4">
            <div className="text-[10px] font-bold text-accent-lime uppercase mb-1">Verification Link:</div>
            <a
              href={qrScanUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] text-white/90 underline break-all flex items-center gap-1 font-mono"
            >
              <span>{qrScanUrl}</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>

          {selectedEvent?.qrCodeDataUrl && (
            <a
              href={selectedEvent.qrCodeDataUrl}
              download={`${selectedEvent.slug}-qr.png`}
              className="w-full bg-accent-lime hover:bg-lime-400 text-dark font-black text-xs uppercase py-2.5 rounded-xl border-2 border-dark shadow-neo-sm flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download High-Res QR Image
            </a>
          )}
        </div>

        {/* Manual Mark Attendance Form (7 Cols) */}
        <div className="lg:col-span-7 bg-white border-3 border-dark rounded-2xl p-6 shadow-neo">
          <h3 className="text-base font-black text-dark uppercase tracking-tight mb-2">
            Manual Check-In Entry
          </h3>
          <p className="text-xs text-dark/60 font-medium mb-4">
            Backup attendance marking for students without smartphones or network issues.
          </p>

          <form onSubmit={handleManualMark} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-black uppercase text-dark mb-1">
                  Roll Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2101650100012"
                  value={manualForm.rollNumber}
                  onChange={(e) => setManualForm({ ...manualForm, rollNumber: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-dark mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Student Full Name"
                  value={manualForm.fullName}
                  onChange={(e) => setManualForm({ ...manualForm, fullName: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-black uppercase text-dark mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="student@example.com"
                  value={manualForm.email}
                  onChange={(e) => setManualForm({ ...manualForm, email: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-dark mb-1">
                  Branch
                </label>
                <input
                  type="text"
                  value={manualForm.branch}
                  onChange={(e) => setManualForm({ ...manualForm, branch: e.target.value })}
                  placeholder="CSE / IT / AI-ML"
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-dark mb-1">
                  Year
                </label>
                <input
                  type="text"
                  value={manualForm.yearOfStudy}
                  onChange={(e) => setManualForm({ ...manualForm, yearOfStudy: e.target.value })}
                  placeholder="1st / 2nd / 3rd / 4th"
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={marking}
              className="w-full bg-primary hover:bg-primary-dark text-white font-black uppercase text-xs tracking-wider py-3 rounded-xl border-2 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              {marking ? 'Recording Attendance...' : 'Mark Present (Verified Check-In)'}
            </button>
          </form>
        </div>

      </div>

      {/* Attendance Log Table */}
      <div className="bg-white border-3 border-dark rounded-2xl shadow-neo overflow-hidden">
        <div className="p-4 border-b-2 border-dark flex flex-col sm:flex-row items-center justify-between gap-4">
          <h3 className="font-black text-sm uppercase text-dark">
            Verified Check-In List ({filteredAttendance.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-dark/40" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name / roll..."
              className="w-full pl-9 pr-3 py-1.5 bg-bg-offwhite border border-dark rounded-lg text-xs font-bold text-dark"
            />
          </div>
        </div>

        {filteredAttendance.length === 0 ? (
          <div className="p-8 text-center text-dark/60 text-xs font-bold">
            No attendees recorded for this event yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-bg-offwhite border-b-2 border-dark text-[11px] font-black uppercase text-dark tracking-wider">
                  <th className="py-2.5 px-4">Attendee</th>
                  <th className="py-2.5 px-4">Roll Number</th>
                  <th className="py-2.5 px-4">Academic Branch</th>
                  <th className="py-2.5 px-4">Verified At</th>
                  <th className="py-2.5 px-4">Method</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-dark/10 text-xs">
                {filteredAttendance.map((a) => (
                  <tr key={a._id} className="hover:bg-yellow-50/50">
                    <td className="py-2.5 px-4">
                      <div className="font-bold text-dark">{a.fullName}</div>
                      <div className="text-[10px] text-dark/60">{a.email}</div>
                    </td>
                    <td className="py-2.5 px-4 font-mono font-bold text-dark">{a.rollNumber}</td>
                    <td className="py-2.5 px-4 font-semibold text-dark/70">
                      {a.branch || 'CSE'} ({a.yearOfStudy || '3rd'})
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-dark/70">
                      {new Date(a.verifiedAt || a.createdAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-accent-lime text-dark border border-dark">
                        {a.verificationMethod || 'QR_SCAN'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default AdminAttendance;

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
  X
} from 'lucide-react';
import api, { downloadAuthenticatedCsv } from '../../api/axios';

export const AdminAttendance = () => {
  const [attendanceList, setAttendanceList] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');

  // Manual mark form state
  const [showManualModal, setShowManualModal] = useState(false);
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
      setError('');
      const res = await api.get(`/api/attendance/admin/${eventId}`);
      if (res.data?.success) {
        setAttendanceList(res.data.attendance || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch attendance records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEventsAndAttendance();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      const found = events.find((e) => e._id === selectedEventId);
      setSelectedEvent(found || null);
      fetchAttendanceForEvent(selectedEventId);
    }
  }, [selectedEventId, events]);

  const handleManualMark = async (e) => {
    e.preventDefault();
    if (!manualForm.rollNumber.trim() || !manualForm.fullName.trim()) {
      setError('Roll number and candidate name are required');
      return;
    }

    setMarking(true);
    setError('');
    try {
      const res = await api.post(`/api/attendance/admin/${selectedEventId}/manual-mark`, {
        ...manualForm,
        participantName: manualForm.fullName
      });

      if (res.data?.success) {
        setSuccess(`Attendance marked for ${manualForm.fullName}`);
        setManualForm({
          rollNumber: '',
          fullName: '',
          email: '',
          branch: 'CSE',
          yearOfStudy: '3rd'
        });
        setShowManualModal(false);
        fetchAttendanceForEvent(selectedEventId);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark manual attendance');
    } finally {
      setMarking(false);
    }
  };

  const filteredAttendance = attendanceList.filter((att) => {
    return (
      (att.participantName && att.participantName.toLowerCase().includes(search.toLowerCase())) ||
      (att.rollNumber && att.rollNumber.toLowerCase().includes(search.toLowerCase())) ||
      (att.email && att.email.toLowerCase().includes(search.toLowerCase()))
    );
  });

  return (
    <div className="space-y-6 font-mono text-xs">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
            Attendance Protocol
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight mt-1">
            QR Attendance Validations
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Monitor real-time attendee scans and override manual attendance records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowManualModal(true)}
            disabled={!selectedEventId}
            className="btn-primary py-2 px-3 text-xs disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Manual Check-In</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadAuthenticatedCsv('/api/attendance/admin/export', 'attendance-records.csv').catch(() =>
                setError('Failed to export attendance CSV.')
              )
            }
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#FF9800]" />
            <span>Export CSV</span>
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

      {/* Select Event & Search */}
      <div className="bg-[#1B2230] border border-white/15 p-4 flex flex-col md:flex-row items-center gap-4">
        <div className="w-full md:w-80">
          <label className="block text-[10px] uppercase text-text-muted mb-1 font-bold">Target Session</label>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-white text-xs focus:outline-none focus:border-[#A855F7]"
          >
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div className="relative flex-1 w-full self-end">
          <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search attendee by name, roll number, or email..."
            className="w-full pl-9 pr-4 py-2 bg-[#11151D] border border-white/15 text-white placeholder-text-muted focus:outline-none focus:border-[#A855F7]"
          />
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-[#1B2230] border border-white/15 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-text-secondary">
            Syncing Attendance Ledger...
          </div>
        ) : filteredAttendance.length === 0 ? (
          <div className="p-8 text-center text-text-muted">
            No attendance records logged for this session yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#11151D] border-b border-white/10 text-[10px] uppercase text-text-muted tracking-wider">
                  <th className="py-3 px-4">Attendee Name</th>
                  <th className="py-3 px-4">Roll Number</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Check-In Time</th>
                  <th className="py-3 px-4">Verification Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-text-secondary">
                {filteredAttendance.map((att) => (
                  <tr key={att._id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 px-4 font-bold text-white text-sm">
                      {att.participantName || att.fullName}
                    </td>
                    <td className="py-3 px-4 text-white font-bold whitespace-nowrap">
                      {att.rollNumber}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-text-muted">
                      {att.email}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-text-muted">
                      {att.verifiedAt ? new Date(att.verifiedAt).toLocaleTimeString() : 'N/A'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 text-[9px] uppercase font-bold border border-green-500/40 text-green-400 bg-green-950/20">
                        {att.verificationMethod || 'QR Scanned'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MANUAL CHECK-IN MODAL */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 sm:p-8 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-bold text-sm text-white uppercase">Manual Attendee Check-In</h2>
              <button onClick={() => setShowManualModal(false)}><X className="w-4 h-4 text-text-muted" /></button>
            </div>

            <form onSubmit={handleManualMark} className="space-y-4">
              <div>
                <label className="block uppercase text-text-secondary mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={manualForm.fullName}
                  onChange={(e) => setManualForm({ ...manualForm, fullName: e.target.value })}
                  placeholder="e.g. Alok Verma"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div>
                <label className="block uppercase text-text-secondary mb-1">College Roll Number *</label>
                <input
                  type="text"
                  required
                  value={manualForm.rollNumber}
                  onChange={(e) => setManualForm({ ...manualForm, rollNumber: e.target.value })}
                  placeholder="e.g. 2101650100001"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div>
                <label className="block uppercase text-text-secondary mb-1">Email Address</label>
                <input
                  type="email"
                  value={manualForm.email}
                  onChange={(e) => setManualForm({ ...manualForm, email: e.target.value })}
                  placeholder="alok@aimt.edu.in"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div className="pt-2 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="btn-secondary py-2 px-4 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={marking}
                  className="btn-primary py-2 px-5 text-xs"
                >
                  {marking ? 'Marking...' : 'Record Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminAttendance;

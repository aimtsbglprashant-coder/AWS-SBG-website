import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Download,
  CheckCircle2,
  Clock,
  XCircle,
  FileSpreadsheet,
  AlertCircle,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import api from '../../api/axios';

const AdminRegistrations = () => {
  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      const [regRes, eventsRes] = await Promise.all([
        api.get('/api/events/admin/registrations'),
        api.get('/api/events/admin/all')
      ]);

      if (regRes.data?.success) {
        setRegistrations(regRes.data.registrations || []);
      }
      if (eventsRes.data?.success) {
        setEvents(eventsRes.data.events || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch registrations data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleStatusChange = async (id, newStatus) => {
    try {
      const res = await api.patch(`/api/events/admin/registrations/${id}/status`, {
        status: newStatus
      });
      if (res.data?.success) {
        setActionSuccess(`Registration updated to ${newStatus}`);
        setRegistrations((prev) =>
          prev.map((r) => (r._id === id ? { ...r, registrationStatus: newStatus } : r))
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleExportCSV = () => {
    const query = selectedEventId !== 'all' ? `?eventId=${selectedEventId}` : '';
    window.open(`/api/events/admin/registrations/export${query}`, '_blank');
  };

  const filteredRegistrations = registrations.filter((r) => {
    const matchesEvent = selectedEventId === 'all' || r.event?._id === selectedEventId || r.event === selectedEventId;
    const matchesStatus = statusFilter === 'all' || r.registrationStatus === statusFilter;
    const matchesSearch =
      r.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      r.email?.toLowerCase().includes(search.toLowerCase()) ||
      r.rollNumber?.toLowerCase().includes(search.toLowerCase());
    return matchesEvent && matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-dark/20">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">
            Event <span className="text-primary">Registrations</span>
          </h1>
          <p className="text-xs sm:text-sm text-dark/70 font-medium">
            Monitor the Two-Step External Meetup registration pipeline and confirmed attendees.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            title="Refresh list"
            className="p-2.5 bg-white border-2 border-dark rounded-xl shadow-neo-sm hover:bg-yellow-50 text-dark"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleExportCSV}
            className="bg-accent-lime hover:bg-lime-400 text-dark font-black text-xs uppercase px-4 py-2.5 rounded-xl border-2 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-dark" />
            Export CSV
          </button>
        </div>
      </div>

      {actionSuccess && (
        <div className="bg-accent-lime/20 border-2 border-dark p-3 rounded-xl flex items-center gap-2 text-xs font-bold text-dark shadow-neo-sm">
          <CheckCircle2 className="w-4 h-4 text-green-700" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {error && (
        <div className="bg-red-100 border-2 border-dark p-3 rounded-xl flex items-center gap-2 text-xs font-bold text-red-800 shadow-neo-sm">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white border-3 border-dark rounded-2xl p-4 shadow-neo grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-dark/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, roll no, email..."
            className="w-full pl-10 pr-4 py-2 bg-bg-offwhite border-2 border-dark rounded-xl font-bold text-xs text-dark focus:outline-none focus:border-primary shadow-neo-sm"
          />
        </div>

        {/* Event Select */}
        <div>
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

        {/* Status Select */}
        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 font-bold text-xs text-dark focus:outline-none focus:border-primary shadow-neo-sm cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="PARTICIPANT_CONFIRMED">Participant Confirmed</option>
            <option value="PENDING_MEETUP_CONFIRMATION">Pending Meetup Confirmation</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Registrations Table */}
      <div className="bg-white border-3 border-dark rounded-2xl shadow-neo overflow-hidden">
        {loading ? (
          <div className="p-8 text-center font-bold text-xs uppercase text-dark/70">
            Loading Registrations...
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="p-8 text-center text-dark/60 font-medium text-xs">
            No registrations match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-bg-offwhite border-b-2 border-dark text-[11px] font-black uppercase text-dark tracking-wider">
                  <th className="py-3 px-4">Participant</th>
                  <th className="py-3 px-4">Academic Details</th>
                  <th className="py-3 px-4">Event</th>
                  <th className="py-3 px-4">Meetup Pipeline Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-dark/10 text-xs">
                {filteredRegistrations.map((r) => (
                  <tr key={r._id} className="hover:bg-yellow-50/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-black text-dark text-sm">{r.fullName}</div>
                      <div className="text-[11px] font-semibold text-dark/70">{r.email}</div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-dark">{r.rollNumber}</div>
                      <div className="text-[10px] text-dark/60 font-semibold">
                        {r.branch || 'CSE'} • {r.yearOfStudy ? `Year ${r.yearOfStudy}` : 'AIMT'}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-dark truncate max-w-xs">
                        {r.event?.title || 'AWS Session'}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-1 items-start">
                        {r.registrationStatus === 'PARTICIPANT_CONFIRMED' ? (
                          <span className="inline-flex items-center gap-1 bg-accent-lime text-dark text-[10px] font-black uppercase px-2.5 py-1 rounded-md border border-dark">
                            <CheckCircle2 className="w-3 h-3 text-green-800" />
                            Confirmed (Meetup Verified)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-accent-yellow text-dark text-[10px] font-black uppercase px-2.5 py-1 rounded-md border border-dark">
                            <Clock className="w-3 h-3 text-amber-800" />
                            Pending Meetup Confirmation
                          </span>
                        )}
                        <span className="text-[10px] text-dark/50">
                          {new Date(r.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right">
                      {r.registrationStatus === 'PENDING_MEETUP_CONFIRMATION' ? (
                        <button
                          onClick={() => handleStatusChange(r._id, 'PARTICIPANT_CONFIRMED')}
                          className="bg-accent-lime hover:bg-lime-400 text-dark font-black text-[10px] uppercase px-2.5 py-1 rounded border border-dark shadow-neo-sm cursor-pointer"
                        >
                          Confirm Seat
                        </button>
                      ) : (
                        <span className="text-green-700 font-bold text-[11px]">Seat Locked</span>
                      )}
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

export default AdminRegistrations;

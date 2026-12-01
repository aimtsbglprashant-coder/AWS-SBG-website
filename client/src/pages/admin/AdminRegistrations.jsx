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
  RefreshCw,
  X
} from 'lucide-react';
import api, { downloadAuthenticatedCsv } from '../../api/axios';

export const AdminRegistrations = () => {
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
          prev.map((r) => (r._id === id ? { ...r, status: newStatus } : r))
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update registration status');
    }
  };

  const filteredRegistrations = registrations.filter((reg) => {
    const matchesEvent =
      selectedEventId === 'all' ||
      (reg.eventId && (reg.eventId._id === selectedEventId || reg.eventId === selectedEventId));
    const matchesStatus =
      statusFilter === 'all' || reg.status === statusFilter;
    const matchesSearch =
      (reg.participantName && reg.participantName.toLowerCase().includes(search.toLowerCase())) ||
      (reg.email && reg.email.toLowerCase().includes(search.toLowerCase())) ||
      (reg.rollNumber && reg.rollNumber.toLowerCase().includes(search.toLowerCase()));
    return matchesEvent && matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6 font-mono text-xs">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
            RSVP Operations
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight mt-1">
            Attendee Registrations
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Manage two-step verified student registrations and Meetup confirmations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadAuthenticatedCsv('/api/events/admin/registrations/export', 'registrations.csv').catch(() =>
                setError('Failed to export registrations CSV.')
              )
            }
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#FF9800]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={fetchData}
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#A855F7]" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-4 bg-[#A855F7]/10 border border-[#A855F7]/30 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#A855F7]" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess('')}><X className="w-4 h-4" /></button>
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

      {/* Filter / Search Bar */}
      <div className="bg-[#1B2230] border border-white/15 p-4 flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by candidate name, roll number, or email..."
            className="w-full pl-9 pr-4 py-2 bg-[#11151D] border border-white/15 text-white placeholder-text-muted focus:outline-none focus:border-[#A855F7]"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="bg-[#11151D] border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-[#A855F7] w-full md:w-auto"
          >
            <option value="all">All Events ({registrations.length})</option>
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.title}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#11151D] border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-[#A855F7] w-full md:w-auto"
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending Meetup</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Registrations Table */}
      <div className="bg-[#1B2230] border border-white/15 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-text-secondary">
            Querying Registrations Database...
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="p-8 text-center text-text-muted">
            No registrations found matching the filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#11151D] border-b border-white/10 text-[10px] uppercase text-text-muted tracking-wider">
                  <th className="py-3 px-4">Participant Details</th>
                  <th className="py-3 px-4">Event</th>
                  <th className="py-3 px-4">Roll Number</th>
                  <th className="py-3 px-4">Meetup Confirmed</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-text-secondary">
                {filteredRegistrations.map((reg) => (
                  <tr key={reg._id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-white text-sm">{reg.participantName}</div>
                      <div className="text-[11px] text-text-muted">{reg.email}</div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-white font-bold truncate max-w-xs">
                        {reg.eventId?.title || 'Unknown Event'}
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap font-bold text-white">
                      {reg.rollNumber}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`px-2 py-0.5 text-[9px] uppercase font-bold border ${
                        reg.meetupConfirmed
                          ? 'border-green-500/40 text-green-400 bg-green-950/20'
                          : 'border-yellow-500/40 text-yellow-400 bg-yellow-950/20'
                      }`}>
                        {reg.meetupConfirmed ? 'Confirmed' : 'Pending'}
                      </span>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="uppercase text-[10px] text-[#A855F7] font-bold">
                        {reg.status || 'Active'}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <select
                        value={reg.status || 'confirmed'}
                        onChange={(e) => handleStatusChange(reg._id, e.target.value)}
                        className="bg-[#11151D] border border-white/15 px-2 py-1 text-white text-[11px] focus:outline-none focus:border-[#A855F7]"
                      >
                        <option value="confirmed">Confirmed</option>
                        <option value="pending">Pending</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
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

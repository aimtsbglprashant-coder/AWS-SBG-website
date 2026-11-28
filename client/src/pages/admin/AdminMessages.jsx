import React, { useState, useEffect } from 'react';
import {
  Mail,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Archive,
  Eye,
  FileSpreadsheet,
  X,
  MessageSquare,
  Clock
} from 'lucide-react';
import api from '../../api/axios';

const AdminMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedMessage, setSelectedMessage] = useState(null);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/contact/admin/list');
      if (res.data?.success) {
        setMessages(res.data.messages || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch contact messages');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  const handleToggleRead = async (id, currentStatus) => {
    try {
      const res = await api.patch(`/api/contact/admin/${id}/read`, { isRead: !currentStatus });
      if (res.data?.success) {
        setMessages((prev) =>
          prev.map((m) => (m._id === id ? { ...m, isRead: !currentStatus } : m))
        );
        if (selectedMessage && selectedMessage._id === id) {
          setSelectedMessage((prev) => ({ ...prev, isRead: !currentStatus }));
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update message status');
    }
  };

  const handleArchive = async (id) => {
    try {
      const res = await api.patch(`/api/contact/admin/${id}/archive`);
      if (res.data?.success) {
        setSuccess('Message archived');
        fetchMessages();
        if (selectedMessage?._id === id) setSelectedMessage(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to archive message');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this message permanently?')) return;
    try {
      const res = await api.delete(`/api/contact/admin/${id}`);
      if (res.data?.success) {
        setSuccess('Message deleted');
        fetchMessages();
        if (selectedMessage?._id === id) setSelectedMessage(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete message');
    }
  };

  const handleExportCSV = () => {
    window.open('/api/contact/admin/export', '_blank');
  };

  const filteredMessages = messages.filter((m) => {
    const matchesCategory = filterCategory === 'all' || m.category === filterCategory;
    const matchesStatus =
      filterStatus === 'all'
        ? true
        : filterStatus === 'unread'
        ? !m.isRead
        : filterStatus === 'read'
        ? m.isRead
        : m.isArchived;
    const matchesSearch =
      m.name?.toLowerCase().includes(search.toLowerCase()) ||
      m.email?.toLowerCase().includes(search.toLowerCase()) ||
      m.subject?.toLowerCase().includes(search.toLowerCase()) ||
      m.message?.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-dark/20">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">
            Community <span className="text-primary">Inquiries & Messages</span>
          </h1>
          <p className="text-xs sm:text-sm text-dark/70 font-medium">
            Review incoming inquiries from students, speaker applicants, and external partners.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="bg-accent-lime hover:bg-lime-400 text-dark font-black text-xs uppercase px-4 py-2.5 rounded-xl border-2 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <FileSpreadsheet className="w-4 h-4 text-dark" />
          Export Messages CSV
        </button>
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

      {/* Filter Bar */}
      <div className="bg-white border-3 border-dark rounded-2xl p-4 shadow-neo grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-dark/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sender, email, subject..."
            className="w-full pl-10 pr-4 py-2 bg-bg-offwhite border-2 border-dark rounded-xl font-bold text-xs text-dark focus:outline-none focus:border-primary shadow-neo-sm"
          />
        </div>

        <div>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 font-bold text-xs text-dark focus:outline-none focus:border-primary shadow-neo-sm cursor-pointer"
          >
            <option value="all">All Inquiry Categories</option>
            <option value="General Inquiry">General Inquiry</option>
            <option value="Event Registration">Event Registration</option>
            <option value="Certificate Retrieval">Certificate Retrieval</option>
            <option value="Workshop Proposal">Workshop Proposal</option>
            <option value="Community Collaboration">Community Collaboration</option>
          </select>
        </div>

        <div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 font-bold text-xs text-dark focus:outline-none focus:border-primary shadow-neo-sm cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="unread">Unread Only</option>
            <option value="read">Read Only</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Messages Table */}
      <div className="bg-white border-3 border-dark rounded-2xl shadow-neo overflow-hidden">
        {loading ? (
          <div className="p-8 text-center font-bold text-xs uppercase text-dark/70">
            Loading Inquiries...
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="p-8 text-center text-dark/60 font-medium text-xs">
            No inquiries match your current criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-bg-offwhite border-b-2 border-dark text-[11px] font-black uppercase text-dark tracking-wider">
                  <th className="py-3 px-4">Sender</th>
                  <th className="py-3 px-4">Subject & Preview</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Received</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-dark/10 text-xs">
                {filteredMessages.map((m) => (
                  <tr
                    key={m._id}
                    className={`hover:bg-yellow-50/50 transition-colors ${!m.isRead ? 'bg-primary/5 font-bold' : ''}`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {!m.isRead && (
                          <div className="w-2 h-2 rounded-full bg-primary shrink-0" title="Unread"></div>
                        )}
                        <div>
                          <div className="font-black text-dark text-sm">{m.name}</div>
                          <div className="text-[11px] text-dark/60 font-normal">{m.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-dark">{m.subject || 'No Subject'}</div>
                      <div className="text-dark/60 text-[11px] truncate max-w-md font-normal">
                        {m.message}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="bg-bg-offwhite text-dark text-[10px] font-bold px-2 py-0.5 rounded border border-dark">
                        {m.category || 'General'}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-dark/60 font-semibold text-[11px]">
                      {new Date(m.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setSelectedMessage(m)}
                          title="View Full Message"
                          className="p-1.5 rounded-lg border border-dark bg-accent-yellow hover:bg-yellow-400 text-dark shadow-neo-sm cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleRead(m._id, m.isRead)}
                          title={m.isRead ? 'Mark as Unread' : 'Mark as Read'}
                          className="p-1.5 rounded-lg border border-dark bg-white hover:bg-gray-100 text-dark shadow-neo-sm cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleArchive(m._id)}
                          title="Archive"
                          className="p-1.5 rounded-lg border border-dark bg-gray-100 hover:bg-gray-200 text-dark shadow-neo-sm cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(m._id)}
                          title="Delete"
                          className="p-1.5 rounded-lg border border-dark bg-red-100 hover:bg-red-200 text-red-700 shadow-neo-sm cursor-pointer"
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

      {/* Message Reader Modal */}
      {selectedMessage && (
        <div className="fixed inset-0 z-50 bg-dark/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border-4 border-dark rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-neo-lg animate-fade-in">
            <div className="flex justify-between items-center mb-4 pb-2 border-b-2 border-dark">
              <span className="text-xs font-black uppercase tracking-wider text-primary">
                Inquiry Details
              </span>
              <button
                onClick={() => setSelectedMessage(null)}
                className="p-1 rounded-lg border border-dark hover:bg-bg-offwhite"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <span className="font-bold text-dark/60 uppercase text-[10px]">From:</span>
                <div className="font-black text-sm text-dark">{selectedMessage.name}</div>
                <a
                  href={`mailto:${selectedMessage.email}`}
                  className="text-primary font-bold hover:underline"
                >
                  {selectedMessage.email}
                </a>
              </div>

              <div>
                <span className="font-bold text-dark/60 uppercase text-[10px]">Subject:</span>
                <div className="font-black text-base text-dark">{selectedMessage.subject || 'No Subject'}</div>
              </div>

              <div>
                <span className="font-bold text-dark/60 uppercase text-[10px]">Category:</span>
                <div className="mt-0.5">
                  <span className="bg-accent-yellow text-dark text-[10px] font-black uppercase px-2 py-0.5 rounded border border-dark">
                    {selectedMessage.category || 'General Inquiry'}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-dark/15">
                <span className="font-bold text-dark/60 uppercase text-[10px]">Message:</span>
                <div className="mt-1 p-3.5 bg-bg-offwhite border-2 border-dark rounded-xl text-dark text-xs font-medium leading-relaxed whitespace-pre-wrap">
                  {selectedMessage.message}
                </div>
              </div>

              <div className="text-[10px] text-dark/50">
                Received on: {new Date(selectedMessage.createdAt).toLocaleString('en-IN')}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t-2 border-dark/15 mt-4">
              <a
                href={`mailto:${selectedMessage.email}?subject=Re: ${encodeURIComponent(selectedMessage.subject || 'AWS SBG AIMT Inquiry')}`}
                className="bg-primary hover:bg-primary-dark text-white font-black text-xs uppercase px-4 py-2 rounded-xl border-2 border-dark shadow-neo-sm flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5 text-accent-lime" />
                Reply via Email
              </a>
              <button
                onClick={() => setSelectedMessage(null)}
                className="bg-dark text-white font-bold text-xs uppercase px-4 py-2 rounded-xl border-2 border-dark"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminMessages;

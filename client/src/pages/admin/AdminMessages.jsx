import React, { useState, useEffect } from 'react';
import {
  Mail,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Eye,
  X,
  MessageSquare,
  Clock
} from 'lucide-react';
import api from '../../api/axios';

export const AdminMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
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

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete message inquiry from ${name}?`)) return;
    try {
      const res = await api.delete(`/api/contact/admin/${id}`);
      if (res.data?.success) {
        setSuccess('Message inquiry deleted.');
        if (selectedMessage && selectedMessage._id === id) setSelectedMessage(null);
        fetchMessages();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete message');
    }
  };

  const filteredMessages = messages.filter((msg) => {
    const matchesCategory = filterCategory === 'all' || msg.category === filterCategory;
    const matchesSearch =
      (msg.name && msg.name.toLowerCase().includes(search.toLowerCase())) ||
      (msg.email && msg.email.toLowerCase().includes(search.toLowerCase())) ||
      (msg.subject && msg.subject.toLowerCase().includes(search.toLowerCase())) ||
      (msg.message && msg.message.toLowerCase().includes(search.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6 font-mono text-xs">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
            Inquiry Dispatch
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight mt-1">
            Contact Submissions
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Review incoming student queries, partnership proposals, and campus correspondence.
          </p>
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

      {/* Filter / Search Bar */}
      <div className="bg-[#1B2230] border border-white/15 p-4 flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by sender name, subject, or email..."
            className="w-full pl-9 pr-4 py-2 bg-[#11151D] border border-white/15 text-white placeholder-text-muted focus:outline-none focus:border-[#A855F7]"
          />
        </div>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="bg-[#11151D] border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-[#A855F7] w-full md:w-auto"
        >
          <option value="all">All Categories</option>
          <option value="General Inquiry">General Inquiry</option>
          <option value="Event Question">Event Question</option>
          <option value="CertifyHub Issue">CertifyHub Issue</option>
          <option value="Sponsorship">Sponsorship</option>
        </select>
      </div>

      {/* Split List & Message View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Messages List (Col 1-5) */}
        <div className="lg:col-span-5 bg-[#1B2230] border border-white/15 divide-y divide-white/5 max-h-[650px] overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-text-secondary">Loading inquiries...</div>
          ) : filteredMessages.length === 0 ? (
            <div className="p-8 text-center text-text-muted">No messages found.</div>
          ) : (
            filteredMessages.map((msg) => (
              <div
                key={msg._id}
                onClick={() => setSelectedMessage(msg)}
                className={`p-4 transition-colors cursor-pointer space-y-1.5 ${
                  selectedMessage?._id === msg._id
                    ? 'bg-[#11151D] border-l-2 border-[#A855F7]'
                    : 'hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs">{msg.name}</span>
                  <span className="text-[10px] text-text-muted">
                    {msg.createdAt ? new Date(msg.createdAt).toLocaleDateString() : 'Recent'}
                  </span>
                </div>
                <div className="text-[11px] text-[#A855F7] font-bold truncate">
                  {msg.subject || msg.category}
                </div>
                <p className="text-[11px] text-text-secondary line-clamp-1">{msg.message}</p>
              </div>
            ))
          )}
        </div>

        {/* Message Detail View (Col 6-12) */}
        <div className="lg:col-span-7 bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-5">
          {selectedMessage ? (
            <>
              <div className="flex items-start justify-between pb-4 border-b border-white/10">
                <div className="space-y-1">
                  <span className="text-[9px] text-[#A855F7] uppercase tracking-widest font-bold px-2 py-0.5 border border-[#A855F7]/30 bg-[#A855F7]/10">
                    {selectedMessage.category}
                  </span>
                  <h3 className="font-bold text-lg text-white uppercase mt-1">
                    {selectedMessage.subject || 'Message Details'}
                  </h3>
                  <div className="text-xs text-text-secondary">
                    From: <span className="text-white font-bold">{selectedMessage.name}</span> ({selectedMessage.email})
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleRead(selectedMessage._id, selectedMessage.isRead)}
                    className="p-1.5 bg-[#11151D] border border-white/15 hover:border-white text-text-secondary hover:text-white"
                    title={selectedMessage.isRead ? 'Mark as Unread' : 'Mark as Read'}
                  >
                    <CheckCircle2 className={`w-3.5 h-3.5 ${selectedMessage.isRead ? 'text-[#A855F7]' : ''}`} />
                  </button>
                  <button
                    onClick={() => handleDelete(selectedMessage._id, selectedMessage.name)}
                    className="p-1.5 bg-[#11151D] border border-white/15 hover:border-red-400 text-red-400"
                    title="Delete Message"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-4 bg-[#11151D] border border-white/10 text-white text-xs leading-relaxed whitespace-pre-wrap font-sans">
                {selectedMessage.message}
              </div>

              <div className="pt-2 flex justify-end">
                <a
                  href={`mailto:${selectedMessage.email}?subject=Re: ${encodeURIComponent(selectedMessage.subject || 'AWS SBG AIMT Inquiry')}`}
                  className="btn-primary py-2 px-4 text-xs"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Reply via Email</span>
                </a>
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-text-muted">
              Select an inquiry message on the left to read full correspondence.
            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default AdminMessages;

import React, { useState } from 'react';
import {
  Mail,
  Send,
  CheckCircle2,
  AlertCircle,
  Building2,
  MessageCircle,
  Linkedin,
  Instagram,
  Calendar,
  ArrowUpRight,
  Sparkles
} from 'lucide-react';
import api from '../api/axios';
import { SectionHeading } from '../components/common/grid/SectionHeading';

const CONTACT_EMAIL = 'aimtsbglprashant@gmail.com';
const GMAIL_COMPOSE_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}`;

export const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    category: 'General Inquiry',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setErrorMsg('Please fill in all required fields (Name, Email, Message).');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg('');
      const res = await api.post('/api/contact', formData);
      if (res.data?.success) {
        setSuccessMsg(
          res.data.message ||
            'Message submitted. Our community leads will respond via email shortly.'
        );
        setFormData({
          name: '',
          email: '',
          subject: '',
          category: 'General Inquiry',
          message: ''
        });
      } else {
        setErrorMsg(res.data?.message || 'Failed to send inquiry.');
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'Failed to submit contact message. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 bg-grid-subtle">
      {/* Header */}
      <SectionHeading
        badge="Direct Transmission"
        title="Community dispatch."
        subtitle="Have questions about AWS workshops, campus sponsorships, student onboarding, or cloud certification pathways? Reach out to our organizing team."
        tag="AIMT Chapter Desk"
      />

      {/* Minimal Dark Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Side: Contact Info & Institutional Details (Col 1-5) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <span className="font-sans text-xs text-[#A855F7] font-semibold">
                Location & office
              </span>
              <h3 className="font-display font-bold text-xl text-white tracking-tight">
                Department of CSE
              </h3>
              <p className="text-sm text-text-secondary leading-relaxed font-normal">
                Ambalika Institute of Management & Technology (AIMT), Mohanlalganj, Raebareli Road, Lucknow, Uttar Pradesh 226301.
              </p>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-3 font-sans text-xs text-text-secondary">
              <a
                href={GMAIL_COMPOSE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-white hover:text-[#C084FC] underline-offset-4 hover:underline transition-colors"
              >
                <Mail className="w-4 h-4 text-[#A855F7] shrink-0" />
                <span>{CONTACT_EMAIL}</span>
              </a>
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-[#EC45E8] shrink-0" />
                <span>AIMT main campus labs</span>
              </div>
            </div>

            <div className="p-4 bg-[#11151D] border border-white/10 space-y-1 font-sans text-xs">
              <div className="text-white font-semibold">Response SLA</div>
              <p className="text-xs text-text-muted">
                Inquiries are reviewed by the Student Builder Group executive leads within 24–48 hours.
              </p>
            </div>
          </div>

          {/* Community Channels Card */}
          <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-5">
            <div className="border-b border-white/10 pb-3 flex items-center justify-between">
              <div>
                <span className="font-sans text-xs text-[#A855F7] font-semibold">
                  Official channels
                </span>
                <h3 className="font-display font-bold text-lg text-white tracking-tight">
                  Join community
                </h3>
              </div>
              <span className="font-sans text-xs font-medium px-2.5 py-0.5 border border-[#A855F7]/30 text-[#C084FC] bg-[#A855F7]/10">
                Active 24/7
              </span>
            </div>

            <p className="text-xs text-text-secondary leading-relaxed font-normal">
              Stay connected with our AWS SBG community and get real-time updates about upcoming workshops, hands-on sessions, projects, and learning opportunities.
            </p>

            <div className="space-y-2.5 font-sans text-xs">
              <a
                href="https://chat.whatsapp.com/L1Cp713PfCd6lZZAiRO58x"
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 bg-[#171C26] border border-white/10 hover:border-[#25D366] transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-[#25D366]/10 border border-[#25D366]/30 flex items-center justify-center">
                    <MessageCircle className="w-4 h-4 text-[#25D366]" />
                  </div>
                  <div>
                    <div className="text-white font-semibold text-xs">WhatsApp community</div>
                    <div className="text-xs text-text-muted">Direct builder chat & alerts</div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-text-muted group-hover:text-white transition-colors" />
              </a>

              <a
                href="https://www.meetup.com/aws-sbg-at-ambalika-institute-of-management-and-technology/"
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 bg-[#171C26] border border-white/10 hover:border-[#FF9800] transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-[#FF9800]/10 border border-[#FF9800]/30 flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-[#FF9800]" />
                  </div>
                  <div>
                    <div className="text-white font-semibold text-xs">Meetup chapter</div>
                    <div className="text-xs text-text-muted">Official workshops & RSVPs</div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-text-muted group-hover:text-white transition-colors" />
              </a>

              <a
                href="https://www.linkedin.com/company/aws-student-builder-group-at-ambalika-institute-of-management-and-technology/"
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 bg-[#171C26] border border-white/10 hover:border-[#0A66C2] transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-[#0A66C2]/10 border border-[#0A66C2]/30 flex items-center justify-center">
                    <Linkedin className="w-4 h-4 text-[#0A66C2]" />
                  </div>
                  <div>
                    <div className="text-white font-semibold text-xs">LinkedIn company page</div>
                    <div className="text-xs text-text-muted">Professional network & stories</div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-text-muted group-hover:text-white transition-colors" />
              </a>

              <a
                href="https://www.instagram.com/sbg_at_aimt"
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 bg-[#171C26] border border-white/10 hover:border-[#EC45E8] transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-[#EC45E8]/10 border border-[#EC45E8]/30 flex items-center justify-center">
                    <Instagram className="w-4 h-4 text-[#EC45E8]" />
                  </div>
                  <div>
                    <div className="text-white font-semibold text-xs">Instagram @sbg_at_aimt</div>
                    <div className="text-xs text-text-muted">Event photos & campus reels</div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-text-muted group-hover:text-white transition-colors" />
              </a>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center gap-2 font-sans text-xs text-text-secondary">
              <Sparkles className="w-3.5 h-3.5 text-[#A855F7] shrink-0" />
              <span>Learn • Build • Connect • Grow</span>
            </div>
          </div>
        </div>

        {/* Right Side: Contact Form (Col 6-12) */}
        <div className="lg:col-span-7">
          <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-6">
            <div className="border-b border-white/10 pb-4">
              <span className="font-sans text-xs text-[#A855F7] font-semibold">
                Transmission form
              </span>
              <h3 className="font-display font-bold text-xl text-white mt-0.5">
                Send an inquiry
              </h3>
            </div>

            {successMsg && (
              <div className="p-4 bg-[#A855F7]/15 border border-[#A855F7]/40 text-white font-sans text-xs flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#A855F7] shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-300 font-sans text-xs flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 font-sans text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-text-secondary font-medium mb-1">
                    Your name <span className="text-[#A855F7]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Alok Verma"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white text-sm focus:outline-none focus:border-[#A855F7]"
                  />
                </div>

                <div>
                  <label className="block text-text-secondary font-medium mb-1">
                    Email address <span className="text-[#A855F7]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="alok@example.com"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white text-sm focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-text-secondary font-medium mb-1">Subject</label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder="Workshop question, partnership..."
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white text-sm focus:outline-none focus:border-[#A855F7]"
                  />
                </div>

                <div>
                  <label className="block text-text-secondary font-medium mb-1">Category</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-text-secondary text-sm focus:outline-none focus:border-[#A855F7]"
                  >
                    <option value="General Inquiry">General inquiry</option>
                    <option value="Event Question">Event question</option>
                    <option value="CertifyHub Issue">CertifyHub issue</option>
                    <option value="Sponsorship">Sponsorship / collaboration</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-text-secondary font-medium mb-1">
                  Message content <span className="text-[#A855F7]">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Provide details regarding your inquiry..."
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white text-sm focus:outline-none focus:border-[#A855F7] resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary py-2.5 px-6 text-sm inline-flex items-center gap-2"
              >
                <span>{submitting ? 'Transmitting...' : 'Dispatch message'}</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;

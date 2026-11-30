import React, { useState } from 'react';
import { Mail, MapPin, Send, CheckCircle2, AlertCircle, Building2, Terminal } from 'lucide-react';
import api from '../api/axios';
import { SectionHeading } from '../components/common/grid/SectionHeading';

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
        setSuccessMsg(res.data.message || 'Message submitted. Our community leads will respond via email shortly.');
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
      setErrorMsg(err.response?.data?.message || 'Failed to submit contact message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 bg-grid-subtle">
      
      {/* Header */}
      <SectionHeading
        badge="Direct Transmission"
        title="COMMUNITY DISPATCH."
        subtitle="Have questions about AWS workshops, campus sponsorships, student onboarding, or cloud certification pathways? Reach out to our organizing team."
        tag="AIMT Chapter Desk"
      />

      {/* Minimal Dark Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        
        {/* Left Side: Contact Info & Institutional Details (Col 1-5) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <span className="font-mono text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
                Location & Office
              </span>
              <h3 className="font-mono font-bold text-xl text-white uppercase tracking-tight">
                Department of CSE
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed font-normal">
                Ambalika Institute of Management & Technology (AIMT), Mohanlalganj, Raebareli Road, Lucknow, Uttar Pradesh 226301.
              </p>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-3 font-mono text-xs text-text-secondary">
              <div className="flex items-center gap-2.5 text-white">
                <Mail className="w-4 h-4 text-[#A855F7]" />
                <span>aws.sbg@ambalika.co.in</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-[#EC45E8]" />
                <span>AIMT Main Campus Labs</span>
              </div>
            </div>

            <div className="p-4 bg-[#11151D] border border-white/10 space-y-1 font-mono text-xs">
              <div className="text-white font-bold uppercase">Response SLA</div>
              <p className="text-[11px] text-text-muted">Inquiries are reviewed by the Student Builder Group executive leads within 24–48 hours.</p>
            </div>
          </div>
        </div>

        {/* Right Side: Contact Form (Col 6-12) */}
        <div className="lg:col-span-7">
          <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-6">
            
            <div className="border-b border-white/10 pb-4">
              <span className="font-mono text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
                Transmission Form
              </span>
              <h3 className="font-mono font-bold text-xl text-white uppercase mt-0.5">
                Send an Inquiry
              </h3>
            </div>

            {successMsg && (
              <div className="p-4 bg-[#A855F7]/15 border border-[#A855F7]/40 text-white font-mono text-xs flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#A855F7] shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-300 font-mono text-xs flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-text-secondary mb-1">
                    Your Name <span className="text-[#A855F7]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Alok Verma"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>

                <div>
                  <label className="block uppercase text-text-secondary mb-1">
                    Email Address <span className="text-[#A855F7]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="alok@example.com"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-text-secondary mb-1">Subject</label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder="Workshop Question, Partnership..."
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>

                <div>
                  <label className="block uppercase text-text-secondary mb-1">Category</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-text-secondary focus:outline-none focus:border-[#A855F7]"
                  >
                    <option value="General Inquiry">General Inquiry</option>
                    <option value="Event Question">Event Question</option>
                    <option value="CertifyHub Issue">CertifyHub Issue</option>
                    <option value="Sponsorship">Sponsorship / Collaboration</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block uppercase text-text-secondary mb-1">
                  Message Content <span className="text-[#A855F7]">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Provide details regarding your inquiry..."
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7] resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary py-2.5 px-6 text-xs inline-flex items-center gap-2"
              >
                <span>{submitting ? 'Transmitting...' : 'Dispatch Message'}</span>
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

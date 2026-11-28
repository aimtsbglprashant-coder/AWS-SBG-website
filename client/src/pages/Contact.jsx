import React, { useState } from 'react';
import { Mail, MapPin, Send, CheckCircle2, AlertCircle, Phone, Globe, MessageSquare, Sparkles } from 'lucide-react';
import api from '../api/axios';

const Contact = () => {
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
        setSuccessMsg(res.data.message || 'Your message has been sent successfully! Our community team will get back to you soon.');
        setFormData({
          name: '',
          email: '',
          subject: '',
          category: 'General Inquiry',
          message: ''
        });
      } else {
        setErrorMsg(res.data?.message || 'Failed to send message. Please try again.');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to submit contact message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-offwhite py-12 md:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 bg-accent-yellow border-2 border-dark px-4 py-1.5 rounded-full font-black text-xs uppercase tracking-wider shadow-neo-sm mb-4">
            <Sparkles className="w-4 h-4 text-dark" />
            Connect With AWS SBG
          </div>
          <h1 className="text-4xl md:text-6xl font-black text-dark tracking-tight uppercase mb-4">
            Get in <span className="text-primary underline decoration-accent-lime decoration-wavy">Touch</span>
          </h1>
          <p className="text-lg text-dark/70 font-medium">
            Have questions about upcoming AWS workshops, cloud quest hackathons, speaking engagements, or certificate verification? Reach out to the student builder leads and faculty advisors.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Contact Details & Info (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Campus Address Card */}
            <div className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary text-white border-2 border-dark flex items-center justify-center shrink-0 shadow-neo-sm">
                  <MapPin className="w-6 h-6 text-accent-lime" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-dark uppercase mb-1">Campus Location</h3>
                  <p className="text-dark/80 text-sm font-medium leading-relaxed">
                    Ambalika Institute of Management & Technology (AIMT)<br />
                    Department of Computer Science & Engineering<br />
                    Maurawan Road, Mohanlalganj, Lucknow,<br />
                    Uttar Pradesh, India — 226301
                  </p>
                </div>
              </div>
            </div>

            {/* Email Contact Card */}
            <div className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent-lime text-dark border-2 border-dark flex items-center justify-center shrink-0 shadow-neo-sm">
                  <Mail className="w-6 h-6 text-dark" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-dark uppercase mb-1">Official Emails</h3>
                  <p className="text-dark/80 text-sm font-medium">
                    <span className="font-bold">Student Community:</span> sbg.aimt@gmail.com<br />
                    <span className="font-bold">Institutional:</span> awssbg@aimt.edu.in
                  </p>
                </div>
              </div>
            </div>

            {/* Meetup & Digital Channels */}
            <div className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent-yellow text-dark border-2 border-dark flex items-center justify-center shrink-0 shadow-neo-sm">
                  <Globe className="w-6 h-6 text-dark" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-dark uppercase mb-1">Digital Community Hub</h3>
                  <p className="text-dark/80 text-sm font-medium mb-3">
                    Join our official AWS Meetup chapter for confirmed invitations and global badges:
                  </p>
                  <a
                    href="https://www.meetup.com/aws-student-builder-group-aimt-lucknow/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-black text-primary bg-primary/10 border border-primary px-3 py-1.5 rounded-lg hover:bg-primary hover:text-white transition-colors"
                  >
                    AWS Meetup Lucknow Page &rarr;
                  </a>
                </div>
              </div>
            </div>

            {/* Notice Note */}
            <div className="bg-dark text-white border-3 border-dark rounded-2xl p-6 shadow-neo">
              <div className="flex items-center gap-2 mb-2 text-accent-lime font-black text-sm uppercase">
                <MessageSquare className="w-4 h-4" />
                Community Office Hours
              </div>
              <p className="text-xs text-white/80 leading-relaxed font-normal">
                AWS Student Builder Group technical discussions, hands-on lab mentoring, and cloud architectures occur every Wednesday & Saturday at the Department of CSE, AIMT Lucknow.
              </p>
            </div>

          </div>

          {/* Contact Form (7 Cols) */}
          <div className="lg:col-span-7">
            <div className="bg-white border-4 border-dark rounded-3xl p-6 sm:p-10 shadow-neo-lg">
              
              <h2 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight mb-2">
                Send Us a <span className="text-primary">Message</span>
              </h2>
              <p className="text-dark/70 text-sm font-medium mb-6">
                Fill in the details below. Our community coordinators and faculty advisors review submissions daily.
              </p>

              {successMsg && (
                <div className="mb-6 bg-accent-lime/20 border-2 border-dark p-4 rounded-xl flex items-start gap-3 shadow-neo-sm animate-fade-in">
                  <CheckCircle2 className="w-6 h-6 text-green-700 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-black text-dark text-sm uppercase">Message Dispatched!</h4>
                    <p className="text-dark/80 text-xs font-medium mt-0.5">{successMsg}</p>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="mb-6 bg-red-100 border-2 border-dark p-4 rounded-xl flex items-start gap-3 shadow-neo-sm animate-fade-in">
                  <AlertCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-black text-dark text-sm uppercase">Submission Error</h4>
                    <p className="text-dark/80 text-xs font-medium mt-0.5">{errorMsg}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Name */}
                  <div>
                    <label className="block text-xs font-black uppercase text-dark mb-1.5">
                      Your Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="e.g. Priya Sharma"
                      className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-4 py-3 font-semibold text-dark text-sm focus:outline-none focus:border-primary shadow-neo-sm"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-black uppercase text-dark mb-1.5">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="e.g. priya.sharma@example.com"
                      className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-4 py-3 font-semibold text-dark text-sm focus:outline-none focus:border-primary shadow-neo-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Category */}
                  <div>
                    <label className="block text-xs font-black uppercase text-dark mb-1.5">
                      Inquiry Category
                    </label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-4 py-3 font-semibold text-dark text-sm focus:outline-none focus:border-primary shadow-neo-sm cursor-pointer"
                    >
                      <option value="General Inquiry">General Inquiry</option>
                      <option value="Event Registration">Event Registration & Meetup</option>
                      <option value="Certificate Retrieval">Certificate / CertifyHub Issue</option>
                      <option value="Workshop Proposal">Technical Talk / Workshop Proposal</option>
                      <option value="Community Collaboration">Community Partnership</option>
                    </select>
                  </div>

                  {/* Subject */}
                  <div>
                    <label className="block text-xs font-black uppercase text-dark mb-1.5">
                      Subject
                    </label>
                    <input
                      type="text"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      placeholder="What is this regarding?"
                      className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-4 py-3 font-semibold text-dark text-sm focus:outline-none focus:border-primary shadow-neo-sm"
                    />
                  </div>
                </div>

                {/* Message */}
                <div>
                  <label className="block text-xs font-black uppercase text-dark mb-1.5">
                    Your Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="message"
                    rows={5}
                    required
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Provide details about your query or proposal..."
                    className="w-full bg-bg-offwhite border-2 border-dark rounded-xl p-4 font-semibold text-dark text-sm focus:outline-none focus:border-primary shadow-neo-sm resize-none"
                  ></textarea>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-primary hover:bg-primary-dark text-white font-black uppercase text-base tracking-wider py-4 rounded-xl border-3 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Sending Message...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 text-accent-lime" />
                      <span>Transmit Message to AWS SBG</span>
                    </>
                  )}
                </button>
              </form>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default Contact;

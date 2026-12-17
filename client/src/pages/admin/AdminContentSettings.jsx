import React, { useState, useEffect } from 'react';
import {
  Settings,
  Save,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Globe,
  Share2,
  Mail,
  MapPin,
  X,
  Layers
} from 'lucide-react';
import api from '../../api/axios';

const AdminContentSettings = () => {
  const [settings, setSettings] = useState({
    communityName: 'AWS Student Builder Group – AIMT',
    chapterName: 'Ambalika Institute of Management & Technology, Lucknow',
    tagline: 'Empowering Student Builders Through Hands-on AWS Cloud Architecture & Practical Engineering',
    heroHeadline: 'BUILD YOUR FUTURE IN THE CLOUD.',
    heroSubtitle: 'Explore AWS. Learn Cloud Technologies. Build Real-World Solutions.',
    aboutMission: 'AWS Student Builder Group at Ambalika Institute of Management & Technology (AIMT), Lucknow, UP, India is a student-led technical community focused on AWS technologies, Cloud Computing, Artificial Intelligence, Cloud Security, Business Analytics, technical workshops, practical learning and student development.',
    meetupUrl: 'https://www.meetup.com/aws-student-builder-group-aimt-lucknow/',
    officialEmail: 'sbg.aimt@gmail.com',
    secondaryEmail: 'awssbg@aimt.edu.in',
    campusAddress: 'Department of Computer Science & Engineering, Ambalika Institute of Management & Technology, Maurawan Road, Mohanlalganj, Lucknow, UP 226301',
    socialLinks: {
      meetup: 'https://www.meetup.com/aws-student-builder-group-aimt-lucknow/',
      linkedin: 'https://www.linkedin.com/company/aws-student-builder-group-aimt/',
      github: 'https://github.com/aws-sbg-aimt',
      youtube: 'https://youtube.com/@awssbgaimt',
      instagram: 'https://instagram.com/awssbg_aimt'
    }
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/settings');
      if (res.data?.success && res.data.settings) {
        setSettings((prev) => ({
          ...prev,
          ...res.data.settings,
          socialLinks: { ...prev.socialLinks, ...(res.data.settings.socialLinks || {}) }
        }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleChange = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const handleSocialChange = (platform, value) => {
    setSettings((prev) => ({
      ...prev,
      socialLinks: { ...prev.socialLinks, [platform]: value }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      const res = await api.put('/api/settings/admin', settings);
      if (res.data?.success) {
        setSuccess('Website settings and community configuration updated successfully!');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 bg-primary"></span>
            <span className="font-sans text-xs font-semibold text-primary">System config</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
            Site content & config
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Configure headline copy, mission statement, institutional credentials, and social links.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-sans text-text-muted border border-white/10 px-2.5 py-1 bg-[#11151D]">
            Live refresh
          </span>
        </div>
      </div>

      {success && (
        <div className="bg-emerald-950/30 border border-emerald-500/30 p-3.5 flex items-center justify-between text-xs font-sans text-emerald-400">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')} className="text-emerald-400/70 hover:text-emerald-400">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="bg-rose-950/30 border border-rose-500/30 p-3.5 flex items-center justify-between text-xs font-sans text-rose-400">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-rose-400/70 hover:text-rose-400">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 font-sans">
        {/* Branding & Headline Card */}
        <div className="bg-[#1B2230] border border-white/15 p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <span className="w-1.5 h-1.5 bg-primary"></span>
            <Globe className="w-4 h-4 text-primary" />
            <h3 className="font-display font-bold text-sm text-white">
              Homepage branding & hero section
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Community name
              </label>
              <input
                type="text"
                value={settings.communityName}
                onChange={(e) => handleChange('communityName', e.target.value)}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Campus chapter
              </label>
              <input
                type="text"
                value={settings.chapterName}
                onChange={(e) => handleChange('chapterName', e.target.value)}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-primary transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Hero headline
            </label>
            <input
              type="text"
              value={settings.heroHeadline}
              onChange={(e) => handleChange('heroHeadline', e.target.value)}
              className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Hero supporting subtitle
            </label>
            <textarea
              rows={2}
              value={settings.heroSubtitle}
              onChange={(e) => handleChange('heroSubtitle', e.target.value)}
              className="w-full bg-[#11151D] border border-white/15 p-3 text-xs text-white/90 focus:outline-none focus:border-primary transition-colors"
            ></textarea>
          </div>
        </div>

        {/* About & Mission Statement */}
        <div className="bg-[#1B2230] border border-white/15 p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <span className="w-1.5 h-1.5 bg-accent-magenta"></span>
            <Sparkles className="w-4 h-4 text-accent-magenta" />
            <h3 className="font-display font-bold text-sm text-white">
              About community & mission statement
            </h3>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Mission statement & background
            </label>
            <textarea
              rows={4}
              value={settings.aboutMission}
              onChange={(e) => handleChange('aboutMission', e.target.value)}
              className="w-full bg-[#11151D] border border-white/15 p-3 text-xs text-white/90 focus:outline-none focus:border-primary transition-colors leading-relaxed"
            ></textarea>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Community tagline
            </label>
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) => handleChange('tagline', e.target.value)}
              className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-primary transition-colors"
            />
          </div>
        </div>

        {/* Contact & Official URLs */}
        <div className="bg-[#1B2230] border border-white/15 p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <span className="w-1.5 h-1.5 bg-accent-orange"></span>
            <Mail className="w-4 h-4 text-accent-orange" />
            <h3 className="font-display font-bold text-sm text-white">
              Campus & Meetup channel details
            </h3>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Official AWS Meetup chapter URL *
            </label>
            <input
              type="url"
              value={settings.meetupUrl}
              onChange={(e) => handleChange('meetupUrl', e.target.value)}
              className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-xs text-primary focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Official student community email
              </label>
              <input
                type="email"
                value={settings.officialEmail}
                onChange={(e) => handleChange('officialEmail', e.target.value)}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Institutional CSE email
              </label>
              <input
                type="email"
                value={settings.secondaryEmail}
                onChange={(e) => handleChange('secondaryEmail', e.target.value)}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-primary transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Campus address
            </label>
            <input
              type="text"
              value={settings.campusAddress}
              onChange={(e) => handleChange('campusAddress', e.target.value)}
              className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-primary transition-colors"
            />
          </div>
        </div>

        {/* Social Media Links */}
        <div className="bg-[#1B2230] border border-white/15 p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <span className="w-1.5 h-1.5 bg-primary"></span>
            <Share2 className="w-4 h-4 text-primary" />
            <h3 className="font-display font-bold text-sm text-white">
              Social media handles
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                LinkedIn page
              </label>
              <input
                type="url"
                value={settings.socialLinks?.linkedin || ''}
                onChange={(e) => handleSocialChange('linkedin', e.target.value)}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                GitHub organization
              </label>
              <input
                type="url"
                value={settings.socialLinks?.github || ''}
                onChange={(e) => handleSocialChange('github', e.target.value)}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                YouTube channel
              </label>
              <input
                type="url"
                value={settings.socialLinks?.youtube || ''}
                onChange={(e) => handleSocialChange('youtube', e.target.value)}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Instagram handle
              </label>
              <input
                type="url"
                value={settings.socialLinks?.instagram || ''}
                onChange={(e) => handleSocialChange('instagram', e.target.value)}
                className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-primary transition-colors"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-primary hover:bg-primary/90 text-white font-sans text-xs font-semibold py-3.5 border border-primary transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Publishing changes...' : 'Save configuration'}</span>
        </button>
      </form>
    </div>
  );
};

export default AdminContentSettings;

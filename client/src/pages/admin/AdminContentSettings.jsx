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
  X
} from 'lucide-react';
import api from '../../api/axios';

const AdminContentSettings = () => {
  const [settings, setSettings] = useState({
    communityName: 'AWS Student Builder Group – AIMT',
    chapterName: 'Ambalika Institute of Management & Technology, Lucknow',
    tagline: 'Empowering Student Builders Through Hands-on AWS Cloud Architecture & Practical Engineering',
    heroHeadline: 'BUILD THE FUTURE ON AWS CLOUD',
    heroSubtitle: 'Join Ambalika Institute of Management & Technology’s student cloud community to master AWS services, AI architectures, and practical cloud engineering.',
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
    <div className="space-y-6 max-w-4xl">
      
      {/* Header */}
      <div className="pb-4 border-b-2 border-dark/20">
        <h1 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">
          Website Content & <span className="text-primary">Configuration</span>
        </h1>
        <p className="text-xs sm:text-sm text-dark/70 font-medium">
          Manage homepage hero copy, institutional about text, official Meetup URLs, and social profiles.
        </p>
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

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Branding & Headline Card */}
        <div className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo space-y-4">
          <h3 className="font-black text-sm uppercase text-dark flex items-center gap-2">
            <Globe className="w-4 h-4 text-primary" />
            Homepage Branding & Hero Section
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-black uppercase text-dark mb-1">
                Community Name
              </label>
              <input
                type="text"
                value={settings.communityName}
                onChange={(e) => handleChange('communityName', e.target.value)}
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase text-dark mb-1">
                Campus Chapter
              </label>
              <input
                type="text"
                value={settings.chapterName}
                onChange={(e) => handleChange('chapterName', e.target.value)}
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-black uppercase text-dark mb-1">
              Hero Headline (Uppercase Bold)
            </label>
            <input
              type="text"
              value={settings.heroHeadline}
              onChange={(e) => handleChange('heroHeadline', e.target.value)}
              className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm uppercase"
            />
          </div>

          <div>
            <label className="block text-xs font-black uppercase text-dark mb-1">
              Hero Supporting Subtitle
            </label>
            <textarea
              rows={2}
              value={settings.heroSubtitle}
              onChange={(e) => handleChange('heroSubtitle', e.target.value)}
              className="w-full bg-bg-offwhite border-2 border-dark rounded-xl p-3 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
            ></textarea>
          </div>
        </div>

        {/* About & Mission Statement */}
        <div className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo space-y-4">
          <h3 className="font-black text-sm uppercase text-dark flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent-yellow" />
            About Community & Mission Statement
          </h3>

          <div>
            <label className="block text-xs font-black uppercase text-dark mb-1">
              Mission Statement & Background
            </label>
            <textarea
              rows={4}
              value={settings.aboutMission}
              onChange={(e) => handleChange('aboutMission', e.target.value)}
              className="w-full bg-bg-offwhite border-2 border-dark rounded-xl p-3 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm leading-relaxed"
            ></textarea>
          </div>

          <div>
            <label className="block text-xs font-black uppercase text-dark mb-1">
              Tagline
            </label>
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) => handleChange('tagline', e.target.value)}
              className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
            />
          </div>
        </div>

        {/* Contact & Official URLs */}
        <div className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo space-y-4">
          <h3 className="font-black text-sm uppercase text-dark flex items-center gap-2">
            <Mail className="w-4 h-4 text-accent-lime" />
            Campus & Channel Details
          </h3>

          <div>
            <label className="block text-xs font-black uppercase text-dark mb-1">
              Official AWS Meetup Chapter URL *
            </label>
            <input
              type="url"
              value={settings.meetupUrl}
              onChange={(e) => handleChange('meetupUrl', e.target.value)}
              className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-black uppercase text-dark mb-1">
                Official Student Community Email
              </label>
              <input
                type="email"
                value={settings.officialEmail}
                onChange={(e) => handleChange('officialEmail', e.target.value)}
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase text-dark mb-1">
                Institutional CSE Email
              </label>
              <input
                type="email"
                value={settings.secondaryEmail}
                onChange={(e) => handleChange('secondaryEmail', e.target.value)}
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-black uppercase text-dark mb-1">
              Campus Address
            </label>
            <input
              type="text"
              value={settings.campusAddress}
              onChange={(e) => handleChange('campusAddress', e.target.value)}
              className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
            />
          </div>
        </div>

        {/* Social Media Links */}
        <div className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo space-y-4">
          <h3 className="font-black text-sm uppercase text-dark flex items-center gap-2">
            <Share2 className="w-4 h-4 text-primary" />
            Social Media Handles
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-black uppercase text-dark mb-1">
                LinkedIn Page
              </label>
              <input
                type="url"
                value={settings.socialLinks?.linkedin || ''}
                onChange={(e) => handleSocialChange('linkedin', e.target.value)}
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase text-dark mb-1">
                GitHub Organization
              </label>
              <input
                type="url"
                value={settings.socialLinks?.github || ''}
                onChange={(e) => handleSocialChange('github', e.target.value)}
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase text-dark mb-1">
                YouTube Channel
              </label>
              <input
                type="url"
                value={settings.socialLinks?.youtube || ''}
                onChange={(e) => handleSocialChange('youtube', e.target.value)}
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase text-dark mb-1">
                Instagram Handle
              </label>
              <input
                type="url"
                value={settings.socialLinks?.instagram || ''}
                onChange={(e) => handleSocialChange('instagram', e.target.value)}
                className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark focus:outline-none focus:border-primary shadow-neo-sm"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-primary hover:bg-primary-dark text-white font-black uppercase text-xs tracking-wider py-4 rounded-xl border-3 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4 text-accent-lime" />
          <span>{saving ? 'Publishing Changes...' : 'Save Configuration'}</span>
        </button>

      </form>

    </div>
  );
};

export default AdminContentSettings;

import React, { useState, useEffect } from 'react';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
  FolderPlus
} from 'lucide-react';
import api from '../../api/axios';

const AdminGallery = () => {
  const [albums, setAlbums] = useState([]);
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // New Album Modal
  const [isAlbumModalOpen, setIsAlbumModalOpen] = useState(false);
  const [albumForm, setAlbumForm] = useState({
    title: '',
    description: '',
    coverImage: '',
    tags: 'AWS Cloud Quest, Workshop, AIMT'
  });

  // Add Photo Modal
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [photoForm, setPhotoForm] = useState({
    imageUrl: '',
    caption: '',
    takenAt: ''
  });

  const [submitting, setSubmitting] = useState(false);

  const fetchAlbums = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/gallery/admin/albums');
      if (res.data?.success) {
        const albs = res.data.albums || [];
        setAlbums(albs);
        if (albs.length > 0 && !selectedAlbum) {
          setSelectedAlbum(albs[0]);
        } else if (selectedAlbum) {
          const updated = albs.find((a) => a._id === selectedAlbum._id);
          setSelectedAlbum(updated || albs[0] || null);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load gallery albums');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlbums();
  }, []);

  const handleCreateAlbum = async (e) => {
    e.preventDefault();
    if (!albumForm.title.trim()) return;

    try {
      setSubmitting(true);
      setError('');
      const res = await api.post('/api/gallery/admin/album', albumForm);
      if (res.data?.success) {
        setSuccess(`Album "${albumForm.title}" created successfully!`);
        setIsAlbumModalOpen(false);
        setAlbumForm({
          title: '',
          description: '',
          coverImage: '',
          tags: 'AWS Cloud Quest, Workshop, AIMT'
        });
        fetchAlbums();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create album');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddPhoto = async (e) => {
    e.preventDefault();
    if (!selectedAlbum) return;
    if (!photoForm.imageUrl.trim()) return;

    try {
      setSubmitting(true);
      setError('');
      const res = await api.post('/api/gallery/admin/image', {
        albumId: selectedAlbum._id,
        ...photoForm
      });
      if (res.data?.success) {
        setSuccess('Photo added to album!');
        setIsPhotoModalOpen(false);
        setPhotoForm({ imageUrl: '', caption: '', takenAt: '' });
        fetchAlbums();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add photo');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePhoto = async (photoId) => {
    if (!window.confirm('Delete this photo?')) return;
    try {
      const res = await api.delete(`/api/gallery/admin/image/${photoId}`);
      if (res.data?.success) {
        setSuccess('Photo removed from album.');
        fetchAlbums();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete photo');
    }
  };

  const handleDeleteAlbum = async (albumId, title) => {
    if (!window.confirm(`Delete entire album "${title}" and all its photos?`)) return;
    try {
      const res = await api.delete(`/api/gallery/admin/album/${albumId}`);
      if (res.data?.success) {
        setSuccess(`Album "${title}" deleted.`);
        setSelectedAlbum(null);
        fetchAlbums();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete album');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-dark/20">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-dark uppercase tracking-tight">
            Event <span className="text-primary">Photo Gallery</span>
          </h1>
          <p className="text-xs sm:text-sm text-dark/70 font-medium">
            Curate event moments, seminar halls, student workshop labs, and speaker sessions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAlbumModalOpen(true)}
            className="bg-accent-yellow hover:bg-yellow-400 text-dark font-black text-xs uppercase px-4 py-2.5 rounded-xl border-2 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            Create Album
          </button>
          <button
            onClick={() => setIsPhotoModalOpen(true)}
            disabled={!selectedAlbum}
            className="bg-primary hover:bg-primary-dark text-white font-black text-xs uppercase px-4 py-2.5 rounded-xl border-2 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4 text-accent-lime" />
            Add Photo to Album
          </button>
        </div>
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

      {/* Album Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b-2 border-dark/20">
        {albums.map((alb) => (
          <button
            key={alb._id}
            onClick={() => setSelectedAlbum(alb)}
            className={`px-4 py-2 rounded-xl border-2 font-black text-xs uppercase shrink-0 transition-all cursor-pointer ${
              selectedAlbum?._id === alb._id
                ? 'bg-primary text-white border-dark shadow-neo-sm'
                : 'bg-white text-dark/70 border-transparent hover:border-dark/30 hover:text-dark'
            }`}
          >
            {alb.title} ({alb.images?.length || 0})
          </button>
        ))}
      </div>

      {/* Selected Album Details */}
      {selectedAlbum && (
        <div className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-6 border-b-2 border-dark/15">
            <div>
              <h2 className="text-xl font-black text-dark uppercase">{selectedAlbum.title}</h2>
              <p className="text-xs text-dark/70 font-medium mt-0.5">{selectedAlbum.description}</p>
            </div>
            <button
              onClick={() => handleDeleteAlbum(selectedAlbum._id, selectedAlbum.title)}
              className="text-red-600 hover:text-red-800 text-xs font-bold flex items-center gap-1 self-start sm:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Album</span>
            </button>
          </div>

          {/* Photo Grid */}
          {(!selectedAlbum.images || selectedAlbum.images.length === 0) ? (
            <div className="text-center py-12 text-dark/60 text-xs font-bold">
              No photos in this album yet. Click "Add Photo to Album" above.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {selectedAlbum.images.map((img) => (
                <div
                  key={img._id}
                  className="bg-bg-offwhite border-2 border-dark rounded-xl overflow-hidden shadow-neo-sm group relative flex flex-col"
                >
                  <div className="h-44 w-full overflow-hidden bg-dark/5 relative">
                    <img
                      src={img.imageUrl}
                      alt={img.caption || 'Event photo'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <button
                      onClick={() => handleDeletePhoto(img._id)}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-red-600 text-white border border-dark opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      title="Delete Photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-3 bg-white border-t border-dark/10">
                    <div className="font-bold text-xs text-dark truncate">
                      {img.caption || 'Community Moment'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Album Modal */}
      {isAlbumModalOpen && (
        <div className="fixed inset-0 z-50 bg-dark/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border-4 border-dark rounded-3xl max-w-md w-full p-6 shadow-neo-lg animate-fade-in">
            <div className="flex justify-between items-center mb-4 pb-2 border-b-2 border-dark">
              <span className="text-xs font-black uppercase tracking-wider text-primary">New Album</span>
              <button
                onClick={() => setIsAlbumModalOpen(false)}
                className="p-1 rounded-lg border border-dark hover:bg-bg-offwhite"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAlbum} className="space-y-4">
              <div>
                <label className="block text-[11px] font-black uppercase text-dark mb-1">
                  Album Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AWS Cloud Quest 2026"
                  value={albumForm.title}
                  onChange={(e) => setAlbumForm({ ...albumForm, title: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-dark mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Event workshop highlights, speaker sessions..."
                  value={albumForm.description}
                  onChange={(e) => setAlbumForm({ ...albumForm, description: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl p-2.5 text-xs font-bold text-dark"
                ></textarea>
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-dark mb-1">
                  Cover Image URL
                </label>
                <input
                  type="text"
                  placeholder="https://images.unsplash.com/..."
                  value={albumForm.coverImage}
                  onChange={(e) => setAlbumForm({ ...albumForm, coverImage: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAlbumModalOpen(false)}
                  className="px-3 py-1.5 bg-bg-offwhite border border-dark rounded-lg text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 bg-primary text-white border-2 border-dark rounded-lg text-xs font-black uppercase shadow-neo-sm cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create Album'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Photo Modal */}
      {isPhotoModalOpen && (
        <div className="fixed inset-0 z-50 bg-dark/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border-4 border-dark rounded-3xl max-w-md w-full p-6 shadow-neo-lg animate-fade-in">
            <div className="flex justify-between items-center mb-4 pb-2 border-b-2 border-dark">
              <span className="text-xs font-black uppercase tracking-wider text-primary">
                Add Photo to {selectedAlbum?.title}
              </span>
              <button
                onClick={() => setIsPhotoModalOpen(false)}
                className="p-1 rounded-lg border border-dark hover:bg-bg-offwhite"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddPhoto} className="space-y-4">
              <div>
                <label className="block text-[11px] font-black uppercase text-dark mb-1">
                  Image Direct URL *
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://images.unsplash.com/..."
                  value={photoForm.imageUrl}
                  onChange={(e) => setPhotoForm({ ...photoForm, imageUrl: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-dark mb-1">
                  Photo Caption
                </label>
                <input
                  type="text"
                  placeholder="e.g. Participants building VPC architectures"
                  value={photoForm.caption}
                  onChange={(e) => setPhotoForm({ ...photoForm, caption: e.target.value })}
                  className="w-full bg-bg-offwhite border-2 border-dark rounded-xl px-3 py-2 text-xs font-bold text-dark"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPhotoModalOpen(false)}
                  className="px-3 py-1.5 bg-bg-offwhite border border-dark rounded-lg text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 bg-primary text-white border-2 border-dark rounded-lg text-xs font-black uppercase shadow-neo-sm cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Adding...' : 'Add Photo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminGallery;

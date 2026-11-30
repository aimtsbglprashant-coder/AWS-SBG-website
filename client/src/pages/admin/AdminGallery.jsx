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

export const AdminGallery = () => {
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
    if (!albumForm.title.trim()) {
      setError('Album title is required');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const res = await api.post('/api/gallery/admin/albums', albumForm);
      if (res.data?.success) {
        setSuccess(`Album "${albumForm.title}" created successfully`);
        setIsAlbumModalOpen(false);
        setAlbumForm({ title: '', description: '', coverImage: '', tags: 'AWS Cloud Quest, Workshop, AIMT' });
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
    if (!photoForm.imageUrl.trim() || !selectedAlbum) {
      setError('Please provide a valid image URL');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const res = await api.post(`/api/gallery/admin/albums/${selectedAlbum._id}/images`, photoForm);
      if (res.data?.success) {
        setSuccess('Image added to album archive');
        setIsPhotoModalOpen(false);
        setPhotoForm({ imageUrl: '', caption: '', takenAt: '' });
        fetchAlbums();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add image');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAlbum = async (id, title) => {
    if (!window.confirm(`Delete album "${title}" and all its photos?`)) return;
    try {
      const res = await api.delete(`/api/gallery/admin/albums/${id}`);
      if (res.data?.success) {
        setSuccess(`Album "${title}" deleted.`);
        setSelectedAlbum(null);
        fetchAlbums();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete album');
    }
  };

  const handleDeletePhoto = async (photoId) => {
    if (!window.confirm('Delete this photograph?')) return;
    try {
      const res = await api.delete(`/api/gallery/admin/images/${photoId}`);
      if (res.data?.success) {
        setSuccess('Photograph removed.');
        fetchAlbums();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete image');
    }
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
            Visual Curations
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight mt-1">
            Event Photo Gallery
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Organize campus workshop albums, technical photo showcases, and builder archives.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAlbumModalOpen(true)}
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[#FF9800]" />
            <span>New Album</span>
          </button>
          <button
            onClick={() => setIsPhotoModalOpen(true)}
            disabled={!selectedAlbum}
            className="btn-primary py-2 px-3 text-xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Photo</span>
          </button>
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

      {/* Main Albums & Photos Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left: Album Directory (Col 1-4) */}
        <div className="lg:col-span-4 bg-[#1B2230] border border-white/15 p-4 space-y-3">
          <h3 className="text-xs uppercase font-bold text-white flex items-center gap-2 border-b border-white/10 pb-2">
            <span>Published Albums ({albums.length})</span>
          </h3>

          {loading ? (
            <div className="p-4 text-center text-text-muted">Loading albums...</div>
          ) : albums.length === 0 ? (
            <div className="p-4 text-center text-text-muted">No albums created yet.</div>
          ) : (
            <div className="space-y-2">
              {albums.map((alb) => (
                <div
                  key={alb._id}
                  onClick={() => setSelectedAlbum(alb)}
                  className={`p-3 border transition-colors cursor-pointer flex items-center justify-between ${
                    selectedAlbum?._id === alb._id
                      ? 'bg-[#11151D] border-[#A855F7] text-white font-bold'
                      : 'bg-[#11151D]/50 border-white/10 text-text-secondary hover:text-white hover:border-white/20'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <h4 className="uppercase truncate text-xs">{alb.title}</h4>
                    <p className="text-[10px] text-text-muted">{alb.images?.length || 0} photos</p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteAlbum(alb._id, alb.title); }}
                    className="p-1 hover:text-red-400 ml-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Album Photographs Grid (Col 5-12) */}
        <div className="lg:col-span-8 bg-[#1B2230] border border-white/15 p-6 space-y-4">
          {selectedAlbum ? (
            <>
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div>
                  <h3 className="font-bold text-base text-white uppercase">{selectedAlbum.title}</h3>
                  <p className="text-xs text-text-secondary">{selectedAlbum.description || 'Archive collection'}</p>
                </div>
                <button
                  onClick={() => setIsPhotoModalOpen(true)}
                  className="btn-primary py-1.5 px-3 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Photo</span>
                </button>
              </div>

              {(!selectedAlbum.images || selectedAlbum.images.length === 0) ? (
                <div className="p-8 text-center text-text-muted">
                  No images in this album. Click "Add Photo" to upload one.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {selectedAlbum.images.map((img) => (
                    <div
                      key={img._id}
                      className="group bg-[#11151D] border border-white/15 overflow-hidden aspect-video relative"
                    >
                      <img
                        src={img.imageUrl}
                        alt={img.caption || 'Gallery photo'}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
                        <button
                          onClick={() => handleDeletePhoto(img._id)}
                          className="p-1.5 bg-red-600 text-white rounded"
                          title="Delete photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="p-8 text-center text-text-muted">
              Select an album from the left to view and manage its photographs.
            </div>
          )}
        </div>

      </div>

      {/* CREATE ALBUM MODAL */}
      {isAlbumModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 sm:p-8 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-bold text-sm text-white uppercase">Create Event Album</h2>
              <button onClick={() => setIsAlbumModalOpen(false)}><X className="w-4 h-4 text-text-muted" /></button>
            </div>

            <form onSubmit={handleCreateAlbum} className="space-y-4">
              <div>
                <label className="block uppercase text-text-secondary mb-1">Album Title *</label>
                <input
                  type="text"
                  required
                  value={albumForm.title}
                  onChange={(e) => setAlbumForm({ ...albumForm, title: e.target.value })}
                  placeholder="e.g. AWS Cloud Quest 2026"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div>
                <label className="block uppercase text-text-secondary mb-1">Cover Image URL</label>
                <input
                  type="url"
                  value={albumForm.coverImage}
                  onChange={(e) => setAlbumForm({ ...albumForm, coverImage: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div>
                <label className="block uppercase text-text-secondary mb-1">Description</label>
                <textarea
                  rows={2}
                  value={albumForm.description}
                  onChange={(e) => setAlbumForm({ ...albumForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7] resize-none"
                />
              </div>

              <div className="pt-2 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAlbumModalOpen(false)}
                  className="btn-secondary py-2 px-4 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary py-2 px-5 text-xs"
                >
                  {submitting ? 'Creating...' : 'Create Album'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD PHOTO MODAL */}
      {isPhotoModalOpen && selectedAlbum && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 sm:p-8 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-bold text-sm text-white uppercase">Add Photograph</h2>
              <button onClick={() => setIsPhotoModalOpen(false)}><X className="w-4 h-4 text-text-muted" /></button>
            </div>

            <form onSubmit={handleAddPhoto} className="space-y-4">
              <div>
                <label className="block uppercase text-text-secondary mb-1">Image URL *</label>
                <input
                  type="url"
                  required
                  value={photoForm.imageUrl}
                  onChange={(e) => setPhotoForm({ ...photoForm, imageUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div>
                <label className="block uppercase text-text-secondary mb-1">Caption / Description</label>
                <input
                  type="text"
                  value={photoForm.caption}
                  onChange={(e) => setPhotoForm({ ...photoForm, caption: e.target.value })}
                  placeholder="Hands-on terminal session at Lab 3"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div className="pt-2 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsPhotoModalOpen(false)}
                  className="btn-secondary py-2 px-4 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary py-2 px-5 text-xs"
                >
                  {submitting ? 'Adding...' : 'Save Photograph'}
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

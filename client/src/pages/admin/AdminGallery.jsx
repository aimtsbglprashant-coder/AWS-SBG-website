import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Upload,
  FolderPlus,
  Calendar,
  Link2,
  Loader2,
  Edit2,
  Star
} from 'lucide-react';
import api from '../../api/axios';
import { ImageUploadField } from '../../components/common/ImageUploadField';
import { optimizeImageUrl } from '../../utils/imageOptimize';

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB per photo
const MAX_BATCH_FILES = 50;
const UPLOAD_CONCURRENCY = 3;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif'
]);

const formatBytes = (bytes) => {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const createQueueId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export const AdminGallery = () => {
  const [albums, setAlbums] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Create / Edit Album Modal
  const [isAlbumModalOpen, setIsAlbumModalOpen] = useState(false);
  const [editingAlbumId, setEditingAlbumId] = useState(null);
  const [albumForm, setAlbumForm] = useState({
    title: '',
    description: '',
    eventId: '',
    coverImage: '',
    category: 'Workshop'
  });

  // Multi-photo Upload Modal
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [photoQueue, setPhotoQueue] = useState([]); // [{ id, file, previewUrl, name, size, caption, uploadedUrl, progress, status, error }]
  const [sharedCaption, setSharedCaption] = useState('');
  const [manualUrlInput, setManualUrlInput] = useState('');
  const [dragging, setDragging] = useState(false);
  const [modalError, setModalError] = useState('');
  const [uploadingBatch, setUploadingBatch] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);
  const queueRef = useRef([]);

  useEffect(() => {
    queueRef.current = photoQueue;
  }, [photoQueue]);

  useEffect(() => {
    return () => {
      queueRef.current.forEach((item) => {
        if (item.previewUrl && item.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(item.previewUrl);
        }
      });
    };
  }, []);

  const fetchAlbums = async (preferredAlbumId = null) => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/gallery/admin/albums');
      if (res.data?.success) {
        const albs = res.data.albums || [];
        setAlbums(albs);
        const targetId = preferredAlbumId || selectedAlbum?._id;
        if (targetId) {
          const updated = albs.find((a) => a._id === targetId);
          setSelectedAlbum(updated || albs[0] || null);
        } else {
          setSelectedAlbum(albs[0] || null);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load gallery albums');
    } finally {
      setLoading(false);
    }
  };

  const fetchEvents = async () => {
    try {
      const res = await api.get('/api/events/admin/all');
      if (res.data?.events) {
        setEvents(res.data.events);
      }
    } catch {
      // Non-blocking: album creation still works without event dropdown
    }
  };

  useEffect(() => {
    fetchAlbums();
    fetchEvents();
  }, []);

  const clearPhotoQueue = () => {
    setPhotoQueue((prev) => {
      prev.forEach((item) => {
        if (item.previewUrl && item.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(item.previewUrl);
        }
      });
      return [];
    });
    setSharedCaption('');
    setManualUrlInput('');
    setModalError('');
  };

  const openPhotoModal = () => {
    if (!selectedAlbum) return;
    clearPhotoQueue();
    setIsPhotoModalOpen(true);
  };

  const closePhotoModal = () => {
    if (uploadingBatch) return;
    clearPhotoQueue();
    setIsPhotoModalOpen(false);
  };

  const handleEventSelect = (eventId) => {
    if (!eventId) {
      setAlbumForm((prev) => ({ ...prev, eventId: '' }));
      return;
    }
    const ev = events.find((item) => item._id === eventId);
    if (!ev) return;
    setAlbumForm((prev) => ({
      ...prev,
      eventId,
      title: prev.title.trim() ? prev.title : ev.title,
      coverImage: prev.coverImage.trim() ? prev.coverImage : ev.coverImage || ev.innerPosterImage || '',
      category: ev.eventMode || prev.category
    }));
  };

  const openCreateAlbumModal = () => {
    setEditingAlbumId(null);
    setAlbumForm({ title: '', description: '', eventId: '', coverImage: '', category: 'Workshop' });
    setIsAlbumModalOpen(true);
  };

  const openEditAlbumModal = (alb) => {
    if (!alb) return;
    setEditingAlbumId(alb._id);
    setAlbumForm({
      title: alb.title || '',
      description: alb.description || '',
      eventId: alb.eventId?._id || alb.eventId || '',
      coverImage: alb.coverImage || '',
      category: alb.category || 'Workshop'
    });
    setIsAlbumModalOpen(true);
  };

  const handleSaveAlbum = async (e) => {
    e.preventDefault();
    if (!albumForm.title.trim()) {
      setError('Album title is required');
      return;
    }

    const payload = {
      title: albumForm.title.trim(),
      description: albumForm.description.trim(),
      eventId: albumForm.eventId || null,
      coverImage: albumForm.coverImage.trim(),
      category: albumForm.category || 'Workshop'
    };

    try {
      setSubmitting(true);
      setError('');
      if (editingAlbumId) {
        const res = await api.put(`/api/gallery/admin/albums/${editingAlbumId}`, payload);
        if (res.data?.success) {
          setSuccess(`Updated album & cover image for "${payload.title}".`);
          setIsAlbumModalOpen(false);
          setEditingAlbumId(null);
          await fetchAlbums(editingAlbumId);
        }
      } else {
        const res = await api.post('/api/gallery/admin/albums', payload);
        if (res.data?.success) {
          const createdId = res.data.album?._id;
          setSuccess(`Album "${payload.title}" created successfully.`);
          setIsAlbumModalOpen(false);
          setAlbumForm({ title: '', description: '', eventId: '', coverImage: '', category: 'Workshop' });
          await fetchAlbums(createdId);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save album');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetPhotoAsCover = async (imageUrl) => {
    if (!selectedAlbum || !imageUrl) return;
    try {
      setError('');
      const res = await api.put(`/api/gallery/admin/albums/${selectedAlbum._id}`, {
        coverImage: imageUrl
      });
      if (res.data?.success) {
        setSuccess(`Updated cover image for "${selectedAlbum.title}".`);
        await fetchAlbums(selectedAlbum._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update album cover image');
    }
  };

  const enqueueFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    setModalError('');
    const rejected = [];
    const nextItems = [];

    const availableSlots = MAX_BATCH_FILES - photoQueue.length;
    if (availableSlots <= 0) {
      setModalError(`Maximum ${MAX_BATCH_FILES} photos can be queued at once.`);
      return;
    }

    incoming.slice(0, availableSlots).forEach((file) => {
      const mime = (file.type || '').toLowerCase();
      if (!ALLOWED_MIME_TYPES.has(mime)) {
        rejected.push(`${file.name} (unsupported type)`);
        return;
      }
      if (file.size <= 0 || file.size > MAX_BYTES) {
        rejected.push(`${file.name} (exceeds 5 MB)`);
        return;
      }
      nextItems.push({
        id: createQueueId(),
        file,
        previewUrl: URL.createObjectURL(file),
        name: file.name,
        size: file.size,
        caption: '',
        uploadedUrl: '',
        progress: 0,
        status: 'pending', // 'pending' | 'uploading' | 'uploaded' | 'error'
        error: ''
      });
    });

    if (incoming.length > availableSlots) {
      rejected.push(`${incoming.length - availableSlots} file(s) skipped (max ${MAX_BATCH_FILES} per batch)`);
    }

    if (rejected.length > 0) {
      setModalError(`Skipped: ${rejected.join(', ')}`);
    }

    if (nextItems.length > 0) {
      setPhotoQueue((prev) => [...prev, ...nextItems]);
    }
  };

  const handleAddManualUrl = () => {
    const cleanUrl = manualUrlInput.trim();
    if (!cleanUrl) return;
    if (!/^https?:\/\/.+/i.test(cleanUrl)) {
      setModalError('Please enter a valid http:// or https:// image URL.');
      return;
    }
    if (photoQueue.length >= MAX_BATCH_FILES) {
      setModalError(`Maximum ${MAX_BATCH_FILES} photos can be queued at once.`);
      return;
    }
    setModalError('');
    setPhotoQueue((prev) => [
      ...prev,
      {
        id: createQueueId(),
        file: null,
        previewUrl: cleanUrl,
        name: 'External image URL',
        size: 0,
        caption: '',
        uploadedUrl: cleanUrl,
        progress: 100,
        status: 'uploaded',
        error: ''
      }
    ]);
    setManualUrlInput('');
  };

  const removeQueueItem = (id) => {
    setPhotoQueue((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl && target.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const updateItemCaption = (id, caption) => {
    setPhotoQueue((prev) => prev.map((item) => (item.id === id ? { ...item, caption } : item)));
  };

  const uploadSingleFileToCloudinary = async (item) => {
    const updateItem = (patch) => {
      setPhotoQueue((prev) =>
        prev.map((entry) => (entry.id === item.id ? { ...entry, ...patch } : entry))
      );
    };

    try {
      updateItem({ status: 'uploading', progress: 5, error: '' });

      const sigRes = await api.post('/api/uploads/cloudinary/signature', {
        folderKey: 'events',
        mimeType: item.file.type,
        fileSize: item.file.size,
        filename: item.file.name
      });

      if (!sigRes.data?.success) {
        throw new Error(sigRes.data?.message || 'Could not authorize upload.');
      }

      const { signature, timestamp, apiKey, folder, allowedFormats, uploadUrl } = sigRes.data;

      const formData = new FormData();
      formData.append('file', item.file);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('signature', signature);
      formData.append('folder', folder);
      if (allowedFormats) {
        formData.append('allowed_formats', allowedFormats);
      }

      const cloudRes = await axios.post(uploadUrl, formData, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const pct = Math.min(99, Math.round((progressEvent.loaded * 100) / progressEvent.total));
            updateItem({ progress: pct });
          }
        }
      });

      const secureUrl = cloudRes.data?.secure_url;
      if (!secureUrl) {
        throw new Error('Cloudinary did not return an image URL.');
      }

      updateItem({ status: 'uploaded', progress: 100, uploadedUrl: secureUrl, error: '' });
      return { id: item.id, ok: true, imageUrl: secureUrl, caption: item.caption };
    } catch (err) {
      const msg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Upload failed';
      updateItem({ status: 'error', progress: 0, error: msg });
      return { id: item.id, ok: false, error: msg };
    }
  };

  const handleSaveBatchPhotos = async (e) => {
    e.preventDefault();
    if (!selectedAlbum) return;
    if (photoQueue.length === 0) {
      setModalError('Select one or more photos or add an image URL first.');
      return;
    }

    setUploadingBatch(true);
    setModalError('');
    setError('');

    try {
      const currentItems = [...photoQueue];
      const alreadyUploaded = currentItems
        .filter((item) => item.uploadedUrl)
        .map((item) => ({
          id: item.id,
          imageUrl: item.uploadedUrl,
          caption: item.caption
        }));

      const toUpload = currentItems.filter((item) => !item.uploadedUrl && item.file);
      const uploadResults = [...alreadyUploaded];
      let failedCount = 0;

      // Upload queued files with bounded concurrency
      for (let i = 0; i < toUpload.length; i += UPLOAD_CONCURRENCY) {
        const chunk = toUpload.slice(i, i + UPLOAD_CONCURRENCY);
        const results = await Promise.all(chunk.map((item) => uploadSingleFileToCloudinary(item)));
        results.forEach((res) => {
          if (res.ok) {
            uploadResults.push({
              id: res.id,
              imageUrl: res.imageUrl,
              caption: res.caption
            });
          } else {
            failedCount += 1;
          }
        });
      }

      if (uploadResults.length === 0) {
        setModalError('All photo uploads failed. Check each item message and try again.');
        return;
      }

      const payloadImages = uploadResults.map((item) => ({
        imageUrl: item.imageUrl,
        caption: (item.caption || sharedCaption || '').trim()
      }));

      const res = await api.post(`/api/gallery/admin/albums/${selectedAlbum._id}/images/bulk`, {
        images: payloadImages
      });

      if (res.data?.success) {
        const savedIds = new Set(uploadResults.map((r) => r.id));
        const savedCount = res.data.count || payloadImages.length;

        if (failedCount > 0) {
          // Keep failed items so admin can retry without re-uploading already saved photos
          setPhotoQueue((prev) => {
            prev.forEach((item) => {
              if (savedIds.has(item.id) && item.previewUrl?.startsWith('blob:')) {
                URL.revokeObjectURL(item.previewUrl);
              }
            });
            return prev.filter((item) => !savedIds.has(item.id));
          });
          setModalError(
            `${savedCount} photo(s) saved, but ${failedCount} failed to upload. You can retry the remaining items or remove them.`
          );
          await fetchAlbums(selectedAlbum._id);
        } else {
          setSuccess(
            `Added ${savedCount} photograph${savedCount === 1 ? '' : 's'} to "${selectedAlbum.title}".`
          );
          clearPhotoQueue();
          setIsPhotoModalOpen(false);
          await fetchAlbums(selectedAlbum._id);
        }
      }
    } catch (err) {
      setModalError(err.response?.data?.message || 'Failed to save uploaded photos to album.');
    } finally {
      setUploadingBatch(false);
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
        fetchAlbums(selectedAlbum?._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete image');
    }
  };

  return (
    <div className="space-y-6 font-sans text-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-xs text-[#A855F7] font-semibold">Visual curations</span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Event photo gallery
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Create albums per event and upload single or multiple campus workshop photographs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={openCreateAlbumModal}
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[#FF9800]" />
            <span>New album</span>
          </button>
          <button
            onClick={openPhotoModal}
            disabled={!selectedAlbum}
            className="btn-primary py-2 px-3 text-xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload photos</span>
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
          <h3 className="font-display text-xs font-bold text-white flex items-center gap-2 border-b border-white/10 pb-2">
            <span>Published albums ({albums.length})</span>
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
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h4 className="font-display truncate text-xs font-semibold">{alb.title}</h4>
                    <div className="flex items-center gap-2 text-xs text-text-muted font-normal">
                      <span>{alb.images?.length ?? alb.imageCount ?? 0} photos</span>
                      {alb.eventId?.title && (
                        <span className="text-[#A855F7] truncate">• {alb.eventId.title}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditAlbumModal(alb);
                      }}
                      className="p-1 hover:text-[#A855F7]"
                      title="Edit album & cover image"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteAlbum(alb._id, alb.title);
                      }}
                      className="p-1 hover:text-red-400"
                      title="Delete album"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Album Photographs Grid (Col 5-12) */}
        <div className="lg:col-span-8 bg-[#1B2230] border border-white/15 p-6 space-y-4">
          {selectedAlbum ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div className="flex items-center gap-3 min-w-0">
                  {selectedAlbum.coverImage && (
                    <div className="w-20 h-12 bg-[#11151D] border border-white/15 overflow-hidden shrink-0">
                      <img
                        src={optimizeImageUrl(selectedAlbum.coverImage, { width: 480, crop: 'limit' })}
                        alt={`${selectedAlbum.title} cover`}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display font-bold text-base text-white truncate">
                        {selectedAlbum.title}
                      </h3>
                      {selectedAlbum.eventId?.title && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#A855F7]/15 border border-[#A855F7]/40 text-[#A855F7] text-xs font-medium">
                          <Calendar className="w-3 h-3" />
                          <span>{selectedAlbum.eventId.title}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-text-secondary">
                      {selectedAlbum.description || 'Archive collection'} • {selectedAlbum.images?.length || 0} photographs
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditAlbumModal(selectedAlbum)}
                    className="btn-secondary py-1.5 px-3 text-xs flex items-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-[#FF9800]" />
                    <span>{selectedAlbum.coverImage ? 'Change cover' : 'Add cover'}</span>
                  </button>
                  <button
                    onClick={openPhotoModal}
                    className="btn-primary py-1.5 px-3 text-xs flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Upload photos</span>
                  </button>
                </div>
              </div>

              {!selectedAlbum.images || selectedAlbum.images.length === 0 ? (
                <div className="p-10 border border-dashed border-white/15 bg-[#11151D]/50 text-center space-y-3">
                  <ImageIcon className="w-8 h-8 text-[#A855F7] mx-auto opacity-80" />
                  <p className="text-text-secondary">
                    No photographs in this album yet. Select multiple photos at once to upload them together.
                  </p>
                  <button
                    onClick={openPhotoModal}
                    className="btn-primary py-2 px-4 text-xs inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Select multiple photos</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {selectedAlbum.images.map((img) => (
                    <div
                      key={img._id}
                      className="group bg-[#11151D] border border-white/15 overflow-hidden aspect-video relative"
                    >
                      <img
                        src={optimizeImageUrl(img.imageUrl, { width: 600, crop: 'limit' })}
                        alt={img.caption || 'Gallery photo'}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      {img.caption && (
                        <div className="absolute inset-x-0 bottom-0 bg-black/75 px-2.5 py-1.5 text-xs text-white truncate">
                          {img.caption}
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
                        <button
                          type="button"
                          onClick={() => handleSetPhotoAsCover(img.imageUrl)}
                          className={`p-1.5 text-white transition-colors ${
                            selectedAlbum.coverImage === img.imageUrl
                              ? 'bg-[#A855F7]'
                              : 'bg-[#1B2230] hover:bg-[#A855F7]'
                          }`}
                          title={
                            selectedAlbum.coverImage === img.imageUrl
                              ? 'Current album cover'
                              : 'Set as album cover image'
                          }
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(img._id)}
                          className="p-1.5 bg-red-600 text-white hover:bg-red-500 transition-colors"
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
              Select an album from the left or create a new event album to upload photographs.
            </div>
          )}
        </div>
      </div>

      {/* CREATE / EDIT ALBUM MODAL */}
      {isAlbumModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#1B2230] border border-white/20 p-6 sm:p-8 max-w-md w-full space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-display font-bold text-base text-white">
                {editingAlbumId ? 'Edit event album & cover' : 'Create event album'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsAlbumModalOpen(false);
                  setEditingAlbumId(null);
                }}
              >
                <X className="w-4 h-4 text-text-muted" />
              </button>
            </div>

            <form onSubmit={handleSaveAlbum} className="space-y-4">
              {events.length > 0 && (
                <div>
                  <label className="block font-medium text-text-secondary mb-1">
                    Link to event (optional)
                  </label>
                  <select
                    value={albumForm.eventId}
                    onChange={(e) => handleEventSelect(e.target.value)}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  >
                    <option value="">-- Standalone gallery album --</option>
                    {events.map((ev) => (
                      <option key={ev._id} value={ev._id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-text-secondary mb-1">Album title *</label>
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
                  <label className="block font-medium text-text-secondary mb-1">Category</label>
                  <input
                    type="text"
                    value={albumForm.category}
                    onChange={(e) => setAlbumForm({ ...albumForm, category: e.target.value })}
                    placeholder="Workshop"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
              </div>

              <ImageUploadField
                label="Album cover image"
                hint="1280 × 720 px (16:9) • max 5 MB"
                folderKey="banners"
                value={albumForm.coverImage}
                onChange={(url) => setAlbumForm((prev) => ({ ...prev, coverImage: url }))}
                placeholder="https://res.cloudinary.com/... or https://..."
                previewLayout="wide-2-1"
              />

              <div>
                <label className="block font-medium text-text-secondary mb-1">Description</label>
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
                  onClick={() => {
                    setIsAlbumModalOpen(false);
                    setEditingAlbumId(null);
                  }}
                  className="btn-secondary py-2 px-4 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary py-2 px-5 text-xs"
                >
                  {submitting
                    ? editingAlbumId
                      ? 'Saving...'
                      : 'Creating...'
                    : editingAlbumId
                      ? 'Save album & cover'
                      : 'Create album'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MULTI-PHOTO UPLOAD MODAL */}
      {isPhotoModalOpen && selectedAlbum && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#1B2230] border border-white/20 p-6 sm:p-7 max-w-2xl w-full space-y-4 my-auto max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 shrink-0">
              <div>
                <h2 className="font-display font-bold text-base text-white">
                  Upload photos to "{selectedAlbum.title}"
                </h2>
                <p className="text-xs text-text-secondary mt-0.5">
                  Select multiple photos at once (up to {MAX_BATCH_FILES} per batch, 5 MB max each).
                </p>
              </div>
              <button
                type="button"
                disabled={uploadingBatch}
                onClick={closePhotoModal}
                className="text-text-muted hover:text-white disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBatchPhotos} className="space-y-4 overflow-y-auto pr-1 flex-1">
              {/* Drag & Drop Multi-File Picker */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!uploadingBatch) setDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDragging(false);
                  if (!uploadingBatch && e.dataTransfer?.files?.length) {
                    enqueueFiles(e.dataTransfer.files);
                  }
                }}
                className={`border border-dashed p-5 transition-colors text-center space-y-2 ${
                  dragging
                    ? 'border-[#A855F7] bg-[#A855F7]/10'
                    : 'border-white/25 bg-[#11151D] hover:border-white/40'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      enqueueFiles(e.target.files);
                      e.target.value = '';
                    }
                  }}
                />
                <Upload className="w-6 h-6 text-[#A855F7] mx-auto" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-white">
                    {dragging ? 'Drop photos here' : 'Drag & drop multiple event photos here'}
                  </p>
                  <p className="text-xs text-text-muted">
                    JPEG, PNG, WebP, GIF • Stored securely in{' '}
                    <span className="text-text-secondary">aws-sbg/events</span>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={uploadingBatch}
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-secondary py-1.5 px-4 text-xs inline-flex items-center gap-1.5 mt-1"
                >
                  <Plus className="w-3.5 h-3.5 text-[#A855F7]" />
                  <span>Select multiple photos</span>
                </button>
              </div>

              {modalError && (
                <div className="p-2.5 bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Shared Caption + Manual URL Fallback */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-text-secondary mb-1">
                    Default caption for batch (optional)
                  </label>
                  <input
                    type="text"
                    disabled={uploadingBatch}
                    value={sharedCaption}
                    onChange={(e) => setSharedCaption(e.target.value)}
                    placeholder="e.g. Hands-on workshop at Lab 3"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-text-secondary mb-1">
                    Or add image by URL (optional)
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Link2 className="w-3.5 h-3.5 text-text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="url"
                        disabled={uploadingBatch}
                        value={manualUrlInput}
                        onChange={(e) => setManualUrlInput(e.target.value)}
                        placeholder="https://..."
                        className="w-full pl-8 pr-2.5 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={uploadingBatch || !manualUrlInput.trim()}
                      onClick={handleAddManualUrl}
                      className="btn-secondary px-3 py-2 text-xs disabled:opacity-40"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Selected Photo Queue Previews */}
              {photoQueue.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      Selected photos ({photoQueue.length})
                    </span>
                    {!uploadingBatch && (
                      <button
                        type="button"
                        onClick={clearPhotoQueue}
                        className="text-text-muted hover:text-red-400"
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {photoQueue.map((item) => (
                      <div
                        key={item.id}
                        className="bg-[#11151D] border border-white/15 p-2.5 space-y-2"
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="w-16 h-12 bg-[#171C26] border border-white/10 overflow-hidden shrink-0">
                            <img
                              src={item.previewUrl}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-white truncate" title={item.name}>
                                {item.name}
                              </p>
                              {!uploadingBatch && (
                                <button
                                  type="button"
                                  onClick={() => removeQueueItem(item.id)}
                                  className="text-text-muted hover:text-red-400 shrink-0"
                                  title="Remove"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            <div className="flex items-center justify-between text-xs text-text-muted">
                              <span>{item.size ? formatBytes(item.size) : 'External URL'}</span>
                              <span
                                className={
                                  item.status === 'uploaded'
                                    ? 'text-emerald-400 font-semibold'
                                    : item.status === 'error'
                                      ? 'text-red-400 font-semibold'
                                      : item.status === 'uploading'
                                        ? 'text-[#A855F7] font-semibold'
                                        : 'text-text-secondary'
                                }
                              >
                                {item.status === 'uploading'
                                  ? `Uploading ${item.progress}%`
                                  : item.status === 'uploaded'
                                    ? 'Uploaded'
                                    : item.status === 'error'
                                      ? 'Failed'
                                      : 'Ready'}
                              </span>
                            </div>
                            {item.status === 'uploading' && (
                              <div className="w-full h-1 bg-[#1B2230] overflow-hidden">
                                <div
                                  className="h-full bg-[#A855F7] transition-all duration-150"
                                  style={{ width: `${item.progress}%` }}
                                />
                              </div>
                            )}
                            {item.error && (
                              <p className="text-xs text-red-400 break-words">{item.error}</p>
                            )}
                          </div>
                        </div>

                        <input
                          type="text"
                          disabled={uploadingBatch}
                          value={item.caption}
                          onChange={(e) => updateItemCaption(item.id, e.target.value)}
                          placeholder="Photo caption (optional)"
                          className="w-full px-2.5 py-1.5 text-xs bg-[#171C26] border border-white/10 text-white focus:outline-none focus:border-[#A855F7]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3 shrink-0">
                <span className="text-xs text-text-muted">
                  {photoQueue.length === 0
                    ? 'No photos queued yet'
                    : `${photoQueue.length} photo${photoQueue.length === 1 ? '' : 's'} ready to save`}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={uploadingBatch}
                    onClick={closePhotoModal}
                    className="btn-secondary py-2 px-4 text-xs disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploadingBatch || photoQueue.length === 0}
                    className="btn-primary py-2 px-5 text-xs flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {uploadingBatch && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>
                      {uploadingBatch
                        ? 'Uploading & saving...'
                        : `Upload & save ${photoQueue.length || ''} photo${photoQueue.length === 1 ? '' : 's'}`}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminGallery;
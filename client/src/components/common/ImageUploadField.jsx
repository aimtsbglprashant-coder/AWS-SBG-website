import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import {
  Upload,
  Image as ImageIcon,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Link2
} from 'lucide-react';
import api from '../../api/axios';

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif'
]);

/**
 * Reusable admin image upload & preview field backed by Cloudinary signed uploads.
 * Preserves manual URL input as fallback for full backward compatibility.
 */
export const ImageUploadField = ({
  label = 'Photo URL & live preview',
  hint = 'JPEG, PNG, WebP, GIF (max 5 MB)',
  folderKey = 'events',
  value = '',
  onChange,
  placeholder = 'https://res.cloudinary.com/... or external image URL',
  required = false,
  previewLayout = 'square' // 'square' | 'wide-3-1' | 'wide-2-1'
}) => {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [uploadedSuccess, setUploadedSuccess] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);

  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    setPreviewFailed(false);
  }, [value]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleFileUpload = async (file) => {
    if (!file) return;

    setErrorMsg('');
    setUploadedSuccess(false);

    if (!ALLOWED_MIME_TYPES.has((file.type || '').toLowerCase())) {
      setErrorMsg('Unsupported file format. Please select a JPEG, PNG, WebP, or GIF image.');
      return;
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      setErrorMsg('Image exceeds the 5 MB upload limit. Please compress or pick a smaller file.');
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setUploading(true);
    setProgress(5);

    try {
      // 1. Obtain short-lived allowlisted signature from backend (Admin JWT protected)
      const sigRes = await api.post(
        '/api/uploads/cloudinary/signature',
        {
          folderKey,
          mimeType: file.type,
          fileSize: file.size,
          filename: file.name
        },
        { signal: controller.signal }
      );

      if (!sigRes.data?.success) {
        throw new Error(sigRes.data?.message || 'Could not authorize image upload.');
      }

      const {
        signature,
        timestamp,
        apiKey,
        folder,
        allowedFormats,
        uploadUrl
      } = sigRes.data;

      // 2. Upload directly to Cloudinary using plain axios (no app auth headers)
      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('signature', signature);
      formData.append('folder', folder);
      if (allowedFormats) {
        formData.append('allowed_formats', allowedFormats);
      }

      const cloudRes = await axios.post(uploadUrl, formData, {
        signal: controller.signal,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const pct = Math.min(99, Math.round((progressEvent.loaded * 100) / progressEvent.total));
            setProgress(pct);
          }
        }
      });

      const secureUrl = cloudRes.data?.secure_url;
      if (!secureUrl) {
        throw new Error('Cloudinary did not return an image URL.');
      }

      setProgress(100);
      setUploadedSuccess(true);
      setPreviewFailed(false);
      onChange(secureUrl);
    } catch (err) {
      if (axios.isCancel(err) || err.name === 'CanceledError' || err.name === 'AbortError') {
        setErrorMsg('Upload cancelled.');
      } else {
        const backendMsg = err.response?.data?.error?.message || err.response?.data?.message;
        setErrorMsg(backendMsg || err.message || 'Image upload failed. Please try again.');
      }
    } finally {
      setUploading(false);
      abortControllerRef.current = null;
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleCancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (uploading) return;
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      handleFileUpload(droppedFile);
    }
  };

  const triggerPicker = () => {
    if (!uploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleRemove = () => {
    setErrorMsg('');
    setUploadedSuccess(false);
    setPreviewFailed(false);
    onChange('');
  };

  const hasImage = Boolean(value && value.trim());

  return (
    <div className="p-3 bg-[#11151D] border border-white/15 space-y-2.5 font-sans">
      {/* Header label & recommendation */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium text-text-secondary">
          {label} {required && <span className="text-[#A855F7]">*</span>}
        </span>
        {hint && <span className="text-[#A855F7] font-semibold">{hint}</span>}
      </div>

      {/* Drag & Drop + Upload Action Bar */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!uploading) setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragging(false);
        }}
        onDrop={handleDrop}
        className={`border border-dashed p-3 transition-colors ${
          dragging
            ? 'border-[#A855F7] bg-[#A855F7]/10'
            : 'border-white/20 bg-[#171C26] hover:border-white/35'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileUpload(file);
          }}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 bg-[#11151D] border border-white/15 flex items-center justify-center shrink-0">
              <ImageIcon className="w-4 h-4 text-[#A855F7]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-white truncate">
                {dragging
                  ? 'Drop image to upload'
                  : hasImage
                    ? 'Drag & drop or replace image'
                    : 'Drag & drop image here or browse device'}
              </p>
              <p className="text-xs text-text-muted">
                Stored securely in <span className="text-text-secondary">aws-sbg/{folderKey}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {uploading ? (
              <button
                type="button"
                onClick={handleCancelUpload}
                className="btn-secondary py-1.5 px-3 text-xs border-red-500/40 text-red-300 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={triggerPicker}
                  className="btn-primary py-1.5 px-3 text-xs"
                >
                  {hasImage ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Replace</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload image</span>
                    </>
                  )}
                </button>
                {hasImage && (
                  <button
                    type="button"
                    onClick={handleRemove}
                    className="btn-secondary py-1.5 px-2.5 text-xs hover:border-red-500/50 hover:text-red-300"
                    title="Remove image"
                    aria-label="Remove image"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Upload progress indicator */}
        {uploading && (
          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>Uploading to Cloudinary...</span>
              <span className="font-semibold text-[#A855F7]">{progress}%</span>
            </div>
            <div className="w-full h-1.5 bg-[#11151D] overflow-hidden">
              <div
                className="h-full bg-[#A855F7] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Feedback status banners */}
      {errorMsg && (
        <div className="p-2 bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {uploadedSuccess && !uploading && !errorMsg && (
        <div className="p-2 bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
          <span>Image uploaded and preview updated. Save the form to persist changes.</span>
        </div>
      )}

      {/* Preview + Manual URL fallback */}
      {previewLayout === 'square' ? (
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 bg-[#171C26] border border-white/15 overflow-hidden shrink-0 flex items-center justify-center">
            {hasImage && !previewFailed ? (
              <img
                src={value}
                alt="Live preview"
                className="w-full h-full object-cover"
                onError={() => setPreviewFailed(true)}
              />
            ) : (
              <span className="text-text-muted font-bold text-xs">
                {previewFailed ? 'Err' : '?'}
              </span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="relative">
              <Link2 className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                aria-label={label}
                required={required}
                value={value}
                onChange={(e) => {
                  setUploadedSuccess(false);
                  setErrorMsg('');
                  onChange(e.target.value);
                }}
                placeholder={placeholder}
                className="w-full pl-8 pr-3 py-2 text-xs bg-[#171C26] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="relative">
            <Link2 className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="url"
              aria-label={label}
              required={required}
              value={value}
              onChange={(e) => {
                setUploadedSuccess(false);
                setErrorMsg('');
                onChange(e.target.value);
              }}
              placeholder={placeholder}
              className="w-full pl-8 pr-3 py-2 text-xs bg-[#171C26] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
            />
          </div>
          {hasImage && (
            <div
              className={`${
                previewLayout === 'wide-3-1'
                  ? 'aspect-[3/1] max-h-24'
                  : 'aspect-[2/1] max-h-28'
              } bg-[#171C26] border border-white/10 overflow-hidden flex items-center justify-center`}
            >
              {!previewFailed ? (
                <img
                  src={value}
                  alt="Live preview"
                  className="w-full h-full object-cover"
                  onError={() => setPreviewFailed(true)}
                />
              ) : (
                <span className="text-xs text-text-muted">Unable to load preview for this URL</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ImageUploadField;

import { v2 as cloudinary } from 'cloudinary';
import path from 'path';

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export const CLOUDINARY_FOLDER_MAP = Object.freeze({
  team: 'aws-sbg/team',
  faculty: 'aws-sbg/faculty',
  events: 'aws-sbg/events',
  speakers: 'aws-sbg/speakers',
  achievements: 'aws-sbg/achievements',
  banners: 'aws-sbg/banners',
  reports: 'aws-sbg/reports'
});

const ALLOWED_FULL_FOLDERS = new Set(Object.values(CLOUDINARY_FOLDER_MAP));

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif'
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const ALLOWED_FORMATS = 'jpg,jpeg,png,webp,gif';

const createValidationError = (message, statusCode = 400) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

export const getCloudinaryCredentials = () => {
  let cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  let apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  let apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();

  if ((!cloudName || !apiKey || !apiSecret) && process.env.CLOUDINARY_URL) {
    try {
      const parsed = new URL(process.env.CLOUDINARY_URL.trim());
      if (parsed.protocol === 'cloudinary:') {
        cloudName = cloudName || decodeURIComponent(parsed.hostname || '');
        apiKey = apiKey || decodeURIComponent(parsed.username || '');
        apiSecret = apiSecret || decodeURIComponent(parsed.password || '');
      }
    } catch {
      // Ignore malformed CLOUDINARY_URL fallback
    }
  }

  return { cloudName, apiKey, apiSecret };
};

export const resolveAllowedFolder = (folderInput) => {
  if (!folderInput || typeof folderInput !== 'string') {
    throw createValidationError('Upload target folder key is required.');
  }
  const normalized = folderInput.trim().toLowerCase();
  if (CLOUDINARY_FOLDER_MAP[normalized]) {
    return CLOUDINARY_FOLDER_MAP[normalized];
  }
  if (ALLOWED_FULL_FOLDERS.has(normalized)) {
    return normalized;
  }
  throw createValidationError(
    'Invalid upload folder. Allowed targets: team, faculty, events, speakers, achievements, banners, reports.'
  );
};

export const validateUploadMetadata = ({ folderKey, folder, mimeType, fileSize, filename }) => {
  const resolvedFolder = resolveAllowedFolder(folderKey || folder);

  const normalizedMime = String(mimeType || '').trim().toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
    throw createValidationError(
      'Unsupported image type. Allowed formats: JPEG, PNG, WebP, or GIF.'
    );
  }

  if (filename) {
    const ext = path.extname(String(filename).trim().toLowerCase());
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw createValidationError(
        'Invalid file extension. Allowed extensions: .jpg, .jpeg, .png, .webp, .gif.'
      );
    }
  }

  const parsedSize = Number(fileSize);
  if (!Number.isFinite(parsedSize) || parsedSize <= 0) {
    throw createValidationError('A valid positive image file size is required.');
  }

  if (parsedSize > MAX_IMAGE_UPLOAD_BYTES) {
    throw createValidationError('Image file exceeds maximum allowed size of 5 MB.');
  }

  return {
    folder: resolvedFolder,
    mimeType: normalizedMime,
    fileSize: parsedSize
  };
};

export const cloudinaryService = {
  /**
   * Generate a short-lived Cloudinary signed upload payload restricted to an allowlist
   */
  generateSignedUploadPayload({ folderKey, folder, mimeType, fileSize, filename }) {
    const { folder: resolvedFolder } = validateUploadMetadata({
      folderKey,
      folder,
      mimeType,
      fileSize,
      filename
    });

    const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
    if (!cloudName || !apiKey || !apiSecret) {
      throw createValidationError(
        'Cloudinary media storage is not configured on the server.',
        503
      );
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true
    });

    const timestamp = Math.round(Date.now() / 1000);

    // Strictly sign only allowlisted Cloudinary upload parameters
    const paramsToSign = {
      allowed_formats: ALLOWED_FORMATS,
      folder: resolvedFolder,
      timestamp
    };

    const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

    return {
      signature,
      timestamp,
      cloudName,
      apiKey,
      folder: resolvedFolder,
      allowedFormats: ALLOWED_FORMATS,
      maxBytes: MAX_IMAGE_UPLOAD_BYTES,
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`
    };
  }
};

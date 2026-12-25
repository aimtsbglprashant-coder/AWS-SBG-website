import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Certificate } from '../models/Certificate.js';
import { Event } from '../models/Event.js';
import { certificateService } from '../services/certificateService.js';
import { storageService } from '../services/storageService.js';
import { logActivity } from '../services/activityLogger.js';
import { responseCache } from '../utils/responseCache.js';
import { sendTabularExport } from '../utils/exportHelper.js';
import {
  normalizeEmail,
  normalizeRollNumber,
  isValidEmail
} from '../validators/index.js';

const getCertTokenSecret = () =>
  process.env.CERT_TOKEN_SECRET || 'aws_sbg_aimt_certificate_access_token_secret_9988';

const CREDSVERSE_CREDENTIAL_REGEX = /credsverse\.com\/credentials\/([a-zA-Z0-9-]+)/i;

const resolveExternalPdfUrl = async (cert) => {
  if (cert.cachedPdfUrl) {
    return cert.cachedPdfUrl;
  }

  const cacheKey = `cert:pdfurl:${cert._id}`;
  const cached = responseCache.get(cacheKey);
  if (cached) return cached;

  const sourceUrl = (cert.credentialUrl || cert.s3Key || '').trim();
  if (!sourceUrl) return null;

  let resolvedUrl = null;
  const credsMatch = sourceUrl.match(CREDSVERSE_CREDENTIAL_REGEX);

  if (credsMatch && credsMatch[1]) {
    const credentialUuid = credsMatch[1];
    const designsRes = await fetch(
      `https://credsverse.com/api/credentials/${credentialUuid}/designs`,
      {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10000)
      }
    );

    if (designsRes.ok) {
      const designs = await designsRes.json();
      if (Array.isArray(designs)) {
        for (const design of designs) {
          const pdfEntry = design?.previews?.find(
            (p) => p?.format === 'pdf' && typeof p?.url === 'string' && p.url.startsWith('https://')
          );
          if (pdfEntry?.url) {
            resolvedUrl = pdfEntry.url;
            break;
          }
        }
      }
    }
  } else if (/^https?:\/\/.+\.pdf(\?.*)?$/i.test(sourceUrl)) {
    resolvedUrl = sourceUrl;
  }

  if (resolvedUrl) {
    responseCache.set(cacheKey, resolvedUrl, 6 * 60 * 60 * 1000);
    // Persist resolved CDN URL asynchronously for faster subsequent previews/downloads
    Certificate.updateOne({ _id: cert._id }, { $set: { cachedPdfUrl: resolvedUrl } }).catch(() => {});
  }

  return resolvedUrl;
};

const fetchExternalPdfBuffer = async (pdfUrl) => {
  const pdfRes = await fetch(pdfUrl, {
    headers: { Accept: 'application/pdf' },
    signal: AbortSignal.timeout(15000)
  });
  if (!pdfRes.ok) {
    throw new Error(`Upstream certificate storage returned status ${pdfRes.status}`);
  }
  const buffer = Buffer.from(await pdfRes.arrayBuffer());
  if (buffer.length === 0) {
    throw new Error('Upstream certificate PDF was empty');
  }
  return buffer;
};

export const certificateController = {
  /**
   * Public: Certificate Lookup
   */
  async lookup(req, res) {
    try {
      const { eventId, email, rollNumber } = req.body;

      const rawEmail = typeof email === 'string' ? email.trim() : '';
      const rawRoll =
        typeof rollNumber === 'string' || typeof rollNumber === 'number'
          ? String(rollNumber).trim()
          : '';

      if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
        return res.status(400).json({
          success: false,
          message: 'Please select a valid event.'
        });
      }

      if (!rawEmail && !rawRoll) {
        return res.status(400).json({
          success: false,
          message: 'Please enter either your registered email or college roll number.'
        });
      }

      if (rawEmail && !isValidEmail(rawEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid email address.'
        });
      }

      const event = await Event.findById(eventId);
      if (!event) {
        return res.status(404).json({
          success: false,
          message: "We couldn't find a certificate matching those details. Please check your information and try again."
        });
      }

      const orConditions = [];
      if (rawEmail) {
        orConditions.push({ normalizedEmail: normalizeEmail(rawEmail) });
      }
      if (rawRoll) {
        orConditions.push({ normalizedRollNumber: normalizeRollNumber(rawRoll) });
      }

      const matchedCertificates = await Certificate.find({
        eventId: event._id,
        $or: orConditions
      }).sort({ uploadedAt: -1 });

      if (matchedCertificates.length === 0) {
        await logActivity({
          action: 'CERTIFICATE_LOOKUP_FAILED',
          details: { eventId: event._id, eventTitle: event.title },
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        });

        // Exact generic message required by specification
        return res.status(404).json({
          success: false,
          message: "We couldn't find a certificate matching those details. Please check your information and try again."
        });
      }

      const certificatesPayload = matchedCertificates.map((cert) => {
        const rawExternalUrl = (
          cert.credentialUrl ||
          cert.s3Key ||
          cert.cachedPdfUrl ||
          ''
        ).trim();

        const externalUrl = /^https?:\/\//i.test(rawExternalUrl) ? rawExternalUrl : '';

        // Generate signed, short-lived JWT token per certificate for preview & download
        const token = jwt.sign(
          {
            certificateId: cert._id.toString(),
            eventId: event._id.toString(),
            email: cert.normalizedEmail,
            rollNumber: cert.normalizedRollNumber
          },
          getCertTokenSecret(),
          { expiresIn: '30m' }
        );

        return {
          id: cert._id,
          participantName: cert.participantName,
          email: cert.email,
          rollNumber: cert.rollNumber,
          certificateType: cert.certificateType,
          originalFileName: cert.originalFileName,
          fileSize: cert.fileSize,
          issueDate: cert.issueDate,
          externalUrl,
          hasGridFsFile: Boolean(cert.gridFsFileId),
          accessToken: token,
          event: {
            id: event._id,
            title: event.title,
            eventDate: event.eventDate,
            venue: event.venue
          }
        };
      });

      // Winner / position certificate ko hamesha upar sort karo
      const isWinnerCert = (type = '') =>
        /winner|1st|2nd|3rd|first|second|third|position|merit/i.test(String(type));

      certificatesPayload.sort((a, b) => {
        const aWin = isWinnerCert(a.certificateType) ? 1 : 0;
        const bWin = isWinnerCert(b.certificateType) ? 1 : 0;
        return bWin - aWin;
      });

      await logActivity({
        action: 'CERTIFICATE_LOOKUP_SUCCESS',
        details: {
          certificateId: certificatesPayload[0].id,
          certificateIds: matchedCertificates.map((c) => c._id),
          count: matchedCertificates.length,
          eventTitle: event.title
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      return res.status(200).json({
        success: true,
        message: 'Certificate verified and retrieved successfully',
        count: certificatesPayload.length,
        accessToken: certificatesPayload[0].accessToken,
        certificate: certificatesPayload[0],
        certificates: certificatesPayload
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'An error occurred while verifying certificate.' });
    }
  },

  verifyAccess(req, certificateId) {
    if (req.admin) return true;
    let token = req.query.token;
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) return false;

    try {
      const decoded = jwt.verify(token, getCertTokenSecret());
      return decoded.certificateId === certificateId.toString();
    } catch (err) {
      return false;
    }
  },

  async streamCertificatePdf(cert, res, { disposition, fileSizeFallback = 0, onBeforeSend = null }) {
    // 1. Primary: MongoDB GridFS binary storage
    if (cert.gridFsFileId) {
      const exists = await storageService.fileExists(cert.gridFsFileId);
      if (exists) {
        if (onBeforeSend) await onBeforeSend();
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', disposition);
        if (fileSizeFallback > 0) {
          res.setHeader('Content-Length', fileSizeFallback);
        }
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
        const stream = storageService.createDownloadStream(cert.gridFsFileId);
        stream.pipe(res);
        return true;
      }
    }

    // 2. External credential portal fallback (e.g. Credsverse / Certifier CDN PDF)
    const externalPdfUrl = await resolveExternalPdfUrl(cert);
    if (!externalPdfUrl) {
      return false;
    }

    const pdfBuffer = await fetchExternalPdfBuffer(externalPdfUrl);
    if (onBeforeSend) await onBeforeSend();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', disposition);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.send(pdfBuffer);
    return true;
  },

  async preview(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ success: false, message: 'Invalid ID' });

      const cert = await Certificate.findById(id).lean();
      if (!cert) return res.status(404).json({ success: false, message: 'Certificate not found' });

      if (!certificateController.verifyAccess(req, cert._id)) {
        return res.status(403).json({ success: false, message: 'Unauthorized access. Valid token required.' });
      }

      // Allow cross-origin preview modal framing (e.g. Vercel -> Render) using signed single-cert token
      res.removeHeader('X-Frame-Options');

      const served = await certificateController.streamCertificatePdf(cert, res, {
        disposition: 'inline; filename="certificate_preview.pdf"'
      });
      if (!served) {
        return res.status(404).json({ success: false, message: 'PDF binary not found in storage' });
      }
    } catch (error) {
      if (!res.headersSent) {
        return res.status(500).json({ success: false, message: error.message });
      }
    }
  },

  async download(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ success: false, message: 'Invalid ID' });

      const cert = await Certificate.findById(id).populate('eventId', 'title').lean();
      if (!cert) return res.status(404).json({ success: false, message: 'Certificate not found' });

      if (!certificateController.verifyAccess(req, cert._id)) {
        return res.status(403).json({ success: false, message: 'Unauthorized access. Valid token required.' });
      }

      const safeParticipant = (cert.participantName || 'Participant').replace(/[^a-zA-Z0-9_-]/g, '_');
      const safeEvent = (cert.eventId?.title || 'AWS_SBG_Event').replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `${safeParticipant}_${safeEvent}_Certificate.pdf`;

      const served = await certificateController.streamCertificatePdf(cert, res, {
        disposition: `attachment; filename="${filename}"`,
        fileSizeFallback: cert.fileSize || 0,
        onBeforeSend: async () => {
          await Certificate.findByIdAndUpdate(id, { $inc: { downloadCount: 1 } });
          await logActivity({
            action: 'CERTIFICATE_DOWNLOAD',
            details: { certificateId: cert._id, filename },
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
          });
        }
      });

      if (!served) {
        return res.status(404).json({ success: false, message: 'PDF binary not found in storage' });
      }
    } catch (error) {
      if (!res.headersSent) {
        return res.status(500).json({ success: false, message: error.message });
      }
    }
  },

  async adminListCertificates(req, res) {
    try {
      const { eventId, search, page = 1, limit = 25 } = req.query;
      const query = {};

      if (eventId) query.eventId = eventId;
      if (search && search.trim() !== '') {
        const regex = new RegExp(search.trim(), 'i');
        query.$or = [{ participantName: regex }, { email: regex }, { rollNumber: regex }, { originalFileName: regex }];
      }

      const pageNum = parseInt(page, 10);
      const limitNum = parseInt(limit, 10);
      const skip = (pageNum - 1) * limitNum;

      const [certificates, total] = await Promise.all([
        Certificate.find(query)
          .populate('eventId', 'title eventDate')
          .sort({ uploadedAt: -1 })
          .skip(skip)
          .limit(limitNum)
          .lean(),
        Certificate.countDocuments(query)
      ]);

      return res.status(200).json({
        success: true,
        certificates,
        pagination: {
          total,
          page: pageNum,
          pages: Math.ceil(total / limitNum),
          limit: limitNum
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  async adminSingleUpload(req, res) {
    try {
      const { eventId, participantName, email, rollNumber, certificateType, issueDate } = req.body;
      if (!req.file) return res.status(400).json({ success: false, message: 'PDF file is required' });
      if (!eventId || !participantName || !email || !rollNumber) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
      }

      const cert = await certificateService.processSingleUpload({
        eventId,
        participantName,
        email,
        rollNumber,
        certificateType,
        issueDate,
        pdfBuffer: req.file.buffer,
        originalFileName: req.file.originalname
      });

      await logActivity({
        action: 'CERTIFICATE_UPLOAD_SINGLE',
        details: { certificateId: cert._id, participantName, email, rollNumber },
        performedBy: req.admin._id
      });

      responseCache.invalidateByPrefix('stats:', 'home:', 'events:');

      return res.status(201).json({ success: true, message: 'Certificate uploaded successfully', certificate: cert });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  },

  async adminBulkUpload(req, res) {
    try {
      const { eventId } = req.body;
      if (!eventId) return res.status(400).json({ success: false, message: 'Event ID required' });
      if (!req.files || !req.files.zipFile || !req.files.csvFile) {
        return res.status(400).json({ success: false, message: 'Both ZIP and CSV files are required.' });
      }

      const result = await certificateService.processBulkUpload({
        eventId,
        zipBuffer: req.files.zipFile[0].buffer,
        csvBuffer: req.files.csvFile[0].buffer,
        adminId: req.admin._id
      });

      await logActivity({
        action: 'CERTIFICATE_UPLOAD_BULK',
        details: { eventId, total: result.totalRecords, success: result.successCount, failed: result.failedCount },
        performedBy: req.admin._id
      });

      responseCache.invalidateByPrefix('stats:', 'home:', 'events:');

      return res.status(200).json({
        success: true,
        message: `Processed ${result.totalRecords} records: ${result.successCount} uploaded successfully, ${result.failedCount} flagged.`,
        summary: result
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  },

  async adminReplaceCertificate(req, res) {
    try {
      const { id } = req.params;
      if (!req.file) return res.status(400).json({ success: false, message: 'Replacement PDF required' });

      const updated = await certificateService.replaceCertificatePDF(id, req.file.buffer, req.file.originalname);
      return res.status(200).json({ success: true, message: 'Certificate replaced', certificate: updated });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  },

  async adminDeleteCertificate(req, res) {
    try {
      const { id } = req.params;
      await certificateService.deleteCertificate(id);
      responseCache.invalidateByPrefix('stats:', 'home:', 'events:');
      return res.status(200).json({ success: true, message: 'Certificate deleted' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  async adminExportCSV(req, res) {
    try {
      const { eventId } = req.query;
      const query = eventId ? { eventId } : {};

      const certificates = await Certificate.find(query)
        .populate('eventId', 'title')
        .sort({ uploadedAt: -1 })
        .lean();

      return await sendTabularExport(req, res, {
        baseFilename: 'certificates_export',
        sheetName: 'Certificates',
        headers: [
          'Participant Name',
          'Email',
          'Roll Number',
          'Event',
          'Certificate Type',
          'File Name',
          'Download Count',
          'Issue Date'
        ],
        rows: certificates.map((c) => [
          c.participantName ?? '',
          c.email ?? '',
          c.rollNumber ?? '',
          c.eventId?.title ?? '',
          c.certificateType ?? '',
          c.originalFileName ?? '',
          Number(c.downloadCount || 0),
          c.issueDate ? new Date(c.issueDate).toISOString() : ''
        ]),
        textCols: [2]
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};
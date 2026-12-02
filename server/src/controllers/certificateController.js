import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Certificate } from '../models/Certificate.js';
import { Event } from '../models/Event.js';
import { certificateService } from '../services/certificateService.js';
import { storageService } from '../services/storageService.js';
import { logActivity } from '../services/activityLogger.js';
import {
  normalizeEmail,
  normalizeRollNumber,
  isValidEmail
} from '../validators/index.js';

const CERT_TOKEN_SECRET = process.env.CERT_TOKEN_SECRET || 'aws_sbg_aimt_certificate_access_token_secret_9988';

const getExternalUrl = (cert) => {
  if (cert?.credentialUrl && /^https?:\/\//i.test(cert.credentialUrl)) return cert.credentialUrl;
  if (cert?.s3Key && /^https?:\/\//i.test(cert.s3Key)) return cert.s3Key;
  return null;
};

export const certificateController = {
  async lookup(req, res) {
    try {
      const { eventId, email, rollNumber } = req.body;
      const hasEmail = Boolean(email && String(email).trim());
      const hasRoll = Boolean(rollNumber && String(rollNumber).trim());

      if (!eventId || (!hasEmail && !hasRoll)) {
        return res.status(400).json({
          success: false,
          message: 'Please select an event and enter either your registered email or college roll number.'
        });
      }

      if (hasEmail && !isValidEmail(String(email).trim())) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid email address.'
        });
      }

      const normEmail = hasEmail ? normalizeEmail(String(email).trim()) : null;
      const normRoll = hasRoll ? normalizeRollNumber(String(rollNumber).trim()) : null;

      const event = await Event.findById(eventId);
      if (!event) {
        return res.status(404).json({
          success: false,
          message: "We couldn't find a certificate matching those details. Please check your information and try again."
        });
      }

      let certificate = null;
      if (normEmail && normRoll) {
        certificate = await Certificate.findOne({
          eventId: event._id,
          normalizedEmail: normEmail,
          normalizedRollNumber: normRoll
        }).sort({ uploadedAt: -1 });

        if (!certificate) {
          certificate = await Certificate.findOne({
            eventId: event._id,
            normalizedEmail: normEmail,
            normalizedRollNumber: null
          }).sort({ uploadedAt: -1 });
        }
      } else if (normEmail) {
        certificate = await Certificate.findOne({
          eventId: event._id,
          normalizedEmail: normEmail
        }).sort({ uploadedAt: -1 });
      } else if (normRoll) {
        certificate = await Certificate.findOne({
          eventId: event._id,
          normalizedRollNumber: normRoll
        }).sort({ uploadedAt: -1 });
      }

      if (!certificate) {
        await logActivity({
          action: 'CERTIFICATE_LOOKUP_FAILED',
          details: { eventId: event._id, eventTitle: event.title },
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        });

        return res.status(404).json({
          success: false,
          message: "We couldn't find a certificate matching those details. Please check your information and try again."
        });
      }

      const accessToken = jwt.sign(
        {
          certificateId: certificate._id.toString(),
          eventId: event._id.toString(),
          email: certificate.normalizedEmail,
          rollNumber: certificate.normalizedRollNumber
        },
        CERT_TOKEN_SECRET,
        { expiresIn: '30m' }
      );

      await logActivity({
        action: 'CERTIFICATE_LOOKUP_SUCCESS',
        details: { certificateId: certificate._id, eventTitle: event.title },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      const externalUrl = getExternalUrl(certificate);

      return res.status(200).json({
        success: true,
        message: 'Certificate verified and retrieved successfully',
        accessToken,
        certificate: {
          id: certificate._id,
          _id: certificate._id,
          previewToken: accessToken,
          eventTitle: event.title,
          participantName: certificate.participantName,
          email: certificate.email,
          rollNumber: certificate.rollNumber,
          certificateType: certificate.certificateType,
          credentialUrl: externalUrl,
          originalFileName: certificate.originalFileName,
          fileSize: certificate.fileSize,
          issueDate: certificate.issueDate,
          event: {
            id: event._id,
            title: event.title,
            eventDate: event.eventDate,
            venue: event.venue
          }
        }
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
      const decoded = jwt.verify(token, CERT_TOKEN_SECRET);
      return decoded.certificateId === certificateId.toString();
    } catch (err) {
      return false;
    }
  },

  async preview(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ success: false, message: 'Invalid ID' });

      const cert = await Certificate.findById(id);
      if (!cert) return res.status(404).json({ success: false, message: 'Certificate not found' });

      if (!certificateController.verifyAccess(req, cert._id)) {
        return res.status(403).json({ success: false, message: 'Unauthorized access. Valid token required.' });
      }

      const externalUrl = getExternalUrl(cert);
      if (externalUrl) {
        return res.redirect(externalUrl);
      }

      const exists = await storageService.fileExists(cert.s3Key);
      if (!exists) return res.status(404).json({ success: false, message: 'PDF binary not found in storage' });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename="certificate_preview.pdf"');
      res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');

      const stream = await storageService.createDownloadStream(cert.s3Key);
      stream.pipe(res);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  async download(req, res) {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ success: false, message: 'Invalid ID' });

      const cert = await Certificate.findById(id).populate('eventId', 'title');
      if (!cert) return res.status(404).json({ success: false, message: 'Certificate not found' });

      if (!certificateController.verifyAccess(req, cert._id)) {
        return res.status(403).json({ success: false, message: 'Unauthorized access. Valid token required.' });
      }

      await Certificate.findByIdAndUpdate(id, { $inc: { downloadCount: 1 } });

      const externalUrl = getExternalUrl(cert);
      if (externalUrl) {
        await logActivity({
          action: 'CERTIFICATE_DOWNLOAD',
          details: { certificateId: cert._id, credentialUrl: externalUrl },
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        });
        return res.redirect(externalUrl);
      }

      const exists = await storageService.fileExists(cert.s3Key);
      if (!exists) return res.status(404).json({ success: false, message: 'PDF binary not found in storage' });

      const safeParticipant = cert.participantName.replace(/[^a-zA-Z0-9_-]/g, '_');
      const safeEvent = (cert.eventId?.title || 'AWS_SBG_Event').replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `${safeParticipant}_${safeEvent}_Certificate.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', cert.fileSize);
      res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');

      await logActivity({
        action: 'CERTIFICATE_DOWNLOAD',
        details: { certificateId: cert._id, filename },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      const stream = await storageService.createDownloadStream(cert.s3Key);
      stream.pipe(res);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  async adminListCertificates(req, res) {
    try {
      const { eventId, search, page = 1, limit = 100 } = req.query;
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
      return res.status(200).json({ success: false, message: 'Certificate deleted' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  async adminExportCSV(req, res) {
    try {
      const { eventId } = req.query;
      const query = eventId ? { eventId } : {};

      const certificates = await Certificate.find(query).populate('eventId', 'title').sort({ uploadedAt: -1 }).lean();

      let csv = 'Participant Name,Email,Roll Number,Event,Certificate Type,Credential Link,Download Count,Issue Date\n';
      for (const c of certificates) {
        const row = [
          `"${(c.participantName || '').replace(/"/g, '""')}"`,
          `"${(c.email || '').replace(/"/g, '""')}"`,
          `"${(c.rollNumber || '').replace(/"/g, '""')}"`,
          `"${(c.eventId?.title || '').replace(/"/g, '""')}"`,
          `"${(c.certificateType || '').replace(/"/g, '""')}"`,
          `"${(getExternalUrl(c) || c.originalFileName || '').replace(/"/g, '""')}"`,
          c.downloadCount || 0,
          c.issueDate ? new Date(c.issueDate).toISOString() : ''
        ];
        csv += row.join(',') + '\n';
      }

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="certificates_export.csv"');
      return res.send(csv);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};

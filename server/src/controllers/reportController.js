import mongoose from 'mongoose';
import { PDFParse } from 'pdf-parse';
import { eventReportService } from '../services/eventReportService.js';
import { reportAiDraftService } from '../services/reportAiDraftService.js';
import { reportPdfService } from '../services/reportPdfService.js';
import { storageService } from '../services/storageService.js';
import { logActivity } from '../services/activityLogger.js';
import { getGridFSBucket } from '../config/db.js';

export const reportController = {
  async getDashboard(req, res) {
    try {
      eventReportService.assertCanAccessReports(req.admin);
      const summary = await eventReportService.getDashboardSummary();
      return res.status(200).json({ success: true, summary });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },

  async getDefaultTeam(req, res) {
    try {
      eventReportService.assertCanAccessReports(req.admin);
      const organizingTeam = await eventReportService.getDefaultOrganizingTeam();
      return res.status(200).json({ success: true, organizingTeam });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },

  async getEventPrefill(req, res) {
    try {
      eventReportService.assertCanAccessReports(req.admin);
      const data = await eventReportService.getEventPrefillData(req.params.eventId);
      return res.status(200).json({ success: true, ...data });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },

  async listReports(req, res) {
    try {
      eventReportService.assertCanAccessReports(req.admin);
      const { search, status, eventId, sortBy, sortOrder, page, limit } = req.query;
      const result = await eventReportService.listReports({
        search,
        status,
        eventId,
        sortBy,
        sortOrder,
        page,
        limit
      });
      return res.status(200).json({ success: true, ...result });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },

  async getReport(req, res) {
    try {
      eventReportService.assertCanAccessReports(req.admin);
      const report = await eventReportService.getReportById(req.params.id);
      const validation = eventReportService.validateReportMetricsAndCompleteness(report);
      return res.status(200).json({ success: true, report, validation });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },

  async createReport(req, res) {
    try {
      const report = await eventReportService.createReport(req.body || {}, req.admin);
      await logActivity({
        action: 'EVENT_REPORT_CREATE',
        details: {
          reportId: report._id,
          reportCode: report.reportCode,
          reportTitle: report.reportTitle,
          eventId: report.eventId?._id || report.eventId || null
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });
      return res.status(201).json({
        success: true,
        message: 'Event report draft created.',
        report,
        validation: eventReportService.validateReportMetricsAndCompleteness(report)
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
  },

  async updateReport(req, res) {
    try {
      const report = await eventReportService.updateReport(
        req.params.id,
        req.body || {},
        req.admin,
        { isAutosave: false }
      );
      await logActivity({
        action: 'EVENT_REPORT_UPDATE',
        details: {
          reportId: report._id,
          reportCode: report.reportCode,
          version: report.version,
          status: report.status
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });
      return res.status(200).json({
        success: true,
        message: 'Event report saved.',
        report,
        validation: eventReportService.validateReportMetricsAndCompleteness(report)
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({
        success: false,
        message: error.message,
        validation: error.validation || null
      });
    }
  },

  async autosaveReport(req, res) {
    try {
      const report = await eventReportService.updateReport(
        req.params.id,
        req.body || {},
        req.admin,
        { isAutosave: true }
      );
      return res.status(200).json({
        success: true,
        autosavedAt: report.autosavedAt,
        report,
        validation: eventReportService.validateReportMetricsAndCompleteness(report)
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
  },

  async approveReport(req, res) {
    try {
      const report = await eventReportService.approveReport(req.params.id, req.admin);
      await logActivity({
        action: 'EVENT_REPORT_APPROVE',
        details: {
          reportId: report._id,
          reportCode: report.reportCode,
          version: report.version
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });
      return res.status(200).json({
        success: true,
        message: `Report ${report.reportCode} approved.`,
        report,
        validation: eventReportService.validateReportMetricsAndCompleteness(report)
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({
        success: false,
        message: error.message,
        validation: error.validation || null
      });
    }
  },

  async duplicateReport(req, res) {
    try {
      const report = await eventReportService.duplicateReport(req.params.id, req.admin);
      await logActivity({
        action: 'EVENT_REPORT_DUPLICATE',
        details: {
          sourceReportId: req.params.id,
          newReportId: report._id,
          reportCode: report.reportCode
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });
      return res.status(201).json({
        success: true,
        message: `Duplicated report into draft ${report.reportCode}.`,
        report
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
  },

  async deleteReport(req, res) {
    try {
      await eventReportService.deleteReport(req.params.id, req.admin);
      await logActivity({
        action: 'EVENT_REPORT_DELETE',
        details: { reportId: req.params.id },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });
      return res.status(200).json({ success: true, message: 'Event report deleted.' });
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
  },

  async generateAiSection(req, res) {
    try {
      const report = await eventReportService.getReportById(req.params.id);
      eventReportService.assertCanModifyReport(report, req.admin);

      const { section } = req.body || {};
      const draftResult = await reportAiDraftService.generateSectionDraft(report, section);

      if (section === 'topicsCovered') {
        report.topicsCovered = Array.isArray(draftResult.topics) ? draftResult.topics : [];
        report.lastModifiedBy = req.admin._id;
        report.revisionHistory.push({
          version: report.version,
          action: 'AI_TOPICS_DRAFTED',
          summary: `Generated editable Topics Covered modules (${draftResult.provider})`,
          performedBy: req.admin._id,
          performedAt: new Date()
        });
        await report.save();

        return res.status(200).json({
          success: true,
          message: `Generated ${report.topicsCovered.length} editable topic module(s). Review and edit as needed.`,
          topics: report.topicsCovered,
          draft: draftResult,
          section,
          validation: eventReportService.validateReportMetricsAndCompleteness(report),
          report: await eventReportService.getReportById(report._id)
        });
      }

      report.aiDrafts[section] = {
        content: draftResult.content,
        generatedAt: draftResult.generatedAt,
        provider: draftResult.provider,
        model: draftResult.model,
        grounded: draftResult.grounded,
        needsManualInput: draftResult.needsManualInput,
        editedByUser: false
      };

      if (draftResult.content) {
        if (!report.pdfConfig) report.pdfConfig = {};
        if (!report.pdfConfig.sectionSourceMode) report.pdfConfig.sectionSourceMode = {};
        report.pdfConfig.sectionSourceMode[section] = 'ai';
      }

      report.lastModifiedBy = req.admin._id;
      report.revisionHistory.push({
        version: report.version,
        action: 'AI_SECTION_DRAFTED',
        summary: `Generated AI draft for "${section}" (${draftResult.provider})`,
        performedBy: req.admin._id,
        performedAt: new Date()
      });
      await report.save();

      return res.status(200).json({
        success: true,
        message: `Generated ${section} draft cleanly.`,
        draft: report.aiDrafts[section],
        section,
        validation: eventReportService.validateReportMetricsAndCompleteness(report),
        report: await eventReportService.getReportById(report._id)
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
  },

  async generateProposal(req, res) {
    try {
      const report = await eventReportService.getReportById(req.params.id);
      eventReportService.assertCanModifyReport(report, req.admin);

      const generated = await reportAiDraftService.generateProposalDraft(report);
      const currentProp = report.proposalLetter?.toObject
        ? report.proposalLetter.toObject()
        : report.proposalLetter || {};

      report.proposalLetter = {
        ...currentProp,
        ...generated.proposalLetter,
        sourceMode: 'structured',
        status: 'Generated',
        lastGeneratedAt: generated.generatedAt
      };
      report.lastModifiedBy = req.admin._id;
      report.revisionHistory.push({
        version: report.version,
        action: 'PROPOSAL_GENERATED',
        summary: `Generated Proposal Letter draft (${generated.provider})`,
        performedBy: req.admin._id,
        performedAt: new Date()
      });
      await report.save();

      const updated = await eventReportService.getReportById(report._id);
      return res.status(200).json({
        success: true,
        message: 'Generated formal 1-page Proposal Letter draft.',
        proposalLetter: updated.proposalLetter,
        needsManualInput: generated.needsManualInput,
        provider: generated.provider,
        validation: eventReportService.validateReportMetricsAndCompleteness(updated),
        report: updated
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
  },

  async approveProposal(req, res) {
    try {
      const updated = await eventReportService.approveProposalLetter(req.params.id, req.admin);
      await logActivity({
        action: 'EVENT_PROPOSAL_APPROVED',
        details: { reportId: updated._id, reportCode: updated.reportCode },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });
      return res.status(200).json({
        success: true,
        message: 'Proposal Letter approved and locked cleanly.',
        proposalLetter: updated.proposalLetter,
        validation: eventReportService.validateReportMetricsAndCompleteness(updated),
        report: updated
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
  },

  async uploadAttachment(req, res) {
    try {
      const { category = 'additionalDocuments', caption = '' } = req.body || {};
      const result = await eventReportService.uploadSupportingAttachment({
        reportId: req.params.id,
        category,
        file: req.file,
        caption,
        admin: req.admin
      });

      return res.status(201).json({
        success: true,
        message: 'Supporting file uploaded successfully.',
        ...result
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
  },

  async streamAttachment(req, res) {
    try {
      eventReportService.assertCanAccessReports(req.admin);
      const { id, fileId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(fileId)) {
        return res.status(400).json({ success: false, message: 'Invalid attachment reference.' });
      }

      const bucket = getGridFSBucket();
      const objId = new mongoose.Types.ObjectId(fileId);
      const files = await bucket.find({ _id: objId }).toArray();
      if (!files.length) {
        return res.status(404).json({ success: false, message: 'Attachment file not found.' });
      }

      const fileDoc = files[0];
      const isPdfFile =
        fileDoc.contentType === 'application/pdf' ||
        /\.pdf$/i.test(String(fileDoc.filename || ''));
      const resolvedMime = isPdfFile
        ? 'application/pdf'
        : fileDoc.contentType || 'application/octet-stream';
      res.setHeader('Content-Type', resolvedMime);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(fileDoc.filename || 'attachment')}"`);

      const stream = storageService.createDownloadStream(objId);
      stream.on('error', () => {
        if (!res.headersSent) res.status(500).end();
      });
      return stream.pipe(res);
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },

  async streamAttachmentPreviewImage(req, res) {
    let parser = null;
    try {
      eventReportService.assertCanAccessReports(req.admin);
      const { id, fileId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(fileId)) {
        return res.status(400).json({ success: false, message: 'Invalid attachment reference.' });
      }

      const objId = new mongoose.Types.ObjectId(fileId);
      const exists = await storageService.fileExists(objId);
      if (!exists) {
        return res.status(404).json({ success: false, message: 'Attachment file not found.' });
      }

      const fileBuf = await storageService.readFileBuffer(objId);
      if (!fileBuf || fileBuf.length === 0) {
        return res.status(404).json({ success: false, message: 'Attachment file is empty.' });
      }

      parser = new PDFParse({ data: Uint8Array.from(fileBuf) });
      const shot = await parser.getScreenshot({ first: 1, desiredWidth: 1000 });
      const pngData = shot?.pages?.[0]?.data;
      if (!pngData || pngData.length === 0) {
        return res.status(422).json({ success: false, message: 'Could not render PDF page preview.' });
      }

      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).send(Buffer.from(pngData));
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    } finally {
      if (parser) {
        await parser.destroy().catch(() => {});
      }
    }
  },

  async generatePdf(req, res) {
    try {
      const report = await eventReportService.getReportById(req.params.id);
      eventReportService.assertCanModifyReport(report, req.admin);

      const { versionEntry, pdfBuffer } = await reportPdfService.generateAndStoreReportPdf(
        report,
        req.admin
      );

      await logActivity({
        action: 'EVENT_REPORT_PDF_GENERATED',
        details: {
          reportId: report._id,
          reportCode: report.reportCode,
          version: versionEntry.version,
          sizeBytes: pdfBuffer.length
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });

      const updated = await eventReportService.getReportById(report._id);
      return res.status(200).json({
        success: true,
        message: `Generated report PDF v${versionEntry.version}.`,
        versionEntry,
        report: updated
      });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },

  async downloadPdf(req, res) {
    try {
      eventReportService.assertCanAccessReports(req.admin);
      const report = await eventReportService.getReportById(req.params.id);

      const requestedVersion = req.params.version || req.query.version;
      const disposition = req.query.disposition === 'inline' ? 'inline' : 'attachment';

      let targetPdf = report.currentPdf?.gridFsFileId ? report.currentPdf : null;
      if (requestedVersion) {
        const verNum = Number(requestedVersion);
        targetPdf =
          (report.pdfHistory || []).find((h) => h.version === verNum) || null;
        if (!targetPdf) {
          return res.status(404).json({
            success: false,
            message: `PDF version v${requestedVersion} not found in report history.`
          });
        }
      }

      if (!targetPdf || !targetPdf.gridFsFileId) {
        const { versionEntry } = await reportPdfService.generateAndStoreReportPdf(report, req.admin);
        targetPdf = versionEntry;
      }

      const exists = await storageService.fileExists(targetPdf.gridFsFileId);
      if (!exists) {
        return res.status(404).json({ success: false, message: 'Stored PDF file missing from GridFS.' });
      }

      const safeFilename = (targetPdf.filename || `${report.reportCode || 'event-report'}.pdf`).replace(/[^a-zA-Z0-9._-]/g, '_');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', `${disposition}; filename="${safeFilename}"`);

      const stream = storageService.createDownloadStream(targetPdf.gridFsFileId);
      stream.on('error', () => {
        if (!res.headersSent) res.status(500).end();
      });
      return stream.pipe(res);
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },

  async getBranding(req, res) {
    try {
      eventReportService.assertCanAccessReports(req.admin);
      const branding = await eventReportService.getReportBranding();
      return res.status(200).json({ success: true, branding });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },

  async updateBranding(req, res) {
    try {
      const branding = await eventReportService.updateReportBranding(req.body || {}, req.admin);
      return res.status(200).json({ success: true, message: 'Institutional branding updated.', branding });
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
  },

  async uploadBrandingLogo(req, res) {
    try {
      const branding = await eventReportService.uploadBrandingLogo(req.file, req.admin);
      return res.status(201).json({ success: true, message: 'AIMT logo uploaded successfully.', branding });
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
  },

  async removeBrandingLogo(req, res) {
    try {
      const mode = req.query.mode === 'default' ? 'default' : 'placeholder';
      const branding = await eventReportService.removeBrandingLogo(req.admin, { mode });
      return res.status(200).json({ success: true, message: 'Logo setting updated.', branding });
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
  },

  async streamBrandingLogo(req, res) {
    try {
      eventReportService.assertCanAccessReports(req.admin);
      const { fileId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(fileId)) {
        return res.status(400).json({ success: false, message: 'Invalid logo file reference.' });
      }
      const bucket = getGridFSBucket();
      const objId = new mongoose.Types.ObjectId(fileId);
      const files = await bucket.find({ _id: objId }).toArray();
      if (!files.length) {
        return res.status(404).json({ success: false, message: 'Branding logo not found.' });
      }
      const fileDoc = files[0];
      res.setHeader('Content-Type', fileDoc.contentType || 'image/png');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      const stream = storageService.createDownloadStream(objId);
      stream.on('error', () => {
        if (!res.headersSent) res.status(500).end();
      });
      return stream.pipe(res);
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },

  async extractProposalDetails(req, res) {
    try {
      const result = await eventReportService.extractProposalFromPdf({
        reportId: req.body?.reportId || req.params?.id || null,
        fileBuffer: req.file?.buffer || null,
        admin: req.admin
      });
      return res.status(200).json({
        success: true,
        message: 'Extracted proposal details from PDF.',
        ...result
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
  }
};

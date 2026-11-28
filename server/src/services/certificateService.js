import AdmZip from 'adm-zip';
import { Readable } from 'stream';
import csvParser from 'csv-parser';
import mongoose from 'mongoose';
import { Certificate } from '../models/Certificate.js';
import { Event } from '../models/Event.js';
import { storageService } from './storageService.js';
import {
  isValidPDFBuffer,
  normalizeEmail,
  normalizeRollNumber,
  isValidEmail
} from '../validators/index.js';

export const certificateService = {
  async parseCSV(csvBuffer) {
    return new Promise((resolve, reject) => {
      const records = [];
      const stream = new Readable();
      stream.push(csvBuffer);
      stream.push(null);

      stream
        .pipe(csvParser({
          mapHeaders: ({ header }) => header.trim(),
          skipEmptyLines: true
        }))
        .on('data', (row) => {
          const normalizedRow = {};
          for (const key of Object.keys(row)) {
            const cleanKey = key.trim().toLowerCase();
            if (cleanKey === 'filename' || cleanKey === 'file_name' || cleanKey === 'file') {
              normalizedRow.fileName = row[key].trim();
            } else if (cleanKey === 'email' || cleanKey === 'emailaddress') {
              normalizedRow.email = row[key].trim();
            } else if (cleanKey === 'rollnumber' || cleanKey === 'roll_number' || cleanKey === 'rollno') {
              normalizedRow.rollNumber = row[key].trim();
            } else if (cleanKey === 'participantname' || cleanKey === 'participant_name' || cleanKey === 'name') {
              normalizedRow.participantName = row[key].trim();
            } else if (cleanKey === 'certificatetype' || cleanKey === 'certificate_type' || cleanKey === 'type') {
              normalizedRow.certificateType = row[key].trim();
            } else {
              normalizedRow[key] = row[key].trim();
            }
          }
          if (Object.keys(normalizedRow).length > 0) {
            records.push(normalizedRow);
          }
        })
        .on('end', () => resolve(records))
        .on('error', (err) => reject(new Error(`Failed to parse CSV: ${err.message}`)));
    });
  },

  extractZipEntries(zipBuffer) {
    const zip = new AdmZip(zipBuffer);
    const zipEntries = zip.getEntries();
    const pdfMap = new Map();

    const MAX_UNCOMPRESSED_SIZE = 250 * 1024 * 1024;
    let totalUncompressedSize = 0;

    for (const entry of zipEntries) {
      if (entry.isDirectory) continue;

      const entryName = entry.entryName.replace(/\\/g, '/');
      if (entryName.includes('../') || entryName.startsWith('/')) {
        throw new Error(`Security Exception: Potentially malicious file path detected in ZIP (${entry.entryName})`);
      }

      const baseName = entry.name.trim();
      if (!baseName.toLowerCase().endsWith('.pdf')) continue;

      totalUncompressedSize += entry.header.size;
      if (totalUncompressedSize > MAX_UNCOMPRESSED_SIZE) {
        throw new Error('Security Exception: ZIP content exceeds allowed uncompressed limit.');
      }

      pdfMap.set(baseName.toLowerCase(), {
        originalName: baseName,
        getData: () => entry.getData()
      });
    }

    return pdfMap;
  },

  async processBulkUpload({ eventId, zipBuffer, csvBuffer, adminId }) {
    const event = await Event.findById(eventId);
    if (!event) throw new Error('Selected event not found');

    const pdfMap = this.extractZipEntries(zipBuffer);
    if (pdfMap.size === 0) throw new Error('No PDF files found inside the uploaded ZIP archive.');

    const csvRecords = await this.parseCSV(csvBuffer);
    if (csvRecords.length === 0) throw new Error('The uploaded CSV file is empty or formatted incorrectly.');

    const totalRecords = csvRecords.length;
    const successful = [];
    const failed = [];
    const duplicates = [];
    const missingFiles = [];
    const invalidPdfs = [];

    const existingCertificates = await Certificate.find(
      { eventId },
      { normalizedEmail: 1, normalizedRollNumber: 1 }
    ).lean();

    const existingSet = new Set(
      existingCertificates.map(c => `${c.normalizedEmail}:::${c.normalizedRollNumber}`)
    );
    const batchSeenSet = new Set();

    const BATCH_SIZE = 25;
    for (let i = 0; i < csvRecords.length; i += BATCH_SIZE) {
      const batch = csvRecords.slice(i, i + BATCH_SIZE);

      for (const record of batch) {
        const { fileName, email, rollNumber, participantName, certificateType = 'Participation' } = record;

        if (!fileName || !email || !rollNumber || !participantName) {
          failed.push({
            record,
            reason: 'Missing required columns in CSV (requires fileName, email, rollNumber, participantName)'
          });
          continue;
        }

        if (!isValidEmail(email)) {
          failed.push({
            record,
            reason: `Invalid email address format: "${email}"`
          });
          continue;
        }

        const normEmail = normalizeEmail(email);
        const normRoll = normalizeRollNumber(rollNumber);
        const dupKey = `${normEmail}:::${normRoll}`;

        if (existingSet.has(dupKey) || batchSeenSet.has(dupKey)) {
          duplicates.push({
            record,
            reason: `Duplicate: Participant (${normEmail}, ${normRoll}) already has a certificate for this event.`
          });
          continue;
        }

        const pdfEntry = pdfMap.get(fileName.trim().toLowerCase());
        if (!pdfEntry) {
          missingFiles.push({
            record,
            reason: `File "${fileName}" specified in CSV was not found inside the ZIP archive.`
          });
          continue;
        }

        let pdfBuffer;
        try {
          pdfBuffer = pdfEntry.getData();
        } catch (e) {
          invalidPdfs.push({
            record,
            reason: `Failed to read PDF file "${fileName}": ${e.message}`
          });
          continue;
        }

        if (!isValidPDFBuffer(pdfBuffer)) {
          invalidPdfs.push({
            record,
            reason: `File "${fileName}" failed magic-byte validation (not a valid PDF document).`
          });
          continue;
        }

        try {
          const gridFsFileId = await storageService.uploadPDF(
            pdfBuffer,
            `${normRoll}_${fileName.trim()}`,
            { eventId, email: normEmail, rollNumber: normRoll, participantName }
          );

          const cert = await Certificate.create({
            eventId,
            participantName: participantName.trim(),
            email: email.trim(),
            normalizedEmail: normEmail,
            rollNumber: rollNumber.trim(),
            normalizedRollNumber: normRoll,
            certificateType: certificateType.trim() || 'Participation',
            gridFsFileId,
            originalFileName: fileName.trim(),
            fileSize: pdfBuffer.length,
            mimeType: 'application/pdf',
            issueDate: new Date()
          });

          batchSeenSet.add(dupKey);
          successful.push({
            id: cert._id,
            participantName: cert.participantName,
            email: cert.email,
            rollNumber: cert.rollNumber,
            fileName: cert.originalFileName
          });
        } catch (err) {
          failed.push({
            record,
            reason: `Database error saving certificate: ${err.message}`
          });
        }
      }
    }

    const totalCount = await Certificate.countDocuments({ eventId });
    await Event.findByIdAndUpdate(eventId, { certificateCount: totalCount, updatedAt: new Date() });

    return {
      totalRecords,
      successCount: successful.length,
      failedCount: failed.length + duplicates.length + missingFiles.length + invalidPdfs.length,
      successful,
      duplicates,
      missingFiles,
      invalidPdfs,
      failed
    };
  },

  async processSingleUpload({ eventId, participantName, email, rollNumber, certificateType = 'Participation', issueDate, pdfBuffer, originalFileName }) {
    const event = await Event.findById(eventId);
    if (!event) throw new Error('Event not found');

    if (!isValidPDFBuffer(pdfBuffer)) {
      throw new Error('Uploaded file is not a valid PDF document (magic-byte validation failed).');
    }

    const normEmail = normalizeEmail(email);
    const normRoll = normalizeRollNumber(rollNumber);

    const existing = await Certificate.findOne({
      eventId,
      normalizedEmail: normEmail,
      normalizedRollNumber: normRoll
    });

    if (existing) {
      throw new Error(`A certificate for participant ${normEmail} (${normRoll}) is already registered for this event.`);
    }

    const gridFsFileId = await storageService.uploadPDF(
      pdfBuffer,
      `${normRoll}_${originalFileName}`,
      { eventId, email: normEmail, rollNumber: normRoll, participantName }
    );

    const cert = await Certificate.create({
      eventId,
      participantName: participantName.trim(),
      email: email.trim(),
      normalizedEmail: normEmail,
      rollNumber: rollNumber.trim(),
      normalizedRollNumber: normRoll,
      certificateType: certificateType.trim() || 'Participation',
      gridFsFileId,
      originalFileName,
      fileSize: pdfBuffer.length,
      mimeType: 'application/pdf',
      issueDate: issueDate ? new Date(issueDate) : new Date()
    });

    const count = await Certificate.countDocuments({ eventId });
    await Event.findByIdAndUpdate(eventId, { certificateCount: count, updatedAt: new Date() });

    return cert;
  },

  async replaceCertificatePDF(certificateId, pdfBuffer, originalFileName) {
    const cert = await Certificate.findById(certificateId);
    if (!cert) throw new Error('Certificate not found');

    if (!isValidPDFBuffer(pdfBuffer)) {
      throw new Error('Uploaded file is not a valid PDF document');
    }

    await storageService.deleteFile(cert.gridFsFileId);

    const newGridFsId = await storageService.uploadPDF(
      pdfBuffer,
      `${cert.normalizedRollNumber}_${originalFileName}`,
      {
        eventId: cert.eventId,
        email: cert.normalizedEmail,
        rollNumber: cert.normalizedRollNumber,
        participantName: cert.participantName
      }
    );

    cert.gridFsFileId = newGridFsId;
    cert.originalFileName = originalFileName;
    cert.fileSize = pdfBuffer.length;
    cert.uploadedAt = new Date();
    await cert.save();

    return cert;
  },

  async deleteCertificate(certificateId) {
    const cert = await Certificate.findById(certificateId);
    if (!cert) throw new Error('Certificate not found');

    await storageService.deleteFile(cert.gridFsFileId);
    await Certificate.findByIdAndDelete(certificateId);

    const count = await Certificate.countDocuments({ eventId: cert.eventId });
    await Event.findByIdAndUpdate(cert.eventId, { certificateCount: count, updatedAt: new Date() });

    return true;
  }
};

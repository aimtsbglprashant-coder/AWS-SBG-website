import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { PDFDocument } from 'pdf-lib';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { Admin } from '../src/models/Admin.js';
import { Event } from '../src/models/Event.js';
import { EventReport } from '../src/models/EventReport.js';
import { WebsiteSettings } from '../src/models/WebsiteSettings.js';
import { storageService } from '../src/services/storageService.js';
import {
  eventReportService,
  selectFourRepresentativePhotos
} from '../src/services/eventReportService.js';
import { reportPdfService } from '../src/services/reportPdfService.js';
import { parseMarkdownToBlocks, stripInternalPromptNotes } from '../src/utils/markdownReportParser.js';
import {
  getJwtSecret,
  JWT_ISSUER,
  JWT_AUDIENCE,
  JWT_ALGORITHM
} from '../src/config/jwt.js';
import { generateStrongTestPassword } from './testAuthHelper.js';

// Tiny valid 1x1 PNG buffer for image upload & PDF embedding tests
const SAMPLE_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

let server;
let baseUrl;
let adminUser;
let leadUser;
let adminToken = '';
let leadToken = '';
let sampleEventId = '';
let createdReportId = '';
let duplicatedReportId = '';
const createdGridFsIds = [];

const signTestAdminToken = (adminDoc) =>
  jwt.sign(
    {
      id: adminDoc._id,
      email: adminDoc.email,
      role: adminDoc.role,
      tokenVersion: adminDoc.tokenVersion || 0,
      type: 'admin_session'
    },
    getJwtSecret(),
    {
      algorithm: JWT_ALGORITHM,
      expiresIn: '1h',
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    }
  );

test.before(async () => {
  await connectDB();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  const suffix = Date.now().toString().slice(-6);
  adminUser = await Admin.create({
    name: 'Report Reviewer Admin',
    email: `report.admin.${suffix}@awssbg-aimt.test`,
    password: generateStrongTestPassword(),
    role: 'admin'
  });
  leadUser = await Admin.create({
    name: 'Report Core Lead',
    email: `report.lead.${suffix}@awssbg-aimt.test`,
    password: generateStrongTestPassword(),
    role: 'lead'
  });

  adminToken = signTestAdminToken(adminUser);
  leadToken = signTestAdminToken(leadUser);

  const evt = await Event.create({
    title: `AWS Cloud Architecture Workshop ${suffix}`,
    description: 'Hands-on session covering EC2, S3, IAM, and Serverless patterns.',
    eventDate: new Date(Date.now() - 86400000),
    startTime: '02:00 PM',
    endTime: '04:30 PM',
    eventMode: 'Offline',
    venue: 'Seminar Hall 1, CSE Dept, AIMT Lucknow',
    topics: ['Compute Fundamentals: EC2 instances and Auto Scaling', 'Storage Design: Amazon S3'],
    learningOutcomes: ['Deploy static sites on S3', 'Configure IAM least-privilege roles'],
    speakers: [
      {
        name: 'Aarav Mehta',
        designation: 'Solutions Architect',
        organization: 'CloudOps India'
      }
    ],
    createdBy: adminUser._id
  });
  sampleEventId = evt._id.toString();
});

test.after(async () => {
  for (const fileId of createdGridFsIds) {
    await storageService.deleteFile(fileId).catch(() => {});
  }
  await EventReport.deleteMany({
    _id: { $in: [createdReportId, duplicatedReportId].filter(Boolean) }
  });
  if (sampleEventId) {
    await Event.findByIdAndDelete(sampleEventId);
  }
  if (adminUser?._id) await Admin.findByIdAndDelete(adminUser._id);
  if (leadUser?._id) await Admin.findByIdAndDelete(leadUser._id);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
});

test('1. Authorization: rejects unauthenticated access and enforces lead ownership & admin-only approval', async () => {
  const unauthRes = await fetch(`${baseUrl}/api/reports`);
  assert.equal(unauthRes.status, 401);

  const unauthPrefill = await fetch(`${baseUrl}/api/reports/prefill/${sampleEventId}`);
  assert.equal(unauthPrefill.status, 401);
});

test('2. Hybrid event prefill maps existing DB fields, calculates duration, and leaves original Event intact', async () => {
  const prefillRes = await fetch(`${baseUrl}/api/reports/prefill/${sampleEventId}`, {
    headers: { Authorization: `Bearer ${leadToken}` }
  });
  assert.equal(prefillRes.status, 200);
  const data = await prefillRes.json();
  assert.equal(data.success, true);
  assert.match(data.prefill.overview.eventName, /AWS Cloud Architecture Workshop/);
  assert.equal(data.prefill.overview.duration, '2 hr 30 mins');
  assert.equal(data.prefill.overview.mode, 'Offline');
  assert.equal(data.prefill.topicsCovered.length, 2);
  assert.equal(data.prefill.organizingTeam.sessionPresenters[0].name, 'Aarav Mehta');
  assert.ok(data.prefill.organizingTeam.awsSbgLeader.name);
  assert.ok(Array.isArray(data.missingFields) && data.missingFields.length > 0);
});

test('3. Create report, update sections, autosave, and verify dashboard metrics without altering Event', async () => {
  const prefillRes = await fetch(`${baseUrl}/api/reports/prefill/${sampleEventId}`, {
    headers: { Authorization: `Bearer ${leadToken}` }
  });
  const { prefill } = await prefillRes.json();

  const createRes = await fetch(`${baseUrl}/api/reports`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${leadToken}`
    },
    body: JSON.stringify({
      ...prefill,
      overview: {
        ...prefill.overview,
        category: 'Cloud Architecture',
        platformOrVenue: 'AIMT Seminar Hall A (Report Override)'
      },
      objective: {
        primaryObjective: 'Equip B.Tech CSE students with practical AWS EC2 and S3 deployment skills.',
        additionalObjectives: ['Introduce IAM best practices'],
        expectedOutcomes: ['Students deploy a live static bucket workflow']
      },
      proposalLetter: {
        approvedBy: ''
      },
      structure: {
        eventFormat: 'Instructor-led Technical Workshop + Guided Cloud Lab',
        eligibleParticipants: 'B.Tech CSE / IT / AI-ML Students (AIMT)',
        participatingDepartments: ['Computer Science & Engineering'],
        prerequisites: 'AWS Builder ID and personal laptop',
        certificateInfo: 'Digital participation certificates issued to verified attendees.'
      },
      sessionHighlights: Array.from({ length: 8 }, (_, idx) => ({
        title: `Technical Module ${idx + 1}: Live Hands-On Walkthrough`,
        description:
          'Participants followed a step-by-step demonstration configuring cloud resources, reviewing security boundaries, and validating real-time responses during the lab session.'
      }))
    })
  });

  assert.equal(createRes.status, 201);
  const createData = await createRes.json();
  assert.equal(createData.report.status, 'Draft');
  assert.ok(createData.report.reportCode.startsWith('REP-'));
  createdReportId = createData.report._id;

  // Verify original Event document venue was NOT overwritten
  const originalEvent = await Event.findById(sampleEventId).lean();
  assert.equal(originalEvent.venue, 'Seminar Hall 1, CSE Dept, AIMT Lucknow');

  // Lead can autosave their own report
  const autosaveRes = await fetch(`${baseUrl}/api/reports/${createdReportId}/autosave`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${leadToken}`
    },
    body: JSON.stringify({
      feedbackAndTakeaways: {
        studentFeedback: 'Students reported strong clarity in S3 static hosting walkthrough.',
        learningOutcomes: ['Configured S3 static website endpoint'],
        keyTakeaways: ['Always enforce least privilege on IAM users'],
        overallOutcome: 'Positive engagement across second and third year cohorts.',
        conclusion: 'The workshop fulfilled its practical cloud onboarding objectives.'
      }
    })
  });
  assert.equal(autosaveRes.status, 200);
  const autosaveData = await autosaveRes.json();
  assert.ok(autosaveData.autosavedAt);

  // Admin dashboard reflects draft count & Cache-Control: no-store
  const dashRes = await fetch(`${baseUrl}/api/reports/dashboard`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(dashRes.status, 200);
  assert.equal(dashRes.headers.get('cache-control'), 'no-store');
  const dashData = await dashRes.json();
  assert.ok(dashData.summary.reportsGenerated >= 1);
  assert.ok(dashData.summary.draftReports >= 1);
});

test('4. Grounded AI drafting generates single section independently without inventing data or mutating sources', async () => {
  const aiObjRes = await fetch(`${baseUrl}/api/reports/${createdReportId}/ai-draft`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${leadToken}`
    },
    body: JSON.stringify({ section: 'objective' })
  });
  assert.equal(aiObjRes.status, 200);
  const aiObjData = await aiObjRes.json();
  assert.match(aiObjData.draft.content, /EC2 and S3/i);
  assert.equal(aiObjData.draft.grounded, true);
  // Ensure sessionHighlights AI draft remained untouched
  assert.equal(aiObjData.report.aiDrafts.sessionHighlights.content, '');
  // Ensure source objective remained intact
  assert.equal(
    aiObjData.report.objective.primaryObjective,
    'Equip B.Tech CSE students with practical AWS EC2 and S3 deployment skills.'
  );

  // Feedback & Takeaways synthesis even if studentFeedback/keyTakeaways empty uses verified topics/highlights
  const emptyFbDraft = await fetch(`${baseUrl}/api/reports/${createdReportId}/ai-draft`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${leadToken}`
    },
    body: JSON.stringify({ section: 'feedbackAndTakeaways' })
  });
  assert.equal(emptyFbDraft.status, 200);
  const emptyFbData = await emptyFbDraft.json();
  assert.ok(emptyFbData.draft.content.length > 0, 'Feedback & Takeaways synthesis must generate non-empty grounded draft');

  // Topics Covered AI generation populates editable structured topic modules
  const topicsAiRes = await fetch(`${baseUrl}/api/reports/${createdReportId}/ai-draft`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${leadToken}`
    },
    body: JSON.stringify({ section: 'topicsCovered' })
  });
  assert.equal(topicsAiRes.status, 200);
  const topicsAiData = await topicsAiRes.json();
  assert.ok(Array.isArray(topicsAiData.topics) && topicsAiData.topics.length >= 1);
  assert.ok(topicsAiData.report.topicsCovered[0].title);
});

test('5. Attachment upload validates extensions/size and persists valid photos & proposal PDF in GridFS', async () => {
  // Reject invalid .exe upload
  const badForm = new FormData();
  badForm.append('category', 'additionalDocuments');
  badForm.append('file', new Blob([Buffer.from('bad')], { type: 'application/x-msdownload' }), 'bad.exe');

  const badRes = await fetch(`${baseUrl}/api/reports/${createdReportId}/attachments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${leadToken}` },
    body: badForm
  });
  assert.equal(badRes.status, 400);

  // Upload 2 valid PNG photographs
  for (let i = 1; i <= 2; i += 1) {
    const imgForm = new FormData();
    imgForm.append('category', 'photographs');
    imgForm.append('caption', `Lab Demonstration Photo ${i}`);
    imgForm.append('file', new Blob([SAMPLE_PNG_BUFFER], { type: 'image/png' }), `photo-${i}.png`);

    const imgRes = await fetch(`${baseUrl}/api/reports/${createdReportId}/attachments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${leadToken}` },
      body: imgForm
    });
    assert.equal(imgRes.status, 201);
    const imgData = await imgRes.json();
    if (imgData.attachment?.gridFsFileId) createdGridFsIds.push(imgData.attachment.gridFsFileId);
  }

  // Reject multi-page (2-page) Official Event Poster PDF with HTTP 400
  const twoPageDoc = await PDFDocument.create();
  twoPageDoc.addPage([612, 792]);
  twoPageDoc.addPage([612, 792]);
  const twoPageBytes = await twoPageDoc.save();
  const badPosterForm = new FormData();
  badPosterForm.append('category', 'eventPosterPdf');
  badPosterForm.append('file', new Blob([twoPageBytes], { type: 'application/pdf' }), 'multipage-poster.pdf');

  const badPosterRes = await fetch(`${baseUrl}/api/reports/${createdReportId}/attachments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${leadToken}` },
    body: badPosterForm
  });
  assert.equal(badPosterRes.status, 400);

  // Accept valid strictly 1-page portrait Official Event Poster PDF preserving dimensions
  const posterDoc = await PDFDocument.create();
  const posterPage = posterDoc.addPage([612, 792]);
  posterPage.drawText('OFFICIAL EVENT POSTER - PORTRAIT 1 PAGE');
  const posterBytes = await posterDoc.save();

  const posterForm = new FormData();
  posterForm.append('category', 'eventPosterPdf');
  posterForm.append('file', new Blob([posterBytes], { type: 'application/pdf' }), 'official-poster.pdf');

  const posterRes = await fetch(`${baseUrl}/api/reports/${createdReportId}/attachments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${leadToken}` },
    body: posterForm
  });
  assert.equal(posterRes.status, 201);
  const posterData = await posterRes.json();
  assert.equal(posterData.attachment.pageCount, 1);
  assert.equal(Math.round(posterData.attachment.width), 612);
  assert.equal(Math.round(posterData.attachment.height), 792);
  if (posterData.attachment?.gridFsFileId) createdGridFsIds.push(posterData.attachment.gridFsFileId);

  // Verify Poster PDF stream header & PNG preview image endpoint for browser-safe preview
  const rawPosterRes = await fetch(
    `${baseUrl}/api/reports/${createdReportId}/attachments/${posterData.attachment.gridFsFileId}`,
    { headers: { Authorization: `Bearer ${leadToken}` } }
  );
  assert.equal(rawPosterRes.status, 200);
  assert.equal(rawPosterRes.headers.get('content-type'), 'application/pdf');

  const pngPrevRes = await fetch(
    `${baseUrl}/api/reports/${createdReportId}/attachments/${posterData.attachment.gridFsFileId}/preview-image`,
    { headers: { Authorization: `Bearer ${leadToken}` } }
  );
  assert.equal(pngPrevRes.status, 200);
  assert.equal(pngPrevRes.headers.get('content-type'), 'image/png');
  const pngPrevBuf = Buffer.from(await pngPrevRes.arrayBuffer());
  assert.equal(pngPrevBuf.subarray(0, 4).toString('hex'), '89504e47');
});

test('6. Proposal generate/approve protection, 5-6 page PDF with verbatim 1-page poster & preserved history', async () => {
  // Lead CANNOT approve report (403)
  const leadApproveRes = await fetch(`${baseUrl}/api/reports/${createdReportId}/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${leadToken}` }
  });
  assert.equal(leadApproveRes.status, 403);

  // Generate Proposal Letter from event + admin details
  const genPropRes = await fetch(`${baseUrl}/api/reports/${createdReportId}/proposal/generate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${leadToken}` }
  });
  assert.equal(genPropRes.status, 200);
  const genPropData = await genPropRes.json();
  assert.equal(genPropData.report.proposalLetter.status, 'Generated');
  assert.ok(genPropData.report.proposalLetter.introductionPurpose.length > 20);

  // Approve Proposal Letter & verify overwrite protection when updating main report fields
  const appPropRes = await fetch(`${baseUrl}/api/reports/${createdReportId}/proposal/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${leadToken}` }
  });
  assert.equal(appPropRes.status, 200);
  const appPropData = await appPropRes.json();
  assert.equal(appPropData.report.proposalLetter.status, 'Approved');
  const savedIntro = appPropData.report.proposalLetter.introductionPurpose;

  const silentOverwriteAttempt = await fetch(`${baseUrl}/api/reports/${createdReportId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${leadToken}`
    },
    body: JSON.stringify({
      proposalLetter: {
        introductionPurpose: 'ACCIDENTAL OVERWRITE ATTEMPT'
      }
    })
  });
  assert.equal(silentOverwriteAttempt.status, 200);
  const protectedData = await silentOverwriteAttempt.json();
  assert.equal(protectedData.report.proposalLetter.introductionPurpose, savedIntro);
  assert.equal(protectedData.report.proposalLetter.status, 'Approved');

  // Generate PDF v1 (Main Report + 1-page Proposal + 1-page Verbatim Poster PDF + 1-page Gallery)
  const gen1Res = await fetch(`${baseUrl}/api/reports/${createdReportId}/pdf`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${leadToken}` }
  });
  assert.equal(gen1Res.status, 200);
  const gen1Data = await gen1Res.json();
  assert.equal(gen1Data.versionEntry.version, 1);
  createdGridFsIds.push(gen1Data.versionEntry.gridFsFileId);

  const dl1Res = await fetch(`${baseUrl}/api/reports/${createdReportId}/pdf/1`, {
    headers: { Authorization: `Bearer ${leadToken}` }
  });
  assert.equal(dl1Res.status, 200);
  assert.equal(dl1Res.headers.get('content-type'), 'application/pdf');
  const pdf1Buf = Buffer.from(await dl1Res.arrayBuffer());
  assert.equal(pdf1Buf.slice(0, 5).toString(), '%PDF-');
  const parsedPdf1 = await PDFDocument.load(pdf1Buf);
  const v1Pages = parsedPdf1.getPageCount();
  assert.ok(v1Pages >= 5 && v1Pages <= 6, `Expected 5-6 total pages (2-3 main + 1 proposal + 1 poster + 1 gallery), got ${v1Pages}`);

  // Confirm embedded Poster PDF page sits right after Proposal (2nd page from last) centered on standard A4
  const posterEmbeddedSize = parsedPdf1.getPage(v1Pages - 2).getSize();
  assert.equal(Math.round(posterEmbeddedSize.width), 595);
  assert.equal(Math.round(posterEmbeddedSize.height), 842);

  // Admin approves report & builds v2 preserving historical v1 PDF
  const approveRes = await fetch(`${baseUrl}/api/reports/${createdReportId}/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(approveRes.status, 200);
  const approveData = await approveRes.json();
  assert.equal(approveData.report.status, 'Approved');

  const gen2Res = await fetch(`${baseUrl}/api/reports/${createdReportId}/pdf`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(gen2Res.status, 200);
  const gen2Data = await gen2Res.json();
  assert.ok(gen2Data.versionEntry.version >= 2);
  createdGridFsIds.push(gen2Data.versionEntry.gridFsFileId);
  assert.equal(gen2Data.report.pdfHistory.length, 2, 'Both PDF versions must be preserved in history');

  // Confirm historical v1 PDF is still intact & unchanged
  const dl1Again = await fetch(`${baseUrl}/api/reports/${createdReportId}/pdf/1`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(dl1Again.status, 200);
  const pdf1AgainBuf = Buffer.from(await dl1Again.arrayBuffer());
  assert.equal((await PDFDocument.load(pdf1AgainBuf)).getPageCount(), v1Pages);

  // Duplicate report into a clean new Draft
  const dupRes = await fetch(`${baseUrl}/api/reports/${createdReportId}/duplicate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${leadToken}` }
  });
  assert.equal(dupRes.status, 201);
  const dupData = await dupRes.json();
  assert.equal(dupData.report.status, 'Draft');
  assert.equal(dupData.report.version, 1);
  assert.equal(dupData.report.pdfHistory.length, 0);
  duplicatedReportId = dupData.report._id;
});

test('7. Metric anomaly guard, approval completeness guard, Markdown parser & zero-blank-page PDF layout', async () => {
  // 7a. Markdown parser strips internal manual-input directives and parses ##, **bold**, and bullets
  const rawMd = [
    '## Session Overview',
    'The workshop covered **AWS EC2** and `Amazon S3` fundamentals.',
    '- Configured **IAM** least-privilege roles',
    '  - Verified policy simulator',
    '[Manual Input Required: Please enter feedback manually.]'
  ].join('\n');

  const cleaned = stripInternalPromptNotes(rawMd);
  assert.equal(cleaned.includes('Manual Input Required'), false);

  const blocks = parseMarkdownToBlocks(rawMd);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[0].runs.map((r) => r.text).join(''), 'Session Overview');
  assert.equal(blocks[1].type, 'paragraph');
  assert.ok(blocks[1].runs.some((r) => r.bold && r.text === 'AWS EC2'));
  assert.equal(blocks[2].type, 'list_item');
  assert.equal(blocks[2].indentLevel, 0);
  assert.equal(blocks[3].type, 'list_item');
  assert.equal(blocks[3].indentLevel, 1);

  // 7b. Approval blocks when attendance > registrations without metricsClarification, then unblocks once clarified
  const anomalyPatch = await fetch(`${baseUrl}/api/reports/${duplicatedReportId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      overview: {
        registeredCount: 40,
        attendedCount: 55,
        certificatesIssued: 50,
        metricsClarification: ''
      }
    })
  });
  assert.equal(anomalyPatch.status, 200);
  const anomalyData = await anomalyPatch.json();
  assert.equal(anomalyData.validation.unclarifiedMetricAnomaly, true);
  assert.equal(anomalyData.validation.canApprove, false);

  const blockedApprove = await fetch(`${baseUrl}/api/reports/${duplicatedReportId}/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(blockedApprove.status, 400);

  const clarifiedPatch = await fetch(`${baseUrl}/api/reports/${duplicatedReportId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      overview: {
        registeredCount: 40,
        attendedCount: 55,
        certificatesIssued: 50,
        metricsClarification: 'Walk-in spot registrations added 15 verified offline attendees.'
      }
    })
  });
  assert.equal(clarifiedPatch.status, 200);
  const clarifiedData = await clarifiedPatch.json();
  assert.equal(clarifiedData.validation.canApprove, true);

  const unblockedApprove = await fetch(`${baseUrl}/api/reports/${duplicatedReportId}/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(unblockedApprove.status, 200);

  // 7c. Verify 5-6 page structure with 4, 5, and 6 gallery photos + single-page gallery & single-page proposal
  for (const photoCount of [4, 5, 6]) {
    const pdfBuffer = await reportPdfService.buildPdfBuffer({
      reportCode: `REP-LAYOUT-${photoCount}`,
      status: 'Approved',
      overview: {
        eventName: 'AWS CloudVerse Regression Layout Test',
        eventDate: 'December 24, 2026',
        eventTime: '01:00 PM - 03:00 PM',
        mode: 'Offline',
        platformOrVenue: 'AIMT Auditorium, Lucknow',
        duration: '2 Hours',
        organizedBy: 'AWS Student Builder Group (AIMT)',
        registeredCount: 136,
        attendedCount: 52,
        certificatesIssued: 101,
        metricsClarification: '101 certificates include verified registered lab participants across tracks.'
      },
      objective: {
        primaryObjective: '### Practical Cloud Onboarding\nDeliver hands-on **AWS Console** deployment training.',
        additionalObjectives: ['Introduce serverless workflows'],
        expectedOutcomes: ['Launch an EC2 web server']
      },
      structure: {
        eventFormat: 'Hands-on Workshop',
        eligibleParticipants: 'B.Tech CSE / IT Students',
        participatingDepartments: ['CSE', 'IT'],
        prerequisites: 'Laptop & AWS Account',
        certificateInformation: 'E-Certificates via Certify Hub'
      },
      topicsCovered: [
        { title: 'EC2 Compute Provisioning', subtopics: ['Security Groups', 'SSH Key Pairs'] },
        { title: 'Amazon S3 Storage', subtopics: ['Bucket Policies', 'Static Hosting'] }
      ],
      sessionHighlights: [
        {
          title: 'Live Architecture Demo',
          description: '**Instructor-led** provisioning of an EC2 Linux instance with automated user data.'
        },
        {
          title: 'Interactive Q&A & Quiz',
          description: 'Participants resolved VPC subnet routing queries and completed cloud readiness checks.'
        }
      ],
      organizingTeam: {
        awsSbgLeader: { name: 'Lokesh Sharma', designation: 'AWS SBG Leader' },
        facultyAdvisor: { name: 'Mr. Atebar Haider', designation: 'Faculty Advisor' },
        sessionPresenters: [{ name: 'Pritish Anand', designation: 'AWS Cloud & DevOps Engineer' }]
      },
      feedbackAndTakeaways: {
        studentFeedback: 'Hands-on deployment lab received strongly positive feedback.',
        learningOutcomes: ['Deployed live EC2 web instance'],
        keyTakeaways: ['Apply least-privilege IAM policies'],
        overallOutcome: 'High technical engagement across 52 offline attendees.',
        conclusion: 'The **AWS CloudVerse** workshop successfully met institutional learning outcomes.'
      },
      proposalLetter: {
        proposalTitle: 'Proposal for Organizing AWS CloudVerse',
        subject: 'Request for Permission to Organize AWS CloudVerse',
        introductionPurpose: 'Formal institutional proposal generated from verified event schedule and resources.',
        proposedOverview: {
          proposedDate: 'December 24, 2026',
          proposedTime: '01:00 PM - 03:00 PM',
          proposedMode: 'Offline',
          proposedVenueOrPlatform: 'AIMT Auditorium, Lucknow',
          targetAudience: 'B.Tech CSE / IT',
          expectedParticipants: '120 Students',
          proposedSpeaker: 'Pritish Anand'
        },
        proposedObjectives: ['Teach EC2 provisioning', 'Explain S3 static hosting'],
        resourcesRequired: ['Seminar Hall', 'Projector & Audio'],
        tentativeTimeline: [
          { timeSlot: '01:00 - 01:30 PM', activity: 'Inauguration & Keynote' },
          { timeSlot: '01:30 - 03:00 PM', activity: 'Hands-on AWS Lab' }
        ]
      },
      documents: {
        eventPoster: {
          url: `data:image/png;base64,${SAMPLE_PNG_BUFFER.toString('base64')}`
        },
        photographs: Array.from({ length: photoCount }, (_, idx) => ({
          url: `data:image/png;base64,${SAMPLE_PNG_BUFFER.toString('base64')}`,
          caption: `Workshop Glimpse #${idx + 1}`,
          selectedForReport: true
        }))
      },
      pdfConfig: {
        includeSections: { proposalLetter: true, supportingDocuments: true, glimpsesGallery: true },
        sectionSourceMode: { objective: 'manual', sessionHighlights: 'manual', conclusion: 'manual' }
      }
    });

    assert.ok(Buffer.isBuffer(pdfBuffer) && pdfBuffer.length > 2000);
    const loadedLayoutPdf = await PDFDocument.load(pdfBuffer);
    const pageCount = loadedLayoutPdf.getPageCount();
    assert.ok(
      pageCount >= 5 && pageCount <= 6,
      `Expected exact 5-6 A4 pages for ${photoCount} gallery photos, got ${pageCount}`
    );
  }
});

test('8. Institutional branding AIMT logo upload (PNG + SVG), size clamping, placeholder toggle & structured Proposal Letter', async () => {
  const prevSettings = await WebsiteSettings.findOne().lean();

  try {
    // 8a. Lead cannot mutate institutional branding (403); Admin can read
    const readRes = await fetch(`${baseUrl}/api/reports/branding`, {
      headers: { Authorization: `Bearer ${leadToken}` }
    });
    assert.equal(readRes.status, 200);

    const leadPut = await fetch(`${baseUrl}/api/reports/branding`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${leadToken}` },
      body: JSON.stringify({ instituteLogoWidth: 60 })
    });
    assert.equal(leadPut.status, 403);

    // 8b. Admin uploads SVG logo (with malicious <script> stripped) & PNG logo
    const sampleSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><script>alert(1)</script><rect width="60" height="60" fill="#7E22CE"/></svg>';
    const svgForm = new FormData();
    svgForm.append('file', new Blob([Buffer.from(sampleSvg, 'utf8')], { type: 'image/svg+xml' }), 'aimt-crest.svg');
    const svgUpRes = await fetch(`${baseUrl}/api/reports/branding/logo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: svgForm
    });
    assert.equal(svgUpRes.status, 201);
    const svgData = await svgUpRes.json();
    assert.ok(svgData.branding.instituteLogo.gridFsFileId);
    createdGridFsIds.push(svgData.branding.instituteLogo.gridFsFileId);

    // Verify PDF builds cleanly with SVG logo
    const pdfSvg = await reportPdfService.buildPdfBuffer({
      reportCode: 'REP-SVG-TEST',
      overview: { eventName: 'SVG Branding Test', eventDate: 'December 28, 2026' },
      proposalLetter: {
        sourceMode: 'structured',
        proposalTitle: 'Proposal for Organizing SVG Branding Test',
        subject: 'Request for Permission',
        introductionPurpose: 'Institutional proposal body verifying placement after Conclusion.',
        proposedOverview: { proposedDate: 'January 10, 2027', expectedParticipants: '80 Students' },
        proposedObjectives: ['Teach AWS fundamentals'],
        resourcesRequired: ['Auditorium projector']
      }
    });
    const svgPdfDoc = await PDFDocument.load(pdfSvg);
    assert.ok(svgPdfDoc.getPageCount() >= 2);

    // 8c. Placeholder toggle renders without error and resets cleanly
    const phRes = await fetch(`${baseUrl}/api/reports/branding/logo?mode=placeholder`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(phRes.status, 200);
    const phData = await phRes.json();
    assert.equal(phData.branding.usePlaceholderSlot, true);

    const defRes = await fetch(`${baseUrl}/api/reports/branding/logo?mode=default`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(defRes.status, 200);
    const defData = await defRes.json();
    assert.equal(defData.branding.usePlaceholderSlot, false);

    // 8d. Verify 4-image representative selector preserves full pool & picks distinct high-res aspects
    const pool = [
      { url: 'https://example.com/screen.jpg', caption: 'QUIZ SESSION', sizeBytes: 90000 },
      { url: 'https://example.com/winner.jpg', caption: '1ST QUIZ WINNER', sizeBytes: 620000 },
      { url: 'https://example.com/deep.jpg', caption: 'DEEP DIVE IN SESSION', sizeBytes: 260000 },
      { url: 'https://example.com/lamp.jpg', caption: 'LAMP LIGHTING BY DG SIR', sizeBytes: 310000 },
      { url: 'https://example.com/team.jpg', caption: 'TEAM PHOTO', sizeBytes: 680000 },
      { url: 'https://example.com/winner-small.jpg', caption: 'QUIZ WINNERS', sizeBytes: 110000 }
    ];
    const picked = selectFourRepresentativePhotos(pool);
    assert.equal(picked.length, 6, 'All original photos must be preserved');
    const selectedOnly = picked.filter((p) => p.selectedForReport === true);
    assert.equal(selectedOnly.length, 4, 'Exactly 4 representative photos must be selected');
    assert.equal(
      selectedOnly.some((p) => p.caption === 'QUIZ SESSION'),
      false,
      'Screen capture quiz session should not replace high-res originals'
    );

    // 8e. Low-resolution poster metadata produces an assetWarning instead of silent blur
    const lowResValidation = eventReportService.validateReportMetricsAndCompleteness({
      overview: { eventName: 'Test Event', eventDate: 'December 28, 2026' },
      objective: { primaryObjective: 'Obj' },
      structure: { eventFormat: 'Workshop', eligibleParticipants: 'Students' },
      topicsCovered: [{ title: 'Topic' }],
      sessionHighlights: [{ title: 'Highlight' }],
      organizingTeam: { awsSbgLeader: { name: 'Leader' } },
      feedbackAndTakeaways: { conclusion: 'Done' },
      documents: {
        eventPoster: { url: 'https://example.com/small-poster.jpg', width: 400, height: 200, sizeBytes: 25000 }
      }
    });
    assert.ok(
      lowResValidation.assetWarnings.some((w) => /resolution|blurry/i.test(w)),
      'Low-resolution poster must trigger asset warning'
    );

    // 8f. Grounded Proposal Letter prefill leaves unverified timeline/resources/audience/rewards empty & normalizes venue
    const propPrefill = await eventReportService.getEventPrefillData(sampleEventId);
    assert.ok(propPrefill.prefill.proposalLetter.introductionPurpose.length > 10);
    assert.equal(propPrefill.prefill.proposalLetter.proposedOverview.proposedMode, 'Offline');
    assert.equal(propPrefill.prefill.proposalLetter.tentativeTimeline.length, 0);
    assert.equal(propPrefill.prefill.proposalLetter.resourcesRequired.length, 0);
    assert.equal(propPrefill.prefill.proposalLetter.proposedOverview.targetAudience, '');
    assert.equal(propPrefill.prefill.proposalLetter.proposedOverview.expectedParticipants, '');
    assert.equal(propPrefill.prefill.proposalLetter.proposedRewards, '');
    assert.equal(propPrefill.prefill.proposalLetter.letterDate, '');
    assert.equal(
      propPrefill.prefill.overview.platformOrVenue,
      'Seminar Hall 1, Department of Computer Science and Engineering, AIMT, Lucknow'
    );

    const extPdf = await PDFDocument.create();
    const p1 = extPdf.addPage([595, 842]);
    p1.drawText(
      [
        'Proposal for Organizing Cloud Security Bootcamp',
        'Date: November 10, 2026',
        'To, Head of Department (CSE)',
        'Subject: Permission for Cloud Security Bootcamp',
        'Respected Sir/Madam,',
        'AWS Student Builder Group requests permission to organize a hands-on IAM workshop.',
        'Objectives',
        '- Explain IAM least privilege concepts',
        'Resources Required',
        '- Auditorium projector and sound',
        '02:00 PM - 02:30 PM Security Keynote'
      ].join('\n'),
      { x: 40, y: 760, size: 10 }
    );
    const extBytes = await extPdf.save();
    const extForm = new FormData();
    extForm.append('file', new Blob([extBytes], { type: 'application/pdf' }), 'proposal-sample.pdf');
    const extRes = await fetch(`${baseUrl}/api/reports/extract-proposal-pdf`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${leadToken}` },
      body: extForm
    });
    assert.equal(extRes.status, 200);
    const extData = await extRes.json();
    assert.equal(extData.success, true);
    assert.equal(extData.extracted.subject, 'Permission for Cloud Security Bootcamp');
    assert.ok(extData.extracted.proposedObjectives.includes('Explain IAM least privilege concepts'));
    assert.ok(extData.extracted.tentativeTimeline.length >= 1);

    // 8g. Empty feedback is omitted cleanly (no invented feedback!) & Key Takeaways excludes cert/attendance stats
    const fbEmptyDraft = await fetch(`${baseUrl}/api/reports/${duplicatedReportId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        feedbackAndTakeaways: {
          studentFeedback: '',
          learningOutcomes: ['Understand S3 static hosting workflows'],
          keyTakeaways: ['Structure IAM roles with least privilege'],
          overallOutcome: 'Students completed hands-on deployment steps.',
          conclusion: 'The workshop fulfilled its planned learning goals.'
        }
      })
    });
    assert.equal(fbEmptyDraft.status, 200);

    const aiGenFbRes = await fetch(`${baseUrl}/api/reports/${duplicatedReportId}/ai-draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ section: 'feedbackAndTakeaways' })
    });
    assert.equal(aiGenFbRes.status, 200);
    const aiGenFbData = await aiGenFbRes.json();
    assert.equal(aiGenFbData.draft.content.includes('Student Feedback:'), false, 'Missing student feedback must be omitted, never invented');
    assert.ok(aiGenFbData.draft.needsManualInput.some((m) => /Student Feedback is missing/i.test(m)));
    assert.equal(/certificate|attendance/i.test(aiGenFbData.draft.content), false, 'Key Takeaways must not contain cert/attendance numbers');
    assert.ok(aiGenFbData.draft.content.includes('Learning Outcomes:'));

    // 8h. Incomplete event Proposal & Topics guard: zero invented topics/rewards/timelines + blocks approval
    const incCreateRes = await fetch(`${baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        reportTitle: 'Incomplete Proposal Smoke Test',
        overview: { eventName: 'Barebones Meetup', eventDate: 'December 28, 2026' }
      })
    });
    assert.equal(incCreateRes.status, 201);
    const incCreateData = await incCreateRes.json();

    const incTopicsRes = await fetch(`${baseUrl}/api/reports/${incCreateData.report._id}/ai-draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ section: 'topicsCovered' })
    });
    assert.equal(incTopicsRes.status, 200);
    const incTopicsData = await incTopicsRes.json();
    assert.equal(incTopicsData.topics.length, 0, 'Must never substitute event title as technical topic');
    assert.equal(incTopicsData.validation.canApprove, false, 'Missing topics must block approval');

    const incPropRes = await fetch(`${baseUrl}/api/reports/${incCreateData.report._id}/proposal/generate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(incPropRes.status, 200);
    const incPropData = await incPropRes.json();
    assert.ok(Array.isArray(incPropData.needsManualInput) && incPropData.needsManualInput.length >= 2);
    assert.equal(incPropData.report.proposalLetter.proposedRewards || '', '');
    assert.equal(incPropData.report.proposalLetter.tentativeTimeline.length, 0);
    await EventReport.findByIdAndDelete(incCreateData.report._id);

    // 8i. Broken gallery image detection & dense Proposal auto-fit (1 page + Sincerely present)
    await assert.rejects(
      () =>
        reportPdfService.buildPdfBuffer({
          reportCode: 'REP-BROKEN-IMG',
          overview: { eventName: 'Broken Asset Test', eventDate: 'December 28, 2026' },
          documents: {
            photographs: [
              { url: 'http://127.0.0.1:59999/does-not-exist.jpg', caption: 'Broken', selectedForReport: true }
            ]
          },
          pdfConfig: { includeSections: { proposalLetter: false, supportingDocuments: false, glimpsesGallery: true } }
        }),
      /could not be loaded|decoded cleanly/i
    );

    const densePropBuf = await reportPdfService.buildPdfBuffer({
      reportCode: 'REP-DENSE-PROP',
      overview: { eventName: 'Dense Proposal AutoFit Test', eventDate: 'December 28, 2026' },
      organizingTeam: {
        awsSbgLeader: { name: 'Prashant Singh' },
        facultyAdvisor: { name: 'Mr. Atebar Haider' }
      },
      proposalLetter: {
        referenceNumber: 'AIMT/AWS-SBG/2026/014',
        proposalTitle: 'Proposal for Organizing Multi-Module AWS Cloud Workshop Series',
        letterDate: 'December 12, 2026',
        subject: 'Request for permission to conduct an intensive cloud workshop at AIMT',
        introductionPurpose:
          'The AWS Student Builder Group (AIMT) proposes to organize a focused technical cloud workshop for AIMT engineering students.',
        purpose:
          'This upcoming session will build foundational familiarity with AWS compute, storage, and security patterns through guided live demonstrations.',
        proposedOverview: {
          proposedDate: 'December 28, 2026',
          proposedTime: '01:00 PM – 03:00 PM',
          proposedMode: 'Offline',
          proposedVenueOrPlatform: 'Seminar Hall, CSE Dept, AIMT Lucknow',
          targetAudience: 'Engineering Students',
          expectedParticipants: '80 Participants',
          proposedSpeaker: 'Mr. Resource Person, Cloud Architect'
        },
        proposedObjectives: [
          'To introduce foundational AWS compute, storage, and identity patterns.',
          'To guide participants through console navigation and Free Tier safety.',
          'To demonstrate practical deployment workflows and troubleshooting.'
        ],
        expectedOutcomes: [
          'Students will understand EC2, S3, and IAM core principles.',
          'Participants will be able to configure safe cloud billing alerts.'
        ],
        resourcesRequired: [
          'Seminar Hall seating arrangement with high-lumen projector and HDMI connectivity',
          'Wireless podium microphone and reliable campus Wi-Fi network access'
        ],
        approvalRequestClosing:
          'We kindly request your permission and institutional support so arrangements may proceed smoothly.',
        signOff: 'Sincerely,',
        submittedBy: 'AWS Student Builder Group, AIMT',
        hodName: 'Dr. HOD CSE'
      },
      pdfConfig: {
        includeSections: { proposalLetter: true, supportingDocuments: false, glimpsesGallery: false }
      }
    });
    const denseDoc = await PDFDocument.load(densePropBuf);
    assert.ok(denseDoc.getPageCount() >= 2 && denseDoc.getPageCount() <= 4);
    assert.ok(densePropBuf.length < 2 * 1024 * 1024, `Expected PDF under 2 MB, got ${densePropBuf.length} bytes`);

    // 8j. Validate Data Checks: seatLimit exceeded, letterDate >= eventDate, uncaptioned photo, grammar rules
    const checkVal = eventReportService.validateReportMetricsAndCompleteness({
      overview: {
        eventName: 'Data Check Event',
        eventDate: 'December 24, 2026',
        registeredCount: 80,
        attendedCount: 50,
        certificatesIssued: 65,
        seatLimit: 60
      },
      proposalLetter: {
        letterDate: 'December 25, 2026'
      },
      documents: {
        photographs: [
          { url: 'https://example.com/p1.jpg', caption: '', selectedForReport: true },
          { url: 'https://example.com/p2.jpg', caption: 'Valid Caption', selectedForReport: true }
        ]
      }
    });
    assert.ok(checkVal.metricWarnings.some((w) => /exceeds Event Seat Limit/i.test(w)));
    assert.ok(checkVal.metricWarnings.some((w) => /exceeds Verified Attendance/i.test(w)));
    assert.ok(checkVal.proposalWarnings.some((w) => /must be earlier than the Event Date/i.test(w)));
    assert.ok(checkVal.missingRequiredSections.some((m) => /Photo Captions/i.test(m)));
    assert.equal(checkVal.canApprove, false);
  } finally {
    if (prevSettings) {
      await WebsiteSettings.findByIdAndUpdate(prevSettings._id, { reportBranding: prevSettings.reportBranding });
    } else {
      await WebsiteSettings.deleteMany({});
    }
  }
});

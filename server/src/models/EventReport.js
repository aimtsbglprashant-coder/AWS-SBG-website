import crypto from 'crypto';
import mongoose from 'mongoose';

const teamPersonSchema = new mongoose.Schema(
  {
    name: { type: String, default: '', trim: true },
    designation: { type: String, default: '', trim: true },
    role: { type: String, default: '', trim: true },
    department: { type: String, default: '', trim: true },
    organization: { type: String, default: '', trim: true },
    year: { type: String, default: '', trim: true },
    branch: { type: String, default: '', trim: true },
    isExternal: { type: Boolean, default: false }
  },
  { _id: false }
);

const topicItemSchema = new mongoose.Schema(
  {
    title: { type: String, default: '', trim: true },
    subtopics: { type: [String], default: [] }
  },
  { _id: false }
);

const highlightItemSchema = new mongoose.Schema(
  {
    title: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true }
  },
  { _id: false }
);

const storedAttachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, default: '', trim: true },
    originalName: { type: String, default: '', trim: true },
    mimeType: { type: String, default: '', trim: true },
    sizeBytes: { type: Number, default: 0 },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    pageCount: { type: Number, default: 0 },
    gridFsFileId: { type: mongoose.Schema.Types.ObjectId, default: null },
    url: { type: String, default: '', trim: true },
    uploadedAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const reportPhotoSchema = new mongoose.Schema(
  {
    url: { type: String, default: '', trim: true },
    caption: { type: String, default: '', trim: true },
    selectedForReport: { type: Boolean, default: true },
    categoryTag: { type: String, default: '', trim: true },
    displayOrder: { type: Number, default: 0 },
    filename: { type: String, default: '', trim: true },
    originalName: { type: String, default: '', trim: true },
    mimeType: { type: String, default: '', trim: true },
    sizeBytes: { type: Number, default: 0 },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    gridFsFileId: { type: mongoose.Schema.Types.ObjectId, default: null },
    uploadedAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const aiSectionDraftSchema = new mongoose.Schema(
  {
    content: { type: String, default: '' },
    generatedAt: { type: Date, default: null },
    provider: { type: String, default: '' },
    model: { type: String, default: '' },
    grounded: { type: Boolean, default: true },
    needsManualInput: { type: [String], default: [] },
    editedByUser: { type: Boolean, default: false }
  },
  { _id: false }
);

const pdfVersionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    gridFsFileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    filename: { type: String, required: true, trim: true },
    generatedAt: { type: Date, default: Date.now },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    statusAtGeneration: { type: String, default: 'Draft' },
    sizeBytes: { type: Number, default: 0 },
    includeProposalLetter: { type: Boolean, default: false }
  },
  { _id: true }
);

const revisionEntrySchema = new mongoose.Schema(
  {
    version: { type: Number, default: 1 },
    action: { type: String, required: true, trim: true },
    summary: { type: String, default: '', trim: true },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    performedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const eventReportSchema = new mongoose.Schema(
  {
    reportCode: {
      type: String,
      unique: true,
      index: true,
      trim: true
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: null,
      index: true
    },
    reportTitle: {
      type: String,
      required: [true, 'Report title is required'],
      trim: true,
      maxlength: 220
    },
    status: {
      type: String,
      enum: ['Draft', 'Ready for Review', 'Approved', 'Generated'],
      default: 'Draft',
      index: true
    },
    version: {
      type: Number,
      default: 1,
      min: 1
    },

    // Section A: Event Overview (Hybrid Snapshot + Manual Override)
    overview: {
      eventName: { type: String, default: '', trim: true },
      eventDate: { type: String, default: '', trim: true },
      eventTime: { type: String, default: '', trim: true },
      mode: { type: String, enum: ['Online', 'Offline', 'Hybrid', ''], default: 'Offline' },
      platformOrVenue: { type: String, default: '', trim: true },
      duration: { type: String, default: '', trim: true },
      category: { type: String, default: '', trim: true },
      organizedBy: {
        type: String,
        default: 'AWS Student Builder Group (AIMT)',
        trim: true
      },
      eventDescription: { type: String, default: '', trim: true },
      registeredCount: { type: Number, default: null },
      attendedCount: { type: Number, default: null },
      certificatesIssued: { type: Number, default: null },
      seatLimit: { type: Number, default: null },
      chiefGuest: { type: String, default: '', trim: true },
      activitiesConducted: { type: [String], default: [] },
      quizWinners: { type: [String], default: [] },
      metricsClarification: { type: String, default: '', trim: true }
    },

    // Section B: Event Objective (User-entered source data)
    objective: {
      primaryObjective: { type: String, default: '', trim: true },
      additionalObjectives: { type: [String], default: [] },
      expectedOutcomes: { type: [String], default: [] }
    },

    // Section C: Event Structure
    structure: {
      eventFormat: { type: String, default: '', trim: true },
      eligibleParticipants: { type: String, default: '', trim: true },
      participatingDepartments: { type: [String], default: [] },
      prerequisites: { type: String, default: '', trim: true },
      certificateInformation: { type: String, default: '', trim: true }
    },

    // Section D: Topics Covered (dynamic topics with nested bullets)
    topicsCovered: {
      type: [topicItemSchema],
      default: []
    },

    // Section E: Session Highlights (what actually happened during the session)
    sessionHighlights: {
      type: [highlightItemSchema],
      default: []
    },

    // Section F: Feedback & Takeaways
    feedbackAndTakeaways: {
      studentFeedback: { type: String, default: '', trim: true },
      learningOutcomes: { type: [String], default: [] },
      keyTakeaways: { type: [String], default: [] },
      overallOutcome: { type: String, default: '', trim: true },
      conclusion: { type: String, default: '', trim: true }
    },

    // Proposal Letter (Pre-event institutional proposal — kept strictly distinct from post-event metrics/facts)
    proposalLetter: {
      sourceMode: {
        type: String,
        enum: ['structured', 'uploaded_document'],
        default: 'structured'
      },
      proposalTitle: { type: String, default: '', trim: true },
      referenceNumber: { type: String, default: '', trim: true },
      letterDate: { type: String, default: '', trim: true },
      recipientTitle: {
        type: String,
        default: 'Faculty Coordinator / Head of Department (CSE)',
        trim: true
      },
      institutionName: {
        type: String,
        default: 'Ambalika Institute of Management and Technology (AIMT)',
        trim: true
      },
      institutionAddress: {
        type: String,
        default: 'Mohanlalganj, Raebareli Road, Lucknow, Uttar Pradesh',
        trim: true
      },
      subject: { type: String, default: '', trim: true },
      salutation: { type: String, default: 'Respected Sir/Madam,', trim: true },
      introductionPurpose: { type: String, default: '', trim: true },
      purpose: { type: String, default: '', trim: true },
      proposedOverview: {
        proposedDate: { type: String, default: '', trim: true },
        proposedTime: { type: String, default: '', trim: true },
        proposedMode: { type: String, default: '', trim: true },
        proposedVenueOrPlatform: { type: String, default: '', trim: true },
        targetAudience: { type: String, default: '', trim: true },
        expectedParticipants: { type: String, default: '', trim: true },
        proposedSpeaker: { type: String, default: '', trim: true }
      },
      proposedObjectives: { type: [String], default: [] },
      expectedOutcomes: { type: [String], default: [] },
      resourcesRequired: { type: [String], default: [] },
      proposedRewards: { type: String, default: '', trim: true },
      tentativeTimeline: {
        type: [
          {
            timeSlot: { type: String, default: '', trim: true },
            activity: { type: String, default: '', trim: true }
          }
        ],
        default: []
      },
      approvalRequestClosing: { type: String, default: '', trim: true },
      signOff: { type: String, default: 'Yours sincerely,', trim: true },
      submittedBy: { type: String, default: 'AWS Student Builder Group, AIMT', trim: true },
      hodName: { type: String, default: 'Head of Department (CSE)', trim: true },
      status: {
        type: String,
        enum: ['Draft', 'Generated', 'Approved'],
        default: 'Draft'
      },
      lastGeneratedAt: { type: Date, default: null },
      approvedAt: { type: Date, default: null },
      approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null }
    },

    // Section G: Organizing Team
    organizingTeam: {
      awsSbgLeader: { type: teamPersonSchema, default: () => ({}) },
      facultyAdvisor: { type: teamPersonSchema, default: () => ({}) },
      eventManagementHead: { type: teamPersonSchema, default: () => ({}) },
      technicalHead: { type: teamPersonSchema, default: () => ({}) },
      communityOutreachHead: { type: teamPersonSchema, default: () => ({}) },
      marketingSponsorshipHead: { type: teamPersonSchema, default: () => ({}) },
      contentDesignHead: { type: teamPersonSchema, default: () => ({}) },
      sessionPresenters: { type: [teamPersonSchema], default: [] },
      studentCoordinators: { type: [teamPersonSchema], default: [] },
      volunteers: { type: [teamPersonSchema], default: [] },
      additionalContributors: { type: [teamPersonSchema], default: [] }
    },

    // Section H: Supporting Documents & Media
    documents: {
      eventPosterPdf: { type: storedAttachmentSchema, default: () => ({}) },
      eventPoster: { type: storedAttachmentSchema, default: () => ({}) },
      photographs: { type: [reportPhotoSchema], default: [] },
      attendanceSheet: { type: storedAttachmentSchema, default: () => ({}) },
      feedbackDocuments: { type: [storedAttachmentSchema], default: [] },
      presentationSlides: { type: [storedAttachmentSchema], default: [] },
      proposalLetter: { type: storedAttachmentSchema, default: () => ({}) },
      additionalDocuments: { type: [storedAttachmentSchema], default: [] }
    },

    // Section 5: Strictly separated AI-generated drafts
    aiDrafts: {
      objective: { type: aiSectionDraftSchema, default: () => ({}) },
      sessionHighlights: { type: aiSectionDraftSchema, default: () => ({}) },
      feedbackAndTakeaways: { type: aiSectionDraftSchema, default: () => ({}) },
      conclusion: { type: aiSectionDraftSchema, default: () => ({}) }
    },

    // Preview / PDF Configuration
    pdfConfig: {
      includeSections: {
        overview: { type: Boolean, default: true },
        objective: { type: Boolean, default: true },
        structure: { type: Boolean, default: true },
        topicsCovered: { type: Boolean, default: true },
        sessionHighlights: { type: Boolean, default: true },
        feedbackAndTakeaways: { type: Boolean, default: true },
        organizingTeam: { type: Boolean, default: true },
        conclusion: { type: Boolean, default: true },
        supportingDocuments: { type: Boolean, default: true },
        glimpsesGallery: { type: Boolean, default: true },
        proposalLetter: { type: Boolean, default: true }
      },
      sectionSourceMode: {
        objective: { type: String, enum: ['manual', 'ai'], default: 'manual' },
        sessionHighlights: { type: String, enum: ['manual', 'ai'], default: 'manual' },
        feedbackAndTakeaways: { type: String, enum: ['manual', 'ai'], default: 'manual' },
        conclusion: { type: String, enum: ['manual', 'ai'], default: 'manual' }
      },
      instituteHeader: {
        instituteName: {
          type: String,
          default: 'Ambalika Institute of Management and Technology (AIMT), Lucknow'
        },
        departmentName: {
          type: String,
          default: 'Department of Computer Science and Engineering'
        },
        chapterName: {
          type: String,
          default: 'AWS Student Builder Group (AIMT)'
        },
        instituteLogoUrl: { type: String, default: '' },
        instituteLogoGridFsId: { type: mongoose.Schema.Types.ObjectId, default: null },
        instituteLogoMimeType: { type: String, default: '' },
        instituteLogoWidth: { type: Number, default: 50 },
        instituteLogoHeight: { type: Number, default: 50 },
        usePlaceholderSlot: { type: Boolean, default: false }
      }
    },

    // PDF Versions & History (preserves previously approved/generated PDFs)
    currentPdf: {
      gridFsFileId: { type: mongoose.Schema.Types.ObjectId, default: null },
      filename: { type: String, default: '', trim: true },
      generatedAt: { type: Date, default: null },
      generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
      version: { type: Number, default: 0 },
      sizeBytes: { type: Number, default: 0 }
    },
    pdfHistory: {
      type: [pdfVersionSchema],
      default: []
    },

    // Ownership, Approval & Audit Trail
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: true,
      index: true
    },
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null
    },
    approvedAt: {
      type: Date,
      default: null
    },
    autosavedAt: {
      type: Date,
      default: null
    },
    duplicatedFromReportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EventReport',
      default: null
    },
    revisionHistory: {
      type: [revisionEntrySchema],
      default: []
    }
  },
  { timestamps: true }
);

eventReportSchema.index({ status: 1, updatedAt: -1 });
eventReportSchema.index({ eventId: 1, updatedAt: -1 });
eventReportSchema.index({ createdBy: 1, updatedAt: -1 });

eventReportSchema.pre('validate', function (next) {
  if (!this.reportCode) {
    const year = new Date().getFullYear();
    const token = crypto.randomBytes(3).toString('hex').toUpperCase();
    this.reportCode = `REP-${year}-${token}`;
  }
  next();
});

export const EventReport = mongoose.model('EventReport', eventReportSchema);

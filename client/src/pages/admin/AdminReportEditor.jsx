import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Sparkles,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Users,
  Calendar,
  BookOpen,
  ListChecks,
  MessageSquare,
  Paperclip,
  ScrollText,
  Building2,
  Eye,
  Lock,
  Image as ImageIcon
} from 'lucide-react';
import api from '../../api/axios';
import { reportApi } from '../../services/reportApi';
import {
  ReportStatusBadge,
  AuthReportImage,
  InstitutionalHeaderBar,
  ReportMarkdownRenderer,
  formatBytes
} from '../../components/reports/ReportShared';

const EMPTY_PERSON = {
  name: '',
  designation: '',
  role: '',
  department: '',
  organization: '',
  year: '',
  branch: '',
  isExternal: false
};

const createInitialForm = () => ({
  eventId: '',
  reportTitle: '',
  status: 'Draft',
  overview: {
    eventName: '',
    eventDate: '',
    eventTime: '',
    mode: 'Offline',
    platformOrVenue: '',
    duration: '',
    category: '',
    organizedBy: 'AWS Student Builder Group (AIMT)',
    eventDescription: '',
    registeredCount: null,
    attendedCount: null,
    certificatesIssued: null,
    seatLimit: null,
    chiefGuest: '',
    activitiesConducted: [],
    quizWinners: [],
    metricsClarification: ''
  },
  objective: {
    primaryObjective: '',
    additionalObjectives: [],
    expectedOutcomes: []
  },
  structure: {
    eventFormat: '',
    eligibleParticipants: '',
    participatingDepartments: ['Department of Computer Science & Engineering'],
    prerequisites: '',
    certificateInformation: ''
  },
  topicsCovered: [],
  sessionHighlights: [],
  feedbackAndTakeaways: {
    studentFeedback: '',
    learningOutcomes: [],
    keyTakeaways: [],
    overallOutcome: '',
    conclusion: ''
  },
  proposalLetter: {
    sourceMode: 'structured',
    status: 'Draft',
    lastGeneratedAt: null,
    approvedAt: null,
    approvedBy: null,
    _allowApprovedProposalEdit: false,
    proposalTitle: '',
    referenceNumber: '',
    letterDate: '',
    recipientTitle: 'Faculty Coordinator / Head of Department (CSE)',
    institutionName: 'Ambalika Institute of Management and Technology (AIMT)',
    institutionAddress: 'Mohanlalganj, Raebareli Road, Lucknow, Uttar Pradesh',
    subject: '',
    salutation: 'Respected Sir/Madam,',
    introductionPurpose: '',
    purpose: '',
    proposedOverview: {
      proposedDate: '',
      proposedTime: '',
      proposedMode: '',
      proposedVenueOrPlatform: '',
      targetAudience: '',
      expectedParticipants: '',
      proposedSpeaker: ''
    },
    proposedObjectives: [],
    expectedOutcomes: [],
    resourcesRequired: [],
    proposedRewards: '',
    tentativeTimeline: [],
    approvalRequestClosing: '',
    signOff: 'Yours sincerely,',
    submittedBy: 'AWS Student Builder Group, AIMT'
  },
  organizingTeam: {
    awsSbgLeader: { ...EMPTY_PERSON, designation: 'AWS SBG Leader' },
    facultyAdvisor: { ...EMPTY_PERSON, designation: 'Faculty Advisor' },
    eventManagementHead: { ...EMPTY_PERSON, designation: 'Event & Management Head' },
    technicalHead: { ...EMPTY_PERSON, designation: 'Technical Head' },
    communityOutreachHead: { ...EMPTY_PERSON, designation: 'Community & Outreach Head' },
    marketingSponsorshipHead: { ...EMPTY_PERSON, designation: 'Marketing & Sponsorship Head' },
    contentDesignHead: { ...EMPTY_PERSON, designation: 'Content & Design Head' },
    sessionPresenters: [],
    studentCoordinators: [],
    volunteers: [],
    additionalContributors: []
  },
  documents: {
    eventPoster: {},
    eventPosterPdf: {},
    photographs: [],
    attendanceSheet: {},
    feedbackDocuments: [],
    presentationSlides: [],
    proposalLetter: {},
    additionalDocuments: []
  },
  aiDrafts: {
    objective: { content: '', needsManualInput: [] },
    sessionHighlights: { content: '', needsManualInput: [] },
    feedbackAndTakeaways: { content: '', needsManualInput: [] },
    conclusion: { content: '', needsManualInput: [] }
  },
  pdfConfig: {
    includeSections: {
      overview: true,
      objective: true,
      structure: true,
      topicsCovered: true,
      sessionHighlights: true,
      feedbackAndTakeaways: true,
      organizingTeam: true,
      conclusion: true,
      proposalLetter: true,
      supportingDocuments: true,
      glimpsesGallery: true
    },
    sectionSourceMode: {
      objective: 'manual',
      sessionHighlights: 'manual',
      feedbackAndTakeaways: 'manual',
      conclusion: 'manual'
    },
    instituteHeader: {
      instituteName: 'Ambalika Institute of Management and Technology (AIMT), Lucknow',
      departmentName: 'Department of Computer Science and Engineering',
      chapterName: 'AWS Student Builder Group (AIMT)',
      instituteLogoUrl: '',
      instituteLogoGridFsId: null,
      instituteLogoMimeType: '',
      instituteLogoWidth: 50,
      instituteLogoHeight: 50,
      usePlaceholderSlot: false
    }
  }
});

const WORKSPACE_TABS = [
  { id: 'report', label: 'A. Main Event Report', icon: FileText },
  { id: 'proposal', label: 'B. Proposal Letter', icon: ScrollText },
  { id: 'poster', label: 'C. Official Event Poster (PDF)', icon: Upload },
  { id: 'gallery', label: 'D. Event Gallery (4–6)', icon: ImageIcon }
];

const SECTIONS = [
  { id: 'A', label: '1. Event Overview', icon: Calendar },
  { id: 'B', label: '2. Objective', icon: ListChecks },
  { id: 'C', label: '3. Structure', icon: BookOpen },
  { id: 'D', label: '4. Topics Covered (AI)', icon: FileText },
  { id: 'E', label: '5. Session Highlights', icon: Sparkles },
  { id: 'F', label: '6. Feedback & Conclusion', icon: MessageSquare },
  { id: 'G', label: '7. Organizing Team', icon: Users },
  { id: 'H', label: '8. Supporting Documents', icon: Paperclip },
  { id: 'J', label: '9. Branding & AIMT Logo', icon: Building2 }
];

const SECTION_WORD_LIMITS = {
  objective: 140,
  sessionHighlights: 160,
  feedbackAndTakeaways: 140,
  conclusion: 95
};

const countPlainWords = (txt = '') => {
  const clean = String(txt || '').replace(/[#*_`>|]/g, ' ').replace(/\s+/g, ' ').trim();
  return clean ? clean.split(' ').filter(Boolean).length : 0;
};

const AiSectionBox = ({
  sectionKey,
  title,
  aiDraft,
  sourceMode,
  busySection,
  onGenerate,
  onEditDraft,
  onToggleSourceMode
}) => {
  const isBusy = busySection === sectionKey;
  const wordLimit = SECTION_WORD_LIMITS[sectionKey] || 150;
  const wordCount = countPlainWords(aiDraft?.content || '');
  const hasContent = Boolean((aiDraft?.content || '').trim());
  const isOverLimit = wordCount > wordLimit;

  return (
    <div className="bg-[#11151D] border border-[#A855F7]/40 p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C084FC]" />
            <span className="font-semibold text-white text-sm">{title}</span>
            {hasContent && (
              <span className="text-[10px] px-2 py-0.5 bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 font-semibold">
                {sourceMode === 'ai' ? 'Active in PDF' : 'Draft Ready'}
              </span>
            )}
            <span
              className={`text-[10px] px-1.5 py-0.5 border ${
                isOverLimit
                  ? 'bg-amber-950/50 border-amber-500/50 text-amber-300'
                  : 'bg-white/5 border-white/15 text-text-muted'
              }`}
            >
              {wordCount} / {wordLimit} words
            </span>
          </div>
          <p className="text-[11px] text-text-muted mt-0.5">
            Click Generate to draft from event records, then edit directly in this box.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onGenerate(sectionKey)}
            className="btn-primary py-1.5 px-3.5 text-xs disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
            <span>
              {isBusy
                ? `Generating...`
                : hasContent
                  ? 'Regenerate'
                  : `Generate ${title}`}
            </span>
          </button>
        </div>
      </div>

      {Array.isArray(aiDraft?.needsManualInput) && aiDraft.needsManualInput.length > 0 && (
        <div className="p-2.5 bg-amber-950/30 border border-amber-500/40 text-amber-200 text-[11px] space-y-1">
          <div className="font-semibold">Missing / Manual Input Notice:</div>
          <ul className="list-disc pl-4 space-y-0.5">
            {aiDraft.needsManualInput.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      <textarea
        rows={7}
        value={aiDraft?.content || ''}
        onChange={(e) => onEditDraft(sectionKey, e.target.value)}
        placeholder={`Click "Generate ${title}" above, or type/edit your final text directly right here...`}
        className="w-full px-3 py-2.5 bg-[#171C26] border border-white/20 text-white text-xs leading-relaxed focus:outline-none focus:border-[#A855F7]"
      />

      {hasContent && sourceMode !== 'ai' && (
        <div className="flex items-center justify-between text-[11px] text-amber-300 bg-amber-950/30 border border-amber-500/30 px-2.5 py-1.5">
          <span>Currently rendering legacy manual inputs in PDF.</span>
          <button
            type="button"
            onClick={() => onToggleSourceMode(sectionKey, 'ai')}
            className="px-2 py-0.5 bg-[#A855F7] text-white font-semibold"
          >
            Use This Box in PDF
          </button>
        </div>
      )}
    </div>
  );
};

export const AdminReportEditor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [reportId, setReportId] = useState(id || '');
  const [form, setForm] = useState(createInitialForm);
  const [events, setEvents] = useState([]);
  const [workspaceTab, setWorkspaceTab] = useState('report');
  const [activeSection, setActiveSection] = useState('A');
  const [loading, setLoading] = useState(true);
  const [prefilling, setPrefilling] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autosaveState, setAutosaveState] = useState(''); // '', 'saving', 'saved'
  const [busyAiSection, setBusyAiSection] = useState('');
  const [busyProposalAction, setBusyProposalAction] = useState('');
  const [showProposalPreview, setShowProposalPreview] = useState(false);
  const [posterPdfPreviewUrl, setPosterPdfPreviewUrl] = useState('');
  const [posterPreviewError, setPosterPreviewError] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [missingNotes, setMissingNotes] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoCaption, setNewPhotoCaption] = useState('');

  const dirtyRef = useRef(false);
  const reportIdRef = useRef(id || '');

  useEffect(() => {
    reportIdRef.current = reportId;
  }, [reportId]);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    const pdfUrl = form.documents?.eventPosterPdf?.url;
    if (!pdfUrl) {
      setPosterPdfPreviewUrl('');
      setPosterPreviewError(false);
      return undefined;
    }
    setPosterPreviewError(false);
    reportApi
      .fetchPosterPreviewImageUrl(pdfUrl)
      .then((imgBlobUrl) => {
        if (!active) {
          URL.revokeObjectURL(imgBlobUrl);
          return;
        }
        objectUrl = imgBlobUrl;
        setPosterPdfPreviewUrl(imgBlobUrl);
      })
      .catch(() => {
        if (active) {
          setPosterPdfPreviewUrl('');
          setPosterPreviewError(true);
        }
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [form.documents?.eventPosterPdf?.url]);

  const applyServerReportToState = useCallback((rep) => {
    const base = createInitialForm();
    setReportId(rep._id);
    setForm({
      ...base,
      ...rep,
      eventId: rep.eventId?._id || rep.eventId || '',
      overview: { ...base.overview, ...(rep.overview || {}) },
      objective: { ...base.objective, ...(rep.objective || {}) },
      structure: { ...base.structure, ...(rep.structure || {}) },
      topicsCovered: Array.isArray(rep.topicsCovered) ? rep.topicsCovered : [],
      sessionHighlights: Array.isArray(rep.sessionHighlights) ? rep.sessionHighlights : [],
      feedbackAndTakeaways: {
        ...base.feedbackAndTakeaways,
        ...(rep.feedbackAndTakeaways || {})
      },
      proposalLetter: {
        ...base.proposalLetter,
        ...(rep.proposalLetter || {}),
        proposedOverview: {
          ...base.proposalLetter.proposedOverview,
          ...(rep.proposalLetter?.proposedOverview || {})
        },
        proposedObjectives: Array.isArray(rep.proposalLetter?.proposedObjectives)
          ? rep.proposalLetter.proposedObjectives
          : [],
        resourcesRequired: Array.isArray(rep.proposalLetter?.resourcesRequired)
          ? rep.proposalLetter.resourcesRequired
          : [],
        tentativeTimeline: Array.isArray(rep.proposalLetter?.tentativeTimeline)
          ? rep.proposalLetter.tentativeTimeline
          : []
      },
      organizingTeam: { ...base.organizingTeam, ...(rep.organizingTeam || {}) },
      documents: { ...base.documents, ...(rep.documents || {}) },
      aiDrafts: { ...base.aiDrafts, ...(rep.aiDrafts || {}) },
      pdfConfig: {
        includeSections: {
          ...base.pdfConfig.includeSections,
          ...(rep.pdfConfig?.includeSections || {})
        },
        sectionSourceMode: {
          ...base.pdfConfig.sectionSourceMode,
          ...(rep.pdfConfig?.sectionSourceMode || {})
        },
        instituteHeader: {
          ...base.pdfConfig.instituteHeader,
          ...(rep.pdfConfig?.instituteHeader || {})
        }
      }
    });
    dirtyRef.current = false;
  }, []);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        setLoading(true);
        const eventsRes = await api.get('/api/events/admin/all');
        if (eventsRes.data?.success) {
          setEvents(eventsRes.data.events || []);
        }

        if (id) {
          const repRes = await reportApi.getReport(id);
          if (repRes?.success && repRes.report) {
            applyServerReportToState(repRes.report);
          }
        } else {
          const [teamRes, brandingRes] = await Promise.all([
            reportApi.getDefaultTeam(),
            reportApi.getBranding().catch(() => null)
          ]);
          setForm((prev) => ({
            ...prev,
            organizingTeam:
              teamRes?.success && teamRes.organizingTeam
                ? { ...prev.organizingTeam, ...teamRes.organizingTeam }
                : prev.organizingTeam,
            pdfConfig: brandingRes?.success && brandingRes.branding
              ? {
                  ...prev.pdfConfig,
                  instituteHeader: {
                    ...prev.pdfConfig.instituteHeader,
                    instituteName: brandingRes.branding.instituteName || prev.pdfConfig.instituteHeader.instituteName,
                    departmentName: brandingRes.branding.departmentName || prev.pdfConfig.instituteHeader.departmentName,
                    chapterName: brandingRes.branding.chapterName || prev.pdfConfig.instituteHeader.chapterName,
                    instituteLogoUrl: brandingRes.branding.instituteLogo?.url || '',
                    instituteLogoGridFsId: brandingRes.branding.instituteLogo?.gridFsFileId || null,
                    instituteLogoMimeType: brandingRes.branding.instituteLogo?.mimeType || '',
                    instituteLogoWidth: brandingRes.branding.instituteLogoWidth || 50,
                    instituteLogoHeight: brandingRes.branding.instituteLogoHeight || 50,
                    usePlaceholderSlot: Boolean(brandingRes.branding.usePlaceholderSlot)
                  }
                }
              : prev.pdfConfig
          }));
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load report editor.');
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, [id, applyServerReportToState]);

  const markDirtyAndSet = (updater) => {
    dirtyRef.current = true;
    setForm((prev) => (typeof updater === 'function' ? updater(prev) : updater));
  };

  // Debounced background autosave whenever an existing report draft is modified
  useEffect(() => {
    if (!reportId || !dirtyRef.current) return undefined;
    const timer = setTimeout(async () => {
      if (!reportIdRef.current || !dirtyRef.current) return;
      try {
        setAutosaveState('saving');
        await reportApi.autosaveReport(reportIdRef.current, form);
        dirtyRef.current = false;
        setAutosaveState(`Saved at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      } catch {
        setAutosaveState('');
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [form, reportId]);

  const handleSelectEventPrefill = async (selectedEventId) => {
    if (!selectedEventId) {
      markDirtyAndSet((prev) => ({ ...prev, eventId: '' }));
      return;
    }

    try {
      setPrefilling(true);
      setError('');
      const res = await reportApi.getEventPrefill(selectedEventId);
      if (res?.success && res.prefill) {
        const pf = res.prefill;
        markDirtyAndSet((prev) => ({
          ...prev,
          eventId: pf.eventId,
          reportTitle: prev.reportTitle && reportId ? prev.reportTitle : pf.reportTitle,
          overview: { ...prev.overview, ...pf.overview },
          structure: { ...prev.structure, ...pf.structure },
          topicsCovered: pf.topicsCovered?.length ? pf.topicsCovered : prev.topicsCovered,
          feedbackAndTakeaways: {
            ...prev.feedbackAndTakeaways,
            learningOutcomes: pf.feedbackAndTakeaways?.learningOutcomes?.length
              ? pf.feedbackAndTakeaways.learningOutcomes
              : prev.feedbackAndTakeaways.learningOutcomes
          },
          organizingTeam: { ...prev.organizingTeam, ...pf.organizingTeam },
          proposalLetter: {
            ...(pf.proposalLetter || {}),
            ...prev.proposalLetter,
            proposalTitle: prev.proposalLetter?.proposalTitle || pf.proposalLetter?.proposalTitle || '',
            subject: prev.proposalLetter?.subject || pf.proposalLetter?.subject || '',
            introductionPurpose:
              prev.proposalLetter?.introductionPurpose || pf.proposalLetter?.introductionPurpose || '',
            proposedOverview: {
              ...(pf.proposalLetter?.proposedOverview || {}),
              ...(prev.proposalLetter?.proposedOverview?.proposedDate
                ? prev.proposalLetter.proposedOverview
                : {
                    ...(pf.proposalLetter?.proposedOverview || {}),
                    ...(Object.fromEntries(
                      Object.entries(prev.proposalLetter?.proposedOverview || {}).filter(([, v]) => Boolean(v))
                    ))
                  })
            },
            proposedObjectives:
              prev.proposalLetter?.proposedObjectives?.length > 0
                ? prev.proposalLetter.proposedObjectives
                : pf.proposalLetter?.proposedObjectives || [],
            resourcesRequired:
              prev.proposalLetter?.resourcesRequired?.length > 0
                ? prev.proposalLetter.resourcesRequired
                : pf.proposalLetter?.resourcesRequired || [],
            proposedRewards:
              prev.proposalLetter?.proposedRewards || pf.proposalLetter?.proposedRewards || '',
            tentativeTimeline:
              prev.proposalLetter?.tentativeTimeline?.length > 0
                ? prev.proposalLetter.tentativeTimeline
                : pf.proposalLetter?.tentativeTimeline || [],
            approvalRequestClosing:
              prev.proposalLetter?.approvalRequestClosing || pf.proposalLetter?.approvalRequestClosing || ''
          },
          pdfConfig: pf.pdfConfig
            ? {
                ...prev.pdfConfig,
                instituteHeader: {
                  ...prev.pdfConfig.instituteHeader,
                  ...(pf.pdfConfig.instituteHeader || {})
                }
              }
            : prev.pdfConfig,
          documents: {
            ...prev.documents,
            eventPoster: pf.documents?.eventPoster?.url
              ? pf.documents.eventPoster
              : prev.documents.eventPoster,
            photographs:
              prev.documents.photographs?.length > 0
                ? prev.documents.photographs
                : pf.documents?.photographs || []
          }
        }));
        setMissingNotes([
          ...(res.missingFields || []),
          ...(res.metricWarnings || []),
          ...(res.assetWarnings || [])
        ]);
        setSuccess(`Retrieved verified data from "${pf.overview.eventName}". Original event record remains untouched.`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to prefill event data.');
    } finally {
      setPrefilling(false);
    }
  };

  const ensureReportPersisted = async (overrideStatus = null) => {
    const payload = overrideStatus ? { ...form, status: overrideStatus } : form;
    if (!reportIdRef.current) {
      const created = await reportApi.createReport(payload);
      if (created?.success && created.report) {
        applyServerReportToState(created.report);
        if (!isEditMode) {
          navigate(`/admin/reports/${created.report._id}/edit`, { replace: true });
        }
        return created.report;
      }
      throw new Error('Could not create report draft.');
    }
    const updated = await reportApi.updateReport(reportIdRef.current, payload);
    if (updated?.success && updated.report) {
      applyServerReportToState(updated.report);
      return updated.report;
    }
    throw new Error('Could not save report.');
  };

  const handleSave = async (overrideStatus = null, goToPreview = false) => {
    if (!form.reportTitle.trim() && !form.overview.eventName.trim()) {
      setError('Please enter a Report Title or select an Event first.');
      return;
    }
    try {
      setSaving(true);
      setError('');
      const saved = await ensureReportPersisted(overrideStatus);
      setSuccess(
        overrideStatus === 'Ready for Review'
          ? 'Report marked Ready for Review.'
          : 'Report saved cleanly.'
      );
      if (goToPreview && saved?._id) {
        navigate(`/admin/reports/${saved._id}/preview`);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to save report.');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateAiSection = async (sectionKey) => {
    if (!form.reportTitle.trim() && !form.overview.eventName.trim()) {
      setError('Please select an Event or enter a Report Title in Section A before generating AI drafts.');
      return;
    }
    try {
      setBusyAiSection(sectionKey);
      setError('');
      const saved = await ensureReportPersisted();
      const res = await reportApi.generateAiSection(saved._id, sectionKey);
      if (res?.success && res.report) {
        applyServerReportToState(res.report);
        if (sectionKey === 'topicsCovered') {
          if (!res.topics || res.topics.length === 0) {
            setError(
              res.draft?.needsManualInput?.[0] ||
                'No verified event details available yet to generate topics. Add topics manually below.'
            );
          } else {
            setSuccess(res.message);
          }
          return;
        }
        if (!res.draft?.content) {
          setError(
            res.draft?.needsManualInput?.[0] ||
              `No facts available to draft ${sectionKey}. Enter verified event data first.`
          );
        } else {
          setSuccess(res.message);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'AI draft generation failed.');
    } finally {
      setBusyAiSection('');
    }
  };

  const handleGridFsAttachmentUpload = async (category, files, captionText = '') => {
    if (!files || files.length === 0) return;
    try {
      setUploadingKey(category);
      setError('');
      const saved = await ensureReportPersisted();
      let latestReport = saved;
      for (let i = 0; i < files.length; i += 1) {
        const res = await reportApi.uploadAttachment(
          saved._id,
          category,
          files[i],
          captionText || ''
        );
        if (res?.report) latestReport = res.report;
      }
      applyServerReportToState(latestReport);
      setSuccess(`Uploaded ${files.length} file(s) under ${category}.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Attachment upload failed.');
    } finally {
      setUploadingKey('');
    }
  };

  const handleExtractProposalFromEvent = async () => {
    if (!form.eventId) {
      setError('Please select a Linked Event in Section A first so details can be extracted automatically.');
      return;
    }
    try {
      setPrefilling(true);
      setError('');
      const res = await reportApi.getEventPrefill(form.eventId);
      if (res?.success && res.prefill?.proposalLetter) {
        const ep = res.prefill.proposalLetter;
        markDirtyAndSet((prev) => ({
          ...prev,
          proposalLetter: {
            ...prev.proposalLetter,
            ...ep,
            letterDate: prev.proposalLetter?.letterDate || ep.letterDate || '',
            proposedOverview: {
              ...(ep.proposedOverview || {}),
              ...(Object.fromEntries(
                Object.entries(prev.proposalLetter?.proposedOverview || {}).filter(([, v]) => Boolean(v))
              ))
            }
          }
        }));
        setSuccess('Automatically extracted proposal details from selected event.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to extract proposal details from event.');
    } finally {
      setPrefilling(false);
    }
  };

  const handleGenerateProposalLetter = async () => {
    if (!form.reportTitle.trim() && !form.overview.eventName.trim()) {
      setError('Please select an Event or enter a Report Title first before generating the Proposal Letter.');
      return;
    }
    try {
      setBusyProposalAction('generate');
      setError('');
      const saved = await ensureReportPersisted();
      const res = await reportApi.generateProposal(saved._id);
      if (res?.success && res.report) {
        applyServerReportToState(res.report);
        setShowProposalPreview(true);
        if (res.needsManualInput?.length) {
          setMissingNotes((prev) => Array.from(new Set([...prev, ...res.needsManualInput])));
        }
        setSuccess('Generated professional 1-page Proposal Letter strictly from verified event & admin inputs.');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Proposal generation failed.');
    } finally {
      setBusyProposalAction('');
    }
  };

  const handleApproveProposalLetter = async () => {
    if (!form.reportTitle.trim() && !form.overview.eventName.trim()) {
      setError('Please save report metadata before approving the Proposal Letter.');
      return;
    }
    try {
      setBusyProposalAction('approve');
      setError('');
      const saved = await ensureReportPersisted();
      const res = await reportApi.approveProposal(saved._id);
      if (res?.success && res.report) {
        applyServerReportToState(res.report);
        setSuccess('Proposal Letter approved and locked. Regenerating Main Report sections will preserve this approved proposal.');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not approve Proposal Letter.');
    } finally {
      setBusyProposalAction('');
    }
  };

  const updateProposalField = (updater) => {
    markDirtyAndSet((prev) => ({
      ...prev,
      proposalLetter: {
        ...(typeof updater === 'function' ? updater(prev.proposalLetter) : updater),
        _allowApprovedProposalEdit: true
      }
    }));
  };

  const handleUploadBrandingLogo = async (file) => {
    if (!file) return;
    try {
      setUploadingKey('brandingLogo');
      setError('');
      const res = await reportApi.uploadBrandingLogo(file);
      if (res?.success && res.branding) {
        markDirtyAndSet((prev) => ({
          ...prev,
          pdfConfig: {
            ...prev.pdfConfig,
            instituteHeader: {
              ...prev.pdfConfig.instituteHeader,
              instituteLogoUrl: res.branding.instituteLogo?.url || '',
              instituteLogoGridFsId: res.branding.instituteLogo?.gridFsFileId || null,
              instituteLogoMimeType: res.branding.instituteLogo?.mimeType || '',
              usePlaceholderSlot: false
            }
          }
        }));
        setSuccess('Uploaded official AIMT logo securely to institutional storage.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload AIMT logo.');
    } finally {
      setUploadingKey('');
    }
  };

  const handleBrandingLogoMode = async (mode) => {
    try {
      setUploadingKey('brandingLogo');
      setError('');
      const res = await reportApi.removeBrandingLogo(mode);
      if (res?.success && res.branding) {
        markDirtyAndSet((prev) => ({
          ...prev,
          pdfConfig: {
            ...prev.pdfConfig,
            instituteHeader: {
              ...prev.pdfConfig.instituteHeader,
              instituteLogoUrl: res.branding.instituteLogo?.url || '',
              instituteLogoGridFsId: res.branding.instituteLogo?.gridFsFileId || null,
              instituteLogoMimeType: '',
              usePlaceholderSlot: mode === 'placeholder'
            }
          }
        }));
        setSuccess(
          mode === 'placeholder'
            ? 'Switched left header slot to labeled AIMT Logo placeholder.'
            : 'Restored bundled official AIMT logo asset.'
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update logo setting.');
    } finally {
      setUploadingKey('');
    }
  };

  const handleSaveGlobalBranding = async () => {
    try {
      setSaving(true);
      setError('');
      const hdr = form.pdfConfig?.instituteHeader || {};
      const res = await reportApi.updateBranding({
        instituteName: hdr.instituteName,
        departmentName: hdr.departmentName,
        chapterName: hdr.chapterName,
        instituteLogoWidth: hdr.instituteLogoWidth,
        instituteLogoHeight: hdr.instituteLogoHeight,
        usePlaceholderSlot: hdr.usePlaceholderSlot
      });
      if (res?.success) {
        setSuccess('Saved institutional branding & logo dimensions as default for future reports.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update institutional branding.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddExternalPhotoUrl = () => {
    if (!newPhotoUrl.trim()) return;
    const selectedCount = (form.documents?.photographs || []).filter((p) => p?.selectedForReport !== false).length;
    markDirtyAndSet((prev) => ({
      ...prev,
      documents: {
        ...prev.documents,
        photographs: [
          ...(prev.documents.photographs || []),
          {
            url: newPhotoUrl.trim(),
            caption: newPhotoCaption.trim(),
            selectedForReport: selectedCount < 6,
            categoryTag: '',
            displayOrder: (prev.documents.photographs || []).length
          }
        ]
      }
    }));
    setNewPhotoUrl('');
    setNewPhotoCaption('');
  };

  const movePhoto = (idx, dir) => {
    markDirtyAndSet((prev) => {
      const list = [...(prev.documents.photographs || [])];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return {
        ...prev,
        documents: {
          ...prev.documents,
          photographs: list.map((p, i) => ({ ...p, displayOrder: i }))
        }
      };
    });
  };

  const updateListField = (section, field, updater) => {
    markDirtyAndSet((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: updater(prev[section]?.[field] || [])
      }
    }));
  };

  if (loading) {
    return <div className="p-10 text-center text-text-secondary text-xs">Initializing Report Studio...</div>;
  }

  return (
    <div className="space-y-6 font-sans text-xs">
      {/* Top Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="space-y-1">
          <Link to="/admin/reports" className="inline-flex items-center gap-1.5 text-text-secondary hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5 text-[#A855F7]" />
            <span>Back to Event Reports</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-white">
              {reportId ? `Edit Report: ${form.reportCode || ''}` : 'Create New Event Report'}
            </h1>
            <ReportStatusBadge status={form.status} />
            {autosaveState === 'saving' && (
              <span className="text-[11px] text-amber-300">Autosaving...</span>
            )}
            {autosaveState && autosaveState !== 'saving' && (
              <span className="text-[11px] text-emerald-300">{autosaveState}</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('Draft')}
            className="btn-secondary py-2 px-3"
          >
            <Save className="w-3.5 h-3.5 text-[#A855F7]" />
            <span>{saving ? 'Saving...' : 'Save Draft'}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('Ready for Review')}
            className="py-2 px-3 border border-amber-500/40 bg-amber-950/30 text-amber-300 hover:bg-amber-950/50 font-semibold"
          >
            Mark Ready for Review
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(null, true)}
            className="btn-primary py-2 px-4"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Save &amp; Preview PDF</span>
          </button>
        </div>
      </div>

      {success && (
        <div className="p-3 bg-[#A855F7]/15 border border-[#A855F7]/40 text-white flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#A855F7] shrink-0" />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Hybrid Event Picker Banner */}
      <div className="bg-[#1B2230] border border-white/15 p-5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-bold text-white">
              Hybrid Event Data Integration
            </h2>
            <p className="text-[11px] text-text-secondary">
              Select an existing AWS SBG event to automatically import available fields, speakers, verified counts, posters, and gallery photos. Editing this report will never alter the source event.
            </p>
          </div>
          {prefilling && <span className="text-xs text-[#C084FC]">Retrieving event data...</span>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium text-text-secondary mb-1">
              Source Event (Optional)
            </label>
            <select
              value={form.eventId || ''}
              onChange={(e) => handleSelectEventPrefill(e.target.value)}
              className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
            >
              <option value="">-- Manual entry / select an existing event --</option>
              {events.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  {ev.title} ({ev.eventDate ? ev.eventDate.split('T')[0] : 'TBD'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-text-secondary mb-1">
              Report Title *
            </label>
            <input
              type="text"
              required
              value={form.reportTitle}
              onChange={(e) => markDirtyAndSet((prev) => ({ ...prev, reportTitle: e.target.value }))}
              placeholder="e.g. AWS Cloud Quest Webinar — Post-Event Report"
              className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
            />
          </div>
        </div>

        {missingNotes.length > 0 && (
          <div className="p-3 bg-amber-950/25 border border-amber-500/30 text-amber-200 text-[11px]">
            <span className="font-semibold">Fields needing post-event input: </span>
            {missingNotes.join(' • ')}
          </div>
        )}
      </div>

      {/* 4 Clearly Separated Report Studio Workspaces */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {WORKSPACE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = workspaceTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setWorkspaceTab(tab.id)}
              className={`p-3.5 text-left border transition-colors flex items-center gap-2.5 ${
                active
                  ? 'bg-[#A855F7]/15 border-[#A855F7] text-white font-semibold'
                  : 'bg-[#1B2230] border-white/15 text-text-secondary hover:text-white hover:border-white/30'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C084FC]' : 'text-text-muted'}`} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Editor Shell */}
      {workspaceTab === 'report' && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Section Tabs */}
        <div className="lg:col-span-3 bg-[#1B2230] border border-white/15 p-3 space-y-1 lg:sticky lg:top-6">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`w-full text-left px-3 py-2.5 flex items-center gap-2.5 transition-colors border-l-2 ${
                  active
                    ? 'bg-[#11151D] text-white font-semibold border-[#A855F7]'
                    : 'text-text-secondary hover:text-white hover:bg-white/[0.03] border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#A855F7]' : 'text-text-muted'}`} />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Section Body */}
        <div className="lg:col-span-9 bg-[#1B2230] border border-white/15 p-6 space-y-6">
          {/* SECTION A: EVENT OVERVIEW */}
          {activeSection === 'A' && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-2">
                Section A: Event Overview
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-text-secondary mb-1">Event Name *</label>
                  <input
                    type="text"
                    value={form.overview.eventName}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: { ...prev.overview, eventName: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:border-[#A855F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Event Date</label>
                  <input
                    type="text"
                    value={form.overview.eventDate}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: { ...prev.overview, eventDate: e.target.value }
                      }))
                    }
                    placeholder="e.g. November 26, 2026"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:border-[#A855F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Event Time</label>
                  <input
                    type="text"
                    value={form.overview.eventTime}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: { ...prev.overview, eventTime: e.target.value }
                      }))
                    }
                    placeholder="e.g. 09:30 PM - 10:30 PM"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:border-[#A855F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Mode</label>
                  <select
                    value={form.overview.mode}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: { ...prev.overview, mode: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:border-[#A855F7] focus:outline-none"
                  >
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Platform or Venue</label>
                  <input
                    type="text"
                    value={form.overview.platformOrVenue}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: { ...prev.overview, platformOrVenue: e.target.value }
                      }))
                    }
                    placeholder="e.g. Seminar Hall 1, CSE Dept / Google Meet"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:border-[#A855F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Duration</label>
                  <input
                    type="text"
                    value={form.overview.duration}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: { ...prev.overview, duration: e.target.value }
                      }))
                    }
                    placeholder="e.g. 2 Hours"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:border-[#A855F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Category</label>
                  <input
                    type="text"
                    value={form.overview.category}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: { ...prev.overview, category: e.target.value }
                      }))
                    }
                    placeholder="e.g. Cloud Architecture Workshop"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:border-[#A855F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Organized By</label>
                  <input
                    type="text"
                    value={form.overview.organizedBy}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: { ...prev.overview, organizedBy: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:border-[#A855F7] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-text-secondary mb-1">Confirmed Registrations (optional verified #)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.overview.registeredCount ?? ''}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: {
                          ...prev.overview,
                          registeredCount: e.target.value === '' ? null : Number(e.target.value)
                        }
                      }))
                    }
                    placeholder="Leave blank if N/A"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Verified Attendance (optional verified #)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.overview.attendedCount ?? ''}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: {
                          ...prev.overview,
                          attendedCount: e.target.value === '' ? null : Number(e.target.value)
                        }
                      }))
                    }
                    placeholder="Leave blank if N/A"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Certificates Issued (optional verified #)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.overview.certificatesIssued ?? ''}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: {
                          ...prev.overview,
                          certificatesIssued: e.target.value === '' ? null : Number(e.target.value)
                        }
                      }))
                    }
                    placeholder="Leave blank if N/A"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Event Seat Limit (optional #)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.overview.seatLimit ?? ''}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: {
                          ...prev.overview,
                          seatLimit: e.target.value === '' ? null : Number(e.target.value)
                        }
                      }))
                    }
                    placeholder="e.g. 60"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-text-secondary mb-1">Chief Guest / Dignitary (optional)</label>
                  <input
                    type="text"
                    value={form.overview.chiefGuest || ''}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        overview: { ...prev.overview, chiefGuest: e.target.value }
                      }))
                    }
                    placeholder="Name & designation of Chief Guest (omitted if empty)"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
              </div>

              {(typeof form.overview.registeredCount === 'number' &&
                typeof form.overview.seatLimit === 'number' &&
                form.overview.seatLimit > 0 &&
                form.overview.registeredCount > form.overview.seatLimit) && (
                <div className="p-3 bg-amber-950/30 border border-amber-500/40 text-amber-200 text-[11px]">
                  <span className="font-semibold">Seat Limit Check: </span>
                  Confirmed Registrations ({form.overview.registeredCount}) exceeds Event Seat Limit ({form.overview.seatLimit}). Please verify or note in Metrics Clarification.
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  ['activitiesConducted', 'Activities Conducted (optional)', 'e.g. Live AWS Console Walkthrough...'],
                  ['quizWinners', 'Quiz Winners / Recognition (optional)', 'e.g. 1st Prize: Student Name (CSE)']
                ].map(([listKey, labelText, ph]) => (
                  <div key={listKey} className="p-3.5 bg-[#11151D] border border-white/15 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{labelText}</span>
                      <button
                        type="button"
                        onClick={() => updateListField('overview', listKey, (arr) => [...arr, ''])}
                        className="btn-secondary py-1 px-2 text-[11px]"
                      >
                        <Plus className="w-3 h-3" /> Add
                      </button>
                    </div>
                    {(form.overview?.[listKey] || []).map((val, idx) => (
                      <div key={idx} className="flex gap-1.5">
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            updateListField('overview', listKey, (arr) =>
                              arr.map((it, i) => (i === idx ? e.target.value : it))
                            )
                          }
                          placeholder={ph}
                          className="flex-1 px-2.5 py-1.5 bg-[#171C26] border border-white/15 text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateListField('overview', listKey, (arr) => arr.filter((_, i) => i !== idx))
                          }
                          className="p-1.5 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-text-secondary mb-1">
                  Metrics Clarification Note (required if attendance/certificates exceed registrations or each other)
                </label>
                <input
                  type="text"
                  value={form.overview.metricsClarification || ''}
                  onChange={(e) =>
                    markDirtyAndSet((prev) => ({
                      ...prev,
                      overview: { ...prev.overview, metricsClarification: e.target.value }
                    }))
                  }
                  placeholder="e.g. Certificates include verified online attendees alongside campus QR scans"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:border-[#A855F7] focus:outline-none"
                />
              </div>

              {(typeof form.overview.registeredCount === 'number' &&
                typeof form.overview.attendedCount === 'number' &&
                form.overview.attendedCount > form.overview.registeredCount) ||
              (typeof form.overview.attendedCount === 'number' &&
                typeof form.overview.certificatesIssued === 'number' &&
                form.overview.certificatesIssued > form.overview.attendedCount) ||
              (typeof form.overview.registeredCount === 'number' &&
                typeof form.overview.certificatesIssued === 'number' &&
                form.overview.certificatesIssued > form.overview.registeredCount) ? (
                <div className="p-3 bg-amber-950/30 border border-amber-500/40 text-amber-200 text-[11px]">
                  <span className="font-semibold">Metric Check Notice: </span>
                  One or more metrics exceed earlier funnel counts (for example, Certificates Issued vs Verified Attendance). Genuine counts are preserved—please clarify the reason above before Final Approval.
                </div>
              ) : null}

              <div>
                <label className="block text-text-secondary mb-1">
                  Reference Event Summary (Editor reference only — omitted from PDF Event Details)
                </label>
                <textarea
                  rows={4}
                  value={form.overview.eventDescription}
                  onChange={(e) =>
                    markDirtyAndSet((prev) => ({
                      ...prev,
                      overview: { ...prev.overview, eventDescription: e.target.value }
                    }))
                  }
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:border-[#A855F7] focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* SECTION B: EVENT OBJECTIVE */}
          {activeSection === 'B' && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-2">
                Section B: Event Objective
              </h2>

              <AiSectionBox
                sectionKey="objective"
                title="Event Objective"
                aiDraft={form.aiDrafts?.objective}
                sourceMode={form.pdfConfig?.sectionSourceMode?.objective}
                busySection={busyAiSection}
                onGenerate={handleGenerateAiSection}
                onEditDraft={(key, content) =>
                  markDirtyAndSet((prev) => ({
                    ...prev,
                    aiDrafts: {
                      ...prev.aiDrafts,
                      [key]: { ...(prev.aiDrafts?.[key] || {}), content, editedByUser: true }
                    },
                    pdfConfig: {
                      ...prev.pdfConfig,
                      sectionSourceMode: { ...prev.pdfConfig?.sectionSourceMode, [key]: 'ai' }
                    }
                  }))
                }
                onToggleSourceMode={(key, mode) =>
                  markDirtyAndSet((prev) => ({
                    ...prev,
                    pdfConfig: {
                      ...prev.pdfConfig,
                      sectionSourceMode: { ...prev.pdfConfig.sectionSourceMode, [key]: mode }
                    }
                  }))
                }
              />

              <details className="bg-[#11151D] border border-white/10 p-3.5 group">
                <summary className="cursor-pointer font-semibold text-text-secondary hover:text-white flex items-center justify-between text-xs">
                  <span>Structured Source Inputs (Optional bullets used when Generating)</span>
                  <span className="text-[10px] text-text-muted">Click to expand</span>
                </summary>
                <div className="space-y-4 pt-4 mt-3 border-t border-white/10">
                  <div>
                    <label className="block text-text-secondary mb-1">Primary Objective</label>
                    <textarea
                      rows={3}
                      value={form.objective.primaryObjective}
                      onChange={(e) =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          objective: { ...prev.objective, primaryObjective: e.target.value }
                        }))
                      }
                      placeholder="Describe the core purpose and goals of the session..."
                      className="w-full px-3 py-2 bg-[#171C26] border border-white/15 text-white focus:border-[#A855F7] focus:outline-none"
                    />
                  </div>

                  {/* Additional Objectives */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-text-secondary font-medium">Additional Objectives</label>
                      <button
                        type="button"
                        onClick={() => updateListField('objective', 'additionalObjectives', (arr) => [...arr, ''])}
                        className="btn-secondary py-1 px-2.5 text-[11px]"
                      >
                        <Plus className="w-3 h-3" /> Add objective
                      </button>
                    </div>
                    {(form.objective.additionalObjectives || []).map((val, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            updateListField('objective', 'additionalObjectives', (arr) =>
                              arr.map((item, i) => (i === idx ? e.target.value : item))
                            )
                          }
                          className="flex-1 px-3 py-2 bg-[#171C26] border border-white/15 text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateListField('objective', 'additionalObjectives', (arr) =>
                              arr.filter((_, i) => i !== idx)
                            )
                          }
                          className="p-2 border border-white/15 text-red-400 hover:border-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Expected Outcomes */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-text-secondary font-medium">Expected Outcomes</label>
                      <button
                        type="button"
                        onClick={() => updateListField('objective', 'expectedOutcomes', (arr) => [...arr, ''])}
                        className="btn-secondary py-1 px-2.5 text-[11px]"
                      >
                        <Plus className="w-3 h-3" /> Add outcome
                      </button>
                    </div>
                    {(form.objective.expectedOutcomes || []).map((val, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            updateListField('objective', 'expectedOutcomes', (arr) =>
                              arr.map((item, i) => (i === idx ? e.target.value : item))
                            )
                          }
                          className="flex-1 px-3 py-2 bg-[#171C26] border border-white/15 text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateListField('objective', 'expectedOutcomes', (arr) =>
                              arr.filter((_, i) => i !== idx)
                            )
                          }
                          className="p-2 border border-white/15 text-red-400 hover:border-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </details>
            </div>
          )}

          {/* SECTION C: EVENT STRUCTURE */}
          {activeSection === 'C' && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-2">
                Section C: Event Structure
              </h2>
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-text-secondary mb-1">Event Format</label>
                  <input
                    type="text"
                    value={form.structure.eventFormat}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        structure: { ...prev.structure, eventFormat: e.target.value }
                      }))
                    }
                    placeholder="e.g. Keynote + Hands-on AWS Lab + Interactive Q&A"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Eligible Participants</label>
                  <input
                    type="text"
                    value={form.structure.eligibleParticipants}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        structure: { ...prev.structure, eligibleParticipants: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">
                    Participating Departments (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={(form.structure.participatingDepartments || []).join(', ')}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        structure: {
                          ...prev.structure,
                          participatingDepartments: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean)
                        }
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Prerequisites</label>
                  <textarea
                    rows={2}
                    value={form.structure.prerequisites}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        structure: { ...prev.structure, prerequisites: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Certificate Information</label>
                  <textarea
                    rows={2}
                    value={form.structure.certificateInformation}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        structure: { ...prev.structure, certificateInformation: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION D: TOPICS COVERED WITH NESTED BULLETS + AI GENERATION */}
          {activeSection === 'D' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Section D: Topics Covered
                  </h2>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    Generate structured curriculum topics using AI or add manually. Edit any module or bullet below so only actually covered topics appear in the PDF.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyAiSection === 'topicsCovered'}
                    onClick={() => handleGenerateAiSection('topicsCovered')}
                    className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-60"
                  >
                    <Sparkles className={`w-3.5 h-3.5 text-[#C084FC] ${busyAiSection === 'topicsCovered' ? 'animate-spin' : ''}`} />
                    <span>
                      {busyAiSection === 'topicsCovered'
                        ? 'Generating Topics...'
                        : (form.topicsCovered || []).length > 0
                          ? 'Regenerate Topics with AI'
                          : 'Generate Topics with AI'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        topicsCovered: [...(prev.topicsCovered || []), { title: '', subtopics: [] }]
                      }))
                    }
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add topic
                  </button>
                </div>
              </div>

              {(form.topicsCovered || []).length === 0 ? (
                <p className="text-text-muted">No topics added yet. Add modules and nested bullet points covered during the session.</p>
              ) : (
                <div className="space-y-4">
                  {form.topicsCovered.map((topic, tIdx) => (
                    <div key={tIdx} className="p-4 bg-[#11151D] border border-white/15 space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[#A855F7] font-bold">#{tIdx + 1}</span>
                        <input
                          type="text"
                          value={topic.title}
                          onChange={(e) =>
                            markDirtyAndSet((prev) => ({
                              ...prev,
                              topicsCovered: prev.topicsCovered.map((t, i) =>
                                i === tIdx ? { ...t, title: e.target.value } : t
                              )
                            }))
                          }
                          placeholder="Topic title (e.g. Introduction to AWS Cloud Infrastructure)"
                          className="flex-1 px-3 py-2 bg-[#171C26] border border-white/15 text-white font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            markDirtyAndSet((prev) => ({
                              ...prev,
                              topicsCovered: prev.topicsCovered.filter((_, i) => i !== tIdx)
                            }))
                          }
                          className="p-2 border border-white/15 text-red-400 hover:border-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="pl-5 space-y-2 border-l border-[#A855F7]/30">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-text-muted">Nested Bullet Points</span>
                          <button
                            type="button"
                            onClick={() =>
                              markDirtyAndSet((prev) => ({
                                ...prev,
                                topicsCovered: prev.topicsCovered.map((t, i) =>
                                  i === tIdx
                                    ? { ...t, subtopics: [...(t.subtopics || []), ''] }
                                    : t
                                )
                              }))
                            }
                            className="text-[11px] text-[#C084FC] hover:underline inline-flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" /> Add bullet
                          </button>
                        </div>

                        {(topic.subtopics || []).map((sub, sIdx) => (
                          <div key={sIdx} className="flex items-center gap-2">
                            <span className="text-text-muted">•</span>
                            <input
                              type="text"
                              value={sub}
                              onChange={(e) =>
                                markDirtyAndSet((prev) => ({
                                  ...prev,
                                  topicsCovered: prev.topicsCovered.map((t, i) =>
                                    i === tIdx
                                      ? {
                                          ...t,
                                          subtopics: t.subtopics.map((st, si) =>
                                            si === sIdx ? e.target.value : st
                                          )
                                        }
                                      : t
                                  )
                                }))
                              }
                              placeholder="Subtopic bullet..."
                              className="flex-1 px-2.5 py-1.5 bg-[#171C26] border border-white/10 text-white"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                markDirtyAndSet((prev) => ({
                                  ...prev,
                                  topicsCovered: prev.topicsCovered.map((t, i) =>
                                    i === tIdx
                                      ? {
                                          ...t,
                                          subtopics: t.subtopics.filter((_, si) => si !== sIdx)
                                        }
                                      : t
                                  )
                                }))
                              }
                              className="p-1.5 text-red-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION E: SESSION HIGHLIGHTS */}
          {activeSection === 'E' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <h2 className="font-display text-lg font-bold text-white">
                  Section E: Session Highlights
                </h2>
              </div>

              <AiSectionBox
                sectionKey="sessionHighlights"
                title="Session Highlights"
                aiDraft={form.aiDrafts?.sessionHighlights}
                sourceMode={form.pdfConfig?.sectionSourceMode?.sessionHighlights}
                busySection={busyAiSection}
                onGenerate={handleGenerateAiSection}
                onEditDraft={(key, content) =>
                  markDirtyAndSet((prev) => ({
                    ...prev,
                    aiDrafts: {
                      ...prev.aiDrafts,
                      [key]: { ...(prev.aiDrafts?.[key] || {}), content, editedByUser: true }
                    },
                    pdfConfig: {
                      ...prev.pdfConfig,
                      sectionSourceMode: { ...prev.pdfConfig?.sectionSourceMode, [key]: 'ai' }
                    }
                  }))
                }
                onToggleSourceMode={(key, mode) =>
                  markDirtyAndSet((prev) => ({
                    ...prev,
                    pdfConfig: {
                      ...prev.pdfConfig,
                      sectionSourceMode: { ...prev.pdfConfig.sectionSourceMode, [key]: mode }
                    }
                  }))
                }
              />

              <details className="bg-[#11151D] border border-white/10 p-3.5">
                <summary className="cursor-pointer font-semibold text-text-secondary hover:text-white flex items-center justify-between text-xs">
                  <span>Structured Highlight Cards ({(form.sessionHighlights || []).length} recorded)</span>
                  <span className="text-[10px] text-text-muted">Click to expand</span>
                </summary>
                <div className="space-y-3 pt-4 mt-3 border-t border-white/10">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          sessionHighlights: [
                            ...(prev.sessionHighlights || []),
                            { title: '', description: '' }
                          ]
                        }))
                      }
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add highlight card
                    </button>
                  </div>

                  {(form.sessionHighlights || []).map((item, idx) => (
                    <div key={idx} className="p-3 bg-[#171C26] border border-white/15 space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) =>
                            markDirtyAndSet((prev) => ({
                              ...prev,
                              sessionHighlights: prev.sessionHighlights.map((h, i) =>
                                i === idx ? { ...h, title: e.target.value } : h
                              )
                            }))
                          }
                          placeholder="Highlight title (e.g. Live Website Hosting Demo on S3)"
                          className="flex-1 px-3 py-2 bg-[#11151D] border border-white/15 text-white font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            markDirtyAndSet((prev) => ({
                              ...prev,
                              sessionHighlights: prev.sessionHighlights.filter((_, i) => i !== idx)
                            }))
                          }
                          className="p-2 border border-white/15 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={item.description}
                        onChange={(e) =>
                          markDirtyAndSet((prev) => ({
                            ...prev,
                            sessionHighlights: prev.sessionHighlights.map((h, i) =>
                              i === idx ? { ...h, description: e.target.value } : h
                            )
                          }))
                        }
                        placeholder="Describe what actually happened during this segment..."
                        className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                      />
                    </div>
                  ))}
                </div>
              </details>
            </div>
          )}

          {/* SECTION F: FEEDBACK, TAKEAWAYS & CONCLUSION */}
          {activeSection === 'F' && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-2">
                Section F: Feedback, Takeaways &amp; Conclusion
              </h2>

              <AiSectionBox
                sectionKey="feedbackAndTakeaways"
                title="Feedback & Takeaways"
                aiDraft={form.aiDrafts?.feedbackAndTakeaways}
                sourceMode={form.pdfConfig?.sectionSourceMode?.feedbackAndTakeaways}
                busySection={busyAiSection}
                onGenerate={handleGenerateAiSection}
                onEditDraft={(key, content) =>
                  markDirtyAndSet((prev) => ({
                    ...prev,
                    aiDrafts: {
                      ...prev.aiDrafts,
                      [key]: { ...(prev.aiDrafts?.[key] || {}), content, editedByUser: true }
                    },
                    pdfConfig: {
                      ...prev.pdfConfig,
                      sectionSourceMode: { ...prev.pdfConfig?.sectionSourceMode, [key]: 'ai' }
                    }
                  }))
                }
                onToggleSourceMode={(key, mode) =>
                  markDirtyAndSet((prev) => ({
                    ...prev,
                    pdfConfig: {
                      ...prev.pdfConfig,
                      sectionSourceMode: { ...prev.pdfConfig.sectionSourceMode, [key]: mode }
                    }
                  }))
                }
              />

              <AiSectionBox
                sectionKey="conclusion"
                title="Conclusion"
                aiDraft={form.aiDrafts?.conclusion}
                sourceMode={form.pdfConfig?.sectionSourceMode?.conclusion}
                busySection={busyAiSection}
                onGenerate={handleGenerateAiSection}
                onEditDraft={(key, content) =>
                  markDirtyAndSet((prev) => ({
                    ...prev,
                    aiDrafts: {
                      ...prev.aiDrafts,
                      [key]: { ...(prev.aiDrafts?.[key] || {}), content, editedByUser: true }
                    },
                    pdfConfig: {
                      ...prev.pdfConfig,
                      sectionSourceMode: { ...prev.pdfConfig?.sectionSourceMode, [key]: 'ai' }
                    }
                  }))
                }
                onToggleSourceMode={(key, mode) =>
                  markDirtyAndSet((prev) => ({
                    ...prev,
                    pdfConfig: {
                      ...prev.pdfConfig,
                      sectionSourceMode: { ...prev.pdfConfig.sectionSourceMode, [key]: mode }
                    }
                  }))
                }
              />

              <details className="bg-[#11151D] border border-white/10 p-3.5">
                <summary className="cursor-pointer font-semibold text-text-secondary hover:text-white flex items-center justify-between text-xs">
                  <span>Structured Feedback &amp; Outcomes Inputs (Optional)</span>
                  <span className="text-[10px] text-text-muted">Click to expand</span>
                </summary>
                <div className="space-y-4 pt-4 mt-3 border-t border-white/10">
                  <div>
                    <label className="block text-text-secondary mb-1">Student Feedback</label>
                    <textarea
                      rows={2}
                      value={form.feedbackAndTakeaways.studentFeedback}
                      onChange={(e) =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          feedbackAndTakeaways: {
                            ...prev.feedbackAndTakeaways,
                            studentFeedback: e.target.value
                          }
                        }))
                      }
                      placeholder="Enter verified participant feedback summary..."
                      className="w-full px-3 py-2 bg-[#171C26] border border-white/15 text-white"
                    />
                  </div>

                  {/* Learning Outcomes */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-text-secondary font-medium">Learning Outcomes</label>
                      <button
                        type="button"
                        onClick={() => updateListField('feedbackAndTakeaways', 'learningOutcomes', (arr) => [...arr, ''])}
                        className="btn-secondary py-1 px-2.5 text-[11px]"
                      >
                        <Plus className="w-3 h-3" /> Add learning outcome
                      </button>
                    </div>
                    {(form.feedbackAndTakeaways.learningOutcomes || []).map((val, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            updateListField('feedbackAndTakeaways', 'learningOutcomes', (arr) =>
                              arr.map((item, i) => (i === idx ? e.target.value : item))
                            )
                          }
                          className="flex-1 px-3 py-2 bg-[#171C26] border border-white/15 text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateListField('feedbackAndTakeaways', 'learningOutcomes', (arr) =>
                              arr.filter((_, i) => i !== idx)
                            )
                          }
                          className="p-2 border border-white/15 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Key Takeaways */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-text-secondary font-medium">Key Takeaways</label>
                      <button
                        type="button"
                        onClick={() => updateListField('feedbackAndTakeaways', 'keyTakeaways', (arr) => [...arr, ''])}
                        className="btn-secondary py-1 px-2.5 text-[11px]"
                      >
                        <Plus className="w-3 h-3" /> Add takeaway
                      </button>
                    </div>
                    {(form.feedbackAndTakeaways.keyTakeaways || []).map((val, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            updateListField('feedbackAndTakeaways', 'keyTakeaways', (arr) =>
                              arr.map((item, i) => (i === idx ? e.target.value : item))
                            )
                          }
                          className="flex-1 px-3 py-2 bg-[#171C26] border border-white/15 text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateListField('feedbackAndTakeaways', 'keyTakeaways', (arr) =>
                              arr.filter((_, i) => i !== idx)
                            )
                          }
                          className="p-2 border border-white/15 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-text-secondary mb-1">Overall Event Outcome</label>
                    <textarea
                      rows={2}
                      value={form.feedbackAndTakeaways.overallOutcome}
                      onChange={(e) =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          feedbackAndTakeaways: {
                            ...prev.feedbackAndTakeaways,
                            overallOutcome: e.target.value
                          }
                        }))
                      }
                      className="w-full px-3 py-2 bg-[#171C26] border border-white/15 text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-text-secondary mb-1">Manual Conclusion Text</label>
                    <textarea
                      rows={2}
                      value={form.feedbackAndTakeaways.conclusion}
                      onChange={(e) =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          feedbackAndTakeaways: {
                            ...prev.feedbackAndTakeaways,
                            conclusion: e.target.value
                          }
                        }))
                      }
                      placeholder="Formal closing remarks..."
                      className="w-full px-3 py-2 bg-[#171C26] border border-white/15 text-white"
                    />
                  </div>
                </div>
              </details>
            </div>
          )}

          {/* SECTION G: ORGANIZING TEAM */}
          {activeSection === 'G' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <h2 className="font-display text-lg font-bold text-white">
                  Section G: Organizing Team &amp; Presenters
                </h2>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await reportApi.getDefaultTeam();
                    if (res?.success && res.organizingTeam) {
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        organizingTeam: {
                          ...res.organizingTeam,
                          sessionPresenters: prev.organizingTeam.sessionPresenters || []
                        }
                      }));
                    }
                  }}
                  className="btn-secondary py-1.5 px-3 text-[11px]"
                >
                  <RefreshCw className="w-3 h-3" /> Sync from AWS SBG DB Roster
                </button>
              </div>

              {/* 7 Primary Organizing Roles */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  ['awsSbgLeader', 'AWS SBG Leader'],
                  ['facultyAdvisor', 'Faculty Advisor'],
                  ['eventManagementHead', 'Event & Management Head'],
                  ['technicalHead', 'Technical Head'],
                  ['communityOutreachHead', 'Community & Outreach Head'],
                  ['marketingSponsorshipHead', 'Marketing & Sponsorship Head'],
                  ['contentDesignHead', 'Content & Design Head']
                ].map(([fieldKey, label]) => (
                  <div key={fieldKey} className="p-3.5 bg-[#11151D] border border-white/10 space-y-2">
                    <div className="text-[11px] font-semibold text-[#C084FC]">{label}</div>
                    <input
                      type="text"
                      value={form.organizingTeam?.[fieldKey]?.name || ''}
                      onChange={(e) =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          organizingTeam: {
                            ...prev.organizingTeam,
                            [fieldKey]: {
                              ...(prev.organizingTeam?.[fieldKey] || {}),
                              name: e.target.value
                            }
                          }
                        }))
                      }
                      placeholder="Full name"
                      className="w-full px-2.5 py-1.5 bg-[#171C26] border border-white/15 text-white"
                    />
                    <input
                      type="text"
                      value={form.organizingTeam?.[fieldKey]?.designation || ''}
                      onChange={(e) =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          organizingTeam: {
                            ...prev.organizingTeam,
                            [fieldKey]: {
                              ...(prev.organizingTeam?.[fieldKey] || {}),
                              designation: e.target.value
                            }
                          }
                        }))
                      }
                      placeholder="Designation / Branch / Dept"
                      className="w-full px-2.5 py-1.5 bg-[#171C26] border border-white/10 text-text-secondary"
                    />
                  </div>
                ))}
              </div>

              {/* Dynamic Lists: Session Presenters, Student Coordinators, Volunteers, Contributors */}
              {[
                ['sessionPresenters', 'Session Presenters (including External Guests)'],
                ['studentCoordinators', 'Student Coordinators'],
                ['volunteers', 'Volunteers'],
                ['additionalContributors', 'Additional External Contributors']
              ].map(([listKey, heading]) => (
                <div key={listKey} className="space-y-2 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-white">{heading}</h3>
                    <button
                      type="button"
                      onClick={() =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          organizingTeam: {
                            ...prev.organizingTeam,
                            [listKey]: [
                              ...(prev.organizingTeam?.[listKey] || []),
                              { ...EMPTY_PERSON, isExternal: listKey === 'sessionPresenters' || listKey === 'additionalContributors' }
                            ]
                          }
                        }))
                      }
                      className="btn-secondary py-1 px-2.5 text-[11px]"
                    >
                      <Plus className="w-3 h-3" /> Add person
                    </button>
                  </div>

                  {(form.organizingTeam?.[listKey] || []).map((person, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-[#11151D] p-2.5 border border-white/10 items-center">
                      <input
                        type="text"
                        value={person.name || ''}
                        onChange={(e) =>
                          markDirtyAndSet((prev) => ({
                            ...prev,
                            organizingTeam: {
                              ...prev.organizingTeam,
                              [listKey]: prev.organizingTeam[listKey].map((p, i) =>
                                i === idx ? { ...p, name: e.target.value } : p
                              )
                            }
                          }))
                        }
                        placeholder="Name"
                        className="sm:col-span-4 px-2.5 py-1.5 bg-[#171C26] border border-white/15 text-white"
                      />
                      <input
                        type="text"
                        value={person.designation || person.role || ''}
                        onChange={(e) =>
                          markDirtyAndSet((prev) => ({
                            ...prev,
                            organizingTeam: {
                              ...prev.organizingTeam,
                              [listKey]: prev.organizingTeam[listKey].map((p, i) =>
                                i === idx ? { ...p, designation: e.target.value, role: e.target.value } : p
                              )
                            }
                          }))
                        }
                        placeholder="Role / Designation"
                        className="sm:col-span-4 px-2.5 py-1.5 bg-[#171C26] border border-white/15 text-white"
                      />
                      <input
                        type="text"
                        value={person.organization || ''}
                        onChange={(e) =>
                          markDirtyAndSet((prev) => ({
                            ...prev,
                            organizingTeam: {
                              ...prev.organizingTeam,
                              [listKey]: prev.organizingTeam[listKey].map((p, i) =>
                                i === idx ? { ...p, organization: e.target.value } : p
                              )
                            }
                          }))
                        }
                        placeholder="Organization / Dept"
                        className="sm:col-span-3 px-2.5 py-1.5 bg-[#171C26] border border-white/15 text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          markDirtyAndSet((prev) => ({
                            ...prev,
                            organizingTeam: {
                              ...prev.organizingTeam,
                              [listKey]: prev.organizingTeam[listKey].filter((_, i) => i !== idx)
                            }
                          }))
                        }
                        className="sm:col-span-1 p-1.5 text-red-400 justify-self-end"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {/* SECTION H: SUPPORTING DOCUMENTS (POSTER & GALLERY HAVE DEDICATED TABS C & D) */}
          {activeSection === 'H' && (
            <div className="space-y-6">
              <div className="border-b border-white/10 pb-2">
                <h2 className="font-display text-lg font-bold text-white">
                  Section 8: Supporting Documents (Attendance, Slides, Feedback Files)
                </h2>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Upload your Official 1-Page Poster PDF in Tab C and select 4–6 Event Gallery photos in Tab D.
                </p>
              </div>

              {/* File Upload Slots */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { key: 'attendanceSheet', label: 'Attendance Sheet (PDF / XLSX / CSV / Image)', multiple: false },
                  { key: 'feedbackDocuments', label: 'Feedback Documents', multiple: true },
                  { key: 'presentationSlides', label: 'Presentation Slides (PDF / PPT / PPTX)', multiple: true },
                  { key: 'additionalDocuments', label: 'Additional Supporting Documents', multiple: true }
                ].map((slot) => {
                  const val = form.documents?.[slot.key];
                  const items = slot.multiple
                    ? Array.isArray(val) ? val : []
                    : val?.originalName ? [val] : [];

                  return (
                    <div key={slot.key} className="p-4 bg-[#11151D] border border-white/15 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">{slot.label}</span>
                        <label className="btn-secondary py-1 px-2.5 text-[11px] cursor-pointer">
                          <Upload className="w-3 h-3 text-[#A855F7]" />
                          <span>{uploadingKey === slot.key ? 'Uploading...' : 'Upload'}</span>
                          <input
                            type="file"
                            multiple={slot.multiple}
                            accept=".pdf,.png,.jpg,.jpeg,.webp,.csv,.xls,.xlsx,.doc,.docx,.ppt,.pptx"
                            className="hidden"
                            onChange={(e) => {
                              handleGridFsAttachmentUpload(slot.key, Array.from(e.target.files || []));
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>

                      {items.length === 0 ? (
                        <p className="text-[11px] text-text-muted">No file uploaded yet (max 15 MB each).</p>
                      ) : (
                        <div className="space-y-1.5">
                          {items.map((docItem, idx) => (
                            <div key={idx} className="p-2 bg-[#171C26] border border-white/10 flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-white truncate">
                                {docItem.originalName || docItem.filename} ({formatBytes(docItem.sizeBytes)})
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  markDirtyAndSet((prev) => ({
                                    ...prev,
                                    documents: {
                                      ...prev.documents,
                                      [slot.key]: slot.multiple
                                        ? (prev.documents?.[slot.key] || []).filter((_, i) => i !== idx)
                                        : {}
                                    }
                                  }))
                                }
                                className="text-red-400"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION J: INSTITUTIONAL BRANDING & AIMT LOGO CONFIGURATION */}
          {activeSection === 'J' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Section J: Institutional Branding &amp; Official AIMT Logo
                  </h2>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    Configure the PDF top institutional header (Left: Official AIMT Logo, Center: Institute &amp; Department, Right: AWS SBG Logo). Supports PNG, JPEG, WebP &amp; SVG.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveGlobalBranding}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  <Save className="w-3.5 h-3.5 text-[#A855F7]" />
                  <span>Save Global Header Defaults</span>
                </button>
              </div>

              {/* Live 1:1 Header Preview */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-[#C084FC]">Live 1:1 PDF Institutional Header Preview</div>
                <InstitutionalHeaderBar headerCfg={form.pdfConfig?.instituteHeader} />
              </div>

              {/* Logo Upload & Controls */}
              <div className="p-4 bg-[#11151D] border border-white/15 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-white">Official AIMT Logo (Left Position)</div>
                    <div className="text-[11px] text-text-muted">
                      Stored securely in GridFS. Aspect ratio and transparency are preserved without cropping or stretching.
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="btn-primary py-1.5 px-3 text-xs cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingKey === 'brandingLogo' ? 'Uploading...' : 'Upload / Replace Logo'}</span>
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadBrandingLogo(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleBrandingLogoMode('default')}
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      Use Default AIMT Crest
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBrandingLogoMode('placeholder')}
                      className="py-1.5 px-3 text-xs border border-red-500/35 text-red-300 hover:border-red-400"
                    >
                      Remove (Placeholder Slot)
                    </button>
                  </div>
                </div>

                {/* Dimensions & Institute Text */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                  <div>
                    <label className="block text-text-secondary mb-1">
                      AIMT Logo Max Width ({form.pdfConfig?.instituteHeader?.instituteLogoWidth || 50}px)
                    </label>
                    <input
                      type="range"
                      min={28}
                      max={72}
                      value={form.pdfConfig?.instituteHeader?.instituteLogoWidth || 50}
                      onChange={(e) =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          pdfConfig: {
                            ...prev.pdfConfig,
                            instituteHeader: {
                              ...prev.pdfConfig.instituteHeader,
                              instituteLogoWidth: Number(e.target.value)
                            }
                          }
                        }))
                      }
                      className="w-full accent-[#A855F7]"
                    />
                  </div>
                  <div>
                    <label className="block text-text-secondary mb-1">
                      AIMT Logo Max Height ({form.pdfConfig?.instituteHeader?.instituteLogoHeight || 50}px)
                    </label>
                    <input
                      type="range"
                      min={28}
                      max={64}
                      value={form.pdfConfig?.instituteHeader?.instituteLogoHeight || 50}
                      onChange={(e) =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          pdfConfig: {
                            ...prev.pdfConfig,
                            instituteHeader: {
                              ...prev.pdfConfig.instituteHeader,
                              instituteLogoHeight: Number(e.target.value)
                            }
                          }
                        }))
                      }
                      className="w-full accent-[#A855F7]"
                    />
                  </div>
                  <div>
                    <label className="block text-text-secondary mb-1">Institute Name</label>
                    <input
                      type="text"
                      value={form.pdfConfig?.instituteHeader?.instituteName || ''}
                      onChange={(e) =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          pdfConfig: {
                            ...prev.pdfConfig,
                            instituteHeader: { ...prev.pdfConfig.instituteHeader, instituteName: e.target.value }
                          }
                        }))
                      }
                      className="w-full px-3 py-2 bg-[#171C26] border border-white/15 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-text-secondary mb-1">Department Name</label>
                    <input
                      type="text"
                      value={form.pdfConfig?.instituteHeader?.departmentName || ''}
                      onChange={(e) =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          pdfConfig: {
                            ...prev.pdfConfig,
                            instituteHeader: { ...prev.pdfConfig.instituteHeader, departmentName: e.target.value }
                          }
                        }))
                      }
                      className="w-full px-3 py-2 bg-[#171C26] border border-white/15 text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-text-secondary mb-1">Chapter Subtitle</label>
                    <input
                      type="text"
                      value={form.pdfConfig?.instituteHeader?.chapterName || ''}
                      onChange={(e) =>
                        markDirtyAndSet((prev) => ({
                          ...prev,
                          pdfConfig: {
                            ...prev.pdfConfig,
                            instituteHeader: { ...prev.pdfConfig.instituteHeader, chapterName: e.target.value }
                          }
                        }))
                      }
                      className="w-full px-3 py-2 bg-[#171C26] border border-white/15 text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      )}

      {/* B. PROPOSAL LETTER WORKSPACE (AUTO-GENERATED 1-PAGE LETTER) */}
      {workspaceTab === 'proposal' && (() => {
        const prop = form.proposalLetter || {};
        const po = prop.proposedOverview || {};
        const propStatus = prop.status || 'Draft';
        const isApprovedProp = propStatus === 'Approved';
        const propOverviewRows = [
          ['Proposed Date', po.proposedDate],
          ['Proposed Time', po.proposedTime],
          ['Proposed Mode', po.proposedMode],
          ['Venue / Platform', po.proposedVenueOrPlatform],
          ['Target Audience', po.targetAudience],
          ['Expected Participants', po.expectedParticipants],
          ['Proposed Resource Person', po.proposedSpeaker]
        ].filter(([, val]) => val && String(val).trim() !== '');

        return (
          <div className="bg-[#1B2230] border border-white/15 p-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-white">
                    B. Event Proposal Letter (Auto-Generated • Strictly 1 Page)
                  </h2>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold border ${
                      isApprovedProp
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                        : propStatus === 'Generated'
                          ? 'bg-[#A855F7]/20 border-[#A855F7]/50 text-[#E9D5FF]'
                          : 'bg-white/5 border-white/15 text-text-secondary'
                    }`}
                  >
                    {propStatus}
                  </span>
                </div>
                <p className="text-[11px] text-text-muted mt-1">
                  Automatically generated from verified Event DB fields &amp; Admin entries (future tense, ~60 words intro/purpose, no signatures or post-event metrics). Fits strictly 1 A4 page (~90–95% fill).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={prefilling || !form.eventId}
                  onClick={handleExtractProposalFromEvent}
                  className="btn-secondary py-1.5 px-3 text-[11px] disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 text-[#C084FC] ${prefilling ? 'animate-spin' : ''}`} />
                  <span>Prefill from Event</span>
                </button>
                <button
                  type="button"
                  disabled={busyProposalAction === 'generate'}
                  onClick={handleGenerateProposalLetter}
                  className="btn-primary py-1.5 px-3 text-[11px] disabled:opacity-60"
                >
                  <Sparkles className={`w-3 h-3 ${busyProposalAction === 'generate' ? 'animate-spin' : ''}`} />
                  <span>
                    {busyProposalAction === 'generate'
                      ? 'Generating...'
                      : propStatus === 'Draft'
                        ? 'Generate Proposal Letter'
                        : 'Regenerate Proposal Letter'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowProposalPreview((v) => !v)}
                  className="btn-secondary py-1.5 px-3 text-[11px]"
                >
                  <Eye className="w-3 h-3 text-[#A855F7]" />
                  <span>{showProposalPreview ? 'Hide 1-Page Preview' : 'Show 1-Page Preview'}</span>
                </button>
                <button
                  type="button"
                  disabled={busyProposalAction === 'approve'}
                  onClick={handleApproveProposalLetter}
                  className="py-1.5 px-3 text-[11px] font-semibold border border-emerald-500/50 bg-emerald-950/40 text-emerald-200 hover:bg-emerald-900/50 inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{busyProposalAction === 'approve' ? 'Approving...' : 'Approve & Save Proposal'}</span>
                </button>
              </div>
            </div>

            {isApprovedProp && (
              <div className="p-3 bg-emerald-950/25 border border-emerald-500/35 text-emerald-200 text-[11px] flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    Proposal Letter approved{prop.approvedAt ? ` on ${new Date(prop.approvedAt).toLocaleString()}` : ''}. Regenerating main report sections will NOT overwrite this approved proposal.
                  </span>
                </span>
                <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.pdfConfig?.includeSections?.proposalLetter !== false}
                    onChange={(e) =>
                      markDirtyAndSet((prev) => ({
                        ...prev,
                        pdfConfig: {
                          ...prev.pdfConfig,
                          includeSections: { ...prev.pdfConfig.includeSections, proposalLetter: e.target.checked }
                        }
                      }))
                    }
                    className="accent-[#A855F7]"
                  />
                  <span>Include in Final PDF</span>
                </label>
              </div>
            )}

            {showProposalPreview && (
              <div className="bg-white text-slate-900 p-6 border border-slate-300 shadow-lg space-y-3 text-xs">
                <InstitutionalHeaderBar headerCfg={form.pdfConfig?.instituteHeader} />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-800 border-b border-slate-200 pb-1.5">
                  <span>Ref. No.: {prop.referenceNumber || `AIMT/AWS-SBG/${new Date().getFullYear()}/${(form.reportCode || 'PROP').replace(/^REP-/, '')}`}</span>
                  <span>Date: {prop.letterDate || 'Required (prior to event date)'}</span>
                </div>
                <div className="text-[11px]">
                  <div className="font-bold">To,</div>
                  <div>{prop.recipientTitle || 'Faculty Coordinator / Head of Department (CSE)'}</div>
                  <div>{prop.institutionName}</div>
                  <div className="text-slate-600">{prop.institutionAddress}</div>
                </div>
                <div className="p-2 bg-slate-100 border border-slate-300 font-bold text-slate-900">
                  Subject: {prop.subject || `Request for Permission to Organize "${form.overview?.eventName || form.reportTitle}"`}
                </div>
                <div className="font-semibold">{prop.salutation || 'Respected Sir/Madam,'}</div>
                <ReportMarkdownRenderer text={prop.introductionPurpose || 'Click "Generate Proposal Letter" above or complete missing introduction details below.'} />
                {prop.purpose && (
                  <div className="text-[11px]">
                    <span className="font-bold">Purpose: </span>
                    <span>{prop.purpose}</span>
                  </div>
                )}
                {propOverviewRows.length > 0 && (
                  <div>
                    <div className="font-bold text-slate-900 mb-1">Proposed Event Overview</div>
                    <table className="w-full border-collapse border border-slate-300 text-[11px]">
                      <tbody>
                        {propOverviewRows.map(([k, v]) => (
                          <tr key={k} className="border-b border-slate-300">
                            <td className="w-44 bg-slate-50 font-semibold px-2.5 py-1 border-r border-slate-300">{k}</td>
                            <td className="px-2.5 py-1">{v}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(prop.proposedObjectives || []).filter(Boolean).length > 0 && (
                    <div>
                      <div className="font-bold mb-1">Objectives</div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                        {prop.proposedObjectives.filter(Boolean).map((item, i) => <li key={i}>{item}</li>)}
                      </ul>
                    </div>
                  )}
                  {(prop.expectedOutcomes || []).filter(Boolean).length > 0 && (
                    <div>
                      <div className="font-bold mb-1">Expected Outcomes</div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                        {prop.expectedOutcomes.filter(Boolean).map((item, i) => <li key={i}>{item}</li>)}
                      </ul>
                    </div>
                  )}
                  {(prop.resourcesRequired || []).filter(Boolean).length > 0 && (
                    <div>
                      <div className="font-bold mb-1">Support Required</div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                        {prop.resourcesRequired.filter(Boolean).map((item, i) => <li key={i}>{item}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
                {prop.proposedRewards && (
                  <div className="text-[11px]">
                    <span className="font-bold">Rewards &amp; Recognition: </span>{prop.proposedRewards}
                  </div>
                )}
                <div className="text-[11px]">{prop.approvalRequestClosing || 'Kindly grant permission to organize the event.'}</div>
                <div className="pt-4 text-[11px] space-y-0.5">
                  <div className="text-slate-700">Yours sincerely,</div>
                  <div className="font-bold text-slate-900">AWS Student Builder Group, AIMT</div>
                </div>
              </div>
            )}

            {/* Editable Proposal Metadata & Missing Inputs */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-text-secondary mb-1">Reference Number</label>
                  <input
                    type="text"
                    value={prop.referenceNumber || ''}
                    onChange={(e) => updateProposalField((p) => ({ ...p, referenceNumber: e.target.value }))}
                    placeholder="e.g. AIMT/AWS-SBG/2026/001"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Proposal Date * (Must be before Event Date)</label>
                  <input
                    type="text"
                    value={prop.letterDate || ''}
                    onChange={(e) => updateProposalField((p) => ({ ...p, letterDate: e.target.value }))}
                    placeholder="e.g. December 10, 2026"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Proposal Title</label>
                  <input
                    type="text"
                    value={prop.proposalTitle || ''}
                    onChange={(e) => updateProposalField((p) => ({ ...p, proposalTitle: e.target.value }))}
                    placeholder="Proposal for Organizing [Event Name]"
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">To (Recipient Authority)</label>
                  <input
                    type="text"
                    value={prop.recipientTitle || ''}
                    onChange={(e) => updateProposalField((p) => ({ ...p, recipientTitle: e.target.value }))}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Institution Name</label>
                  <input
                    type="text"
                    value={prop.institutionName || ''}
                    onChange={(e) => updateProposalField((p) => ({ ...p, institutionName: e.target.value }))}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-text-secondary mb-1">Subject</label>
                  <input
                    type="text"
                    value={prop.subject || ''}
                    onChange={(e) => updateProposalField((p) => ({ ...p, subject: e.target.value }))}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-text-secondary mb-1">
                    Introduction (Pre-Event Request, Future Tense • {countPlainWords(prop.introductionPurpose)}/70 words target ~60)
                  </label>
                  <textarea
                    rows={3}
                    value={prop.introductionPurpose || ''}
                    onChange={(e) => updateProposalField((p) => ({ ...p, introductionPurpose: e.target.value }))}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-text-secondary mb-1">
                    Purpose of the Event ({countPlainWords(prop.purpose)}/70 words target ~60)
                  </label>
                  <textarea
                    rows={3}
                    value={prop.purpose || ''}
                    onChange={(e) => updateProposalField((p) => ({ ...p, purpose: e.target.value }))}
                    placeholder="Describe why the event is being organized and what value it will bring to students..."
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
              </div>

              <div className="p-4 bg-[#11151D] border border-white/15 space-y-3">
                <div className="font-semibold text-[#C084FC]">
                  Proposed Event Overview (Pre-Event Fields)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    ['proposedDate', 'Proposed Date', 'e.g. December 24, 2026'],
                    ['proposedTime', 'Proposed Time', 'e.g. 01:00 PM - 03:00 PM'],
                    ['proposedMode', 'Proposed Mode', 'Online / Offline / Hybrid'],
                    ['proposedVenueOrPlatform', 'Proposed Venue / Platform', 'AIMT Seminar Hall'],
                    ['targetAudience', 'Target Audience', 'B.Tech Engineering Students'],
                    ['expectedParticipants', 'Expected Participants', 'e.g. 60 - 100 Students'],
                    ['proposedSpeaker', 'Proposed Speaker', 'Speaker Name & Designation']
                  ].map(([key, label, ph]) => (
                    <div key={key}>
                      <label className="block text-text-muted text-[11px] mb-1">{label}</label>
                      <input
                        type="text"
                        value={po[key] || ''}
                        onChange={(e) =>
                          updateProposalField((p) => ({
                            ...p,
                            proposedOverview: { ...p.proposedOverview, [key]: e.target.value }
                          }))
                        }
                        placeholder={ph}
                        className="w-full px-2.5 py-1.5 bg-[#171C26] border border-white/15 text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  ['proposedObjectives', 'Objectives (Action Verbs)', 'To introduce students to...'],
                  ['expectedOutcomes', 'Expected Outcomes', 'Students will understand...'],
                  ['resourcesRequired', 'Support Required (Venue, Projector, Internet)', 'e.g. Seminar Hall with projector & audio']
                ].map(([listKey, heading, ph]) => (
                  <div key={listKey} className="p-3.5 bg-[#11151D] border border-white/15 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{heading}</span>
                      <button
                        type="button"
                        onClick={() => updateProposalField((p) => ({ ...p, [listKey]: [...(p[listKey] || []), ''] }))}
                        className="btn-secondary py-1 px-2 text-[11px]"
                      >
                        <Plus className="w-3 h-3" /> Add
                      </button>
                    </div>
                    {(prop[listKey] || []).map((val, idx) => (
                      <div key={idx} className="flex gap-1.5">
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            updateProposalField((p) => ({
                              ...p,
                              [listKey]: (p[listKey] || []).map((item, i) => (i === idx ? e.target.value : item))
                            }))
                          }
                          placeholder={ph}
                          className="flex-1 px-2.5 py-1.5 bg-[#171C26] border border-white/15 text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateProposalField((p) => ({
                              ...p,
                              [listKey]: (p[listKey] || []).filter((_, i) => i !== idx)
                            }))
                          }
                          className="p-1.5 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <div className="p-4 bg-[#11151D] border border-white/15 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">Tentative Event Timeline</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateProposalField((p) => ({
                        ...p,
                        tentativeTimeline: [...(p.tentativeTimeline || []), { timeSlot: '', activity: '' }]
                      }))
                    }
                    className="btn-secondary py-1 px-2.5 text-[11px]"
                  >
                    <Plus className="w-3 h-3" /> Add Slot
                  </button>
                </div>
                {(prop.tentativeTimeline || []).map((row, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={row.timeSlot || ''}
                      onChange={(e) =>
                        updateProposalField((p) => ({
                          ...p,
                          tentativeTimeline: (p.tentativeTimeline || []).map((it, i) =>
                            i === idx ? { ...it, timeSlot: e.target.value } : it
                          )
                        }))
                      }
                      placeholder="e.g. 01:00 - 01:15 PM"
                      className="sm:col-span-4 px-2.5 py-1.5 bg-[#171C26] border border-white/15 text-white"
                    />
                    <input
                      type="text"
                      value={row.activity || ''}
                      onChange={(e) =>
                        updateProposalField((p) => ({
                          ...p,
                          tentativeTimeline: (p.tentativeTimeline || []).map((it, i) =>
                            i === idx ? { ...it, activity: e.target.value } : it
                          )
                        }))
                      }
                      placeholder="Planned activity..."
                      className="sm:col-span-7 px-2.5 py-1.5 bg-[#171C26] border border-white/15 text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateProposalField((p) => ({
                          ...p,
                          tentativeTimeline: (p.tentativeTimeline || []).filter((_, i) => i !== idx)
                        }))
                      }
                      className="sm:col-span-1 p-1.5 text-red-400 justify-self-end"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-text-secondary mb-1">Rewards &amp; Recognition (Leave empty if N/A)</label>
                  <textarea
                    rows={2}
                    value={prop.proposedRewards || ''}
                    onChange={(e) => updateProposalField((p) => ({ ...p, proposedRewards: e.target.value }))}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Conclusion &amp; Approval Request Closing</label>
                  <textarea
                    rows={2}
                    value={prop.approvalRequestClosing || ''}
                    onChange={(e) => updateProposalField((p) => ({ ...p, approvalRequestClosing: e.target.value }))}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Closing Salutation</label>
                  <input
                    type="text"
                    value={prop.signOff || 'Yours sincerely,'}
                    onChange={(e) => updateProposalField((p) => ({ ...p, signOff: e.target.value }))}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary mb-1">Submitted By</label>
                  <input
                    type="text"
                    value={prop.submittedBy || 'AWS Student Builder Group, AIMT'}
                    onChange={(e) => updateProposalField((p) => ({ ...p, submittedBy: e.target.value }))}
                    className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* C. OFFICIAL EVENT POSTER (DEDICATED 1-PAGE PDF UPLOAD & PREVIEW) */}
      {workspaceTab === 'poster' && (
        <div className="bg-[#1B2230] border border-white/15 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                C. Official Event Poster (Strictly 1-Page Portrait PDF)
              </h2>
              <p className="text-[11px] text-text-muted mt-0.5">
                Upload your official portrait 1-page poster PDF. Embedded verbatim into the final PDF right after the Proposal Letter, preserving original vector text, logos, QR codes, and aspect ratio without rasterization.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="btn-primary py-1.5 px-3 text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingKey === 'eventPosterPdf'
                    ? 'Validating & Uploading...'
                    : form.documents?.eventPosterPdf?.originalName
                      ? 'Replace 1-Page Poster PDF'
                      : 'Upload 1-Page Poster PDF'}
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length > 0) handleGridFsAttachmentUpload('eventPosterPdf', [files[0]]);
                    e.target.value = '';
                  }}
                />
              </label>
              {form.documents?.eventPosterPdf?.originalName && (
                <button
                  type="button"
                  onClick={() =>
                    markDirtyAndSet((prev) => ({
                      ...prev,
                      documents: { ...prev.documents, eventPosterPdf: {} }
                    }))
                  }
                  className="py-1.5 px-3 text-xs border border-red-500/40 text-red-300 hover:border-red-400"
                >
                  Remove Poster PDF
                </button>
              )}
            </div>
          </div>

          {form.documents?.eventPosterPdf?.originalName ? (
            <div className="space-y-3">
              <div className="p-3 bg-emerald-950/25 border border-emerald-500/35 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200">
                <span>
                  Attached 1-Page Poster PDF: <strong className="text-white">{form.documents.eventPosterPdf.originalName}</strong> ({formatBytes(form.documents.eventPosterPdf.sizeBytes)})
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-[11px]">
                    {form.documents.eventPosterPdf.pageCount || 1} page • {Math.round(form.documents.eventPosterPdf.width || 0)} × {Math.round(form.documents.eventPosterPdf.height || 0)} pt
                  </span>
                  {form.documents.eventPosterPdf.url && (
                    <button
                      type="button"
                      onClick={() =>
                        reportApi
                          .fetchProtectedBlobUrl(form.documents.eventPosterPdf.url, 'application/pdf')
                          .then((u) => window.open(u, '_blank', 'noopener,noreferrer'))
                          .catch(() => setError('Could not open original poster PDF.'))
                      }
                      className="px-2.5 py-1 bg-[#1B2230] border border-white/20 text-white hover:border-[#A855F7] text-[11px]"
                    >
                      Open PDF in Tab
                    </button>
                  )}
                </div>
              </div>
              {posterPdfPreviewUrl ? (
                <div className="border border-white/20 bg-[#0E131B] p-4 flex justify-center">
                  <img
                    src={posterPdfPreviewUrl}
                    alt="Official Event Poster 1-Page PDF Preview"
                    className="max-h-[680px] w-auto object-contain bg-white shadow-lg border border-white/10"
                  />
                </div>
              ) : posterPreviewError ? (
                <div className="p-6 text-center text-text-secondary border border-white/15 bg-[#11151D] space-y-2">
                  <p className="text-xs text-white font-semibold">
                    1-Page Poster PDF is attached and ready for final PDF export.
                  </p>
                  {form.documents.eventPosterPdf.url && (
                    <button
                      type="button"
                      onClick={() =>
                        reportApi.downloadAttachment(
                          form.documents.eventPosterPdf.url,
                          form.documents.eventPosterPdf.originalName || 'event-poster.pdf'
                        )
                      }
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      Download Original Poster PDF
                    </button>
                  )}
                </div>
              ) : (
                <div className="p-6 text-center text-text-secondary border border-white/15 bg-[#11151D]">
                  Rendering 1-Page Poster PDF preview...
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 text-center border border-dashed border-amber-500/40 bg-[#11151D] space-y-2">
              <p className="text-sm font-semibold text-white">No 1-Page Poster PDF uploaded yet</p>
              <p className="text-[11px] text-amber-200">
                Upload a single-page portrait PDF above. Multi-page PDFs are automatically rejected so the Official Event Poster remains strictly 1 dedicated page.
              </p>
            </div>
          )}

          {form.documents?.eventPoster?.url && (
            <div className="p-4 bg-[#11151D] border border-white/15 space-y-2">
              <div className="text-[11px] font-semibold text-text-secondary">
                Legacy Event Poster Image Fallback (Used only when no 1-Page Poster PDF is uploaded)
              </div>
              <AuthReportImage
                src={form.documents.eventPoster.url}
                alt="Legacy Poster Fallback"
                className="max-h-56 object-contain border border-white/10"
              />
            </div>
          )}
        </div>
      )}

      {/* D. EVENT GALLERY WORKSPACE (4 TO 6 IMAGES -> 1 DEDICATED PAGE) */}
      {workspaceTab === 'gallery' && (() => {
        const allPhotos = form.documents?.photographs || [];
        const selectedPhotos = allPhotos.filter((p) => p?.selectedForReport !== false);
        const count = selectedPhotos.length;
        const validCount = count >= 4 && count <= 6;
        const previewItems = selectedPhotos.slice(0, 6);

        return (
          <div className="bg-[#1B2230] border border-white/15 p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-white">
                    D. Event Gallery (4 to 6 Photos • Strictly 1 Final Page)
                  </h2>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold border ${
                      validCount
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                        : 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                    }`}
                  >
                    Selected: {count} / 4–6
                  </span>
                </div>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Layout adapts cleanly on 1 dedicated final page: 4 photos = 2×2 grid, 5 photos = 3 top + 2 centered bottom, 6 photos = 3×2 grid. Original uploads stay intact in storage.
                </p>
              </div>

              <label className="btn-primary py-1.5 px-3 text-xs cursor-pointer inline-flex items-center gap-1.5 shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingKey === 'photographs' ? 'Uploading...' : 'Upload Event Photos'}</span>
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    handleGridFsAttachmentUpload('photographs', Array.from(e.target.files || []));
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            {!validCount && (
              <div className="p-3 bg-amber-950/30 border border-amber-500/40 text-amber-200 text-[11px]">
                Select between 4 and 6 photographs for the dedicated final Event Gallery PDF page (currently {count} selected).
              </div>
            )}
            {selectedPhotos.some((p) => !String(p?.caption || '').trim()) && (
              <div className="p-3 bg-red-950/30 border border-red-500/40 text-red-200 text-[11px]">
                Every selected photograph requires a descriptive caption before Final Approval/Export. Add captions below for any uncaptioned card.
              </div>
            )}

            {/* Add photo via URL */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="url"
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                placeholder="Or paste photo URL (https://...)"
                className="sm:col-span-6 px-3 py-2 bg-[#11151D] border border-white/15 text-white"
              />
              <input
                type="text"
                value={newPhotoCaption}
                onChange={(e) => setNewPhotoCaption(e.target.value)}
                placeholder="Optional caption (never auto-invented)..."
                className="sm:col-span-4 px-3 py-2 bg-[#11151D] border border-white/15 text-white"
              />
              <button
                type="button"
                onClick={handleAddExternalPhotoUrl}
                className="sm:col-span-2 btn-secondary justify-center py-2"
              >
                Add Photo
              </button>
            </div>

            {/* Live Dynamic PDF Grid Preview */}
            {previewItems.length > 0 && (
              <div className="p-4 bg-white border border-slate-300 space-y-3 text-slate-900">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                  <span className="font-bold text-xs text-slate-900 border-l-4 border-[#7E22CE] pl-2">
                    Live Gallery Page Layout Preview ({previewItems.length} Photos — {previewItems.length <= 4 ? '2×2 Grid' : previewItems.length === 5 ? '3 + 2 Centered' : '3×2 Grid'})
                  </span>
                </div>
                {previewItems.length === 5 ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      {previewItems.slice(0, 3).map((p, i) => (
                        <div key={i} className="border border-slate-300 bg-slate-50 p-1.5 text-center space-y-1">
                          <AuthReportImage src={p.url} alt={p.caption || `Photo ${i + 1}`} className="w-full h-28 object-contain bg-white" />
                          {p.caption && <div className="text-[10px] font-semibold truncate">{p.caption}</div>}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-3 max-w-[66%] mx-auto">
                      {previewItems.slice(3, 5).map((p, i) => (
                        <div key={i} className="border border-slate-300 bg-slate-50 p-1.5 text-center space-y-1">
                          <AuthReportImage src={p.url} alt={p.caption || `Photo ${i + 4}`} className="w-full h-28 object-contain bg-white" />
                          {p.caption && <div className="text-[10px] font-semibold truncate">{p.caption}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className={`grid gap-3 ${previewItems.length === 6 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                    {previewItems.map((p, i) => (
                      <div key={i} className="border border-slate-300 bg-slate-50 p-1.5 text-center space-y-1">
                        <AuthReportImage src={p.url} alt={p.caption || `Photo ${i + 1}`} className="w-full h-32 object-contain bg-white" />
                        {p.caption && <div className="text-[10px] font-semibold truncate">{p.caption}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Selection, Reordering & Captions */}
            {allPhotos.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {allPhotos.map((photo, idx) => {
                  const isIncluded = photo.selectedForReport !== false;
                  return (
                    <div
                      key={idx}
                      className={`border p-3 space-y-2 ${
                        isIncluded ? 'bg-[#171C26] border-[#A855F7]/70' : 'bg-[#11151D] border-white/10 opacity-80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-white font-semibold">
                          <input
                            type="checkbox"
                            checked={isIncluded}
                            onChange={(e) => {
                              const nextChecked = e.target.checked;
                              if (nextChecked && count >= 6) {
                                setError('Maximum 6 photographs may be selected for the 1-page Event Gallery.');
                                return;
                              }
                              setError('');
                              markDirtyAndSet((prev) => ({
                                ...prev,
                                documents: {
                                  ...prev.documents,
                                  photographs: prev.documents.photographs.map((p, i) =>
                                    i === idx ? { ...p, selectedForReport: nextChecked } : p
                                  )
                                }
                              }));
                            }}
                            className="accent-[#A855F7] w-3.5 h-3.5"
                          />
                          <span>{isIncluded ? 'Included' : 'Archive Only'}</span>
                        </label>
                        <select
                          value={photo.categoryTag || ''}
                          onChange={(e) =>
                            markDirtyAndSet((prev) => ({
                              ...prev,
                              documents: {
                                ...prev.documents,
                                photographs: prev.documents.photographs.map((p, i) =>
                                  i === idx ? { ...p, categoryTag: e.target.value } : p
                                )
                              }
                            }))
                          }
                          className="bg-[#11151D] border border-white/15 px-1.5 py-0.5 text-[10px] text-text-secondary"
                        >
                          <option value="">General</option>
                          <option value="speaker">Speaker / Session</option>
                          <option value="engagement">Engagement</option>
                          <option value="award">Award / Quiz</option>
                          <option value="ceremony">Ceremony</option>
                        </select>
                      </div>

                      <AuthReportImage
                        src={photo.url}
                        alt={photo.caption || `Photo ${idx + 1}`}
                        className="w-full h-36 object-contain bg-[#0E131B] border border-white/10"
                      />
                      <input
                        type="text"
                        value={photo.caption || ''}
                        onChange={(e) =>
                          markDirtyAndSet((prev) => ({
                            ...prev,
                            documents: {
                              ...prev.documents,
                              photographs: prev.documents.photographs.map((p, i) =>
                                i === idx ? { ...p, caption: e.target.value } : p
                              )
                            }
                          }))
                        }
                        placeholder="Caption required when included in PDF..."
                        className={`w-full px-2 py-1 bg-[#11151D] text-white text-xs border ${
                          isIncluded && !String(photo.caption || '').trim()
                            ? 'border-red-500/70'
                            : 'border-white/15'
                        }`}
                      />
                      <div className="flex items-center justify-between text-[11px] text-text-muted">
                        <span>#{idx + 1}</span>
                        <div className="flex items-center gap-1">
                          <button type="button" disabled={idx === 0} onClick={() => movePhoto(idx, -1)} className="p-1 border border-white/15 text-white disabled:opacity-40">
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button type="button" disabled={idx === allPhotos.length - 1} onClick={() => movePhoto(idx, 1)} className="p-1 border border-white/15 text-white disabled:opacity-40">
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              markDirtyAndSet((prev) => ({
                                ...prev,
                                documents: {
                                  ...prev.documents,
                                  photographs: prev.documents.photographs.filter((_, i) => i !== idx)
                                }
                              }))
                            }
                            className="p-1 border border-white/15 text-red-400"
                            title="Remove from this report's selection (does not delete original uploaded photo)"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
};

export default AdminReportEditor;

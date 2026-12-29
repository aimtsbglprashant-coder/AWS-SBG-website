import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Plus, History, Image as ImageIcon, AlertTriangle } from 'lucide-react';
import api from '../../api/axios';
import { parseMarkdownToBlocks } from '../../utils/markdownReportParser';

export const REPORT_STATUS_META = {
  Draft: {
    label: 'Draft',
    classes: 'border-zinc-500/40 text-zinc-300 bg-zinc-900/50'
  },
  'Ready for Review': {
    label: 'Ready for Review',
    classes: 'border-amber-500/40 text-amber-300 bg-amber-950/30'
  },
  Approved: {
    label: 'Approved',
    classes: 'border-emerald-500/40 text-emerald-300 bg-emerald-950/30'
  },
  Generated: {
    label: 'PDF Generated',
    classes: 'border-[#A855F7]/50 text-[#C084FC] bg-[#A855F7]/15'
  }
};

export const ReportStatusBadge = ({ status }) => {
  const meta = REPORT_STATUS_META[status] || REPORT_STATUS_META.Draft;
  return (
    <span className={`px-2 py-0.5 text-[11px] font-semibold border inline-block ${meta.classes}`}>
      {meta.label}
    </span>
  );
};

export const ReportNavTabs = () => {
  const tabs = [
    { label: 'Dashboard', to: '/admin/reports', icon: LayoutDashboard, end: true },
    { label: 'Create New Report', to: '/admin/reports/new', icon: Plus, end: true },
    { label: 'Report History', to: '/admin/reports/history', icon: History, end: true }
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `px-3.5 py-2 text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                isActive
                  ? 'bg-[#A855F7] border-[#A855F7] text-white'
                  : 'bg-[#11151D] border-white/15 text-text-secondary hover:text-white hover:border-[#A855F7]/50'
              }`
            }
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{tab.label}</span>
          </NavLink>
        );
      })}
    </div>
  );
};

/**
 * Renders either external/Cloudinary image URLs directly or fetches protected GridFS attachment URLs with auth headers.
 */
export const AuthReportImage = ({
  src,
  alt = 'Report visual',
  className = '',
  style = undefined,
  onErrorCallback = null
}) => {
  const [resolvedSrc, setResolvedSrc] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdBlob = null;
    setFailed(false);

    if (!src) {
      setResolvedSrc('');
      return undefined;
    }

    if (!src.startsWith('/api/')) {
      setResolvedSrc(src);
      return undefined;
    }

    api
      .get(src, { responseType: 'blob' })
      .then((res) => {
        if (!active) return;
        createdBlob = window.URL.createObjectURL(res.data);
        setResolvedSrc(createdBlob);
      })
      .catch(() => {
        if (active) {
          setFailed(true);
          if (onErrorCallback) onErrorCallback(src);
        }
      });

    return () => {
      active = false;
      if (createdBlob) window.URL.revokeObjectURL(createdBlob);
    };
  }, [src, onErrorCallback]);

  if (!src || failed || !resolvedSrc) {
    return (
      <div
        style={style}
        className={`bg-[#11151D] border border-red-500/40 flex flex-col items-center justify-center gap-1 p-2 text-center text-red-300 ${className}`}
      >
        <ImageIcon className="w-5 h-5" />
        {failed && <span className="text-[10px]">Image failed to load</span>}
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      style={style}
      onError={() => {
        setFailed(true);
        if (onErrorCallback) onErrorCallback(src);
      }}
      className={className}
    />
  );
};

export const formatBytes = (bytes = 0) => {
  const num = Number(bytes || 0);
  if (!num) return '—';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
};

const renderInlineRuns = (runs = []) =>
  runs.map((run, idx) => {
    if (run.code) {
      return (
        <code key={idx} className="px-1 py-0.5 bg-slate-100 border border-slate-200 font-mono text-[11px]">
          {run.text}
        </code>
      );
    }
    if (run.bold && run.italic) {
      return (
        <strong key={idx} className="font-bold italic text-slate-900">
          {run.text}
        </strong>
      );
    }
    if (run.bold) {
      return (
        <strong key={idx} className="font-bold text-slate-900">
          {run.text}
        </strong>
      );
    }
    if (run.italic) {
      return (
        <em key={idx} className="italic">
          {run.text}
        </em>
      );
    }
    return <React.Fragment key={idx}>{run.text}</React.Fragment>;
  });

/**
 * Renders sanitized markdown blocks identically to reportPdfService.js (no raw ## or ** characters).
 */
export const ReportMarkdownRenderer = ({ text = '', className = '' }) => {
  const blocks = parseMarkdownToBlocks(text);
  if (blocks.length === 0) return null;

  return (
    <div className={`space-y-2 text-xs text-slate-800 leading-relaxed ${className}`}>
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <h4 key={idx} className="font-bold text-slate-900 text-xs pt-1">
              {renderInlineRuns(block.runs)}
            </h4>
          );
        }
        if (block.type === 'list_item') {
          const padClass =
            block.indentLevel >= 2 ? 'pl-8' : block.indentLevel === 1 ? 'pl-5' : 'pl-2';
          const marker = block.ordered
            ? block.indexLabel || '•'
            : block.indentLevel >= 1
              ? '◦'
              : '•';
          return (
            <div key={idx} className={`flex items-start gap-2 ${padClass}`}>
              <span className="text-[#7E22CE] font-bold shrink-0">{marker}</span>
              <div>{renderInlineRuns(block.runs)}</div>
            </div>
          );
        }
        return <p key={idx}>{renderInlineRuns(block.runs)}</p>;
      })}
    </div>
  );
};

export const ReportValidationBanner = ({ validation }) => {
  if (!validation) return null;
  const hasMissing = (validation.missingRequiredSections || []).length > 0;
  const hasMetrics = (validation.metricWarnings || []).length > 0;
  const hasAssets = (validation.assetWarnings || []).length > 0;
  if (!hasMissing && !hasMetrics && !hasAssets) return null;

  return (
    <div className="p-3.5 bg-amber-950/30 border border-amber-500/40 text-amber-200 text-xs space-y-2 print:hidden">
      <div className="flex items-center gap-2 font-semibold text-amber-300">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>Pre-Approval Verification Notice</span>
      </div>
      {hasMetrics && (
        <div className="space-y-1">
          <div className="font-semibold text-[11px]">Participation Metric Discrepancies:</div>
          <ul className="list-disc pl-5 text-[11px] space-y-0.5">
            {validation.metricWarnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
          {validation.unclarifiedMetricAnomaly && (
            <p className="text-[11px] text-amber-300">
              Add a Metrics Clarification note in Event Overview explaining the discrepancy before approving.
            </p>
          )}
        </div>
      )}
      {hasAssets && (
        <div className="space-y-1">
          <div className="font-semibold text-[11px]">Visual Asset Quality &amp; Gallery Checks:</div>
          <ul className="list-disc pl-5 text-[11px] space-y-0.5">
            {validation.assetWarnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}
      {hasMissing && (
        <div className="space-y-1">
          <div className="font-semibold text-[11px]">Incomplete Required Sections:</div>
          <ul className="list-disc pl-5 text-[11px] space-y-0.5">
            {validation.missingRequiredSections.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export const InstitutionalHeaderBar = ({ headerCfg = {} }) => {
  const usePlaceholder = Boolean(headerCfg.usePlaceholderSlot);
  const logoSrc = usePlaceholder
    ? ''
    : headerCfg.instituteLogoUrl || '/aimt-logo.png';
  const widthPx = Math.min(Math.max(Number(headerCfg.instituteLogoWidth) || 50, 28), 72);
  const heightPx = Math.min(Math.max(Number(headerCfg.instituteLogoHeight) || 50, 28), 64);

  return (
    <div className="border border-slate-300 border-t-4 border-t-[#7E22CE] bg-white p-3.5 sm:p-4 flex items-center justify-between gap-4">
      {usePlaceholder ? (
        <div
          style={{ width: `${widthPx}px`, height: `${heightPx}px` }}
          className="border border-dashed border-slate-400 bg-slate-50 flex flex-col items-center justify-center text-[9px] font-bold text-slate-500 text-center leading-tight shrink-0"
        >
          <span>AIMT</span>
          <span>LOGO</span>
        </div>
      ) : (
        <AuthReportImage
          src={logoSrc}
          alt="Official AIMT Logo"
          style={{ width: `${widthPx}px`, height: `${heightPx}px` }}
          className="object-contain shrink-0"
        />
      )}

      <div className="text-center flex-1 min-w-0">
        <div className="font-bold text-xs sm:text-sm text-slate-900 uppercase leading-snug">
          {headerCfg.instituteName || 'Ambalika Institute of Management and Technology (AIMT), Lucknow'}
        </div>
        <div className="font-bold text-xs text-[#7E22CE] mt-0.5">
          {headerCfg.departmentName || 'Department of Computer Science and Engineering'}
        </div>
        <div className="text-[11px] text-slate-600 mt-0.5">
          {headerCfg.chapterName || 'AWS Student Builder Group (AIMT)'}
        </div>
      </div>

      <img
        src="/aws-builder-group-logo.png"
        alt="Official AWS SBG Logo"
        style={{ width: `${Math.min(52, Math.max(44, heightPx))}px`, height: `${Math.min(52, Math.max(44, heightPx))}px` }}
        className="object-contain shrink-0"
      />
    </div>
  );
};

import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Send,
} from 'lucide-react';
import type {ReportMetrics} from '../types';
import {StepperInput} from './StepperInput';
import {FlagBdSvg, FlagUsaSvg} from './CountryFlags';
import {
  formatReportDateDisplay,
  formatWhatsAppText,
} from '../utils/formatters';

interface WhatsAppReportSectionProps {
  userName: string;
  reportDate: string;
  onChangeReportDate: (date: string) => void;
  metrics: ReportMetrics;
  onChangeMetric: (field: keyof ReportMetrics, value: number) => void;
  onResetAll: () => void;
  note: string;
  onChangeNote: (note: string) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSubmitFullReport: () => Promise<void>;
  isSubmitting: boolean;
  onCopySuccess: (message: string) => void;
}

export const WhatsAppReportSection: React.FC<WhatsAppReportSectionProps> = ({
  userName,
  reportDate,
  onChangeReportDate,
  metrics,
  onChangeMetric,
  onResetAll,
  note,
  onChangeNote,
  isExpanded,
  onToggleExpand,
  onSubmitFullReport,
  isSubmitting,
  onCopySuccess,
}) => {
  const [copiedJustNow, setCopiedJustNow] = useState(false);

  const formattedReportText = useMemo(
    () => formatWhatsAppText(userName, reportDate, metrics, note),
    [userName, reportDate, metrics, note],
  );

  const whatsappShareHref = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(formattedReportText)}`,
    [formattedReportText],
  );

  const handleCopyOnly = async () => {
    try {
      await navigator.clipboard.writeText(formattedReportText);
      setCopiedJustNow(true);
      onCopySuccess('WhatsApp রিপোর্ট কপি হয়েছে।');
      setTimeout(() => setCopiedJustNow(false), 2000);
    } catch {
      onCopySuccess('ক্লিপবোর্ডে কপি করা যায়নি, প্রিভিউ থেকে কপি করুন।');
    }
  };

  const handleActionPress = async () => {
    try {
      await navigator.clipboard.writeText(formattedReportText);
      setCopiedJustNow(true);
      setTimeout(() => setCopiedJustNow(false), 2000);
    } catch {
      // Clipboard might be restricted; still proceed with saving report
    }
    await onSubmitFullReport();
  };

  const usaBdTotal = metrics.usaId + metrics.bdId;
  const usaPercent =
    usaBdTotal > 0 ? Math.round((metrics.usaId / usaBdTotal) * 100) : 0;
  const bdPercent = usaBdTotal > 0 ? 100 - usaPercent : 0;

  const liveWarmTotal = metrics.liveId + metrics.warmupId;
  const livePercent =
    liveWarmTotal > 0 ? Math.round((metrics.liveId / liveWarmTotal) * 100) : 0;

  const dlPassRate =
    metrics.dlSubmitted > 0
      ? Math.min(100, Math.round((metrics.dlSuccessful / metrics.dlSubmitted) * 100))
      : 0;

  const leadsPerPostPct =
    metrics.posts > 0 ? Math.round((metrics.totalLead / metrics.posts) * 100) : 0;

  const isLiveWarmMatched = metrics.totalId === liveWarmTotal;
  const isUsaBdMatched = metrics.totalId === usaBdTotal;
  const isAllBalanced = isLiveWarmMatched && isUsaBdMatched;

  const previewRows: {
    prefix: string;
    value: number | string;
    valueClass?: string;
  }[] = [
    {prefix: '1. Total ID: ', value: metrics.totalId},
    {prefix: '2. USA ID: ', value: metrics.usaId},
    {prefix: '3. BD ID: ', value: metrics.bdId},
    {prefix: '4. Warmup ID: ', value: metrics.warmupId},
    {prefix: '5. DL Submitted: ', value: metrics.dlSubmitted},
    {prefix: '6. DL Successful: ', value: metrics.dlSuccessful},
    {
      prefix: '7. Live ID: ',
      value: metrics.liveId,
      valueClass: 'text-emerald-600 dark:text-emerald-400',
    },
    {prefix: '8. Marketplace Posts: ', value: metrics.posts},
    {
      prefix: '9. Leads Generated: ',
      value: metrics.totalLead,
      valueClass: 'text-[#2563EB] dark:text-sky-400',
    },
    {
      prefix: '10. Id Created: ',
      value: String(metrics.idCreated ?? 0).padStart(2, '0'),
      valueClass: 'text-violet-600 dark:text-violet-300',
    },
  ];

  return (
    <section
      id="report-editor"
      aria-label="দৈনিক সম্পূর্ণ রিপোর্ট"
      className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden"
    >
      {/* Section Header */}
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={isExpanded}
          className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg flex items-start gap-3"
        >
          <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[#2563EB] dark:text-sky-400 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                দৈনিক সম্পূর্ণ রিপোর্ট ও WhatsApp ({userName})
              </h1>
              <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
                · ১০টি ফিল্ড
              </span>
            </div>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              সব পরিসংখ্যান আপডেট করে সরাসরি WhatsApp ফরম্যাটে সেভ ও কপি করুন
            </p>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="rounded-lg bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 px-3.5 py-1.5 text-xs sm:text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
            <span>Total {metrics.totalId}</span>
            <span className="mx-1.5 text-slate-400 dark:text-slate-600">·</span>
            <span className="text-emerald-600 dark:text-emerald-400">
              Live {metrics.liveId}
            </span>
            <span className="mx-1.5 text-slate-400 dark:text-slate-600">·</span>
            <span className="text-[#2563EB] dark:text-sky-400">
              Leads {metrics.totalLead}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleExpand}
            className="press-feedback h-9.5 px-3.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#1A2234] dark:hover:bg-[#232D45] border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isExpanded ? 'সংক্ষিপ্ত করুন' : 'বিস্তারিত খুলুন'}</span>
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Left 7 Columns: Controls & 10 Steppers */}
            <div className="xl:col-span-7 space-y-4 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 rounded-lg bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                    <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                    <span>তারিখ:</span>
                    <input
                      type="date"
                      value={reportDate}
                      onChange={(e) => onChangeReportDate(e.target.value)}
                      className="bg-transparent font-semibold text-slate-900 dark:text-white focus:outline-none tabular-nums"
                    />
                  </label>

                  <input
                    type="text"
                    value={note}
                    onChange={(e) => onChangeNote(e.target.value)}
                    placeholder="শিফট নোট বা মন্তব্য লিখুন..."
                    maxLength={120}
                    className="h-10 w-full sm:w-64 rounded-lg bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 px-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/60"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {metrics.totalId !== liveWarmTotal && (
                    <button
                      type="button"
                      onClick={() => onChangeMetric('totalId', liveWarmTotal)}
                      title="Live + Warmup যোগ করে Total ID সমান করুন"
                      className="press-feedback h-9.5 px-3 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563EB] dark:text-sky-400 whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
                    >
                      <span>মোট = {liveWarmTotal}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onResetAll}
                    className="press-feedback h-9.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#1A2234] dark:hover:bg-[#232D45] border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>রিসেট করুন</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <StepperInput
                  inputId="field-total-id"
                  label="১. সর্বমোট আইডি"
                  subLabel="Total ID"
                  value={metrics.totalId}
                  onChange={(v) => onChangeMetric('totalId', v)}
                />
                <StepperInput
                  inputId="field-usa-id"
                  icon={<FlagUsaSvg />}
                  label="২. ইউএসএ আইডি"
                  subLabel="USA ID"
                  value={metrics.usaId}
                  onChange={(v) => onChangeMetric('usaId', v)}
                />
                <StepperInput
                  inputId="field-bd-id"
                  icon={<FlagBdSvg />}
                  label="৩. দেশি আইডি"
                  subLabel="BD ID"
                  value={metrics.bdId}
                  onChange={(v) => onChangeMetric('bdId', v)}
                />
                <StepperInput
                  inputId="field-warmup-id"
                  label="৪. ওয়ার্মআপ আইডি"
                  subLabel="Warmup ID"
                  value={metrics.warmupId}
                  onChange={(v) => onChangeMetric('warmupId', v)}
                />
                <StepperInput
                  inputId="field-dl-submitted"
                  label="৫. ডিএল সাবমিট"
                  subLabel="DL Submitted"
                  value={metrics.dlSubmitted}
                  onChange={(v) => onChangeMetric('dlSubmitted', v)}
                />
                <StepperInput
                  inputId="field-dl-successful"
                  label="৬. ডিএল পাস"
                  subLabel="DL Successful"
                  value={metrics.dlSuccessful}
                  onChange={(v) => onChangeMetric('dlSuccessful', v)}
                />
                <StepperInput
                  inputId="field-live-id"
                  label="৭. সচল আইডি"
                  subLabel="Live ID"
                  value={metrics.liveId}
                  onChange={(v) => onChangeMetric('liveId', v)}
                  accentClass="text-emerald-700 dark:text-emerald-400"
                />
                <StepperInput
                  inputId="field-posts"
                  label="৮. মার্কেটপ্লেস পোস্ট"
                  subLabel="Posts"
                  value={metrics.posts}
                  onChange={(v) => onChangeMetric('posts', v)}
                />
                <StepperInput
                  inputId="field-total-lead"
                  label="৯. আজকের লিড"
                  subLabel="Total Lead"
                  value={metrics.totalLead}
                  onChange={(v) => onChangeMetric('totalLead', v)}
                  accentClass="text-[#2563EB] dark:text-sky-400"
                />
                <StepperInput
                  inputId="field-id-created"
                  label="১০. নতুন আইডি তৈরি"
                  subLabel="Id Created"
                  value={metrics.idCreated}
                  onChange={(v) => onChangeMetric('idCreated', v)}
                  accentClass="text-violet-700 dark:text-violet-300"
                />
              </div>
            </div>

            {/* Right 5 Columns: Upgraded WhatsApp Preview & Direct Actions */}
            <div className="xl:col-span-5 flex">
              <div className="w-full rounded-xl bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  {/* Preview Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className="h-7 w-7 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center shrink-0"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="w-4 h-4 fill-current"
                        >
                          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.08c-.24.68-1.42 1.3-1.97 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.05-1.32-5.04-4.38-5.19-4.58-.15-.2-1.24-1.65-1.24-3.15s.78-2.23 1.06-2.54c.28-.3.61-.38.81-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.25.6.86 2.1.94 2.25.08.15.13.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.46.53-.15.15-.31.31-.13.61.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.36.08.13.08.75-.16 1.43Z" />
                        </svg>
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          WhatsApp রিপোর্ট প্রিভিউ
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-medium tabular-nums">
                          {isAllBalanced ? (
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>সব হিসাব সঠিক</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {!isLiveWarmMatched
                                  ? `Live+Warm (${liveWarmTotal}) ≠ Total (${metrics.totalId})`
                                  : `USA+BD (${usaBdTotal}) ≠ Total (${metrics.totalId})`}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleCopyOnly}
                        className="press-feedback h-8.5 px-3 rounded-lg bg-white hover:bg-slate-100 dark:bg-[#161F33] dark:hover:bg-[#1F2B44] border border-slate-200 dark:border-slate-700/80 text-[13px] font-semibold text-slate-700 dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedJustNow ? (
                          <>
                            <Check className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                            <span>কপি হয়েছে</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" />
                            <span>শুধু কপি</span>
                          </>
                        )}
                      </button>

                      <a
                        href={whatsappShareHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="সরাসরি WhatsApp-এ এই রিপোর্ট খুলুন"
                        className="press-feedback h-8.5 px-3 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-[13px] font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <span>WhatsApp</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  {/* Crisp Structured WhatsApp Message Surface */}
                  <div className="rounded-xl bg-white dark:bg-[#131C2E] border border-slate-200/90 dark:border-slate-800 p-4">
                    <pre className="font-mono text-[13px] sm:text-sm leading-[1.72] text-slate-700 dark:text-slate-300 whitespace-pre-wrap select-all tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        {'Date: '}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {formatReportDateDisplay(reportDate)}
                      </span>
                      {'\n'}
                      <span className="text-slate-500 dark:text-slate-400">
                        {'Name: '}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {userName.trim() || 'Anonymous'}
                      </span>
                      {'\n'}
                      {previewRows.map((row, idx) => (
                        <React.Fragment key={row.prefix}>
                          <span className="text-slate-600 dark:text-slate-400">
                            {row.prefix}
                          </span>
                          <span
                            className={`font-bold ${
                              row.valueClass ?? 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {row.value}
                          </span>
                          {idx < previewRows.length - 1 ? '\n' : ''}
                        </React.Fragment>
                      ))}
                      {note.trim() ? (
                        <>
                          {'\n'}
                          <span className="text-slate-500 dark:text-slate-400">
                            {'Note: '}
                          </span>
                          <span className="text-slate-800 dark:text-slate-200">
                            {note.trim()}
                          </span>
                        </>
                      ) : null}
                    </pre>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleActionPress}
                  disabled={isSubmitting}
                  className="press-feedback w-full h-11.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm sm:text-[15px] inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer disabled:opacity-65"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>সংরক্ষণ হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>রিপোর্ট সেভ ও WhatsApp কপি করুন</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* 4-Column Operational Ratio Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* 1. USA / BD Split */}
            <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <FlagUsaSvg className="w-4 h-3" />
                  <span>USA</span>
                  <span className="text-slate-400 dark:text-slate-600">/</span>
                  <FlagBdSvg className="w-4 h-3" />
                  <span>BD</span>
                </span>
                <span className="tabular-nums text-xs font-bold text-slate-500 dark:text-slate-400">
                  {usaBdTotal > 0 ? `${usaPercent}% · ${bdPercent}%` : '—'}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <div className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  <span className="text-[#2563EB] dark:text-sky-400">
                    {metrics.usaId}
                  </span>
                  <span className="mx-1 text-slate-400 dark:text-slate-600 font-normal">
                    /
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {metrics.bdId}
                  </span>
                </div>
                <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                  মোট {usaBdTotal}
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                <div
                  className="h-full bg-[#2563EB] transition-all duration-200"
                  style={{width: `${usaBdTotal > 0 ? usaPercent : 0}%`}}
                />
                <div
                  className="h-full bg-emerald-500 transition-all duration-200"
                  style={{width: `${usaBdTotal > 0 ? bdPercent : 0}%`}}
                />
              </div>
            </div>

            {/* 2. Live / Warmup Split */}
            <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                <span className="whitespace-nowrap">Live / Warmup</span>
                <span className="tabular-nums text-xs font-bold text-slate-500 dark:text-slate-400">
                  {liveWarmTotal > 0 ? `${livePercent}% সচল` : '—'}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <div className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {metrics.liveId}
                  </span>
                  <span className="mx-1 text-slate-400 dark:text-slate-600 font-normal">
                    /
                  </span>
                  <span className="text-amber-600 dark:text-amber-400">
                    {metrics.warmupId}
                  </span>
                </div>
                <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                  মোট {liveWarmTotal}
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                <div
                  className="h-full bg-emerald-500 transition-all duration-200"
                  style={{width: `${liveWarmTotal > 0 ? livePercent : 0}%`}}
                />
                <div
                  className="h-full bg-amber-500 transition-all duration-200"
                  style={{
                    width: `${liveWarmTotal > 0 ? 100 - livePercent : 0}%`,
                  }}
                />
              </div>
            </div>

            {/* 3. DL Pass Rate */}
            <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                <span className="whitespace-nowrap">DL পাস রেট</span>
                <span className="tabular-nums text-xs font-bold text-slate-500 dark:text-slate-400">
                  {metrics.dlSubmitted > 0 ? `${dlPassRate}%` : '—'}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <div className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  <span className="text-indigo-600 dark:text-indigo-400">
                    {metrics.dlSuccessful}
                  </span>
                  <span className="mx-1 text-slate-400 dark:text-slate-600 font-normal">
                    /
                  </span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {metrics.dlSubmitted}
                  </span>
                </div>
                <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                  পাস / সাবমিট
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-indigo-500 dark:bg-indigo-400 transition-all duration-200"
                  style={{width: `${dlPassRate}%`}}
                />
              </div>
            </div>

            {/* 4. Leads / Post Conversion */}
            <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                <span className="whitespace-nowrap">Leads / Post</span>
                <span className="tabular-nums text-xs font-bold text-slate-500 dark:text-slate-400">
                  {metrics.posts} পোস্ট
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <div
                  className={`text-xl font-extrabold tabular-nums ${
                    metrics.posts === 0
                      ? 'text-amber-600 dark:text-amber-400 text-sm'
                      : 'text-[#2563EB] dark:text-sky-400'
                  }`}
                >
                  {metrics.posts === 0
                    ? `${metrics.totalLead} লিড (পোস্ট ০)`
                    : `${metrics.totalLead} (${leadsPerPostPct}%)`}
                </div>
                <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                  কনভার্সন
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#2563EB] dark:bg-sky-400 transition-all duration-200"
                  style={{width: `${Math.min(100, leadsPerPostPct)}%`}}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

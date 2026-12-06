import React from 'react';
import {CheckCircle2, Loader2, Save, Zap} from 'lucide-react';
import {StepperInput} from './StepperInput';
import {formatTimestampShort} from '../utils/formatters';

interface QuickReportCardProps {
  liveId: number;
  warmupId: number;
  totalId: number;
  onChangeLiveId: (val: number) => void;
  onChangeWarmupId: (val: number) => void;
  onQuickSubmit: () => void;
  isSubmitting: boolean;
  lastSubmittedAt?: string;
}

export const QuickReportCard: React.FC<QuickReportCardProps> = ({
  liveId,
  warmupId,
  totalId,
  onChangeLiveId,
  onChangeWarmupId,
  onQuickSubmit,
  isSubmitting,
  lastSubmittedAt,
}) => {
  return (
    <section
      aria-label="দ্রুত আইডি আপডেট"
      className="h-full rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[#2563EB] dark:text-sky-400 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              দ্রুত আইডি আপডেট
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Live ও Warmup সংখ্যা পরিবর্তন করলে মোট আইডি স্বয়ংক্রিয়ভাবে হিসাব হবে
            </p>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 px-3.5 py-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
          মোট ID:{' '}
          <span className="text-base font-extrabold text-slate-900 dark:text-white">
            {totalId}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <StepperInput
          inputId="quick-live-id"
          label="সচল আইডি (Live ID)"
          value={liveId}
          onChange={onChangeLiveId}
          accentClass="text-emerald-700 dark:text-emerald-400"
          size="lg"
        />

        <StepperInput
          inputId="quick-warmup-id"
          label="ওয়ার্মআপ (Warmup ID)"
          value={warmupId}
          onChange={onChangeWarmupId}
          accentClass="text-amber-700 dark:text-amber-400"
          size="lg"
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onQuickSubmit}
          disabled={isSubmitting}
          className="press-feedback flex-1 h-11 px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm sm:text-[15px] inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer disabled:opacity-65"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>সংরক্ষণ হচ্ছে...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>কুইক আপডেট সেভ করুন</span>
            </>
          )}
        </button>

        {lastSubmittedAt && (
          <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>সর্বশেষ: {formatTimestampShort(lastSubmittedAt)}</span>
          </div>
        )}
      </div>
    </section>
  );
};

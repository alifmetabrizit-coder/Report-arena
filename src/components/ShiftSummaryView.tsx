import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  MessageSquareText,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  DailyReport,
  DailyTargets,
  ShiftMemberSummary,
  UserProfile,
} from '../types';
import {
  formatDayShiftReportText,
  formatTimestampShort,
} from '../utils/formatters';
import {UserAvatar} from './UserAvatar';

interface ShiftSummaryViewProps {
  reports: DailyReport[];
  knownUsers: string[];
  profiles: Record<string, UserProfile>;
  targets: DailyTargets;
  selectedDate: string;
  currentUserName: string;
  isAdmin: boolean;
  onChangeSelectedDate: (date: string) => void;
  onSelectUser: (name: string) => void;
  onDeleteMember?: (name: string) => Promise<void>;
  onBackToReport: () => void;
  onCopySuccess: (msg: string) => void;
}

const CANONICAL_ORDER = [
  'mahin',
  'yeamin',
  'abir',
  'mahfuz',
  'ratul',
  'shourov',
  'alif',
];

export const ShiftSummaryView: React.FC<ShiftSummaryViewProps> = ({
  reports,
  knownUsers,
  profiles,
  targets,
  selectedDate,
  currentUserName,
  isAdmin,
  onChangeSelectedDate,
  onSelectUser,
  onDeleteMember,
  onBackToReport,
  onCopySuccess,
}) => {
  const [fallbackToLatest, setFallbackToLatest] = useState(true);
  const [includeNotesOnCopy, setIncludeNotesOnCopy] = useState(false);
  const [copiedJustNow, setCopiedJustNow] = useState(false);
  const [confirmDeleteName, setConfirmDeleteName] = useState<string | null>(null);

  const memberSummaries = useMemo<ShiftMemberSummary[]>(() => {
    const namesMap = new Map<string, string>();
    for (const u of knownUsers) {
      const clean = u.trim();
      if (clean) namesMap.set(clean.toLowerCase(), clean);
    }
    for (const r of reports) {
      const clean = r.name.trim();
      if (clean && !namesMap.has(clean.toLowerCase())) {
        namesMap.set(clean.toLowerCase(), clean);
      }
    }

    const orderedKeys = Array.from(namesMap.keys()).sort((a, b) => {
      const ia = CANONICAL_ORDER.indexOf(a);
      const ib = CANONICAL_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

    return orderedKeys.map((key) => {
      const displayName = namesMap.get(key) || key;
      const userReports = reports
        .filter((r) => r.name.trim().toLowerCase() === key)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );

      const dateMatch = userReports.find((r) => r.reportDate === selectedDate);
      const latestOverall = userReports[0];
      const chosen = dateMatch ?? (fallbackToLatest ? latestOverall : undefined);

      return {
        name: displayName,
        avatar: profiles[key]?.avatar,
        warmupId: chosen?.warmupId ?? 0,
        liveId: chosen?.liveId ?? 0,
        dlSubmitted: chosen?.dlSubmitted ?? 0,
        totalId: chosen?.totalId ?? 0,
        posts: chosen?.posts ?? 0,
        totalLead: chosen?.totalLead ?? 0,
        note: chosen?.note?.trim() || '',
        hasSubmittedForDate: Boolean(dateMatch),
        lastUpdated: chosen?.createdAt,
      };
    });
  }, [reports, knownUsers, profiles, selectedDate, fallbackToLatest]);

  const totals = useMemo(() => {
    return memberSummaries.reduce(
      (acc, m) => ({
        totalId: acc.totalId + m.totalId,
        dlVerification: acc.dlVerification + m.dlSubmitted,
        liveId: acc.liveId + m.liveId,
        nursing: acc.nursing + m.warmupId,
        submittedCount: acc.submittedCount + (m.hasSubmittedForDate ? 1 : 0),
        targetDoneCount:
          acc.targetDoneCount +
          (m.posts >= targets.postsTarget && m.totalLead >= targets.leadsTarget
            ? 1
            : 0),
      }),
      {
        totalId: 0,
        dlVerification: 0,
        liveId: 0,
        nursing: 0,
        submittedCount: 0,
        targetDoneCount: 0,
      },
    );
  }, [memberSummaries, targets]);

  const shiftReportText = useMemo(() => {
    const base = formatDayShiftReportText(selectedDate, memberSummaries);
    if (!includeNotesOnCopy) return base;
    const notesLines = memberSummaries
      .filter((m) => m.note && m.note !== 'Day Shift')
      .map((m) => `📝 ${m.name}: ${m.note}`);
    if (notesLines.length === 0) return base;
    return `${base}\n\n${notesLines.join('\n')}`;
  }, [selectedDate, memberSummaries, includeNotesOnCopy]);

  const handleCopyShiftReport = async () => {
    try {
      await navigator.clipboard.writeText(shiftReportText);
      setCopiedJustNow(true);
      onCopySuccess('Day Shift Report WhatsApp-এর জন্য কপি হয়েছে।');
      setTimeout(() => setCopiedJustNow(false), 2200);
    } catch {
      onCopySuccess('ক্লিপবোর্ডে কপি করা যায়নি, প্রিভিউ থেকে কপি করুন।');
    }
  };

  return (
    <section
      aria-label="ডে শিফট কম্বাইন্ড সামারি"
      className="space-y-6"
    >
      {/* Top Header & KPI Strip */}
      <div className="rounded-2xl p-4 sm:p-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/90 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#2563EB] dark:text-sky-400" />
              <span>Day Shift ID Report ও টিম সামারি</span>
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              সকল সদস্যের আপডেট একসাথে পর্যালোচনা করে ১ ক্লিকে পুরো ডে-শিফট রিপোর্ট কপি করুন
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 rounded-lg bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">
              <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              <span>তারিখ:</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => onChangeSelectedDate(e.target.value)}
                className="bg-transparent font-bold text-slate-900 dark:text-white focus:outline-none tabular-nums"
              />
            </label>

            <button
              type="button"
              onClick={onBackToReport}
              className="press-feedback h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span>রিপোর্ট বোর্ডে ফিরুন</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Shift Total KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800">
            <div className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
              Total ID (সর্বমোট)
            </div>
            <div className="mt-1 text-2xl sm:text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {totals.totalId}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Nursing: {totals.nursing}
            </div>
          </div>

          <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800">
            <div className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
              DL Verification ID
            </div>
            <div className="mt-1 text-2xl sm:text-3xl font-extrabold tabular-nums text-sky-600 dark:text-sky-400">
              {totals.dlVerification}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              মোট DL সাবমিট
            </div>
          </div>

          <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800">
            <div className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
              Total Live ID
            </div>
            <div className="mt-1 text-2xl sm:text-3xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
              {totals.liveId}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              সচল আইডি
            </div>
          </div>

          <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800">
            <div className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
              রিপোর্ট ও লক্ষ্য স্ট্যাটাস
            </div>
            <div className="mt-1 text-2xl sm:text-3xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
              {totals.submittedCount}/{memberSummaries.length}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              টার্গেট পূর্ণ: {totals.targetDoneCount} জন
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Left Team Breakdown + Notes, Right Combined WhatsApp Output */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Team Member Cards */}
        <div className="xl:col-span-7 rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/90 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[15px] font-bold text-slate-900 dark:text-white">
              <Users className="w-4 h-4 text-[#2563EB] dark:text-sky-400" />
              <span>টিম সদস্যদের বিস্তারিত ও নোট</span>
            </div>

            <label className="inline-flex items-center gap-2 text-[13px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={fallbackToLatest}
                onChange={(e) => setFallbackToLatest(e.target.checked)}
                className="rounded border-slate-400 text-[#2563EB] focus:ring-[#2563EB]"
              />
              <span>তারিখে না থাকলে সর্বশেষ ডাটা দেখান</span>
            </label>
          </div>

          <div className="space-y-3">
            {memberSummaries.map((member) => {
              const targetComplete =
                member.posts >= targets.postsTarget &&
                member.totalLead >= targets.leadsTarget;

              return (
                <div
                  key={member.name}
                  className="rounded-xl p-3.5 bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 flex flex-col gap-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <UserAvatar
                        name={member.name}
                        avatar={member.avatar}
                        size="sm"
                      />
                      {isAdmin ||
                      member.name.toLowerCase() ===
                        currentUserName.toLowerCase() ? (
                        <button
                          type="button"
                          onClick={() => onSelectUser(member.name)}
                          className="font-bold text-[15px] text-slate-900 dark:text-white hover:text-[#2563EB] dark:hover:text-sky-400 transition-colors cursor-pointer"
                        >
                          {member.name}
                        </button>
                      ) : (
                        <span className="font-bold text-[15px] text-slate-900 dark:text-white">
                          {member.name}
                        </span>
                      )}

                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                        ·
                      </span>

                      <span
                        className={`text-[13px] font-semibold ${
                          member.hasSubmittedForDate
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {member.hasSubmittedForDate ? 'জমা হয়েছে' : 'অপেক্ষমাণ'}
                      </span>

                      {targetComplete && (
                        <>
                          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>টার্গেট পূর্ণ</span>
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {member.lastUpdated && (
                        <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {formatTimestampShort(member.lastUpdated)}
                        </span>
                      )}

                      {isAdmin && onDeleteMember && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (confirmDeleteName !== member.name) {
                              setConfirmDeleteName(member.name);
                              return;
                            }
                            setConfirmDeleteName(null);
                            await onDeleteMember(member.name);
                          }}
                          title="সদস্য ও ডুপ্লিকেট ডাটা মুছুন"
                          className={`press-feedback h-7 px-2 rounded-md text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            confirmDeleteName === member.name
                              ? 'bg-rose-600 text-white'
                              : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 dark:text-rose-400'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {confirmDeleteName === member.name && (
                            <span>নিশ্চিত?</span>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                    <div className="rounded-lg bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-slate-800 px-2 py-2">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Nursing
                      </div>
                      <div className="text-base font-bold tabular-nums text-amber-600 dark:text-amber-400">
                        {member.warmupId === 0 ? '00' : member.warmupId}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-slate-800 px-2 py-2">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Live
                      </div>
                      <div className="text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {member.liveId}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-slate-800 px-2 py-2">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        DL Verif.
                      </div>
                      <div className="text-base font-bold tabular-nums text-sky-600 dark:text-sky-400">
                        {member.dlSubmitted}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-slate-800 px-2 py-2">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Total ID
                      </div>
                      <div className="text-base font-bold tabular-nums text-slate-900 dark:text-white">
                        {member.totalId}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-slate-800 px-2 py-2">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Posts
                      </div>
                      <div className="text-base font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                        {member.posts}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-slate-800 px-2 py-2">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Leads
                      </div>
                      <div className="text-base font-bold tabular-nums text-[#2563EB] dark:text-sky-400">
                        {member.totalLead}
                      </div>
                    </div>
                  </div>

                  {/* Member Note */}
                  {member.note && member.note !== 'Day Shift' && (
                    <div className="flex items-start gap-1.5 rounded-lg bg-slate-100/80 dark:bg-[#0D1324] border border-slate-200 dark:border-slate-800 px-3 py-2 text-[13px] text-slate-700 dark:text-slate-200">
                      <MessageSquareText className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-slate-900 dark:text-white">নোট:</strong>{' '}
                        {member.note}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 5 Cols: Combined WhatsApp Preview */}
        <div className="xl:col-span-5 rounded-2xl bg-[#0D131F] border border-slate-800 p-4 sm:p-5 text-slate-100 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <span className="text-sm font-semibold text-slate-200">
              WhatsApp Day Shift ID Report প্রিভিউ
            </span>

            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeNotesOnCopy}
                onChange={(e) => setIncludeNotesOnCopy(e.target.checked)}
                className="rounded border-slate-600 text-[#2563EB] focus:ring-[#2563EB]"
              />
              <span>নোটসহ কপি</span>
            </label>
          </div>

          <pre className="font-mono text-[13px] sm:text-sm leading-relaxed text-slate-100 whitespace-pre-wrap select-all tabular-nums bg-[#111827] rounded-xl p-4 border border-slate-800/90">
            {shiftReportText}
          </pre>

          <button
            type="button"
            onClick={handleCopyShiftReport}
            className="press-feedback w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {copiedJustNow ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>কপি হয়েছে — এখন WhatsApp-এ পেস্ট করুন</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Day Shift Report কপি করুন</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};

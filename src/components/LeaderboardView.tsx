import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  Clock3,
  Link2,
  Lock,
  Pencil,
  UserPlus,
} from 'lucide-react';
import type {DailyReport, DailyTargets, LeaderboardEntry} from '../types';
import {formatTimestampShort} from '../utils/formatters';
import {UserAvatar} from './UserAvatar';

interface LeaderboardViewProps {
  entries: LeaderboardEntry[];
  reports: DailyReport[];
  targets: DailyTargets;
  todayDate: string;
  currentUserName: string;
  isAdmin: boolean;
  onRequireAdmin: () => void;
  onSelectUser: (name: string) => void;
  onCopyProfileLink: (name: string) => void;
  onOpenProfileModal: (name: string) => void;
  onBackToReport: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  entries,
  reports,
  targets,
  todayDate,
  currentUserName,
  isAdmin,
  onRequireAdmin,
  onSelectUser,
  onCopyProfileLink,
  onOpenProfileModal,
  onBackToReport,
}) => {
  const [rankScope, setRankScope] = useState<'all' | 'today'>('today');

  const todayReportMap = useMemo(() => {
    const map = new Map<string, DailyReport>();
    for (const r of reports) {
      if (r.reportDate === todayDate && !map.has(r.name.toLowerCase())) {
        map.set(r.name.toLowerCase(), r);
      }
    }
    return map;
  }, [reports, todayDate]);

  const pendingTodayMembers = useMemo(() => {
    return entries
      .filter((e) => !todayReportMap.has(e.name.toLowerCase()))
      .map((e) => e.name);
  }, [entries, todayReportMap]);

  const displayedEntries = useMemo(() => {
    if (rankScope === 'all') {
      return entries;
    }
    return [...entries]
      .sort((a, b) => {
        const repA = todayReportMap.get(a.name.toLowerCase());
        const repB = todayReportMap.get(b.name.toLowerCase());
        const leadDiff = (repB?.totalLead ?? 0) - (repA?.totalLead ?? 0);
        if (leadDiff !== 0) return leadDiff;
        const postDiff = (repB?.posts ?? 0) - (repA?.posts ?? 0);
        if (postDiff !== 0) return postDiff;
        const liveDiff = (repB?.liveId ?? 0) - (repA?.liveId ?? 0);
        if (liveDiff !== 0) return liveDiff;
        return a.rank - b.rank;
      });
  }, [entries, rankScope, todayReportMap]);

  const scopeSummary = useMemo(() => {
    let totalLeads = 0;
    let totalPosts = 0;
    let totalLive = 0;
    let totalWarmup = 0;
    let targetDoneCount = 0;

    for (const e of displayedEntries) {
      const todayRep = todayReportMap.get(e.name.toLowerCase());
      const leads = rankScope === 'today' ? (todayRep?.totalLead ?? 0) : e.totalLeads;
      const posts = rankScope === 'today' ? (todayRep?.posts ?? 0) : e.totalPosts;
      const live = rankScope === 'today' ? (todayRep?.liveId ?? 0) : e.latestLiveId;
      const warmup = rankScope === 'today' ? (todayRep?.warmupId ?? 0) : e.latestWarmupId;

      totalLeads += leads;
      totalPosts += posts;
      totalLive += live;
      totalWarmup += warmup;

      if (
        (todayRep?.posts ?? 0) >= targets.postsTarget &&
        (todayRep?.totalLead ?? 0) >= targets.leadsTarget
      ) {
        targetDoneCount += 1;
      }
    }

    const topEntry = displayedEntries[0];
    const topTodayRep = topEntry
      ? todayReportMap.get(topEntry.name.toLowerCase())
      : undefined;
    const topLeads = topEntry
      ? rankScope === 'today'
        ? (topTodayRep?.totalLead ?? 0)
        : topEntry.totalLeads
      : 0;

    const avgConversion =
      totalPosts > 0 ? Math.round((totalLeads / totalPosts) * 100) : 0;

    return {
      totalLeads,
      totalPosts,
      totalLive,
      totalWarmup,
      targetDoneCount,
      avgConversion,
      topName: topEntry?.name ?? '—',
      topLeads,
    };
  }, [displayedEntries, rankScope, todayReportMap, targets]);

  return (
    <section
      aria-label="ডে শিফট টিম পারফরম্যান্স ও র‍্যাংকিং"
      className="space-y-6"
    >
      {/* Executive 4-Metric Team Performance Overview */}
      <div className="rounded-2xl p-4 sm:p-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/90 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
              টিম পারফরম্যান্স সারসংক্ষেপ ({rankScope === 'today' ? 'আজকের হিসাব' : 'সর্বমোট হিসাব'})
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              সকল সদস্যের মোট লিড, সচল আইডি এবং দৈনিক টার্গেট অর্জনের বাস্তবিক চিত্র
            </p>
          </div>
          <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            সক্রিয় সদস্য: {entries.length} জন
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800">
            <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {rankScope === 'today' ? 'আজকের মোট লিডস' : 'সর্বমোট টিম লিডস'}
            </div>
            <div className="mt-1 text-2xl sm:text-3xl font-extrabold tabular-nums text-[#2563EB] dark:text-sky-400">
              {scopeSummary.totalLeads}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              পোস্ট থেকে লিড রেট: {scopeSummary.avgConversion}%
            </div>
          </div>

          <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800">
            <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
              সচল আইডি (Live)
            </div>
            <div className="mt-1 text-2xl sm:text-3xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
              {scopeSummary.totalLive}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              ওয়ার্মআপ: {scopeSummary.totalWarmup}টি আইডি
            </div>
          </div>

          <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800">
            <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
              আজকের টার্গেট পূর্ণ
            </div>
            <div className="mt-1 text-2xl sm:text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {scopeSummary.targetDoneCount}/{entries.length}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              লক্ষ্য: {targets.postsTarget} পোস্ট ও {targets.leadsTarget} লিড
            </div>
          </div>

          <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800">
            <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
              শীর্ষ পারফর্মার (#1)
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate">
              {scopeSummary.topName}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              মোট {scopeSummary.topLeads}টি লিড
            </div>
          </div>
        </div>
      </div>

      {/* Main Leaderboard Roster Table */}
      <div className="rounded-2xl p-4 sm:p-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/90 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#2563EB] dark:text-sky-400" />
              <span>ডে-শিফট টিম র‍্যাংকিং ({entries.length} জন)</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              সদস্যের নাম বা ছবিতে ক্লিক করে প্রোফাইল আপডেট করতে পারবেন এবং দৈনিক {targets.postsTarget} পোস্ট / {targets.leadsTarget} লিড অগ্রগতি দেখতে পারবেন
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => setRankScope('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  rankScope === 'all'
                    ? 'bg-slate-900 text-white dark:bg-[#2563EB] shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                সর্বমোট র‍্যাংকিং
              </button>
              <button
                type="button"
                onClick={() => setRankScope('today')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  rankScope === 'today'
                    ? 'bg-slate-900 text-white dark:bg-[#2563EB] shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                আজকের র‍্যাংকিং
              </button>
            </div>

            <button
              type="button"
              onClick={onBackToReport}
              className="press-feedback h-9 px-4 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#141C33] dark:hover:bg-[#1B2542] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>রিপোর্ট বোর্ডে ফিরুন</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Today's Submission Status Callout */}
        {entries.length > 0 && (
          <div
            className={`rounded-xl px-4 py-3 border flex flex-wrap items-center justify-between gap-2 text-[13px] ${
              pendingTodayMembers.length === 0
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
            }`}
          >
            <div className="inline-flex items-center gap-2 font-medium">
              {pendingTodayMembers.length === 0 ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>আজ ({todayDate}) ডে-শিফটের সকল সদস্য রিপোর্ট জমা দিয়েছেন।</span>
                </>
              ) : (
                <>
                  <Clock3 className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>
                    আজ ({todayDate}) এখনো রিপোর্ট জমা বাকি ({pendingTodayMembers.length} জন):{' '}
                    <strong className="font-bold">
                      {pendingTodayMembers.join(', ')}
                    </strong>
                  </span>
                </>
              )}
            </div>
            <span className="font-bold tabular-nums">
              জমা: {entries.length - pendingTodayMembers.length}/{entries.length} জন
            </span>
          </div>
        )}

        {entries.length === 0 ? (
          <div className="rounded-xl p-8 text-center bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800">
            <UserPlus className="w-8 h-8 mx-auto text-slate-400 mb-2" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              এখনো কোনো রিপোর্ট জমা হয়নি।
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0D131F]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[13px] font-bold text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">ক্রম</th>
                  <th className="py-3.5 px-4">সদস্য</th>
                  <th className="py-3.5 px-4">আজকের লক্ষ্য</th>
                  <th className="py-3.5 px-4 text-right">
                    {rankScope === 'today' ? 'আজকের Live' : 'Live ID'}
                  </th>
                  <th className="py-3.5 px-4 text-right">
                    {rankScope === 'today' ? 'আজকের Warm' : 'Warmup'}
                  </th>
                  <th className="py-3.5 px-4 text-right">
                    {rankScope === 'today' ? 'আজকের Total' : 'Total ID'}
                  </th>
                  <th className="py-3.5 px-4 text-right">
                    {rankScope === 'today' ? 'আজকের Leads' : 'মোট Leads'}
                  </th>
                  <th className="py-3.5 px-4 text-right">
                    {rankScope === 'today' ? 'আজকের Posts' : 'Posts'}
                  </th>
                  <th className="py-3.5 px-4 text-right">লিড রেট</th>
                  <th className="py-3.5 px-4 text-right">সর্বশেষ আপডেট</th>
                  {isAdmin && (
                    <th className="py-3.5 px-4 text-right">ব্যক্তিগত লিংক</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-[15px]">
                {displayedEntries.map((entry, rowIdx) => {
                  const isCurrent =
                    entry.name.toLowerCase() === currentUserName.toLowerCase();
                  const todayReport = todayReportMap.get(entry.name.toLowerCase());
                  const todayPosts = todayReport?.posts ?? 0;
                  const todayLeads = todayReport?.totalLead ?? 0;
                  const bothTargetDone =
                    todayPosts >= targets.postsTarget &&
                    todayLeads >= targets.leadsTarget;
                  const shownRank = rankScope === 'today' ? rowIdx + 1 : entry.rank;

                  const scopeLeads = rankScope === 'today' ? todayLeads : entry.totalLeads;
                  const scopePosts = rankScope === 'today' ? todayPosts : entry.totalPosts;
                  const conversionPct =
                    scopePosts > 0 ? Math.round((scopeLeads / scopePosts) * 100) : 0;

                  return (
                    <tr
                      key={entry.name}
                      className={`transition-colors ${
                        isCurrent
                          ? 'bg-blue-500/8 dark:bg-[#2563EB]/12'
                          : 'hover:bg-slate-100/80 dark:hover:bg-[#111930]'
                      }`}
                    >
                      <td className="py-3 px-4 font-extrabold tabular-nums">
                        <span
                          className={
                            shownRank === 1
                              ? 'text-amber-600 dark:text-amber-400'
                              : shownRank <= 3
                                ? 'text-slate-900 dark:text-white'
                                : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          #{shownRank}
                        </span>
                      </td>

                      <td className="py-3 px-4 min-w-[200px]">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              if (!isAdmin && !isCurrent) {
                                onRequireAdmin();
                                return;
                              }
                              onOpenProfileModal(entry.name);
                            }}
                            title={
                              isAdmin || isCurrent
                                ? 'ছবি ও নাম পরিবর্তন করুন'
                                : 'অন্যের প্রোফাইল বদলাতে অ্যাডমিন পিন দিন'
                            }
                            className="relative group cursor-pointer shrink-0"
                          >
                            <UserAvatar
                              name={entry.name}
                              avatar={entry.avatar}
                              size="md"
                            />
                            <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-slate-800 dark:bg-[#2563EB] text-white inline-flex items-center justify-center shadow">
                              {isAdmin || isCurrent ? (
                                <Camera className="w-2.5 h-2.5" />
                              ) : (
                                <Lock className="w-2.5 h-2.5" />
                              )}
                            </span>
                          </button>

                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            {isAdmin || isCurrent ? (
                              <button
                                type="button"
                                onClick={() => onSelectUser(entry.name)}
                                className="font-bold text-slate-900 dark:text-slate-100 hover:text-[#2563EB] dark:hover:text-sky-400 transition-colors cursor-pointer"
                              >
                                {entry.name}
                              </button>
                            ) : (
                              <span className="font-bold text-slate-900 dark:text-slate-100">
                                {entry.name}
                              </span>
                            )}
                            {isCurrent && (
                              <span className="text-xs font-semibold text-[#2563EB] dark:text-sky-400">
                                (আপনি)
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (!isAdmin && !isCurrent) {
                                  onRequireAdmin();
                                  return;
                                }
                                onOpenProfileModal(entry.name);
                              }}
                              title={
                                isAdmin || isCurrent
                                  ? 'ছবি ও নাম পরিবর্তন করুন'
                                  : 'অন্যের প্রোফাইল বদলাতে অ্যাডমিন পিন দিন'
                              }
                              className="px-2 py-0.5 rounded-md bg-slate-200/80 hover:bg-slate-300 dark:bg-[#161F38] dark:hover:bg-[#1F2B4D] text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 text-xs font-medium cursor-pointer"
                            >
                              {isAdmin || isCurrent ? (
                                <Pencil className="w-3 h-3" />
                              ) : (
                                <Lock className="w-3 h-3 text-slate-400" />
                              )}
                              <span>এডিট</span>
                            </button>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {bothTargetDone ? (
                          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>টার্গেট পূর্ণ</span>
                          </span>
                        ) : (
                          <div className="text-[13px] font-medium tabular-nums text-slate-600 dark:text-slate-300">
                            <span>পোস্ট {todayPosts}/{targets.postsTarget}</span>
                            <span className="mx-1.5 text-slate-400">·</span>
                            <span className="text-[#2563EB] dark:text-sky-400 font-semibold">
                              লিড {todayLeads}/{targets.leadsTarget}
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {rankScope === 'today'
                          ? (todayReport?.liveId ?? 0)
                          : entry.latestLiveId}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold tabular-nums text-sky-600 dark:text-sky-400">
                        {rankScope === 'today'
                          ? (todayReport?.warmupId ?? 0)
                          : entry.latestWarmupId}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                        {rankScope === 'today'
                          ? (todayReport?.totalId ?? 0)
                          : entry.latestTotalId}
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold tabular-nums text-[#2563EB] dark:text-sky-400">
                        {scopeLeads}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-slate-700 dark:text-slate-300">
                        {scopePosts}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                        {scopePosts > 0 ? `${conversionPct}%` : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right text-[13px] tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {rankScope === 'today' && !todayReport
                          ? 'জমা বাকি'
                          : formatTimestampShort(
                              rankScope === 'today' && todayReport
                                ? todayReport.createdAt
                                : entry.lastUpdated,
                            )}
                      </td>
                      {isAdmin && (
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onCopyProfileLink(entry.name)}
                            title={`${entry.name}-এর ব্যক্তিগত লিংক কপি করুন`}
                            className="press-feedback h-8 px-2.5 rounded-lg bg-white dark:bg-[#141C33] hover:bg-slate-200 dark:hover:bg-[#1D2847] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-sky-300 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                            <span>লিংক কপি</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};

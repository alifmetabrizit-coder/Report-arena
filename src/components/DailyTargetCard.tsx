import React, {useState} from 'react';
import {
  Check,
  CheckCircle2,
  Lock,
  Settings2,
  Target,
  X,
} from 'lucide-react';
import type {DailyTargets} from '../types';

interface DailyTargetCardProps {
  userName: string;
  targets: DailyTargets;
  savedPosts: number;
  savedLeads: number;
  livePosts: number;
  liveLeads: number;
  isEditingToday: boolean;
  isAdmin: boolean;
  onRequireAdmin: () => void;
  onSaveTargets: (next: DailyTargets) => Promise<void>;
}

export const DailyTargetCard: React.FC<DailyTargetCardProps> = ({
  userName,
  targets,
  savedPosts,
  savedLeads,
  livePosts,
  liveLeads,
  isEditingToday,
  isAdmin,
  onRequireAdmin,
  onSaveTargets,
}) => {
  const [isEditingTargets, setIsEditingTargets] = useState(false);
  const [draftPosts, setDraftPosts] = useState(String(targets.postsTarget));
  const [draftLeads, setDraftLeads] = useState(String(targets.leadsTarget));
  const [isSaving, setIsSaving] = useState(false);

  const effectivePosts = isEditingToday
    ? Math.max(savedPosts, livePosts)
    : savedPosts;
  const effectiveLeads = isEditingToday
    ? Math.max(savedLeads, liveLeads)
    : savedLeads;

  const postsPct = Math.min(
    100,
    Math.round((effectivePosts / Math.max(1, targets.postsTarget)) * 100),
  );
  const leadsPct = Math.min(
    100,
    Math.round((effectiveLeads / Math.max(1, targets.leadsTarget)) * 100),
  );

  const postsDone = effectivePosts >= targets.postsTarget;
  const leadsDone = effectiveLeads >= targets.leadsTarget;
  const allDone = postsDone && leadsDone;

  const openEdit = () => {
    setDraftPosts(String(targets.postsTarget));
    setDraftLeads(String(targets.leadsTarget));
    setIsEditingTargets(true);
  };

  const handleSubmitTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = Math.max(1, Math.min(9999, Math.floor(Number(draftPosts) || 30)));
    const l = Math.max(1, Math.min(9999, Math.floor(Number(draftLeads) || 5)));
    setIsSaving(true);
    try {
      await onSaveTargets({postsTarget: p, leadsTarget: l});
      setIsEditingTargets(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section
      aria-label="আজকের দৈনিক লক্ষ্য"
      className={`h-full rounded-2xl p-4 sm:p-5 border shadow-sm transition-all flex flex-col justify-between gap-4 ${
        allDone
          ? 'bg-emerald-50/40 dark:bg-[#0F1B1D] border-emerald-500/40 dark:border-emerald-500/35'
          : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
              allDone
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                : 'bg-blue-500/10 text-[#2563EB] dark:text-sky-400 border border-blue-500/20'
            }`}
          >
            {allDone ? (
              <CheckCircle2 className="w-4.5 h-4.5" />
            ) : (
              <Target className="w-4.5 h-4.5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                দৈনিক লক্ষ্য ({userName})
              </h2>
              {allDone && (
                <span className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  · টার্গেট পূর্ণ
                </span>
              )}
              {!allDone && postsDone && (
                <span className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  · পোস্ট পূর্ণ
                </span>
              )}
              {!allDone && leadsDone && (
                <span className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  · লিড পূর্ণ
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
              নির্ধারিত লক্ষ্য: {targets.postsTarget} পোস্ট ও {targets.leadsTarget} লিড
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isAdmin) {
              onRequireAdmin();
              return;
            }
            if (isEditingTargets) {
              setIsEditingTargets(false);
            } else {
              openEdit();
            }
          }}
          className="press-feedback h-9.5 px-3.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#1A2234] dark:hover:bg-[#232D45] border border-slate-200 dark:border-slate-700 text-[13px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isAdmin ? (
            <Settings2 className="w-4 h-4" />
          ) : (
            <Lock className="w-4 h-4 text-slate-400" />
          )}
          <span>
            {isAdmin
              ? isEditingTargets
                ? 'বন্ধ করুন'
                : 'লক্ষ্য নির্ধারণ'
              : 'লক্ষ্য (অ্যাডমিন)'}
          </span>
        </button>
      </div>

      {isAdmin && isEditingTargets && (
        <form
          onSubmit={handleSubmitTargets}
          className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 flex flex-wrap items-end gap-3"
        >
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span>দৈনিক পোস্ট লক্ষ্য</span>
            <input
              type="number"
              min={1}
              max={9999}
              value={draftPosts}
              onChange={(e) => setDraftPosts(e.target.value)}
              className="h-9 w-28 rounded-lg bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 px-3 text-sm font-bold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span>দৈনিক লিড লক্ষ্য</span>
            <input
              type="number"
              min={1}
              max={9999}
              value={draftLeads}
              onChange={(e) => setDraftLeads(e.target.value)}
              className="h-9 w-28 rounded-lg bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 px-3 text-sm font-bold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </label>

          <button
            type="submit"
            disabled={isSaving}
            className="press-feedback h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isSaving ? 'সেভ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
          </button>
        </form>
      )}

      {/* Dual Progress Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
        {/* Posts Progress */}
        <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              মার্কেটপ্লেস পোস্ট
            </span>
            <span
              className={`text-sm font-bold tabular-nums ${
                postsDone
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {effectivePosts} / {targets.postsTarget} ({postsPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                postsDone ? 'bg-emerald-500' : 'bg-[#2563EB]'
              }`}
              style={{width: `${postsPct}%`}}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {postsDone
                ? 'লক্ষ্য অর্জিত হয়েছে'
                : `বাকি ${Math.max(0, targets.postsTarget - effectivePosts)}টি পোস্ট`}
            </span>
            <span className="tabular-nums">সেভড: {savedPosts}</span>
          </div>
        </div>

        {/* Leads Progress */}
        <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              আজকের লিড
            </span>
            <span
              className={`text-sm font-bold tabular-nums ${
                leadsDone
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-[#2563EB] dark:text-sky-400'
              }`}
            >
              {effectiveLeads} / {targets.leadsTarget} ({leadsPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                leadsDone ? 'bg-emerald-500' : 'bg-[#2563EB]'
              }`}
              style={{width: `${leadsPct}%`}}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {leadsDone
                ? 'লক্ষ্য অর্জিত হয়েছে'
                : `বাকি ${Math.max(0, targets.leadsTarget - effectiveLeads)}টি লিড`}
            </span>
            <span className="tabular-nums">সেভড: {savedLeads}</span>
          </div>
        </div>
      </div>
    </section>
  );
};

interface TargetCelebrationModalProps {
  open: boolean;
  userName: string;
  posts: number;
  leads: number;
  targets: DailyTargets;
  onClose: () => void;
}

export const TargetCelebrationModal: React.FC<TargetCelebrationModalProps> = ({
  open,
  userName,
  posts,
  leads,
  targets,
  onClose,
}) => {
  if (!open) return null;

  const bothDone = posts >= targets.postsTarget && leads >= targets.leadsTarget;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="দৈনিক লক্ষ্য অর্জিত"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-6 sm:p-7 text-center shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="ml-auto mb-1 h-8 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-4">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            {bothDone ? 'দৈনিক লক্ষ্য সম্পূর্ণ হয়েছে' : 'দৈনিক মাইলস্টোন অর্জিত'}
          </div>

          <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            চমৎকার কাজ, {userName}
          </h3>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {bothDone
              ? `আজকের ${targets.postsTarget}টি পোস্ট এবং ${targets.leadsTarget}টি লিডের নির্ধারিত লক্ষ্য সফলভাবে সম্পন্ন হয়েছে।`
              : 'আজকের দৈনিক লক্ষ্যের প্রথম ধাপ পূর্ণ হয়েছে। নির্ধারিত বাকি লক্ষ্যও দ্রুত সম্পন্ন করুন।'}
          </p>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl p-3 bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                আজকের পোস্ট
              </div>
              <div className="mt-1 text-lg font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                {posts} / {targets.postsTarget}
              </div>
            </div>
            <div className="rounded-xl p-3 bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                আজকের লিড
              </div>
              <div className="mt-1 text-lg font-extrabold tabular-nums text-[#2563EB] dark:text-sky-400">
                {leads} / {targets.leadsTarget}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="press-feedback w-full h-11 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm cursor-pointer"
          >
            ঠিক আছে
          </button>
        </div>
      </div>
    </div>
  );
};

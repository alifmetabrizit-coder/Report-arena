import React from 'react';
import {
  Link2,
  LogOut,
  MessageSquareWarning,
  Moon,
  Pencil,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type {ThemeMode} from '../types';
import {UserAvatar} from './UserAvatar';

interface BannerHeaderProps {
  userName: string;
  onChangeUserName: (nextName: string) => void;
  knownUsers: string[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  onReload: () => void;
  isReloading: boolean;
  activeTab: 'report' | 'shift' | 'leaderboard';
  onChangeTab: (tab: 'report' | 'shift' | 'leaderboard') => void;
  userRank: number;
  onOpenBossModal: () => void;
  onCopyProfileLink: (name: string) => void;
  userAvatar?: string;
  onOpenProfileModal: () => void;
  isAdmin: boolean;
  adminConfigured: boolean;
  onOpenAdminModal: () => void;
  onSignOutGoogle: () => void;
}

export const BannerHeader: React.FC<BannerHeaderProps> = ({
  userName,
  onChangeUserName,
  knownUsers,
  theme,
  onToggleTheme,
  onReload,
  isReloading,
  activeTab,
  onChangeTab,
  userRank,
  onOpenBossModal,
  onCopyProfileLink,
  userAvatar,
  onOpenProfileModal,
  isAdmin,
  adminConfigured,
  onOpenAdminModal,
  onSignOutGoogle,
}) => {
  return (
    <header>
      <div className="flex flex-wrap items-center justify-between gap-3 py-3 px-4 sm:px-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        {/* Zone 1: Brand Mark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onChangeTab('report');
          }}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
        >
          <img
            src="/assets/aistudio/image_726057c2.png"
            alt="Day Shift Logo"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
          />
          <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
            DAY <span className="text-[#2563EB] dark:text-sky-400">SHIFT</span>
          </span>
        </a>

        {/* Zone 2: Navigation Tabs */}
        <nav className="flex items-center gap-1 bg-slate-100 dark:bg-[#0B0F17] p-1 rounded-xl border border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onChangeTab('report')}
            className={`press-feedback h-9 px-3.5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'report'
                ? 'bg-white text-slate-900 dark:bg-[#1E293B] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            রিপোর্ট বোর্ড
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('shift')}
            className={`press-feedback h-9 px-3.5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'shift'
                ? 'bg-white text-slate-900 dark:bg-[#1E293B] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            শিফট সামারি
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('leaderboard')}
            className={`press-feedback h-9 px-3.5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              activeTab === 'leaderboard'
                ? 'bg-white text-slate-900 dark:bg-[#1E293B] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            র‍্যাংকিং · #{userRank}
          </button>
        </nav>

        {/* Zone 3: Utilities & Profile */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenBossModal}
            className="press-feedback h-9.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#1A2234] dark:hover:bg-[#232D45] border border-slate-200 dark:border-slate-700/80 text-[13px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquareWarning className="w-4 h-4 text-amber-500" />
            <span>বস রিভিউ</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="থিম পরিবর্তন করুন"
            className="press-feedback h-9.5 w-9.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#1A2234] dark:hover:bg-[#232D45] border border-slate-200 dark:border-slate-700/80 inline-flex items-center justify-center text-slate-700 dark:text-amber-300 cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          <button
            type="button"
            onClick={onReload}
            disabled={isReloading}
            aria-label="রিফ্রেশ করুন"
            className="press-feedback h-9.5 w-9.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#1A2234] dark:hover:bg-[#232D45] border border-slate-200 dark:border-slate-700/80 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isReloading ? 'animate-spin' : ''}`} />
          </button>

          {isAdmin && knownUsers.length > 1 && (
            <select
              aria-label="প্রোফাইল পরিবর্তন করুন"
              value={userName}
              onChange={(e) => onChangeUserName(e.target.value)}
              className="h-9.5 rounded-lg bg-slate-100 dark:bg-[#1A2234] border border-slate-200 dark:border-slate-700/80 px-2.5 text-[13px] font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB] cursor-pointer"
            >
              {knownUsers.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => onCopyProfileLink(userName)}
              title="প্রোফাইলের ডাইরেক্ট লিংক কপি করুন"
              className="press-feedback h-9.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#1A2234] dark:hover:bg-[#232D45] border border-slate-200 dark:border-slate-700/80 inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Link2 className="w-4 h-4" />
              <span className="hidden sm:inline">লিংক কপি</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenProfileModal}
            title="প্রোফাইল নাম ও ছবি পরিবর্তন করুন"
            className="press-feedback h-9.5 pl-2 pr-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#1A2234] dark:hover:bg-[#232D45] border border-slate-200 dark:border-slate-700/80 inline-flex items-center gap-2 text-[13px] font-bold text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserAvatar name={userName} avatar={userAvatar} size="xs" />
            <span>{userName}</span>
            <Pencil className="w-3.5 h-3.5 opacity-60" />
          </button>

          <button
            type="button"
            onClick={onOpenAdminModal}
            title="অ্যাডমিন পিন কন্ট্রোল"
            className={`press-feedback h-9.5 px-3 rounded-lg border text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              isAdmin
                ? 'bg-emerald-500/12 hover:bg-emerald-500/20 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                : !adminConfigured
                  ? 'bg-amber-500/12 hover:bg-amber-500/20 border-amber-500/35 text-amber-700 dark:text-amber-300'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-[#1A2234] dark:hover:bg-[#232D45] border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300'
            }`}
          >
            {isAdmin ? (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>অ্যাডমিন</span>
              </>
            ) : !adminConfigured ? (
              <>
                <Shield className="w-4 h-4" />
                <span>পিন সেট</span>
              </>
            ) : (
              <>
                <Shield className="w-4 h-4" />
                <span>অ্যাডমিন</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onSignOutGoogle}
            title="Google অ্যাকাউন্ট পরিবর্তন / লগআউট"
            aria-label="লগআউট"
            className="press-feedback h-9.5 w-9.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#1A2234] dark:hover:bg-[#232D45] border border-slate-200 dark:border-slate-700/80 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

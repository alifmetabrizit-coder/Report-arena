import React, {useEffect, useMemo, useState} from 'react';
import {
  Check,
  KeyRound,
  Lock,
  Mail,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import type {AdminStatus, MemberEmailMapping} from '../types';

interface AdminModalProps {
  open: boolean;
  adminStatus: AdminStatus;
  userEmail?: string | null;
  knownUsers: string[];
  memberEmails: MemberEmailMapping[];
  restrictToTeamEmails: boolean;
  onClose: () => void;
  onSetupAdminPin: (pin: string) => Promise<void>;
  onLoginAdminPin: (pin: string) => Promise<void>;
  onChangeAdminPin: (newPin: string) => Promise<void>;
  onSaveMemberEmails: (
    entries: Array<{memberName: string; email: string}>,
  ) => Promise<void>;
  onToggleRestrictEmails: (nextValue: boolean) => Promise<void>;
  onLogoutAdmin: () => void;
  onSignOutGoogle: () => void;
}

const DEFAULT_TEAM_NAMES = [
  'Mahin',
  'Yeamin',
  'Abir',
  'Mahfuz',
  'Ratul',
  'Shourov',
  'Alif',
];

export const AdminModal: React.FC<AdminModalProps> = ({
  open,
  adminStatus,
  userEmail,
  knownUsers,
  memberEmails,
  restrictToTeamEmails,
  onClose,
  onSetupAdminPin,
  onLoginAdminPin,
  onChangeAdminPin,
  onSaveMemberEmails,
  onToggleRestrictEmails,
  onLogoutAdmin,
  onSignOutGoogle,
}) => {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [emailDrafts, setEmailDrafts] = useState<Record<string, string>>({});
  const [extraName, setExtraName] = useState('');
  const [extraEmail, setExtraEmail] = useState('');
  const [savingEmails, setSavingEmails] = useState(false);
  const [savingToggle, setSavingToggle] = useState(false);

  const rosterNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const n of DEFAULT_TEAM_NAMES) {
      map.set(n.toLowerCase(), n);
    }
    for (const n of knownUsers) {
      const clean = n.trim();
      if (clean && !map.has(clean.toLowerCase())) {
        map.set(clean.toLowerCase(), clean);
      }
    }
    for (const m of memberEmails) {
      const clean = m.memberName.trim();
      if (clean && !map.has(clean.toLowerCase())) {
        map.set(clean.toLowerCase(), clean);
      }
    }
    return Array.from(map.values());
  }, [knownUsers, memberEmails]);

  useEffect(() => {
    if (open) {
      setPin('');
      setConfirmPin('');
      setNewPin('');
      setExtraName('');
      setExtraEmail('');
      setError(null);

      const nextDrafts: Record<string, string> = {};
      for (const name of rosterNames) {
        const matched = memberEmails.find(
          (m) => m.memberName.trim().toLowerCase() === name.toLowerCase(),
        );
        nextDrafts[name] = matched?.email ?? '';
      }
      setEmailDrafts(nextDrafts);
    }
  }, [open, adminStatus.isAdmin, adminStatus.configured, rosterNames, memberEmails]);

  if (!open) return null;

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pin.trim();
    if (clean.length < 4) {
      setError('কমপক্ষে ৪ সংখ্যার বা অক্ষরের পিন দিন');
      return;
    }
    if (clean !== confirmPin.trim()) {
      setError('দুইবার দেওয়া পিন মিলছে না');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSetupAdminPin(clean);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'পিন সেট করতে সমস্যা হয়েছে');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pin.trim();
    if (!clean) {
      setError('অ্যাডমিন পিন লিখুন');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onLoginAdminPin(clean);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ভুল অ্যাডমিন পিন!');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPin.trim();
    if (clean.length < 4) {
      setError('নতুন পিন কমপক্ষে ৪ অক্ষরের হতে হবে');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onChangeAdminPin(clean);
      setNewPin('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'পিন বদলাতে সমস্যা হয়েছে');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAllEmails = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const entries: Array<{memberName: string; email: string}> = [];

    for (const [memberName, rawEmail] of Object.entries(emailDrafts)) {
      const cleanEmail = rawEmail.trim().toLowerCase();
      if (cleanEmail && !emailRegex.test(cleanEmail)) {
        setError(`${memberName}-এর Gmail ঠিকানাটি সঠিক নয় (${cleanEmail})`);
        return;
      }
      entries.push({memberName, email: cleanEmail});
    }

    if (extraName.trim() || extraEmail.trim()) {
      const cName = extraName.trim();
      const cEmail = extraEmail.trim().toLowerCase();
      if (!cName || !emailRegex.test(cEmail)) {
        setError('নতুন সদস্যের নাম ও সঠিক Gmail লিখুন');
        return;
      }
      entries.push({memberName: cName, email: cEmail});
    }

    setSavingEmails(true);
    try {
      await onSaveMemberEmails(entries);
      setExtraName('');
      setExtraEmail('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'টিম Gmail সেভ করতে সমস্যা হয়েছে',
      );
    } finally {
      setSavingEmails(false);
    }
  };

  const canManageAdmin = Boolean(adminStatus.isServerAdmin);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="অ্যাডমিন কন্ট্রোল (Alif)"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-[#111827] border border-slate-700 p-6 text-slate-100 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            {adminStatus.isAdmin ? (
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-[#2563EB]" />
            )}
            <h3 className="text-base font-extrabold text-white">
              {!canManageAdmin
                ? 'অ্যাডমিন অ্যাক্সেস সীমাবদ্ধ'
                : !adminStatus.configured
                  ? 'অ্যাডমিন পিন সেট করুন (Alif)'
                  : adminStatus.isAdmin
                    ? 'অ্যাডমিন কন্ট্রোল (Alif)'
                    : 'অ্যাডমিন পিন দিন (Alif)'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!canManageAdmin ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-300 leading-relaxed">
              আপনি বর্তমানে <strong className="text-white">{userEmail || 'অন্য অ্যাকাউন্ট'}</strong> দিয়ে লগইন আছেন। অ্যাডমিন কন্ট্রোল শুধুমাত্র <strong className="text-sky-400">alifmetabrizit@gmail.com</strong> অ্যাকাউন্টের জন্য সংরক্ষিত।
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOutGoogle();
              }}
              className="press-feedback w-full h-11 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              <span>অ্যাকাউন্ট পরিবর্তন করুন</span>
            </button>
          </div>
        ) : !adminStatus.configured ? (
          <form onSubmit={handleSetup} className="space-y-4">
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              একবার আপনার অ্যাডমিন পিন সেট করুন—এটি স্থায়ীভাবে ক্লাউড ডাটাবেসে সেভ থাকবে এবং অ্যাপ আপডেট হলেও আর হারাবে না।
            </p>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-300">
                নতুন অ্যাডমিন পিন (কমপক্ষে ৪ অক্ষর)
              </span>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                maxLength={24}
                autoFocus
                placeholder="যেমন: 2026"
                className="w-full h-11 rounded-xl bg-[#0D131F] border border-slate-700 px-3.5 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-300">
                পিনটি আবার লিখুন
              </span>
              <input
                type="password"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                maxLength={24}
                placeholder="আবার লিখুন"
                className="w-full h-11 rounded-xl bg-[#0D131F] border border-slate-700 px-3.5 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </label>

            {error && (
              <div className="rounded-xl bg-rose-950/60 border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="press-feedback w-full h-11 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <KeyRound className="w-4 h-4" />
              <span>{submitting ? 'সেভ হচ্ছে...' : 'অ্যাডমিন পিন সেট ও আনলক করুন'}</span>
            </button>
          </form>
        ) : !adminStatus.isAdmin ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              ডেইলি টার্গেট বদলানো, টিমের Gmail সেটআপ বা সদস্য ম্যানেজ করতে Alif-এর অ্যাডমিন পিন দিন।
            </p>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-300">
                অ্যাডমিন পিন
              </span>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                maxLength={24}
                autoFocus
                placeholder="পিন লিখুন..."
                className="w-full h-11 rounded-xl bg-[#0D131F] border border-slate-700 px-3.5 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </label>

            {error && (
              <div className="rounded-xl bg-rose-950/60 border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="press-feedback w-full h-11 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Unlock className="w-4 h-4" />
              <span>{submitting ? 'যাচাই হচ্ছে...' : 'অ্যাডমিন মোড আনলক করুন'}</span>
            </button>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="rounded-2xl p-3.5 bg-emerald-500/10 border border-emerald-500/30 text-xs sm:text-sm text-emerald-200 leading-relaxed">
              <strong className="text-emerald-300 block mb-0.5">
                ✓ আপনি এখন অ্যাডমিন মোডে আছেন (Alif)
              </strong>
              টার্গেট পরিবর্তন, সদস্য ডিলিট ও টিমের ৭ জনের Gmail লিংক এখন সক্রিয় আছে।
            </div>

            {/* 7 Team Members Gmail Setup */}
            <form
              onSubmit={handleSaveAllEmails}
              className="rounded-2xl p-4 bg-[#0D131F] border border-slate-800 space-y-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-sky-400" />
                    <span>টিম সদস্যদের Gmail লিংক করুন</span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    যার Gmail এখানে যুক্ত থাকবে, সে লগইন করলেই অটোমেটিক তার নিজের নামে প্রোফাইল ওপেন হবে।
                  </p>
                </div>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {rosterNames.map((name) => (
                  <div key={name} className="flex items-center gap-2">
                    <span className="w-24 shrink-0 text-xs sm:text-sm font-bold text-slate-200 truncate">
                      {name}
                    </span>
                    <input
                      type="email"
                      value={emailDrafts[name] ?? ''}
                      onChange={(e) =>
                        setEmailDrafts((prev) => ({
                          ...prev,
                          [name]: e.target.value,
                        }))
                      }
                      placeholder="example@gmail.com"
                      className="flex-1 h-9 rounded-lg bg-[#111827] border border-slate-700 px-3 text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    {emailDrafts[name] && (
                      <button
                        type="button"
                        onClick={() =>
                          setEmailDrafts((prev) => ({...prev, [name]: ''}))
                        }
                        title="Gmail মুছুন"
                        className="h-9 w-9 shrink-0 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Add extra member + Gmail row */}
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" />
                  <span>নতুন সদস্য ও Gmail যোগ করুন (ঐচ্ছিক)</span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={extraName}
                    onChange={(e) => setExtraName(e.target.value)}
                    maxLength={32}
                    placeholder="নাম..."
                    className="sm:w-32 h-9 rounded-lg bg-[#111827] border border-slate-700 px-3 text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                  <input
                    type="email"
                    value={extraEmail}
                    onChange={(e) => setExtraEmail(e.target.value)}
                    placeholder="newmember@gmail.com"
                    className="flex-1 h-9 rounded-lg bg-[#111827] border border-slate-700 px-3 text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>

              {/* Restrict toggle */}
              <label className="flex items-center justify-between gap-3 rounded-xl bg-[#111827] border border-slate-800 px-3 py-2.5 cursor-pointer select-none">
                <div>
                  <div className="text-xs sm:text-sm font-semibold text-slate-200">
                    শুধুমাত্র যুক্ত Gmail গুলোই ঢুকতে পারবে
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-400">
                    চালু করলে লিস্টের বাইরের কোনো অপরিচিত Gmail অ্যাপ দেখতে পাবে না
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={restrictToTeamEmails}
                  disabled={savingToggle}
                  onChange={async (e) => {
                    setSavingToggle(true);
                    try {
                      await onToggleRestrictEmails(e.target.checked);
                    } finally {
                      setSavingToggle(false);
                    }
                  }}
                  className="h-4 w-4 rounded border-slate-600 text-[#2563EB] focus:ring-[#2563EB]"
                />
              </label>

              <button
                type="submit"
                disabled={savingEmails}
                className="press-feedback w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Check className="w-4 h-4" />
                <span>{savingEmails ? 'সেভ হচ্ছে...' : 'সবগুলো Gmail সেভ করুন'}</span>
              </button>
            </form>

            {!adminStatus.envOverride && (
              <form onSubmit={handleChangePin} className="space-y-2">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-slate-300">
                    পিন পরিবর্তন করতে চাইলে নতুন পিন লিখুন
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value)}
                      maxLength={24}
                      placeholder="নতুন পিন..."
                      className="flex-1 h-10 rounded-xl bg-[#0D131F] border border-slate-700 px-3 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="press-feedback h-10 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      বদলান
                    </button>
                  </div>
                </label>
              </form>
            )}

            {error && (
              <div className="rounded-xl bg-rose-950/60 border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-200">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onLogoutAdmin();
                onClose();
              }}
              className="press-feedback w-full h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#2563EB]" />
              <span>অ্যাডমিন লক করুন (সেশন বন্ধ)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

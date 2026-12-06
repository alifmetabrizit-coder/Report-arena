import React, {useEffect, useState} from 'react';
import {
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import type {AdminStatus} from '../types';

interface AdminModalProps {
  open: boolean;
  adminStatus: AdminStatus;
  userEmail?: string | null;
  onClose: () => void;
  onSetupAdminPin: (pin: string) => Promise<void>;
  onLoginAdminPin: (pin: string) => Promise<void>;
  onChangeAdminPin: (newPin: string) => Promise<void>;
  onLogoutAdmin: () => void;
  onSignOutGoogle: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  open,
  adminStatus,
  userEmail,
  onClose,
  onSetupAdminPin,
  onLoginAdminPin,
  onChangeAdminPin,
  onLogoutAdmin,
  onSignOutGoogle,
}) => {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setPin('');
      setConfirmPin('');
      setNewPin('');
      setError(null);
    }
  }, [open, adminStatus.isAdmin, adminStatus.configured]);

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
        className="w-full max-w-md rounded-3xl bg-[#111827] border border-slate-700 p-6 text-slate-100 shadow-2xl space-y-5"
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
            <p className="text-xs text-slate-300 leading-relaxed">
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
            <p className="text-xs text-slate-300 leading-relaxed">
              ডেইলি টার্গেট বদলানো, রিপোর্ট ডিলিট করা বা টিমমেটদের প্রোফাইল কন্ট্রোল করতে Alif-এর অ্যাডমিন পিন দিন।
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
          <div className="space-y-4">
            <div className="rounded-2xl p-4 bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 leading-relaxed">
              <strong className="text-emerald-300 block mb-1">
                ✓ আপনি এখন অ্যাডমিন মোডে আছেন (Alif)
              </strong>
              ডেইলি টার্গেট পরিবর্তন, যেকোনো রিপোর্ট ডিলিট এবং টিমের সবার প্রোফাইল এডিট এখন আনলক করা আছে।
            </div>

            {!adminStatus.envOverride && (
              <form onSubmit={handleChangePin} className="space-y-2.5">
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

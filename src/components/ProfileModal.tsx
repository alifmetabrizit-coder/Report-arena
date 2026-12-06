import React, {useEffect, useRef, useState} from 'react';
import {Camera, Check, Link2, Loader2, Lock, Trash2, X} from 'lucide-react';
import {UserAvatar} from './UserAvatar';
import {resizeImageToAvatarDataUrl} from '../utils/imageResize';

interface ProfileModalProps {
  open: boolean;
  targetName: string;
  currentAvatar?: string;
  isAdmin: boolean;
  onClose: () => void;
  onSaveProfile: (payload: {
    oldName: string;
    newName: string;
    avatar: string | undefined;
  }) => Promise<void>;
  onDeleteMember?: (name: string) => Promise<void>;
  onCopyProfileLink: (name: string) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  targetName,
  currentAvatar,
  isAdmin,
  onClose,
  onSaveProfile,
  onDeleteMember,
  onCopyProfileLink,
}) => {
  const [nameDraft, setNameDraft] = useState(targetName);
  const [avatarDraft, setAvatarDraft] = useState<string | undefined>(currentAvatar);
  const [isProcessingImg, setIsProcessingImg] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setNameDraft(targetName);
      setAvatarDraft(currentAvatar);
      setConfirmDelete(false);
      setErrorMsg(null);
    }
  }, [open, targetName, currentAvatar]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('দয়া করে একটি ছবি (JPG/PNG/WebP) সিলেক্ট করুন।');
      return;
    }

    setIsProcessingImg(true);
    setErrorMsg(null);
    try {
      const resized = await resizeImageToAvatarDataUrl(file, 140);
      setAvatarDraft(resized);
    } catch {
      setErrorMsg('ছবিটি প্রসেস করা যায়নি, অন্য একটি ছবি দিন।');
    } finally {
      setIsProcessingImg(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = isAdmin ? nameDraft.trim() : targetName.trim();
    if (!cleanName) {
      setErrorMsg('নাম খালি রাখা যাবে না।');
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);
    try {
      await onSaveProfile({
        oldName: targetName,
        newName: cleanName,
        avatar: avatarDraft ?? '',
      });
      onClose();
    } catch {
      setErrorMsg('প্রোফাইল সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!onDeleteMember) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setIsDeleting(true);
    setErrorMsg(null);
    try {
      await onDeleteMember(targetName);
      onClose();
    } catch {
      setErrorMsg('সদস্য মুছে ফেলতে সমস্যা হয়েছে।');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="প্রোফাইল ও ছবি সেটআপ"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700/80 p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            প্রোফাইল ও ছবি সেটআপ
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="h-8 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex flex-col items-center gap-3">
            <UserAvatar
              name={nameDraft || targetName}
              avatar={avatarDraft}
              size="lg"
            />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessingImg}
                className="press-feedback h-9 px-3.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isProcessingImg ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                <span>{avatarDraft ? 'ছবি পরিবর্তন করুন' : 'প্রোফাইল ছবি দিন'}</span>
              </button>

              {avatarDraft && (
                <button
                  type="button"
                  onClick={() => setAvatarDraft(undefined)}
                  className="press-feedback h-9 px-3 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs sm:text-[13px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ছবি সরান</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-name-input"
              className="flex items-center justify-between text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-300"
            >
              <span>সদস্যের নাম (রিপোর্ট ও র‍্যাংকিংয়ে প্রদর্শিত হবে)</span>
              {!isAdmin && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                  <Lock className="w-3 h-3" />
                  <span>শুধু অ্যাডমিন</span>
                </span>
              )}
            </label>
            <input
              id="profile-name-input"
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              readOnly={!isAdmin}
              maxLength={32}
              placeholder="নাম লিখুন..."
              className={`w-full h-11 rounded-xl border px-3.5 text-sm font-bold focus:outline-none ${
                isAdmin
                  ? 'bg-slate-50 dark:bg-[#0D131F] border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-[#2563EB]'
                  : 'bg-slate-100 dark:bg-[#0D131F]/60 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
              }`}
            />
          </div>

          {errorMsg && (
            <p className="text-xs sm:text-[13px] font-semibold text-rose-500">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => onCopyProfileLink(nameDraft.trim() || targetName)}
                className="press-feedback h-10 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#141C33] dark:hover:bg-[#1B2542] border border-slate-200 dark:border-slate-700 text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-sky-300 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>ব্যক্তিগত লিংক কপি</span>
              </button>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={isSaving}
              className="press-feedback h-10 px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-65"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>সেভ হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>সেভ করুন</span>
                </>
              )}
            </button>
          </div>

          {isAdmin && onDeleteMember && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                ডুপ্লিকেট বা ভুল সদস্য হলে মুছে ফেলুন
              </span>
              <button
                type="button"
                onClick={handleDeleteClick}
                disabled={isDeleting}
                className={`press-feedback h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  confirmDelete
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {isDeleting
                    ? 'মুছছে...'
                    : confirmDelete
                      ? 'নিশ্চিত মুছুন?'
                      : 'সদস্য মুছুন'}
                </span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

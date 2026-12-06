import React, {useState} from 'react';
import {Loader2, LogIn, ShieldCheck} from 'lucide-react';
import {signInWithPopup} from 'firebase/auth';
import {auth, googleProvider} from '../firebase';

interface AuthScreenProps {
  pendingUserName?: string;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({pendingUserName}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('unauthorized-domain')) {
        setErrorMsg(
          'এই ডোমেইনটি Firebase Authorized Domains-এ যোগ করা নেই। Firebase Console > Authentication > Settings-এ ডোমেইনটি যোগ করুন।',
        );
      } else if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('লগইন পপ-আপ বন্ধ হয়ে গেছে, আবার চেষ্টা করুন।');
      } else {
        setErrorMsg('Google লগইন করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।');
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/image_726057c2.png"
            alt="Day Shift Logo"
            referrerPolicy="no-referrer"
            className="h-11 w-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
          />
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              DAY <span className="text-[#2563EB] dark:text-sky-400">SHIFT</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              দৈনিক আপডেট ও WhatsApp রিপোর্ট ট্র্যাকার
            </p>
          </div>
        </div>

        <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0D131F] border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>ক্লাউড সিঙ্ক ও স্থায়ী ডাটা সুরক্ষা</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            সবার প্রোফাইল ছবি, ডেইলি রিপোর্ট এবং অ্যাডমিন সেটিংস যেন কখনো না হারায়, সেজন্য একবার আপনার Google অ্যাকাউন্ট দিয়ে সাইন ইন করুন।
            {pendingUserName ? (
              <span className="block mt-1.5 font-semibold text-[#2563EB] dark:text-sky-400">
                লিংক প্রোফাইল: {pendingUserName}
              </span>
            ) : null}
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-rose-600 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={signingIn}
          className="press-feedback w-full h-12 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm sm:text-[15px] font-bold inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60 shadow-sm"
        >
          {signingIn ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>লগইন হচ্ছে...</span>
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4" />
              <span>Google দিয়ে সাইন ইন করুন</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

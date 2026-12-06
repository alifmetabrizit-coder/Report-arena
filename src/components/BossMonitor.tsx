import React, {useEffect, useState} from 'react';
import {Flame, MessageSquareWarning, X} from 'lucide-react';
import type {ReportMetrics} from '../types';

export type BossMood = 'angry' | 'suspicious' | 'happy';

export function getBossState(
  metrics: ReportMetrics,
  justSubmitted: boolean,
  variant = 0,
): {
  mood: BossMood;
  headline: string;
  subline: string;
} {
  if (metrics.posts === 0) {
    const heads = [
      'পোস্ট শূন্য কেন?! মাথা গরম করিস না! 💢',
      'একটাও পোস্ট নাই কেন?! কাজ ফাঁকি দিচ্ছোস?! 💢',
      'মার্কেটপ্লেস ফাঁকা কেন?! জলদি পোস্ট মার! 🔥',
    ];
    return {
      mood: 'angry',
      headline: heads[variant % heads.length],
      subline: 'মার্কেটপ্লেস কি ফাঁকা পড়ে থাকবে? এখনি পোস্ট মারা শুরু কর!',
    };
  }
  if (justSubmitted && metrics.totalLead >= 5) {
    const heads = [
      'এইটুকুতেই খুশি?! টার্গেট ডাবল চাই! 🔥',
      'লিড বাড়ছে ভালো, কিন্তু থামলে চলবে না! 💢',
      'আজকে রেকর্ড চাই! স্পিড কমালে খবর আছে! 🔥',
    ];
    return {
      mood: 'angry',
      headline: heads[variant % heads.length],
      subline: 'ভালো করছোস, কিন্তু ঢিলা দিলে চলবে না—আরও পোস্ট মার!',
    };
  }
  if (justSubmitted) {
    const heads = [
      'রিপোর্ট দিছোস ভালো, এবার লিড কোথায়?! 😤',
      'খালি সংখ্যা দেখাইলে হবে? আরও লিড আন! 💢',
      'রিপোর্ট পাইছি, এবার মার্কেটপ্লেসে ঝড় তোল! 🔥',
    ];
    return {
      mood: 'angry',
      headline: heads[variant % heads.length],
      subline: 'শুধু সংখ্যা দেখাইলে হবে না, বসের টেবিলে আরও লিড চাই!',
    };
  }
  if (metrics.totalLead >= 5) {
    const heads = [
      'হাত থামাবি না! স্পিড আরও বাড়া! 🔥',
      'লিড তো শুরু হইছে মাত্র—ডাবল কর! 💥',
      'বসের নজর আছে! আরেকটা পোস্ট ঠুকে দে! 💢',
    ];
    return {
      mood: 'angry',
      headline: heads[variant % heads.length],
      subline: 'লিড বাড়ছে মানেই এখনই আসল সময়—পুরা ডে-শিফট দখল কর!',
    };
  }
  if (metrics.liveId >= 10 && metrics.totalLead === 0) {
    const heads = [
      'এতগুলো আইডি লাইভ, লিড নাই কেন?! 💢',
      'আইডি জিন্দা, কিন্তু লিড কই?! 🔥',
      'ঘুমাইতেছোস নাকি?! তাড়াতাড়ি লিড বের কর! 😤',
    ];
    return {
      mood: 'angry',
      headline: heads[variant % heads.length],
      subline: 'বসে বসে চা খাচ্ছোস নাকি?! তাড়াতাড়ি লিড বের কর!',
    };
  }
  const defaultHeads = [
    'আজিব বাত তো এতো দেরি কেন! 🔥',
    'ঘড়ি চলতেছে! এত সময় লাগে কেন?! 💢',
    'কথা কম, পোস্ট আর আপডেট দ্রুত দে! 😤',
  ];
  return {
    mood: 'angry',
    headline: defaultHeads[variant % defaultHeads.length],
    subline: 'সময় নষ্ট করিস না—তাড়াতাড়ি পোস্ট আর আপডেট জমা দে!',
  };
}

const FUNNY_EXCUSES = [
  'হিসাব মিলাইতেছি, ১ মিনিট! 🧮',
  'আইডি ওয়ার্মআপ হচ্ছে বস, লাইভ হবে! ⚡',
  'লিড পকেটেই আছে, বের করতেছি! 🕵️',
  'মার্কেটপ্লেসে পোস্ট চলতেছে বস! 🚀',
  'নেট একটু স্লো, এখনই লিড আনছি! 📶',
  'স্ক্রিনশট রেডি, জাস্ট সাবমিট দিচ্ছি! 🔥',
];

interface CartoonBossSvgProps {
  mood: BossMood;
  size?: number;
}

export const CartoonBossSvg: React.FC<CartoonBossSvgProps> = ({
  mood,
  size = 112,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={mood === 'angry' ? 'animate-boss-shake' : ''}
      aria-hidden="true"
    >
      {/* Fiery Red Boss Aura */}
      <circle
        cx="70"
        cy="72"
        r="54"
        fill="rgba(239, 68, 68, 0.2)"
      />

      {/* Smart Executive Tailored Suit Coat, White Shirt & Crimson Tie */}
      <path
        d="M27 128 C27 102, 44 91, 70 91 C96 91, 113 102, 113 128 Z"
        fill="#0F172A"
        stroke="#020617"
        strokeWidth="2"
      />
      {/* Crisp White Dress Shirt & Collar */}
      <path d="M54 91 L70 120 L86 91 Z" fill="#FFFFFF" />
      <path d="M54 91 L63 100 L70 95 Z" fill="#E2E8F0" />
      <path d="M86 91 L77 100 L70 95 Z" fill="#E2E8F0" />
      {/* Tailored Coat Lapels */}
      <path d="M44 93 L54 91 L62 117 L48 111 Z" fill="#1E293B" />
      <path d="M96 93 L86 91 L78 117 L92 111 Z" fill="#1E293B" />
      {/* Pocket Square */}
      <polygon points="88,108 97,104 99,110 89,111" fill="#EF4444" />
      {/* Sharp Crimson Necktie */}
      <polygon points="65.5,93 74.5,93 72.5,99 67.5,99" fill="#991B1B" />
      <polygon points="67.5,99 72.5,99 75,119 70,126 65,119" fill="#E11D48" />

      {/* Strong Neck */}
      <rect x="61" y="81" width="18" height="14" rx="5" fill="#E6AE8C" />

      {/* Male Ears */}
      <rect x="37" y="57" width="8" height="16" rx="4" fill="#E6AE8C" />
      <rect x="95" y="57" width="8" height="16" rx="4" fill="#E6AE8C" />

      {/* Sculpted ~30yo Male Face & Jawline */}
      <path
        d="M42 42 C42 29, 98 29, 98 42 L97 68 C97 80, 82 89, 70 89 C58 89, 43 80, 43 68 Z"
        fill="#F2C3A3"
      />

      {/* Smart Light Trimmed Designer Beard & Mustache */}
      <path
        d="M43 66 C44 80, 58 89, 70 89 C82 89, 96 80, 97 66 C94 74, 83 82, 70 82 C57 82, 46 74, 43 66 Z"
        fill="#1E293B"
        opacity="0.82"
      />
      <path
        d="M57 73 Q70 69 83 73"
        stroke="#1E293B"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Styled Smart ~30yo Male Side-Swept Undercut Hair */}
      <path
        d="M40 53 C38 30, 52 19, 71 20 C90 21, 102 31, 99 53 C95 40, 88 35, 76 36 C65 37, 52 36, 44 46 Z"
        fill="#0F172A"
      />
      <path
        d="M50 26 C63 22, 79 23, 89 31"
        stroke="#334155"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* Anime Anger Vein Mark (Gorom Mejaj) */}
      <path
        d="M86 38 L90 42 M90 38 L86 42 M83 40 L86 40 M90 40 L93 40 M88 35 L88 38 M88 42 L88 45"
        stroke="#EF4444"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Slight Hot-Tempered Cheek Flush */}
      <ellipse cx="51" cy="64" rx="5" ry="3" fill="#EF4444" opacity="0.35" />
      <ellipse cx="89" cy="64" rx="5" ry="3" fill="#EF4444" opacity="0.35" />

      {/* Fierce Slanted Eyebrows & Piercing Eyes */}
      <line x1="47" y1="47" x2="64" y2="53" stroke="#0F172A" strokeWidth="3.8" strokeLinecap="round" />
      <line x1="93" y1="47" x2="76" y2="53" stroke="#0F172A" strokeWidth="3.8" strokeLinecap="round" />
      <rect x="49" y="53" width="14" height="8" rx="3.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
      <rect x="77" y="53" width="14" height="8" rx="3.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
      <circle cx="56" cy="57" r="2.9" fill="#0F172A" />
      <circle cx="84" cy="57" r="2.9" fill="#0F172A" />
      <circle cx="55" cy="56" r="1" fill="#EF4444" />
      <circle cx="83" cy="56" r="1" fill="#EF4444" />

      {/* Subtle Nose Bridge */}
      <path d="M70 57 L68 66 L72 67" stroke="#C89372" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      {/* Stern Shouting / Strict Mouth */}
      <path
        d="M60 77 C63 73, 77 73, 80 77 C78 80.5, 62 80.5, 60 77 Z"
        fill="#7F1D1D"
        stroke="#0F172A"
        strokeWidth="1.6"
      />
      <line x1="63" y1="76.2" x2="77" y2="76.2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />

      {/* Shaking Clenched Warning Fist */}
      <g>
        <rect
          x="105"
          y="80"
          width="19"
          height="18"
          rx="6"
          fill="#F2C3A3"
          stroke="#0F172A"
          strokeWidth="2.2"
        />
        <line x1="111" y1="84" x2="111" y2="92" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
        <line x1="117" y1="84" x2="117" y2="92" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
};

interface BossWidgetProps {
  metrics: ReportMetrics;
  justSubmitted: boolean;
  onOpenBossModal: () => void;
}

export const BossWidget: React.FC<BossWidgetProps> = ({
  metrics,
  justSubmitted,
  onOpenBossModal,
}) => {
  const [excuseIdx, setExcuseIdx] = useState(0);
  const boss = getBossState(metrics, justSubmitted);

  const cycleExcuse = () => {
    setExcuseIdx((prev) => (prev + 1) % FUNNY_EXCUSES.length);
  };

  return (
    <div className="rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-rose-500/25 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <div
          className={`relative rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-md ${
            boss.mood === 'happy'
              ? 'bg-emerald-600'
              : boss.mood === 'suspicious'
                ? 'bg-amber-600'
                : 'bg-[#E12D39]'
          }`}
        >
          <span>{boss.headline}</span>
          <span
            aria-hidden="true"
            className={`absolute -bottom-1.5 left-6 w-3 h-3 rotate-45 ${
              boss.mood === 'happy'
                ? 'bg-emerald-600'
                : boss.mood === 'suspicious'
                  ? 'bg-amber-600'
                  : 'bg-[#E12D39]'
            }`}
          />
        </div>

        <button
          type="button"
          onClick={onOpenBossModal}
          title="বস পপআপ দেখুন"
          className="press-feedback h-8 px-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs font-semibold text-rose-600 dark:text-rose-300 inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Flame className="w-3.5 h-3.5" />
          <span>বস অ্যালার্ট</span>
        </button>
      </div>

      <div className="flex items-center gap-3 pt-1">
        <div className="shrink-0">
          <CartoonBossSvg mood={boss.mood} size={88} />
        </div>
        <div className="space-y-2 min-w-0">
          <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
            {boss.subline}
          </p>
          <button
            type="button"
            onClick={cycleExcuse}
            className="press-feedback rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#171E31] dark:hover:bg-[#1E2740] border border-slate-200 dark:border-slate-700/80 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>{FUNNY_EXCUSES[excuseIdx]}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface BossModalProps {
  open: boolean;
  onClose: () => void;
  metrics: ReportMetrics;
  justSubmitted: boolean;
}

export const BossModal: React.FC<BossModalProps> = ({
  open,
  onClose,
  metrics,
  justSubmitted,
}) => {
  const [excuseIdx, setExcuseIdx] = useState(0);
  const [bossVariant, setBossVariant] = useState(0);

  useEffect(() => {
    if (!open) return;
    setExcuseIdx((prev) => (prev + 1) % FUNNY_EXCUSES.length);
    setBossVariant((prev) => prev + 1);
  }, [open]);

  if (!open) return null;

  const boss = getBossState(metrics, justSubmitted, bossVariant);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="বসের জরুরি বার্তা"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl bg-[#181312] border border-rose-500/35 p-7 text-center shadow-[0_0_50px_rgba(225,45,57,0.28)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="absolute top-4 right-4 h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 inline-flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Red Speech Bubble */}
        <div className="relative inline-block rounded-2xl bg-[#E12D39] px-6 py-3 text-base sm:text-lg font-extrabold text-white shadow-[0_4px_0_#991B1B] mb-5">
          <span>{boss.headline}</span>
          <span
            aria-hidden="true"
            className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-[#E12D39] rotate-45"
          />
        </div>

        {/* Animated Smart 30yo Male Boss */}
        <div className="flex justify-center my-2">
          <CartoonBossSvg mood={boss.mood} size={136} />
        </div>

        <p className="mt-2 text-sm font-medium text-slate-300 flex items-center justify-center gap-1.5">
          <MessageSquareWarning className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{boss.subline}</span>
        </p>

        <button
          type="button"
          onClick={onClose}
          className="press-feedback mt-5 w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#25201E] hover:bg-[#312A27] border border-white/15 shadow-[0_3px_0_#0A0807] text-sm font-bold text-white cursor-pointer"
        >
          {FUNNY_EXCUSES[excuseIdx]}
        </button>
      </div>
    </div>
  );
};

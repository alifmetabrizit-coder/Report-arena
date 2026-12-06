import React from 'react';

interface UserAvatarProps {
  name: string;
  avatar?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const PALETTES = [
  'from-rose-500 to-orange-500',
  'from-blue-600 to-cyan-500',
  'from-emerald-500 to-teal-600',
  'from-indigo-500 to-purple-600',
  'from-amber-500 to-rose-500',
];

function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return '?';
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function getPaletteIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % PALETTES.length;
  }
  return Math.abs(hash) % PALETTES.length;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  avatar,
  size = 'sm',
  className = '',
}) => {
  const sizeClasses = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-20 w-20 text-2xl',
  }[size];

  if (avatar) {
    return (
      <img
        src={avatar}
        alt={`${name} প্রোফাইল ছবি`}
        referrerPolicy="no-referrer"
        className={`${sizeClasses} rounded-full object-cover border border-white/25 shrink-0 ${className}`}
      />
    );
  }

  const grad = PALETTES[getPaletteIndex(name)];
  return (
    <span
      aria-hidden="true"
      className={`${sizeClasses} rounded-full bg-gradient-to-br ${grad} text-white font-extrabold inline-flex items-center justify-center border border-white/20 shrink-0 ${className}`}
    >
      {getInitials(name)}
    </span>
  );
};

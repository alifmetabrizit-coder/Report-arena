import React from 'react';

export const FlagUsaSvg: React.FC<{className?: string}> = ({className = 'w-5 h-3.5'}) => (
  <svg
    viewBox="0 0 24 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block rounded-[2px] shadow-xs shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect width="24" height="16" rx="2" fill="#FFFFFF" />
    <rect y="0" width="24" height="2" fill="#B22234" />
    <rect y="3.5" width="24" height="2" fill="#B22234" />
    <rect y="7" width="24" height="2" fill="#B22234" />
    <rect y="10.5" width="24" height="2" fill="#B22234" />
    <rect y="14" width="24" height="2" fill="#B22234" />
    <rect width="11" height="9" rx="1" fill="#3C3B6E" />
    <circle cx="2.6" cy="2.3" r="0.7" fill="#FFFFFF" />
    <circle cx="5.5" cy="2.3" r="0.7" fill="#FFFFFF" />
    <circle cx="8.4" cy="2.3" r="0.7" fill="#FFFFFF" />
    <circle cx="4" cy="4.5" r="0.7" fill="#FFFFFF" />
    <circle cx="7" cy="4.5" r="0.7" fill="#FFFFFF" />
    <circle cx="2.6" cy="6.7" r="0.7" fill="#FFFFFF" />
    <circle cx="5.5" cy="6.7" r="0.7" fill="#FFFFFF" />
    <circle cx="8.4" cy="6.7" r="0.7" fill="#FFFFFF" />
  </svg>
);

export const FlagBdSvg: React.FC<{className?: string}> = ({className = 'w-5 h-3.5'}) => (
  <svg
    viewBox="0 0 24 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block rounded-[2px] shadow-xs shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect width="24" height="16" rx="2" fill="#006A4E" />
    <circle cx="10.8" cy="8" r="4.6" fill="#F42A41" />
  </svg>
);

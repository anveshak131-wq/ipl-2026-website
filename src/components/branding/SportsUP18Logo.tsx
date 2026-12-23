'use client';

import React, { useId, useState } from 'react';

interface SportsUP18LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
  className?: string;
  onClick?: () => void;
}

export default function SportsUP18Logo({
  size = 'md',
  animated = true,
  className = '',
  onClick,
}: SportsUP18LogoProps) {
  const [isHovered, setIsHovered] = useState(false);
  const uid = useId().replace(/:/g, '');

  const sizeMap = {
    sm: 36,
    md: 44,
    lg: 48,
    xl: 56,
  };

  const px = sizeMap[size];

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 cursor-pointer ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
    >
      <svg
        width={px}
        height={px}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${animated ? 'transition-transform duration-300' : ''} ${
          isHovered && animated ? 'scale-105' : 'scale-100'
        }`}
        style={{
          filter:
            isHovered && animated
              ? 'drop-shadow(0 0 12px rgba(245, 158, 11, 0.55))'
              : 'drop-shadow(0 3px 8px rgba(0, 0, 0, 0.45))',
        }}
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="14" y1="8" x2="86" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#13223F" />
            <stop offset="55%" stopColor="#0B1325" />
            <stop offset="100%" stopColor="#060B16" />
          </linearGradient>
          <linearGradient id={`gold-${uid}`} x1="16" y1="8" x2="84" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <linearGradient id={`cyan-${uid}`} x1="25" y1="20" x2="75" y2="80" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>

        {/* Outer Shield */}
        <path
          d="M50 7L84 19V49C84 71.5 68.5 85.5 50 93C31.5 85.5 16 71.5 16 49V19L50 7Z"
          fill={`url(#bg-${uid})`}
          stroke={`url(#gold-${uid})`}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        {/* Subtle Inner Accent Border */}
        <path
          d="M50 13L78 23V48.5C78 67.5 65.2 79.6 50 86.2C34.8 79.6 22 67.5 22 48.5V23L50 13Z"
          stroke={`url(#cyan-${uid})`}
          strokeOpacity="0.45"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />

        {/* Three Cricket Stumps */}
        <rect x="37" y="29" width="4.4" height="31" rx="2.2" fill="#F8FAFC" />
        <rect x="47.8" y="27" width="4.4" height="33" rx="2.2" fill={`url(#gold-${uid})`} />
        <rect x="58.6" y="29" width="4.4" height="31" rx="2.2" fill="#F8FAFC" />

        {/* Bails */}
        <rect x="36" y="23.5" width="12.5" height="3.2" rx="1.6" fill={`url(#gold-${uid})`} />
        <rect x="51.5" y="23.5" width="12.5" height="3.2" rx="1.6" fill={`url(#gold-${uid})`} />

        {/* Dynamic Cyan Pitch / Swing Arc */}
        <path
          d="M29 53C38 47 62 47 71 53"
          stroke="#38BDF8"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />

        {/* 18 Crest Pill */}
        <rect x="33" y="60.5" width="34" height="16.5" rx="8.25" fill="#0F172A" stroke={`url(#gold-${uid})`} strokeWidth="1.8" />
        <text
          x="50"
          y="72.3"
          textAnchor="middle"
          fill="#FBBF24"
          fontSize="11.5"
          fontWeight="800"
          fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
          letterSpacing="0.8"
        >
          CD18
        </text>
      </svg>
    </div>
  );
}

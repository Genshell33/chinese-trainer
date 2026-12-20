import React from 'react';

export function HangingLantern({ side = 'left', char = '福', className = '' }) {
  return (
    <div className={`cn-lantern cn-lantern-${side} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 90 190" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Hanging cord */}
        <line x1="45" y1="0" x2="45" y2="28" stroke="#d97706" strokeWidth="2.5" />
        {/* Top gold ring & cap */}
        <circle cx="45" cy="29" r="4" stroke="#f59e0b" strokeWidth="2.2" fill="#7f1d1d" />
        <rect x="29" y="32" width="32" height="8" rx="3" fill="url(#goldCap)" stroke="#92400e" strokeWidth="1" />
        {/* Main crimson glowing lantern body */}
        <ellipse cx="45" cy="76" rx="33" ry="38" fill="url(#lanternGlow)" stroke="#991b1b" strokeWidth="1.8" />
        {/* Ribbing curves */}
        <ellipse cx="45" cy="76" rx="22" ry="37.5" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="1.2" />
        <ellipse cx="45" cy="76" rx="11" ry="37.8" stroke="#f59e0b" strokeOpacity="0.35" strokeWidth="1" />
        {/* Inner golden medallion */}
        <circle cx="45" cy="76" r="16" fill="#7f1d1d" fillOpacity="0.52" stroke="#fcd34d" strokeWidth="1.3" />
        <text
          x="45"
          y="83"
          textAnchor="middle"
          fill="#fef08a"
          fontSize="20"
          fontFamily="serif"
          fontWeight="700"
        >
          {char}
        </text>
        {/* Bottom gold cap */}
        <rect x="30" y="112" width="30" height="8" rx="3" fill="url(#goldCap)" stroke="#92400e" strokeWidth="1" />
        {/* Chinese knot & swaying silk tassel */}
        <circle cx="45" cy="126" r="4.5" fill="#f59e0b" />
        <path d="M45 130 L38 176 M45 130 L42 182 M45 130 L45 186 M45 130 L48 182 M45 130 L52 176" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M45 130 L41 170 M45 130 L49 170" stroke="#f59e0b" strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
        <defs>
          <radialGradient id="lanternGlow" cx="42%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="55%" stopColor="#b91c1c" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </radialGradient>
          <linearGradient id="goldCap" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#b45309" />
            <stop offset="50%" stopColor="#fcd34d" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function ChineseDragonEmblem({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 360 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Auspicious Chinese clouds (祥云) */}
      <path
        d="M18 118 C18 106, 36 106, 40 114 C46 100, 68 102, 70 115 C80 112, 92 119, 88 128 L26 128 C16 128, 12 122, 18 118 Z"
        fill="currentColor"
        opacity="0.16"
      />
      <path
        d="M258 34 C258 24, 274 24, 278 31 C284 19, 304 20, 306 32 C316 29, 328 36, 324 44 L266 44 C256 44, 252 38, 258 34 Z"
        fill="currentColor"
        opacity="0.14"
      />
      {/* Stylized serpentine Chinese Imperial Dragon silhouette */}
      <path
        d="M36 96 C66 56, 104 42, 134 74 C156 98, 192 98, 214 66 C234 38, 268 32, 294 54 C308 66, 322 66, 336 56"
        stroke="currentColor"
        strokeWidth="12"
        strokeLinecap="round"
        opacity="0.22"
      />
      <path
        d="M42 96 C70 60, 104 48, 132 76 C154 98, 190 98, 212 68 C232 40, 266 36, 290 56 C304 68, 318 66, 330 58"
        stroke="#fcd34d"
        strokeWidth="3"
        strokeDasharray="8 6"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Dragon dorsal flame crests */}
      <path
        d="M78 55 L86 42 L94 52 M112 52 L120 40 L127 54 M168 86 L176 74 L184 84 M240 40 L250 26 L258 38 M274 40 L284 28 L290 42"
        stroke="#fcd34d"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.6"
      />
      {/* Dragon head, horns, whiskers & flaming pearl */}
      <path
        d="M294 54 C304 42, 320 40, 330 48 C326 56, 318 62, 306 62 Z"
        fill="currentColor"
        opacity="0.32"
      />
      <path
        d="M304 44 L298 28 M312 43 L316 26 M328 50 C338 46, 344 52, 340 60"
        stroke="#fcd34d"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.7"
      />
      <circle cx="344" cy="36" r="7" fill="#fcd34d" opacity="0.65" />
      <circle cx="344" cy="36" r="11" stroke="#fcd34d" strokeWidth="1.4" strokeDasharray="3 3" opacity="0.45" />
      {/* Tail flare */}
      <path
        d="M36 96 C26 94, 18 102, 22 110 C28 108, 34 104, 38 98"
        stroke="#fcd34d"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}

export default function ChineseDecor({ theme = 'imperial' }) {
  if (theme === 'jade') {
    return (
      <div className="cn-ambient jade-mode" aria-hidden="true">
        <div className="cn-cloud-watermark" />
      </div>
    );
  }

  return (
    <div className={`cn-ambient theme-${theme}`} aria-hidden="true">
      <HangingLantern side="left" char="福" />
      <HangingLantern side="right" char="学" />
      <div className="cn-dragon-backdrop">
        <ChineseDragonEmblem className="cn-dragon-svg" />
      </div>
    </div>
  );
}

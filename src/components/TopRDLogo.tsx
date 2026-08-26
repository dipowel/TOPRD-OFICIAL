import React from 'react';

interface TopRDLogoProps {
  className?: string;
  variant?: 'full' | 'compact' | 'icon' | 'badge';
  showTagline?: boolean;
  theme?: 'dark' | 'light';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

export const TopRDLogo: React.FC<TopRDLogoProps> = ({
  className = '',
  variant = 'compact',
  showTagline = false,
  theme = 'dark',
  size = 'md',
}) => {
  // Scaling factors
  const scaleMap = {
    xs: { iconSize: 20, fontSize: 'text-base', pillPad: 'px-1.5 py-0.5 text-[10px] rounded-md' },
    sm: { iconSize: 26, fontSize: 'text-lg sm:text-xl', pillPad: 'px-2 py-0.5 text-[11px] sm:text-xs rounded-md sm:rounded-lg' },
    md: { iconSize: 34, fontSize: 'text-2xl sm:text-3xl', pillPad: 'px-2.5 py-0.5 text-xs sm:text-sm rounded-lg' },
    lg: { iconSize: 48, fontSize: 'text-3xl sm:text-4xl', pillPad: 'px-3 py-1 text-sm sm:text-base rounded-xl' },
    xl: { iconSize: 64, fontSize: 'text-4xl sm:text-5xl', pillPad: 'px-4 py-1.5 text-base sm:text-lg rounded-2xl' },
  };

  const current = scaleMap[size] || scaleMap.md;
  const isLight = theme === 'light';

  // Minimalist & Modern Stylized Vector Crown (👑)
  const ModernCrown = ({ sizePx }: { sizePx: number }) => (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 drop-shadow-[0_2px_10px_rgba(255,199,44,0.45)] transition-transform duration-300 group-hover:scale-105"
    >
      <defs>
        <linearGradient id="goldLinear" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF275" />
          <stop offset="35%" stopColor="#FFC72C" />
          <stop offset="85%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>

        <linearGradient id="goldHighlight" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#FFE066" />
          <stop offset="100%" stopColor="#FFC72C" />
        </linearGradient>

        <linearGradient id="goldBase" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="50%" stopColor="#FFE066" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Main Crown Body - Modern Geometric 5-Point Silhouette */}
      <path
        d="M 6 36 L 9 17 L 18 25 L 24 10 L 30 25 L 39 17 L 42 36 Z"
        fill="url(#goldLinear)"
        stroke="#FFE066"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />

      {/* Inner Facet / Refraction Cuts for Depth */}
      <path
        d="M 12 36 L 18 25 L 24 36 Z"
        fill="url(#goldHighlight)"
        opacity="0.6"
      />
      <path
        d="M 36 36 L 30 25 L 24 36 Z"
        fill="url(#goldHighlight)"
        opacity="0.6"
      />
      <path
        d="M 18 25 L 24 10 L 30 25 L 24 36 Z"
        fill="url(#goldHighlight)"
        opacity="0.9"
      />

      {/* Top Spheres on Peaks */}
      <circle cx="24" cy="9" r="2.5" fill="#FFFFFF" stroke="#FFC72C" strokeWidth="0.8" />
      <circle cx="9" cy="16" r="2" fill="#FFE066" stroke="#D97706" strokeWidth="0.6" />
      <circle cx="39" cy="16" r="2" fill="#FFE066" stroke="#D97706" strokeWidth="0.6" />
      <circle cx="18" cy="24" r="1.5" fill="#FFF275" />
      <circle cx="30" cy="24" r="1.5" fill="#FFF275" />

      {/* Bottom Golden Base Ribbon */}
      <path
        d="M 5 36 Q 24 39 43 36 L 43 40 Q 24 43 5 40 Z"
        fill="url(#goldBase)"
      />

      {/* Center Gem Sparkle on Base */}
      <circle cx="24" cy="39.5" r="1.5" fill="#FFFFFF" />
      <circle cx="14" cy="38.5" r="1.2" fill="#3B82F6" />
      <circle cx="34" cy="38.5" r="1.2" fill="#EF4444" />
    </svg>
  );

  // Exact .DO Badge Pill as requested (Blue-to-Red gradient with bold white .DO)
  const DoPill = ({ pillClass }: { pillClass: string }) => (
    <span
      className={`ml-1 inline-flex items-center justify-center font-black tracking-tight text-white uppercase shadow-[0_2px_8px_rgba(37,99,235,0.25)] bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#EF4444] select-none ${pillClass}`}
    >
      .DO
    </span>
  );

  // Variant: Pure Icon (Used in Weekly Auction Card or Avatar placeholders)
  if (variant === 'icon') {
    return (
      <div className={`inline-flex items-center justify-center ${className}`}>
        <ModernCrown sizePx={current.iconSize} />
      </div>
    );
  }

  // Variant: Badge / Highlight Card
  if (variant === 'badge') {
    return (
      <div
        className={`inline-flex items-center gap-2.5 rounded-xl border border-amber-500/20 bg-slate-900/80 px-3 py-2 shadow-lg backdrop-blur-md ${className}`}
      >
        <ModernCrown sizePx={current.iconSize} />
        <div className="flex items-center font-black tracking-tight">
          <span className="text-white text-lg">TOP</span>
          <span className="text-[#FFC72C] text-lg ml-0.5">RD</span>
          <DoPill pillClass="px-2 py-0.5 text-xs rounded-md" />
        </div>
      </div>
    );
  }

  // Variant: Full with optional tagline
  if (variant === 'full' || showTagline) {
    return (
      <div className={`inline-flex flex-col items-center justify-center text-center ${className}`}>
        <div className="flex items-center gap-2.5 group cursor-pointer">
          <ModernCrown sizePx={current.iconSize} />
          <div className="flex items-center font-black tracking-tight">
            <span className={`${isLight ? 'text-slate-900' : 'text-white'} ${current.fontSize}`}>
              TOP
            </span>
            <span className={`text-[#FFC72C] ${current.fontSize} ml-0.5 drop-shadow-[0_0_12px_rgba(255,199,44,0.35)]`}>
              RD
            </span>
            <DoPill pillClass={current.pillPad} />
          </div>
        </div>

        <div className="mt-1 flex items-center justify-center gap-2">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-slate-400">
            Ranking de Visibilidad #1 en RD 🇩🇴
          </span>
        </div>
      </div>
    );
  }

  // Variant: Default Compact (Navbar / Header / Mobile / Desktop)
  return (
    <div className={`inline-flex items-center gap-2 group select-none ${className}`}>
      <ModernCrown sizePx={current.iconSize} />
      <div className="flex items-center font-black tracking-tight">
        <span
          className={`transition-colors group-hover:text-amber-100 ${
            isLight ? 'text-slate-900' : 'text-white'
          } ${current.fontSize}`}
        >
          TOP
        </span>
        <span
          className={`text-[#FFC72C] ml-0.5 transition-transform drop-shadow-[0_0_10px_rgba(255,199,44,0.4)] ${current.fontSize}`}
        >
          RD
        </span>
        <DoPill pillClass={current.pillPad} />
      </div>
    </div>
  );
};

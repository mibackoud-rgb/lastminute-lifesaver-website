import React from "react";

interface LogoProps {
  className?: string;
  isLightMode?: boolean;
  showText?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ className = "w-12 h-12", isLightMode = false, showText = true }) => {
  return (
    <div className="flex items-center gap-3">
      <svg 
        viewBox="0 0 120 120" 
        className={className}
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Main Brand Gradients */}
          <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="50%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
          <linearGradient id="capeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>

        {/* 1. Motion trails (left side speed lines) */}
        <line x1="15" y1="42" x2="40" y2="42" stroke="url(#logoGrad)" strokeWidth="3" strokeLinecap="round" />
        <line x1="5" y1="52" x2="35" y2="52" stroke="url(#logoGrad)" strokeWidth="4" strokeLinecap="round" />
        <line x1="10" y1="62" x2="38" y2="62" stroke="url(#logoGrad)" strokeWidth="3" strokeLinecap="round" />
        <line x1="20" y1="72" x2="42" y2="72" stroke="url(#logoGrad)" strokeWidth="2.5" strokeLinecap="round" />

        {/* 2. Superhero Cape (flowing out from the right side) */}
        <path 
          d="M 85 45 C 98 42, 105 52, 115 50 C 112 62, 105 68, 92 72 C 86 65, 84 55, 85 45 Z" 
          fill="url(#capeGrad)" 
          opacity="0.9"
        />

        {/* 3. Main Clock Circle (The Body) */}
        <circle 
          cx="60" 
          cy="60" 
          r="28" 
          stroke="url(#logoGrad)" 
          strokeWidth="4" 
          fill={isLightMode ? "#ffffff" : "#0f0f1d"} 
        />

        {/* Clock Hands */}
        <line x1="60" y1="60" x2="60" y2="44" stroke={isLightMode ? "#1f2937" : "#ffffff"} strokeWidth="3.5" strokeLinecap="round" />
        <line x1="60" y1="60" x2="72" y2="68" stroke={isLightMode ? "#1f2937" : "#ffffff"} strokeWidth="3" strokeLinecap="round" />
        <circle cx="60" cy="60" r="3.5" fill="url(#logoGrad)" />

        {/* Clock Markings (12, 3, 6, 9) */}
        <line x1="60" y1="36" x2="60" y2="39" stroke="url(#logoGrad)" strokeWidth="2" />
        <line x1="84" y1="60" x2="81" y2="60" stroke="url(#logoGrad)" strokeWidth="2" />
        <line x1="60" y1="84" x2="60" y2="81" stroke="url(#logoGrad)" strokeWidth="2" />
        <line x1="36" y1="60" x2="39" y2="60" stroke="url(#logoGrad)" strokeWidth="2" />

        {/* 4. Cute Robot Assistant Head (Top-Right side of clock) */}
        <g transform="translate(72, 28)">
          {/* Antenna */}
          <line x1="12" y1="5" x2="12" y2="12" stroke="#00d8f6" strokeWidth="2" />
          <circle cx="12" cy="4" r="2.5" fill="#00d8f6" />
          
          {/* Head Body */}
          <rect x="2" y="8" width="20" height="12" rx="4" fill="#1d4ed8" stroke="#00d8f6" strokeWidth="2" />
          
          {/* Glowing Eyes */}
          <circle cx="7" cy="14" r="1.5" fill="#00ffff" />
          <circle cx="17" cy="14" r="1.5" fill="#00ffff" />
          <path d="M 10 17 Q 12 18, 14 17" stroke="#00ffff" strokeWidth="1" strokeLinecap="round" />
        </g>

        {/* 5. Completion Tick Check Circle (Bottom-Right side of clock) */}
        <g transform="translate(76, 74)">
          <circle cx="10" cy="10" r="8.5" fill="#10b981" />
          <path d="M 6 10 L 9 13 L 14 7" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      </svg>

      {showText && (
        <div className="flex flex-col">
          <h1 className={`text-xl font-extrabold tracking-tight font-display ${
            isLightMode ? "text-gray-900" : "text-white"
          }`}>
            LAST-MINUTE <span className="text-gradient">LIFE SAVER</span>
          </h1>
          <span className="text-[9px] font-mono tracking-widest text-gray-400 uppercase leading-none">
            YOUR AI PARTNER. YOUR TIME. YOUR SUCCESS.
          </span>
        </div>
      )}
    </div>
  );
};

import React from 'react';

interface LogoProps extends React.SVGProps<SVGSVGElement> {
  showText?: boolean;
}

export function Logo({ showText = true, className = "", ...props }: LogoProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg
        width="40"
        height="40"
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
      >
        <defs>
          <linearGradient id="blueGradient" x1="20" y1="20" x2="20" y2="90" gradientUnits="userSpaceOnUse">
            <stop stopColor="#007BFF" />
            <stop offset="1" stopColor="#0033CC" />
          </linearGradient>
          <linearGradient id="purpleGradient" x1="20" y1="90" x2="80" y2="90" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0033CC" />
            <stop offset="1" stopColor="#9933FF" />
          </linearGradient>
          <linearGradient id="greenGradient" x1="40" y1="60" x2="80" y2="20" gradientUnits="userSpaceOnUse">
            <stop stopColor="#00CC99" />
            <stop offset="1" stopColor="#00FF99" />
          </linearGradient>
        </defs>
        
        {/* Left tall blue curve */}
        <path
          d="M 20 20 C 10 40, 10 70, 20 90 C 25 100, 35 100, 45 95 C 40 85, 30 65, 30 40 C 30 30, 25 20, 20 20 Z"
          fill="url(#blueGradient)"
        />
        
        {/* Bottom purple curve */}
        <path
          d="M 20 90 C 35 100, 60 95, 75 80 C 65 85, 50 85, 35 75 C 28 70, 23 80, 20 90 Z"
          fill="url(#purpleGradient)"
        />
        
        {/* Green arrow */}
        <path
          d="M 35 75 C 45 65, 55 55, 65 45 L 60 40 L 85 30 L 75 55 L 70 50 C 60 60, 50 70, 40 80 C 35 85, 30 80, 35 75 Z"
          fill="url(#greenGradient)"
        />
      </svg>
      {showText && (
        <div className="flex flex-col">
          <span className="text-3xl font-bold tracking-tight text-[#0f172a] leading-none flex items-start gap-1">
            Leadora <span className="text-[10px] text-slate-500 font-medium">TM</span>
          </span>
          <span className="text-[10px] font-semibold text-slate-600 tracking-wide mt-1">
            Every Lead. <span className="text-leadora-blue">One Powerful CRM.</span>
          </span>
        </div>
      )}
    </div>
  );
}

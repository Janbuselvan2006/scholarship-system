/**
 * Subtle 3D scholarship-themed background layer (graduation caps, award badges, and soft orbs)
 * using pure CSS 3D perspective transforms. Pointer-events disabled so it never blocks UI.
 */
export default function ScholarshipBackground3D() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {/* Soft ambient 3D depth orbs */}
      <div className="absolute -top-24 right-[8%] w-72 h-72 rounded-full bg-brand-indigo/[0.045] blur-2xl" />
      <div className="absolute bottom-[-60px] left-[18%] w-80 h-80 rounded-full bg-brand-amber/[0.06] blur-2xl" />

      {/* Centered Floating & Rotating 3D Graduation Cap */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.35]">
        <div className="animate-rotate-hat-3d">
          <svg className="w-64 h-64 md:w-80 md:h-80 text-brand-indigo drop-shadow-lg" viewBox="0 0 64 64" fill="currentColor">
            <path d="M32 10L4 23l28 13 28-13L32 10z" />
            <path d="M14 30v14c0 5 8 10 18 10s18-5 18-10V30l-18 8-18-8z" opacity="0.9" />
            <rect x="54" y="25" width="3" height="18" rx="1.5" />
            <circle cx="55.5" cy="45" r="3.5" className="text-brand-amber" />
          </svg>
        </div>
      </div>

      {/* Floating 3D Merit Star / Award (bottom right) */}
      <div className="hidden lg:block absolute bottom-16 right-16 opacity-[0.14] animate-float-3d-reverse">
        <svg className="w-24 h-24 text-brand-amber drop-shadow-sm" viewBox="0 0 64 64" fill="currentColor">
          <circle cx="32" cy="26" r="16" opacity="0.25" />
          <path d="M32 12l4.2 8.5 9.4 1.4-6.8 6.6 1.6 9.3L32 33.4l-8.4 4.4 1.6-9.3-6.8-6.6 9.4-1.4L32 12z" />
          <path d="M24 41l-4 15 12-5 12 5-4-15" opacity="0.8" />
        </svg>
      </div>

      {/* Floating 3D Certificate / Scroll (mid left) */}
      <div className="hidden xl:block absolute top-[55%] left-72 opacity-[0.1] animate-float-3d">
        <svg className="w-20 h-20 text-brand-indigo" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3">
          <rect x="12" y="10" width="40" height="44" rx="6" />
          <line x1="21" y1="22" x2="43" y2="22" strokeLinecap="round" />
          <line x1="21" y1="31" x2="43" y2="31" strokeLinecap="round" />
          <line x1="21" y1="40" x2="34" y2="40" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}

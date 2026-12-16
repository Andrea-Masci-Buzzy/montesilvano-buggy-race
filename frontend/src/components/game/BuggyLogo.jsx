const Wheel = ({ delay }) => (
  <svg viewBox="0 0 100 100" className="logo-wheel" style={{ animationDelay: delay }} aria-hidden="true">
    <circle cx="50" cy="50" r="46" fill="#1f2937" stroke="#000" strokeWidth="6" />
    <circle cx="50" cy="50" r="40" fill="none" stroke="#374151" strokeWidth="4" strokeDasharray="6 5" />
    <circle cx="50" cy="50" r="38" fill="#0f172a" />
    {[0, 30, 60, 90, 120, 150].map((a) => (
      <line key={a} x1="50" y1="24" x2="50" y2="76" stroke="#cbd5e1" strokeWidth="2.5" transform={`rotate(${a} 50 50)`} />
    ))}
    <circle cx="50" cy="50" r="5" fill="#94a3b8" stroke="#000" strokeWidth="2" />
    <path d="M73.3 26.7 A33 33 0 1 0 83 50 L54 50" fill="none" stroke="#000" strokeWidth="17" strokeLinejoin="miter" />
    <path d="M73.3 26.7 A33 33 0 1 0 83 50 L54 50" fill="none" stroke="url(#gold)" strokeWidth="11" strokeLinejoin="miter" />
  </svg>
);

const Defs = () => (
  <svg width="0" height="0" className="absolute">
    <defs>
      <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff7c2" />
        <stop offset="0.45" stopColor="#fbbf24" />
        <stop offset="0.6" stopColor="#b45309" />
        <stop offset="1" stopColor="#fcd34d" />
      </linearGradient>
    </defs>
  </svg>
);

export const BuggyLogo = ({ spin, size = "mt-5 text-6xl sm:text-8xl lg:text-9xl", testid = "logo-buggy" }) => (
  <span className={`logo-buggy relative inline-flex items-center ${size}`} data-testid={testid}>
    <Defs />
    <svg viewBox="0 0 60 40" className="logo-canopy" aria-hidden="true">
      <path d="M6 36 Q8 6 40 4 L50 6 L46 36 Z" fill="url(#gold)" stroke="#2a1503" strokeWidth="3" />
      <path d="M14 34 Q16 14 40 10" fill="none" stroke="#78350f" strokeWidth="2" />
      <path d="M22 34 Q24 20 42 16" fill="none" stroke="#78350f" strokeWidth="2" />
    </svg>
    <span className="title-logo-gold">BU</span>
    <span className={`relative inline-flex items-center logo-wheels ${spin ? "logo-wheels-spin" : ""}`} data-testid="logo-wheels">
      <Wheel delay="0.55s" />
      <Wheel delay="0.65s" />
    </span>
    <span className="title-logo-gold pr-4">Y</span>
    <svg viewBox="0 0 80 40" className="logo-handle" aria-hidden="true">
      <path d="M4 36 L56 8 L76 8" fill="none" stroke="#000" strokeWidth="11" strokeLinecap="round" />
      <path d="M4 36 L56 8 L76 8" fill="none" stroke="url(#gold)" strokeWidth="6" strokeLinecap="round" />
    </svg>
  </span>
);

export const MiniLogo = ({ testid, className = "" }) => (
  <div data-testid={testid} aria-label="MONTESILVANO BUGGY RACE" className={`inline-flex flex-col items-start leading-none ${className}`}>
    <span className="title-logo text-xs sm:text-sm">MONTESILVANO</span>
    <span className="flex items-end gap-6 sm:gap-8 mt-3">
      <BuggyLogo size="text-4xl sm:text-5xl" testid={`${testid}-buggy`} />
      <span className="title-logo-race text-3xl sm:text-4xl pr-2">RACE</span>
    </span>
  </div>
);

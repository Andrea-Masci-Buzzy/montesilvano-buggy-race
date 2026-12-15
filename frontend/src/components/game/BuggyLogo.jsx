const Wheel = ({ delay }) => (
  <svg viewBox="0 0 100 100" className="logo-wheel" style={{ animationDelay: delay }} aria-hidden="true">
    <circle cx="50" cy="50" r="46" fill="#1f2937" stroke="#000" strokeWidth="6" />
    <circle cx="50" cy="50" r="40" fill="none" stroke="#374151" strokeWidth="4" strokeDasharray="6 5" />
    <circle cx="50" cy="50" r="32" fill="#0f172a" stroke="url(#gold)" strokeWidth="7" />
    {[0, 30, 60, 90, 120, 150].map((a) => (
      <line key={a} x1="50" y1="20" x2="50" y2="80" stroke="#e5e7eb" strokeWidth="2.5" transform={`rotate(${a} 50 50)`} />
    ))}
    <circle cx="50" cy="50" r="11" fill="url(#gold)" stroke="#000" strokeWidth="3" />
    <circle cx="50" cy="50" r="4" fill="#78350f" />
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

export const BuggyLogo = () => (
  <span className="logo-buggy relative inline-flex items-center mt-5 text-6xl sm:text-8xl lg:text-9xl" data-testid="logo-buggy">
    <Defs />
    <svg viewBox="0 0 60 40" className="logo-canopy" aria-hidden="true">
      <path d="M6 36 Q8 6 40 4 L50 6 L46 36 Z" fill="url(#gold)" stroke="#2a1503" strokeWidth="3" />
      <path d="M14 34 Q16 14 40 10" fill="none" stroke="#78350f" strokeWidth="2" />
      <path d="M22 34 Q24 20 42 16" fill="none" stroke="#78350f" strokeWidth="2" />
    </svg>
    <span className="title-logo-gold">BU</span>
    <span className="relative inline-flex items-center logo-wheels">
      <span className="logo-axle" aria-hidden="true" />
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

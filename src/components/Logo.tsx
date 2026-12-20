/** The mark is a ring that fills up like a working day, with a dot in the middle. Same geometry as public/favicon.svg. */
export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <rect width="512" height="512" rx="112" fill="var(--accent-strong)" />
      <g fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="44">
        <circle cx="256" cy="256" r="120" opacity=".3" />
        <path d="M256 136A120 120 0 1 1 136 256" />
      </g>
      <circle cx="256" cy="256" r="22" fill="#fff" />
    </svg>
  );
}

export function Logo() {
  return (
    <div className="auth-logo">
      <BrandMark size={32} />
      <span>Timeregnskab</span>
    </div>
  );
}

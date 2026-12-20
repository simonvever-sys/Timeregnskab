/** The mark is a tiny day bar: a track with a filled work span. */
export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--accent-strong)" />
      <rect x="6" y="13" width="20" height="6" rx="3" fill="#fff" opacity=".32" />
      <rect x="10" y="13" width="12" height="6" rx="3" fill="#fff" />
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

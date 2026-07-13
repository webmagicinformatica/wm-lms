export function AuthIllustration() {
  return (
    <svg viewBox="0 0 320 220" className="h-auto w-full max-w-sm" aria-hidden="true">
      <ellipse cx="160" cy="196" rx="120" ry="12" className="fill-accent/10" />

      {/* server stack */}
      <g className="fill-accent">
        <rect x="228" y="150" width="64" height="34" rx="8" opacity="0.55" />
        <rect x="228" y="112" width="64" height="34" rx="8" opacity="0.75" />
        <rect x="228" y="74" width="64" height="34" rx="8" />
        {[91, 129, 167].map((y) => (
          <g key={y}>
            <circle cx="240" cy={y} r="2.5" className="fill-accent-foreground/70" />
            <rect x="248" y={y - 2} width="14" height="4" rx="2" className="fill-accent-foreground/40" />
          </g>
        ))}
      </g>

      {/* cloud */}
      <path
        d="M18 92a26 26 0 0 1 50-10 20 20 0 0 1 24 19 18 18 0 0 1-2 36H26a20 20 0 0 1-8-45Z"
        className="fill-surface stroke-border"
        strokeWidth="1.5"
      />

      {/* laptop */}
      <g>
        <rect x="58" y="76" width="150" height="96" rx="10" className="fill-surface stroke-border" strokeWidth="1.5" />
        <rect x="70" y="88" width="126" height="60" rx="4" className="fill-foreground/90" />
        <circle cx="133" cy="118" r="16" className="fill-accent" />
        <path d="M128 110v16l14-8-14-8Z" className="fill-accent-foreground" />
        <path
          d="M40 186a10 10 0 0 1 10-10h156a10 10 0 0 1 10 10v4H40v-4Z"
          className="fill-surface stroke-border"
          strokeWidth="1.5"
        />
      </g>

      {/* plant */}
      <g transform="translate(214 148)">
        <rect x="4" y="26" width="30" height="20" rx="5" className="fill-surface stroke-border" strokeWidth="1.5" />
        <path d="M19 26c0-10-9-14-9-14s0 10 9 14Z" className="fill-accent" opacity="0.85" />
        <path d="M19 26c0-12 10-17 10-17s1 12-10 17Z" className="fill-accent" />
        <path d="M19 26V15" className="fill-none stroke-accent-hover" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

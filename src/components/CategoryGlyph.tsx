/** A recognisable mark per category: ".com" for domains, a server stack for hosting, a tunnel shield for VPN. */
export function CategoryGlyph({ slug, className = "size-12" }: { slug: string; className?: string }) {
  switch (slug) {
    case "domains":
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
          <rect x="2" y="10" width="44" height="28" rx="6" fill="var(--stub)" />
          <text
            x="24"
            y="30"
            textAnchor="middle"
            fontSize="15"
            fontWeight="800"
            fill="var(--stub-ink)"
            style={{ fontFamily: "var(--font-bricolage)", fontVariationSettings: '"opsz" 48, "wdth" 75' }}
          >
            .com
          </text>
        </svg>
      );
    case "hosting":
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" className={className} fill="none" strokeWidth="2.5">
          {[6, 19, 32].map((y) => (
            <g key={y}>
              <rect x="6" y={y} width="36" height="10" rx="3" fill="var(--stub)" stroke="var(--stub-ink)" />
              <circle cx="13" cy={y + 5} r="1.8" fill="var(--stub-ink)" />
              <path d={`M20 ${y + 5}h16`} stroke="var(--stub-ink)" strokeLinecap="round" strokeDasharray="3 3" />
            </g>
          ))}
        </svg>
      );
    case "vpn":
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" className={className} strokeWidth="2.5">
          <path d="M24 4 41 10v12c0 11-7.5 18.5-17 22C14.5 40.5 7 33 7 22V10z" fill="var(--stub)" stroke="var(--stub-ink)" strokeLinejoin="round" />
          <path d="M15 27a9 9 0 0 1 18 0" fill="none" stroke="var(--stub-ink)" strokeLinecap="round" />
          <path d="M19.5 27a4.5 4.5 0 0 1 9 0" fill="none" stroke="var(--stub-ink)" strokeLinecap="round" />
          <path d="M11 27h26" stroke="var(--stub-ink)" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
          <rect x="6" y="6" width="36" height="36" rx="8" fill="var(--stub)" />
          <path d="M16 24h16M24 16v16" stroke="var(--stub-ink)" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}

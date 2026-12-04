/** Provider logo, or a monogram tile in the provider's hue when no logo is set. */
export function ProviderMark({
  name,
  hue,
  logoUrl,
  size = "md",
}: {
  name: string;
  hue: number;
  logoUrl?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const dims = {
    sm: "size-8 text-xs rounded-md",
    md: "size-11 text-sm rounded-lg",
    lg: "size-20 text-2xl rounded-2xl",
  }[size];

  if (logoUrl) {
    return (
      // Logos are admin-entered URLs on any host, so next/image's allow-list doesn't fit here.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt=""
        loading="lazy"
        className={`${dims} shrink-0 border border-line bg-white object-contain p-1`}
      />
    );
  }

  const initials = name
    .replace(/&/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`${dims} inline-grid shrink-0 place-items-center font-bold`}
      style={{
        background: `oklch(0.93 0.05 ${hue})`,
        color: `oklch(0.36 0.12 ${hue})`,
        fontVariationSettings: '"opsz" 48, "wdth" 85',
      }}
    >
      {initials}
    </span>
  );
}

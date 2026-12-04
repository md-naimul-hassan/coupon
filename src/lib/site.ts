/** Brand settings. Change them here and they update across the site, metadata and admin. */
export const site = {
  name: "Coupon Code",
  domain: "coupon.xpart.top",
  tagline: "Verified coupon codes for domains, hosting and VPNs.",
  description:
    "Coupon codes and deals for domain names, web hosting and VPNs. Each one shows the current offer, when it ends and whether it has been checked.",
  /** Absolute origin used for canonical URLs, the sitemap and Open Graph. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://coupon.xpart.top").replace(/\/$/, ""),
};

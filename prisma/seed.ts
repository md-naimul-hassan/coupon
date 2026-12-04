/**
 * Loads a starter catalogue and the first admin account. Safe to re-run: rows are upserted by slug,
 * so edits made in the admin panel to other rows are kept.
 *   npm run db:seed
 *
 * Provider names and codes are fictional placeholders. Replace them from /admin with real deals.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type BillingPeriod, type CouponStatus, type DiscountType } from "../src/generated/prisma/client";
import { couponDerivedFields, providerSearchFields, slugify } from "../src/lib/catalog/derive";
import { hashPassword } from "../src/lib/auth/password";
import { normalize } from "../src/lib/search/text";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Use the real environment.
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL!, max: 2 }) });

const categories = [
  {
    slug: "domains",
    name: "Domains",
    headline: "Domain coupons",
    description: "Codes for registering, transferring and renewing domain names, from popular registrars.",
    sortOrder: 1,
  },
  {
    slug: "hosting",
    name: "Hosting",
    headline: "Web hosting coupons",
    description: "Shared, WordPress, VPS and cloud hosting deals. Many of the biggest discounts apply to longer plans.",
    sortOrder: 2,
  },
  {
    slug: "vpn",
    name: "VPN",
    headline: "VPN coupons",
    description: "Discounts on VPN subscriptions. Multi-year plans usually give the biggest discount.",
    sortOrder: 3,
  },
];

type ProviderSeed = {
  slug: string;
  name: string;
  aliases: string[];
  categories: string[];
  description: string;
  websiteUrl: string;
  hue: number;
  popularity: number;
};

const providers: ProviderSeed[] = [
  { slug: "namewell", name: "Namewell", aliases: ["name well"], categories: ["domains", "hosting"], description: "Domain registrar with free WHOIS privacy and a simple DNS editor. Also sells starter hosting.", websiteUrl: "https://namewell.example", hue: 28, popularity: 98 },
  { slug: "porchlight-domains", name: "Porchlight Domains", aliases: ["porchlight"], categories: ["domains"], description: "Registrar for over 400 extensions with free DNS and email forwarding.", websiteUrl: "https://porchlight.example", hue: 48, popularity: 90 },
  { slug: "dotyard", name: "Dotyard", aliases: ["dot yard"], categories: ["domains"], description: "Cheap first-year registrations on newer extensions like .xyz, .site and .online.", websiteUrl: "https://dotyard.example", hue: 160, popularity: 74 },
  { slug: "kestrel-registry", name: "Kestrel Registry", aliases: ["kestrel"], categories: ["domains"], description: "Registrar aimed at developers, with an API, DNSSEC and Git-friendly DNS.", websiteUrl: "https://kestrel.example", hue: 200, popularity: 70 },
  { slug: "kiln-hosting", name: "Kiln Hosting", aliases: ["kiln"], categories: ["hosting"], description: "Shared and WordPress hosting with daily backups and a free SSL certificate.", websiteUrl: "https://kilnhosting.example", hue: 14, popularity: 95 },
  { slug: "harborstack", name: "Harborstack", aliases: ["harbor stack", "harbour stack"], categories: ["hosting"], description: "Cloud VPS and managed databases billed by the hour, in 14 regions.", websiteUrl: "https://harborstack.example", hue: 215, popularity: 88 },
  { slug: "bramble-web", name: "Bramble Web", aliases: ["bramble"], categories: ["hosting", "domains"], description: "Managed WordPress hosting with staging sites and malware scanning.", websiteUrl: "https://bramble.example", hue: 330, popularity: 80 },
  { slug: "northbeam-cloud", name: "Northbeam Cloud", aliases: ["northbeam"], categories: ["hosting"], description: "NVMe VPS and dedicated servers with unmetered bandwidth.", websiteUrl: "https://northbeam.example", hue: 250, popularity: 66 },
  { slug: "tunnelbird-vpn", name: "Tunnelbird VPN", aliases: ["tunnelbird", "tunnel bird"], categories: ["vpn"], description: "No-logs VPN with WireGuard, 90 countries and 10 devices per account.", websiteUrl: "https://tunnelbird.example", hue: 190, popularity: 97 },
  { slug: "quietline-vpn", name: "Quietline VPN", aliases: ["quietline", "quiet line"], categories: ["vpn"], description: "Audited no-logs VPN with a built-in ad and tracker blocker.", websiteUrl: "https://quietline.example", hue: 280, popularity: 86 },
  { slug: "lanternway-vpn", name: "Lanternway VPN", aliases: ["lanternway", "lantern"], categories: ["vpn"], description: "Budget VPN with unlimited devices and streaming servers.", websiteUrl: "https://lanternway.example", hue: 40, popularity: 78 },
  { slug: "mosswork", name: "Mosswork", aliases: ["moss work"], categories: ["domains", "hosting", "vpn"], description: "Domains, hosting and a VPN on one bill, aimed at small businesses.", websiteUrl: "https://mosswork.example", hue: 120, popularity: 72 },
];

type CouponSeed = {
  provider: string;
  category: string;
  title: string;
  description: string;
  code?: string;
  type: DiscountType;
  value?: number;
  period?: BillingPeriod;
  freebie?: string;
  terms?: string;
  /** Days from today; negative is in the past; omit for no end date. */
  expiresIn?: number;
  verified?: boolean;
  featured?: boolean;
  trending?: boolean;
  status?: CouponStatus;
  clicks: number;
};

const coupons: CouponSeed[] = [
  // Domains
  { provider: "namewell", category: "domains", title: ".com domain for $5.98 the first year", description: "Register a new .com and pay $5.98 for year one. Free WHOIS privacy included.", code: "WELLCOM", type: "SPECIAL_PRICE", value: 5.98, period: "YEAR", terms: "New registrations only, one per account. ICANN fee included.", expiresIn: 24, verified: true, featured: true, trending: true, clicks: 4820 },
  { provider: "namewell", category: "domains", title: "20% off domain transfers", description: "Move a domain to Namewell and get 20% off the transfer, which adds a year.", code: "MOVE20", type: "PERCENTAGE", value: 20, period: "YEAR", expiresIn: 60, verified: true, clicks: 1310 },
  { provider: "namewell", category: "domains", title: "Free WHOIS privacy on every domain", description: "Privacy protection is included with every domain you register.", type: "FREEBIE", freebie: "WHOIS privacy", verified: true, clicks: 640 },
  { provider: "porchlight-domains", category: "domains", title: "$1.99 .xyz domains", description: "Any new .xyz for $1.99 for the first year.", code: "XYZ199", type: "SPECIAL_PRICE", value: 1.99, period: "YEAR", expiresIn: 5, verified: true, trending: true, clicks: 2210 },
  { provider: "porchlight-domains", category: "domains", title: "15% off .io and .dev registrations", description: "Discount on developer extensions for new registrations.", code: "DEVPORCH15", type: "PERCENTAGE", value: 15, period: "YEAR", expiresIn: 40, verified: false, clicks: 520 },
  { provider: "porchlight-domains", category: "domains", title: "30% off your first renewal", description: "One-time discount on renewing any domain you registered last year.", code: "STAYLIT30", type: "PERCENTAGE", value: 30, expiresIn: -12, verified: true, clicks: 880 },
  { provider: "dotyard", category: "domains", title: ".site domain for $0.99", description: "Register a .site domain for 99 cents for the first year.", code: "SITE99", type: "SPECIAL_PRICE", value: 0.99, period: "YEAR", expiresIn: 18, verified: true, featured: true, clicks: 3105 },
  { provider: "dotyard", category: "domains", title: "Buy 2 domains, get 1 free", description: "Add three domains to the cart and the cheapest one is free for a year.", type: "FREEBIE", freebie: "third domain", expiresIn: 30, clicks: 410 },
  { provider: "kestrel-registry", category: "domains", title: "$5 off any new domain", description: "Applies to any extension Kestrel sells, on registrations over $10.", code: "KESTREL5", type: "FIXED_AMOUNT", value: 5, expiresIn: 90, verified: true, clicks: 760 },
  { provider: "kestrel-registry", category: "domains", title: "Free DNSSEC and email forwarding", description: "Included with every domain; no code needed.", type: "FREEBIE", freebie: "DNSSEC", clicks: 150 },
  { provider: "bramble-web", category: "domains", title: "Free domain for a year with any plan", description: "Pick a .com, .net or .org when you buy an annual hosting plan.", type: "FREEBIE", freebie: "domain", period: "YEAR", expiresIn: 75, verified: true, clicks: 990 },
  { provider: "mosswork", category: "domains", title: "$2.99 .co domains", description: "First year of a .co for $2.99 with any Mosswork account.", code: "MOSSCO", type: "SPECIAL_PRICE", value: 2.99, period: "YEAR", status: "EXPIRED", clicks: 300 },

  // Hosting
  { provider: "kiln-hosting", category: "hosting", title: "75% off shared hosting on 48-month plans", description: "Starter plan drops to $2.49/mo when you pay for 48 months up front. Free SSL and domain included.", code: "KILN75", type: "PERCENTAGE", value: 75, period: "MONTH", terms: "48-month term paid up front. 30-day money-back guarantee.", expiresIn: 14, verified: true, featured: true, trending: true, clicks: 6930 },
  { provider: "kiln-hosting", category: "hosting", title: "WordPress hosting from $2.99/mo", description: "Managed WordPress plan with daily backups at an intro price.", type: "SPECIAL_PRICE", value: 2.99, period: "MONTH", expiresIn: 45, verified: true, clicks: 2780 },
  { provider: "kiln-hosting", category: "hosting", title: "Extra 10% off annual plans", description: "Stacks with the current sale on 12-month shared hosting.", code: "EXTRA10", type: "PERCENTAGE", value: 10, period: "MONTH", expiresIn: 3, clicks: 1150 },
  { provider: "harborstack", category: "hosting", title: "$200 free credit for 60 days", description: "New accounts get $200 to spend on VPS, databases and storage.", code: "HARBOR200", type: "FIXED_AMOUNT", value: 200, terms: "Credit expires 60 days after sign-up. Card required.", expiresIn: 120, verified: true, featured: true, trending: true, clicks: 5320 },
  { provider: "harborstack", category: "hosting", title: "3 months free on annual VPS plans", description: "Pay for a year of any VPS and get 15 months.", type: "FREE_MONTHS", value: 3, period: "MONTH", expiresIn: 21, verified: true, clicks: 1460 },
  { provider: "bramble-web", category: "hosting", title: "50% off managed WordPress", description: "Half price for the first year on Personal and Pro plans.", code: "BRAMBLE50", type: "PERCENTAGE", value: 50, period: "MONTH", expiresIn: 9, verified: true, trending: true, clicks: 2040 },
  { provider: "bramble-web", category: "hosting", title: "Free site migration", description: "Bramble's team moves your existing WordPress site at no charge.", type: "FREEBIE", freebie: "migration", verified: true, clicks: 380 },
  { provider: "northbeam-cloud", category: "hosting", title: "VPS from $3.50/mo", description: "1 vCPU, 2 GB RAM and 40 GB NVMe at a promotional price.", code: "BEAM350", type: "SPECIAL_PRICE", value: 3.5, period: "MONTH", expiresIn: 33, clicks: 970 },
  { provider: "northbeam-cloud", category: "hosting", title: "25% off dedicated servers", description: "First three months on any dedicated server.", code: "IRON25", type: "PERCENTAGE", value: 25, period: "MONTH", expiresIn: -3, verified: true, clicks: 260 },
  { provider: "northbeam-cloud", category: "hosting", title: "40% off object storage", description: "Discount on the first year of S3-compatible storage.", code: "BUCKET40", type: "PERCENTAGE", value: 40, status: "INACTIVE", clicks: 30 },
  { provider: "namewell", category: "hosting", title: "Starter hosting for $1.58/mo", description: "Namewell's Stellar plan with a free domain for the first year.", code: "WELLHOST", type: "SPECIAL_PRICE", value: 1.58, period: "MONTH", expiresIn: 27, verified: true, clicks: 1890 },
  { provider: "mosswork", category: "hosting", title: "$20 off business hosting", description: "Applies to the first invoice on Business and Business Plus.", code: "MOSS20", type: "FIXED_AMOUNT", value: 20, period: "MONTH", expiresIn: 50, clicks: 420 },

  // VPN
  { provider: "tunnelbird-vpn", category: "vpn", title: "82% off the 2-year plan, plus 3 months free", description: "27 months of Tunnelbird for $2.19/mo, billed up front.", code: "FLYAWAY82", type: "PERCENTAGE", value: 82, period: "YEAR", terms: "Billed $59.13 for the first 27 months. 30-day money-back guarantee.", expiresIn: 26, verified: true, featured: true, trending: true, clicks: 9120 },
  { provider: "tunnelbird-vpn", category: "vpn", title: "Monthly plan for $4.99 the first month", description: "Try Tunnelbird for a month at half the usual price.", code: "NEST499", type: "SPECIAL_PRICE", value: 4.99, period: "MONTH", expiresIn: 7, verified: true, clicks: 2300 },
  { provider: "quietline-vpn", category: "vpn", title: "70% off 1-year plans", description: "Annual plan with the tracker blocker for $3.99/mo.", code: "HUSH70", type: "PERCENTAGE", value: 70, period: "YEAR", expiresIn: 16, verified: true, featured: true, trending: true, clicks: 6210 },
  { provider: "quietline-vpn", category: "vpn", title: "2 extra months free", description: "Added to any annual or two-year plan at checkout.", type: "FREE_MONTHS", value: 2, period: "YEAR", expiresIn: 2, clicks: 1750 },
  { provider: "quietline-vpn", category: "vpn", title: "60% off for students", description: "Discount for verified students on the 1-year plan.", code: "STUDYQUIET", type: "PERCENTAGE", value: 60, period: "YEAR", status: "EXPIRED", verified: true, clicks: 940 },
  { provider: "lanternway-vpn", category: "vpn", title: "86% off 3-year plan", description: "Unlimited devices for $1.79/mo over three years.", code: "LANTERN86", type: "PERCENTAGE", value: 86, period: "YEAR", expiresIn: 40, trending: true, clicks: 4480 },
  { provider: "lanternway-vpn", category: "vpn", title: "$10 off the annual plan", description: "Takes $10 off the first year of Lanternway Plus.", code: "GLOW10", type: "FIXED_AMOUNT", value: 10, period: "YEAR", expiresIn: 65, verified: true, clicks: 610 },
  { provider: "mosswork", category: "vpn", title: "Free VPN for 6 months with hosting", description: "Business hosting customers get Mosswork VPN free for six months.", type: "FREE_MONTHS", value: 6, period: "MONTH", expiresIn: 80, clicks: 220 },
];

function addDays(days: number) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");

  const categoryIds = new Map<string, string>();
  for (const c of categories) {
    const data = { ...c, searchName: normalize(c.name) };
    const row = await prisma.category.upsert({ where: { slug: c.slug }, create: data, update: data });
    categoryIds.set(c.slug, row.id);
  }

  const providerIds = new Map<string, string>();
  for (const p of providers) {
    const data = {
      name: p.name,
      aliases: p.aliases,
      description: p.description,
      websiteUrl: p.websiteUrl,
      hue: p.hue,
      popularity: p.popularity,
      ...providerSearchFields(p.name, p.aliases),
      categories: { set: p.categories.map((slug) => ({ slug })) },
    };
    const row = await prisma.provider.upsert({
      where: { slug: p.slug },
      create: { ...data, slug: p.slug, categories: { connect: p.categories.map((slug) => ({ slug })) } },
      update: data,
    });
    providerIds.set(p.slug, row.id);
  }

  for (const c of coupons) {
    const slug = slugify(`${c.provider} ${c.title}`);
    const data = {
      title: c.title,
      description: c.description,
      couponCode: c.code ?? null,
      discountType: c.type,
      discountValue: c.value ?? null,
      billingPeriod: c.period ?? null,
      freebie: c.freebie ?? null,
      terms: c.terms ?? "",
      categoryId: categoryIds.get(c.category)!,
      providerId: providerIds.get(c.provider)!,
      expirationDate: c.expiresIn === undefined ? null : addDays(c.expiresIn),
      isVerified: c.verified ?? false,
      verifiedAt: c.verified ? addDays(-2) : null,
      isFeatured: c.featured ?? false,
      isTrending: c.trending ?? false,
      status: c.status ?? "ACTIVE",
      clicks: c.clicks,
      ...couponDerivedFields({
        title: c.title,
        description: c.description,
        couponCode: c.code ?? null,
        discountType: c.type,
        discountValue: c.value ?? null,
      }),
    };
    await prisma.coupon.upsert({ where: { slug }, create: { ...data, slug }, update: data });
  }
  

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
    const passwordHash = await hashPassword(password);
    await prisma.user.upsert({
      where: { email },
      create: { email, name: "Admin", passwordHash, role: "ADMIN" },
      update: { passwordHash, role: "ADMIN" },
    });
    console.log(`Admin account ready: ${email}`);
  } else {
    console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set: no admin account created.");
  }

  console.log(`Seeded ${categories.length} categories, ${providers.length} providers, ${coupons.length} coupons.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

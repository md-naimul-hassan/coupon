-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'EDITOR');

-- CreateEnum
CREATE TYPE "CouponStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'EXPIRED');

-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('PERCENTAGE', 'FIXED_AMOUNT', 'SPECIAL_PRICE', 'FREE_MONTHS', 'FREEBIE');

-- CreateEnum
CREATE TYPE "BillingPeriod" AS ENUM ('MONTH', 'YEAR', 'ONCE');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'EDITOR',
    "last_login_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "login_attempts" (
    "id" BIGSERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "search_name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "providers" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "description" TEXT NOT NULL DEFAULT '',
    "website_url" TEXT NOT NULL,
    "affiliate_url" TEXT,
    "logo_url" TEXT,
    "hue" INTEGER NOT NULL DEFAULT 220,
    "popularity" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "search_name" TEXT NOT NULL,
    "search_aliases" TEXT NOT NULL DEFAULT '',
    "search_compact" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coupons" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "coupon_code" TEXT,
    "discount_type" "DiscountType" NOT NULL,
    "discount_value" DECIMAL(10,2),
    "billing_period" "BillingPeriod",
    "renewal_price" DECIMAL(10,2),
    "freebie" TEXT,
    "terms" TEXT NOT NULL DEFAULT '',
    "category_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "affiliate_url" TEXT,
    "expiration_date" DATE,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "verified_at" TIMESTAMPTZ(3),
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_trending" BOOLEAN NOT NULL DEFAULT false,
    "status" "CouponStatus" NOT NULL DEFAULT 'ACTIVE',
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "discount_weight" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discount_percent" INTEGER NOT NULL DEFAULT 0,
    "search_title" TEXT NOT NULL,
    "search_description" TEXT NOT NULL,
    "search_code" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "coupons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_ProviderCategories" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_ProviderCategories_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE INDEX "login_attempts_key_created_at_idx" ON "login_attempts"("key", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");

-- CreateIndex
CREATE INDEX "categories_sort_order_idx" ON "categories"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "providers_slug_key" ON "providers"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "providers_name_key" ON "providers"("name");

-- CreateIndex
CREATE INDEX "providers_is_active_popularity_idx" ON "providers"("is_active", "popularity" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "coupons_slug_key" ON "coupons"("slug");

-- CreateIndex
CREATE INDEX "coupons_status_expiration_date_idx" ON "coupons"("status", "expiration_date");

-- CreateIndex
CREATE INDEX "coupons_category_id_status_idx" ON "coupons"("category_id", "status");

-- CreateIndex
CREATE INDEX "coupons_provider_id_status_idx" ON "coupons"("provider_id", "status");

-- CreateIndex
CREATE INDEX "coupons_is_featured_status_idx" ON "coupons"("is_featured", "status");

-- CreateIndex
CREATE INDEX "coupons_is_trending_status_idx" ON "coupons"("is_trending", "status");

-- CreateIndex
CREATE INDEX "coupons_clicks_idx" ON "coupons"("clicks" DESC);

-- CreateIndex
CREATE INDEX "coupons_created_at_idx" ON "coupons"("created_at" DESC);

-- CreateIndex
CREATE INDEX "coupons_discount_weight_idx" ON "coupons"("discount_weight" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "coupons_provider_id_coupon_code_key" ON "coupons"("provider_id", "coupon_code");

-- CreateIndex
CREATE INDEX "_ProviderCategories_B_index" ON "_ProviderCategories"("B");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coupons" ADD CONSTRAINT "coupons_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coupons" ADD CONSTRAINT "coupons_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProviderCategories" ADD CONSTRAINT "_ProviderCategories_A_fkey" FOREIGN KEY ("A") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProviderCategories" ADD CONSTRAINT "_ProviderCategories_B_fkey" FOREIGN KEY ("B") REFERENCES "providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Database-level validation that Prisma's schema language can't express.
ALTER TABLE "categories"
  ADD CONSTRAINT "categories_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ADD CONSTRAINT "categories_name_not_blank" CHECK (length(btrim("name")) > 0);

ALTER TABLE "providers"
  ADD CONSTRAINT "providers_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ADD CONSTRAINT "providers_name_not_blank" CHECK (length(btrim("name")) > 0),
  ADD CONSTRAINT "providers_hue_range" CHECK ("hue" BETWEEN 0 AND 360),
  ADD CONSTRAINT "providers_website_url_http" CHECK ("website_url" ~* '^https?://'),
  ADD CONSTRAINT "providers_affiliate_url_http" CHECK ("affiliate_url" IS NULL OR "affiliate_url" ~* '^https?://'),
  ADD CONSTRAINT "providers_logo_url_https" CHECK ("logo_url" IS NULL OR "logo_url" ~* '^https://');

ALTER TABLE "coupons"
  ADD CONSTRAINT "coupons_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ADD CONSTRAINT "coupons_title_not_blank" CHECK (length(btrim("title")) > 0),
  ADD CONSTRAINT "coupons_code_not_blank" CHECK ("coupon_code" IS NULL OR length(btrim("coupon_code")) > 0),
  ADD CONSTRAINT "coupons_affiliate_url_http" CHECK ("affiliate_url" IS NULL OR "affiliate_url" ~* '^https?://'),
  ADD CONSTRAINT "coupons_discount_value_required" CHECK ("discount_type" = 'FREEBIE' OR "discount_value" IS NOT NULL),
  ADD CONSTRAINT "coupons_discount_value_positive" CHECK ("discount_value" IS NULL OR "discount_value" >= 0),
  ADD CONSTRAINT "coupons_percentage_range" CHECK ("discount_type" <> 'PERCENTAGE' OR "discount_value" BETWEEN 1 AND 100),
  ADD CONSTRAINT "coupons_freebie_required" CHECK ("discount_type" <> 'FREEBIE' OR length(btrim(coalesce("freebie", ''))) > 0),
  ADD CONSTRAINT "coupons_renewal_price_positive" CHECK ("renewal_price" IS NULL OR "renewal_price" >= 0),
  ADD CONSTRAINT "coupons_clicks_positive" CHECK ("clicks" >= 0);

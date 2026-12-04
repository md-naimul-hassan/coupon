-- The site shows only the current promotional offer; renewal prices are no longer stored.
ALTER TABLE "coupons" DROP CONSTRAINT IF EXISTS "coupons_renewal_price_positive";
ALTER TABLE "coupons" DROP COLUMN "renewal_price";

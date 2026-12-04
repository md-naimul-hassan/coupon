-- Search ranking primitives, carried over from the original Drizzle migration.
-- Token rules: exact > prefix > compact prefix > word prefix > substring (3+ chars) > typo-tolerant word prefix.
-- Both arguments must already be normalised (see src/lib/search/text.ts normalize()).
CREATE EXTENSION IF NOT EXISTS fuzzystrmatch;

CREATE OR REPLACE FUNCTION search_typo_budget(t text) RETURNS integer
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT CASE WHEN length(t) < 4 THEN 0 WHEN length(t) < 7 THEN 1 ELSE 2 END
$$;

CREATE OR REPLACE FUNCTION search_token_score(t text, f text) RETURNS integer
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT CASE
    WHEN t IS NULL OR t = '' OR f IS NULL OR f = '' THEN 0
    WHEN f = t THEN 100
    WHEN starts_with(f, t) THEN 80
    WHEN starts_with(replace(f, ' ', ''), t) THEN 70
    WHEN position(' ' || t IN ' ' || f) > 0 THEN 60
    WHEN length(t) >= 3 AND position(t IN f) > 0 THEN 35
    WHEN search_typo_budget(t) > 0 AND EXISTS (
      SELECT 1
      FROM unnest(string_to_array(f, ' ')) AS w
      WHERE levenshtein_less_equal(t, left(w, length(t)), search_typo_budget(t)) <= search_typo_budget(t)
         OR levenshtein_less_equal(t, left(w, length(t) + 1), search_typo_budget(t)) <= search_typo_budget(t)
    ) THEN 20
    ELSE 0
  END
$$;

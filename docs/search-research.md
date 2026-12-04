# Search reverse-engineering report

Research date: 2026-12-04. Every site was driven in a live Chromium tab: typing, arrow keys, Escape, Enter and filter clicks. The DOM, ARIA attributes, network calls and shipped JavaScript were read from the running pages.

**Legend**
- **[V]** Verified: observed in the DOM, network or shipped source during this session.
- **[I]** Inferred: reasoned from verified facts, not observed directly.
- **[U]** Unknown: could not be inspected.

**Limitation: viewport.** The browser pane rendered every site at about 566 px wide, so the *mobile* layouts were exercised. Desktop inputs exist in the DOM but were hidden at that width: `#header-search__input-desktop` on HostDean and `#main-search` on HostAdvice. Their desktop placement is therefore **[I]**.

**Limitation: screenshots.** Two screenshots of CouponFollow were captured (home, and the search overlay opened). After that the pane was hidden and later screenshots failed. The evidence below is DOM, network and source excerpts, which are more precise than images.

---

## 1. CouponFollow (couponfollow.com)

### Search bar and input
- **[V]** A header "Search" button opens a full-width input over the header on mobile. Placeholder: "Search for a store".
- **[V]** The input implements the ARIA 1.2 combobox pattern:
  `role="combobox" aria-autocomplete="list" aria-controls="combobox_search_options" aria-expanded aria-activedescendant autocomplete="off"`.
  It is **not inside a `<form>`**: `inp.form === null`.
- **[V]** Focusing an empty input shows **no** dropdown.

### Autocomplete
- **[V]** The backend is Algolia. A request goes to `https://3of1ceb1e0-dsn.algolia.net/1/indexes/prod_Websites/query`, so the index is a *store/website* index.
- **[V]** Suggestions start at **1 character**. "n" returned 5 stores: Nike, Newegg, Nature Journal, Nvidia, Norton.
- **[V]** Maximum of 5 items. "nik" returned 1 (Nike). "best b" returned 5 (Best Buy, Best Buy CA, Best Bully Sticks, Best Western, Best Choice Products).
- **[V]** Each item shows a 48 px logo, the store name, and the domain on a second line. Matched characters are wrapped in `<em>` and styled as a coloured, non-italic highlight, for example `<em>Nik</em>e`.
- **[V]** **The first option is auto-selected:** `aria-activedescendant="combobox_search_options_nike.com"` and `aria-selected="true"` without any key press.
- **[V]** No-results state: the listbox stays open and shows the text "No results" (query "zzqxv").

### Submit and navigation
- **[V]** Enter navigates to the active option's `data-href`. "best b" followed by Enter went to `https://couponfollow.com/site/bestbuy.com`.
- **[V]** Enter with no results does nothing. The URL stays `/`.
- **[V]** There is **no results page**: `/search?q=nike` returns HTTP 404.
- **[V]** Store URLs follow `/site/{domain}`.

### Results (store page)
- **[V]** The H1 is "Best Buy Coupon Codes", followed by a rating (4.2, 599 votes) and the dated heading "Top Best Buy Promo Codes for December 3, 2026".
- **[V]** Each offer card has:
  - a large discount stub ("10% OFF", "FREE SHIPPING", "UP TO 1% BACK");
  - a title;
  - a description;
  - a type label (CODE or PROMO);
  - a "See details" link.
- **[V]** Below the current offers is a "Previously featured offers or deals" section.
- **[V]** The homepage has a "Trending searches" list (for example "eBay coupons", "Expedia promo codes").
- **[V]** No filters or sort controls are on the store page. The only buttons are "Get Alerts" and the star-rating controls.

## 2. HostDean (hostdean.com)

### Search bar and input
- **[V]** There are three instances: header desktop, header mobile, and a large **hero search** on the homepage with a submit button. Placeholder: "Search providers, resources, etc."
- **[V]** The input has `role="combobox" aria-autocomplete="list" aria-controls="live-search__results" aria-haspopup="true"`. The hero input has `name="s"` (a WordPress search field).

### Autocomplete
Constants were read from the shipped source (`autoptimize_single_ca1e80bf….js`):
```js
const DEBOUNCE_MS=400; const MIN_SEARCH_LENGTH=3; const DEFAULT_LIMIT=10;
const MAX_TOTAL_ROWS=10; const PREFERRED_PROVIDER_COUNT=7; const PREFERRED_RESOURCE_COUNT=3;
```
- **[V]** The endpoint is `GET /api/hd/v1/search/?query=host&limit=10`. The response is:
  `{success, data:{providers:[{postId,url,title,providerName,recommenders:"3.79K",notRecommenders:"104"}], resources:[{title,url,icon}], moreResultsLink:"/?s=host"}}`.
- **[V]** Results are **grouped by type**: providers come first, each with thumbs-up and thumbs-down counts, then resources. A "More results" row links to `/?s={q}`.
- **[V]** Row allocation: 7 providers and 3 resources when both groups are full. Otherwise rows fill up to 10 (`selectResults`).
- **[V]** Race handling: each new search calls `abortController.abort()`, and `AbortError` is ignored.
- **[V]** There are four explicit view states, each with its own DOM node:
  - `start-typing` ("Start typing a search term..");
  - `loading` (a `live-search--loading` class);
  - `no-results` ("No results match your query!");
  - `error` ("Something went wrong. Please try again or refresh the page.").
- **[V]** Keyboard:
  - ArrowUp and ArrowDown move **real DOM focus** through the input and result links, wrapping at the ends, and set `aria-activedescendant`.
  - Escape hides the list and refocuses the input. This was confirmed live: `aria-expanded` changed to `false` and focus returned to `#hero-search__input`.
  - Enter clicks the active link, or runs the search immediately.
  - A click outside the component hides every instance.

### Results page `/?s=host`
- **[V]** The H1 is the query, followed by "Search Results for "host" on HostDean".
- **[V]** Results are grouped into sections: **Providers** (rating plus "Visit" button, 12 shown), **Web Hosting News** (title, read time, date), and **HostDean Blog**.
- **[V]** No filters, sort controls or pagination links.
- **[V]** The empty state for `/?s=zzqxv` shows only the heading, with no guidance. This is a weakness to avoid.

## 3. HostAdvice (hostadvice.com)

### Search bar and input
- **[V]** A header "Search" toggle adds `body.main-search-active` and focuses `#main-mobile-search`.
- **[V]** The input has `role="combobox" aria-autocomplete="both" aria-controls="main-search-results"`.

### Autocomplete
Read from `default.js?ver=0.4.100`:
```js
new autoComplete({ selector, data:{ src: q => searchGet(q), keys:["value"] },
  debounce:300, searchEngine:"loose", maxResults:9, resultItem:{...} })
searchGet(q){ FormData{ term:q, action:"global_search" } → POST /wp-admin/admin-ajax.php }
```
- **[V]** The site uses the autoComplete.js library. Option ids are `autoComplete_result_0…`.
- **[V]** The debounce is 300 ms. The minimum length is the library default (1 character) **[I]**.
- **[V]** **Each item carries a type badge**: "Brand review", "Resources", "Brands comparison" or "Hot Deal". Brand rows also show recommended and not-recommended counts. Matched text sits in `<span class="match">`.
- **[V]** Sponsored and dynamic coupons are merged into the suggestions (`mergeSearchbarCouponsIntoResults`) and appear as "Hot Deal" rows.
- **[V]** If there are zero results, a "No matches found" row appears. A final "More results" row links to `/?s={q}`.

### Results page `/?s=host`
- **[V]** It is grouped into **Companies** (rating, "User Reviews (2,580)", "Visit" button) and **Blog Posts** (title plus excerpt). There are no filters or pagination.

### Category listing `/web-hosting/` (the filter and sort reference)
- **[V]** An "Advanced filters" drawer holds radio groups. Each group starts with "Any" (`value=""`):
  - `disk_type` (SSD, HDD)
  - `disk_space` (Up to 1GB … More than 200GB)
  - `cores_number`
  - `ram`
  - `control_panel`
  - `payment_type`
- **[V]** Sort is a radio group named `sort` with three options: Popularity, User Ratings, Name.
- **[V]** Choosing "User Ratings" caused a **full navigation** to `/web-hosting/?sort=ratings`, and the list re-ordered. All state lives in the URL, so it can be shared and works with server rendering.

---

## Comparison

| Feature | CouponFollow | HostDean | HostAdvice |
|---|---|---|---|
| Search behavior | Store finder only. Enter goes to the highlighted store. No results page (404). | Live search plus a WordPress `/?s=` results page reached through "More results" or submit. | Live search plus a `/?s=` results page. A header toggle opens the field on mobile. |
| Autocomplete | Algolia. Starts at 1 character, up to 5 stores, logo, name and domain, `<em>` highlight, first option auto-selected. | Own REST API. 400 ms debounce, 3-character minimum, AbortController, grouped (7 providers and 3 resources), thumbs counts. | autoComplete.js. 300 ms debounce, 9 results, type badges, sponsored "Hot Deal" rows. |
| Filters | None. | None. | Category pages: radio facets with "Any", range buckets in a drawer. |
| Sorting | None. | None. | Popularity, User Ratings or Name, kept in `?sort=`. |
| Search results | Store page with discount-stub offer cards and a "previously featured" section. | Sections per content type. Weak empty state. | Sections per type (Companies with rating and review count, Blog with excerpt). |
| Navigation | `/site/{domain}`. | `/provider/{slug}/`, `/?s=`. | `/hosting-company/{slug}-reviews/`, `/?s=`, `?sort=`. |
| States | "No results" in the listbox. | Separate start-typing, loading, no-results and error views. | "No matches found" row. |
| Accessibility | Full ARIA combobox with `aria-activedescendant`. Focus stays in the input. | ARIA combobox, but arrow keys move DOM focus to the links. Escape refocuses the input. | ARIA combobox (autoComplete.js). |
| UI/UX patterns | Header overlay search on mobile. Large discount stubs. Trending searches. | Big hero search. Grouped dropdown with a "More results" footer. | Typed badges. Facets in a drawer. URL-driven sort. |

## What to adopt, and why

1. **CouponFollow's combobox mechanics.**
   - Suggestions start at 1 character with match highlighting.
   - Focus stays in the input and options are tracked with `aria-activedescendant`. This is better for screen readers than HostDean's focus-moving approach.
   - The store is the primary entity, matching a coupon site.
   - The discount stub is the main visual element of an offer card.
2. **HostDean's resilience.**
   - Debounce plus `AbortController` to avoid stale responses.
   - Explicit idle, loading, no-results and error states.
   - **Grouped** suggestions with a fixed row budget.
   - A "See all results" footer that leads to a real results page.
   - A hero search on the homepage.
3. **HostAdvice's discovery.**
   - **Type badges** in mixed suggestions.
   - **Facets that default to "Any"**.
   - **URL-persisted sort and filters** (`?sort=`), so results are shareable and server-rendered.
4. **Fixes for the weaknesses observed.**
   - CouponFollow has no results page and Enter does nothing when there are no results. Our version always offers a results page.
   - HostDean's empty results page is bare. Our version gives "did you mean" suggestions, popular stores, and a way to clear filters.

## Chosen architecture (summary)
- **Data layer:** `src/lib/search/*`.
  - Typed seed catalogue (stores, offers, categories).
  - A pure ranking engine: exact > prefix > word-prefix > substring > typo-tolerant, with highlight ranges.
  - URL parameter parsing and serialising shared by the server and the client.
  - `'use cache'` query functions, so the in-memory catalogue can later be replaced by a database or Algolia without UI changes.
- **API:** `GET /api/search/suggest?q=` returns grouped JSON (stores, categories, offers) for the combobox.
- **Pages:**
  - `/` hero search;
  - `/search?q=&type=&category=&offer=&sort=&page=` results page with facets, sort and pagination;
  - `/store/[slug]` store page with offer-type tabs and reveal-and-copy codes.
- **Client:** a single accessible `SearchCombobox` used in both the header and the hero. It has a 200 ms debounce, AbortController, a live region, and recent searches.

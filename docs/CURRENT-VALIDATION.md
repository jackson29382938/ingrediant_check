# Current validation

**Source version** 1.29.1. The [November 25 audit](AUDIT-2026-11-25.md) records findings from
the 1.28.2 baseline. The scoring rules revision is `2026-11-25.1`.

## Automated verification

- The Node suite covers score arithmetic, parser invariants, consent, cache/state transitions,
  purchase-history replay, and the Apps Script relay. The engine coverage run also enforces its
  line, branch, and function floors.
- Browser fixtures exercise the unpacked extension, including keyboard navigation, shortlist
  exports and final-slot concurrency, OCR review, carts, purchase history, and canceled retailer
  searches. The Chromium Library fixture uses a Prompt API double to verify the click gesture,
  response handling, and save-and-replay path. Native model availability was unavailable in that
  environment. The website check covers navigation and both themes at mobile and desktop sizes.
- Both browser packages build from the same source. Preflight checks the manifest, locale keys,
  vendor assets and schema alignment. Firefox packaging passes WebExtension lint.

## December 2 audit follow-up

The fixes from the November audits were traced against the current release. The table summarizes
where to verify the original findings and the remaining OpenRouter change.

| Findings | Verification |
| --- | --- |
| Queued and in-flight AI consent | Consent is checked before sends and schema retries. In 1.29.1, disabling the relevant switch, pausing, changing the key or revoking permission cancels an in-flight call and discards its response. Worker tests use local response doubles. |
| OCR confidence, raw fallback and segmentation | Replayed the three original hash-verified photos in the unpacked Library. The noodle photo flagged SO¥ and showed the soy warning after correction and confirmation. The French label stayed unscored. The bilingual crisps photo omitted the duplicate ingredient block. |
| Source attribution, source date and warning filtering | Tests distinguish AI photo evidence from retailer-page text and preserve the USDA record date through saved and compared evidence. |
| Walmart rating preferences and shared traffic | Retailer tests exercise both off switches, the speed cap, same-origin session rules, and shared requests between the sort list and badges. |
| Shortlist race and exports | Tests exercise the shared writer, the final slot, ordering and CSV export. |
| Tooltip and purchase-history keyboard focus | The browser checks cover the sorted-list hover and the focusable history UI. |
| Validation, relay budget and batching | Transport and rating outcomes are recorded separately. The UI review uses a searchbox locator. The checked-in Apps Script has a durable hourly counter under a script lock and batches sheet writes. A live status check on 2026-12-10 returned `diagnosticsSchema: 2`, `accounts: true`, `history: true`, `historySchema: 1` and `historyCapacity: 10000`, but omitted `schemaVersion` and `scriptRevision`, which the checked-in template returns. This confirms deployment/template drift; it does not verify signed-in account or history round trips. |

The November 25 audit explains why Chrome sync avoids deleting chunks another device may still
need and why the receiver avoids a second cache of shared product rows.

The configured Apps Script deployment still needs an owner-side update to the checked-in
`docs/apps-script.gs` template. After redeployment, verify the live response reports
`schemaVersion: 2` and `scriptRevision: 2026-11-25.1`; then separately validate authenticated
account and history flows with a dedicated test account. Do not treat the public liveness response
as evidence that those flows work.

## December 10 verification

On source commit `97455975c6faba4d927c8cd91b066b416d667142`, `npm test`,
`npm run test:coverage`, `npm run lint`, `npm run preflight`, `npm run pack`, and the complete
`npm run harness:ci` passed. The harness used Playwright 1.63 with Chromium 153 and exercised the
unpacked extension, including the service worker and real extension pages, against local fixtures
without retailer network access. The deployed website at `https://ingrediantcheck-website.vercel.app/`
also passed its production check across seven pages, light/dark themes and 390/1280px viewports,
including production headers, navigation, links and image checks.

The signed-out public retailer check used `npm run live-check` for `amazon walmart target` with
`--extended --wait 6`. It did not sign in or bypass challenge pages.

| Store | December 10 result |
|---|---|
| Amazon | The organic-oats search showed 21 numeric badges. The sampled product and expanded public routes redirected to Amazon's checkpoint page (HTTP 200); the checker reported identity mismatch and did not score them. Product-page behavior therefore remains unverified in this run. |
| Walmart | Search, product, grocery, pantry, deals, chips and cart routes returned challenge pages (HTTP 200) and were reported blocked. The home page was reachable but unscored. No challenge was bypassed. |
| Target | Both sampled product pages scored. Search, home, grocery, frozen-meat and deals pages were reachable but showed no numeric badges; no cart rating was observed. |

## Live-site and service evidence

Run `npm run live-check -- amazon walmart target --extended --wait 6` with Chromium available to
repeat the public browse, search, product and cart checks. The JSON report separates transport,
product identity and visible ratings. Carts here are signed out. No purchase or account data was
used.

| Public pages sampled | December 2 result |
| --- | --- |
| Amazon US home, Fresh, grocery, best sellers, search, two product pages and cart | All eight returned HTTP 503. The unpacked-browser fixtures cover Amazon product, listing, populated cart, and order ratings. |
| Walmart search, grocery and pantry | 20, 9 and 5 visible numeric badges respectively. |
| Walmart product pages | Three sampled product panels scored. |
| Walmart home and deals | No numeric rating observed. |
| Target search and grocery | 13 and 6 visible numeric badges respectively. |
| Target product pages | Two sampled product panels scored. One additional product URL returned 404 and was replaced in the checker. |
| Target home, frozen meat and deals | No numeric rating observed. The deals URL redirected to Top Deals. |
| Target cart | A fresh signed-out cart containing a sampled oat product displayed a visible 98 badge. |
| Walmart cart | The direct cart loaded. The sampled product did not expose a usable add-to-cart control during the separate signed-out attempt. The populated-cart browser fixture passed. |


- On November 21, three prior package images were rerun in Chromium after their SHA-256 digests were
  matched to the original audit. The noodle photo highlighted the uncertain `SO¥` transcription
  and showed soy, peanut and sesame after correction. The French biscuit photo without a detected
  heading stayed unscored. The bilingual crisps photo kept the wheat advisory and omitted the
  duplicate ingredient list.
- The November 21 signed-out spot check loaded Target search over HTTP 200 without numeric
  badges. Its direct oat product page matched and scored. Both the Walmart search and direct
  product sample returned challenge pages. The tool recorded them as blocked despite HTTP 200.
- [November 20 live audit](AUDIT-2026-11-20.md) records scored Target and Walmart samples.
  Amazon returned 503 and Instacart search returned 403. These checks were run against the
  previous source and should not be counted as new-release coverage.
- [November 16 evidence](audit-evidence-2026-11-16/README.md) contains the 16-retailer matrix,
  OCR source photos and results, accessibility scan, and backend responses.
- Public, signed-in, and consent-gated paths have different coverage. The fixture suite uses
  synthetic orders and intercepted store pages. Apps Script changes are verified against the
  checked-in template and take effect on the shared backend only after its owner deploys it.
- Source records and OCR should be compared with packaging where an exact ingredient or
  allergen finding matters. This release supplies implementation checks and makes no new
  claims of independent score validation.

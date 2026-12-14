# Google Ecosystem Recommendations — Ingredient Check (v1.26.2)

**Date:** November 14, 2026  
**Scope:** Google Apps Script & Google Sheets backend, Google OAuth 2.0 (`chrome.identity`), Chrome Built-in AI (`Prompt API` / Gemini Nano), and `chrome.storage.sync` profile sync.

---

## 1. Google Apps Script & Google Sheets Backend (`docs/apps-script.gs`)

### 1.1 Verify Production Script Properties & Deployment Parity
- **Confirm live `/exec` deployment matches `docs/apps-script.gs`:** Previous setup notes (`docs/GOOGLE-SIGN-IN-SETUP.md`) recorded the live `ENDPOINT` in `src/engine/db/prefs.js` returning `accounts are not configured` and missing `diagnosticsSchema: 2`. Redeploy the Apps Script web app as a new version so `doGet` reports `diagnosticsSchema: 2`, `accounts: true`, `history: true`, `historySchema: 1`, and `historyCapacity: 10000`.
- **Set required Script Properties:**
  - `OAUTH_CLIENT_ID`: `483888107675-hofgo4a3uh1g2khv4hja9ci8nhama6tk.apps.googleusercontent.com` (must match `OAUTH_CLIENT_ID` in `src/engine/db/prefs.js`).
  - `USDA_API_KEY`: Set a dedicated `api.data.gov` key so `usdaLookup` can serve cached barcode lookups (`USDA_HOURLY_BUDGET = 600`, `USDA_CACHE_SECONDS = 21600`) without requiring end users to paste their own key.
  - `PRODUCTS_OPEN`: Keep unset or `'false'` (`SHARED_PRODUCTS_ALLOWED = false` in `src/engine/db/prefs.js`) until product-row validation and moderation are in place.
- **Run one-time maintenance helpers in the Apps Script editor:**
  - Execute `installDriftTrigger()` to enable the Monday 9:00 AM `weeklyDriftReport()` email via `MailApp`.
  - Execute `closeSharedProducts()` and `purgeHistoricalPolishReading()` (targeting `amazon.pl:B00MCJ3180`) if not already run on the live sheet.

### 1.2 Mitigate `LockService` Contention & Apps Script Execution Quotas
- **Eliminate full-tab `O(rows)` rewrites on `products`:** Currently, `writeProducts` rewrites the entire `products` tab and `lookupProducts` scans the full key column under [`LockService.getScriptLock()`](https://developers.google.com/apps-script/reference/lock/lock-service) with `tryLock(15000)` ([Apps Script Lock Reference](https://developers.google.com/apps-script/reference/lock)). As the sheet approaches `TAB_ROW_CAPS` (`20,000` diagnostics, `5,000` reports, `5,000` contributions), full-sheet reads/writes risk hitting the [Google Apps Script `6 min / execution` limit](https://developers.google.com/apps-script/guides/services/quotas) and causing lock timeouts.
  - *Short-term fix:* Cache hot product lookups in `CacheService.getScriptCache()` (similar to `TOKEN_CACHE_SECONDS = 60` and `USDA_CACHE_SECONDS = 21600`) and use `TextFinder` or batched `appendRow` / targeted `getRange()` updates instead of rewriting all rows.
  - *Long-term fix:* Migrate high-churn `products` and `diagnostics` endpoints off Google Sheets to **Cloud Firestore** or **Cloud Run + Cloud SQL/Firestore**, reserving Google Sheets for `reports`, `contributions`, and `weeklyDriftReport()` review.
- **Account for per-owner concurrency limits:** Apps Script enforces a ceiling of [`30` simultaneous executions per user and `1,000` per script](https://developers.google.com/apps-script/guides/services/quotas). Because the web app executes as the script owner, concurrent `autoScoreSearch` bursts across users can saturate the 30-execution limit. Keep client-side `SHARED_PRODUCTS_ALLOWED = false` until batching (`lookupProducts` max batching + client-side `CacheFirst` pacing) or a Cloud Run/Firestore backend is in place.
- **Upgrade `getScriptLock()` to `getUserLock()` for per-account endpoints:** Endpoints scoped to a single signed-in user (`historyGet`, `historyPut`, `historyClear`, and user settings sync) do not need a global script lock. Moving per-user writes to `LockService.getUserLock()` (or partitioning by hashed `sub`) prevents one user's `10,000`-item purchase history sync from blocking another user's requests ([LockService](https://developers.google.com/apps-script/reference/lock/lock-service)).

---

## 2. Google OAuth 2.0 & `chrome.identity` Hardening (`src/options/google-auth.js`)

### 2.1 Pin Extension ID in Local Development & Verify Redirect URIs
- **Keep OAuth consent screen in `In production`:** Ensure the Google Cloud project hosting `483888107675-hofgo4a3uh1g2khv4hja9ci8nhama6tk.apps.googleusercontent.com` has its OAuth consent screen set to **In production** (not `Testing`) so external users do not hit `403 access_denied`.
- **Pin `"key"` in `manifest.json` for local unpacked builds:** Unpacked Chrome extensions derive their extension ID from the local directory path, causing `chrome.identity.getRedirectURL()` to drift between machines (`kimgmdjgfaoccgibnpklgcgillegenpd.chromiumapp.org` vs. `makjklodcnakffeaghipcgenpcipfcpn.chromiumapp.org`). Adding a deterministic `"key"` field to `manifest.json` keeps the extension ID and `https://<id>.chromiumapp.org/` redirect URI constant across dev environments.
- **Maintain cross-browser `launchWebAuthFlow` parity:** `src/options/google-auth.js` correctly uses [`chrome.identity.launchWebAuthFlow`](https://developer.chrome.com/docs/extensions/reference/api/identity) with `openid email profile` scopes, `state` CSRF validation, and `redirectToken` origin/parameter checks, which preserves parity with [Firefox's `identity.launchWebAuthFlow`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/identity/launchWebAuthFlow) (`47e92c5d65dc0d985657412cae182ea41c77185f.extensions.allizom.org`).

### 2.2 Token & Profile Handling Enhancements
- **Consider PKCE (`response_type=code`) for future-proofing:** `google-auth.js` currently uses the OAuth 2.0 implicit flow (`response_type=token`) and keeps the access token in volatile memory only. While safe with strict `redirectToken()` validation, migrating to Authorization Code Flow with PKCE (exchanging the code in the Apps Script or a lightweight token broker if needed, or keeping implicit while `openid email profile` is read-only) aligns with modern OAuth 2.0 best practices.
- **Keep `cleanProfile` allowlist strict:** Continue restricting `picture` URLs to `https://*.googleusercontent.com` and never persisting the OAuth access token to `chrome.storage.local` or `chrome.storage.sync`.

---

## 3. On-Device Google AI (`Prompt API` / Gemini Nano) Integration

### 3.1 Add Chrome Built-in AI as a Zero-Key, Zero-Cost Primary Provider
Currently, `src/worker/ai.js` routes `aiRateIngredients` and `aiReadLabels` exclusively through OpenRouter (`openrouter/free`), which requires users to supply their own API key, grant `https://openrouter.ai/*`, and serialize requests at a `3,500 ms` gap (`GAP_MS`) to avoid `429` rate limits.

Chrome **138+ Stable** exposes the **Prompt API (Gemini Nano)** directly to Chrome Extensions ([Prompt API Documentation](https://developer.chrome.com/docs/ai/prompt-api), [Built-in AI APIs](https://developer.chrome.com/docs/ai/built-in-apis), [Extensions and AI](https://developer.chrome.com/docs/extensions/ai)):
- **Plug directly into `AIR.db.aiRatings`:** Because `src/engine/db/ai-ratings.js` already enforces a closed class list (`CLASSES`: `whole`, `culinary`, `nutrient`, `flavouring`, `sweetener`, `sugar`, `texture`, `preservative`, `colour`, `processing_aid`, `isolate`, `processed`), `MIN_CONFIDENCE = 0.6`, and `parseReply()`, Gemini Nano can act as a drop-in local provider for `aiRateIngredients` without changing `score.js`.
- **Add local OCR post-processing & multilingual normalization:** Pair Chrome's [Built-in AI APIs](https://developer.chrome.com/docs/ai/built-in) (Language Detector + Translator + Prompt API) to clean noisy Tesseract OCR output and normalize non-English ingredient lists across the 21 Amazon locales before scoring.
- **Implementation checklist for `LanguageModel`:**
  1. Check `await LanguageModel.availability(options)` with the **exact same options** (such as `expectedInputs` / `expectedOutputs`) passed to `LanguageModel.create()` and `prompt()` ([Prompt API](https://developer.chrome.com/docs/ai/prompt-api)).
  2. Surface download progress in Settings using `LanguageModel.create({ monitor(m) { m.addEventListener('downloadprogress', e => ...); } })` and handle the [`>= 10 GB` free disk space requirement](https://developer.chrome.com/docs/ai/prompt-api) gracefully (falling back to OpenRouter or rule-only scoring when `unavailable`).
  3. Do **not** add the expired `"aiLanguageModelOriginTrial"` permission to `manifest.json` ([Prompt API](https://developer.chrome.com/docs/ai/prompt-api)); the API is available by default to extensions in Chrome 138+.
  4. Keep the current MV3 `content_security_policy.extension_pages` (`"script-src 'self' 'wasm-unsafe-eval'; object-src 'self'"`) compliant with [MV3 CSP rules](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy) so local Tesseract WASM and Built-in AI operate side-by-side without remote script execution.

### 3.2 Hardening the Existing `src/worker/ai.js` Pipeline
- **Reuse `aiIngredientCache` across providers:** Key `aiIngredientCache` entries by normalized ingredient name (`keyOf(name)`) regardless of whether Gemini Nano or OpenRouter produced the classification, and tag each cached entry with `provider: 'gemini-nano' | 'openrouter'` so users can switch providers without losing cached classifications.
- **Keep `openrouterKey` excluded from sync:** Maintain the current isolation where `openrouterKey` stays strictly in `chrome.storage.local` and is never included in `SETTING_KEYS`, `backupPayload()`, or `chrome.storage.sync`.

---

## 4. `chrome.storage.sync` & Account Backup Hardening (`src/engine/db/prefs.js`)

### 4.1 Current Architecture Strengths
- `toSyncItems` / `fromSyncItems` / `readSync` use a dual-bank (`a` / `b`), chunked (`SYNC_PARTS = 4`, `SYNC_ITEM_BYTES = 7000`) layout with FNV-1a integrity hashes (`partHash`) and an atomic `icBackup` pointer commit, preventing partial-sync corruption across Chrome profiles.
- `SHARING_KEYS` (`sharedProducts`, `shareContributions`, `sendDiagnostics`, `googleAutoSave`, `settingsBackup`, `aiRatings`, `aiLabels`, `useUsda`) are stripped from file imports so shared configs cannot silently enable outbound telemetry.

### 4.2 Recommended Improvements
- **Prune inactive `icBackupAvoid_<device>_<bank>_*` keys:** In `_syncVersion === 3`, each device ID writes its own prefixed chunk keys. Over time, rotating browsers or reinstalling unpacked builds can leave orphaned device chunks consuming `chrome.storage.sync` quota (`102,400` bytes total). When committing a new bank, delete the superseded bank's keys for the current device and prune stale device-prefixed keys not referenced by `icBackup`.
- **Add conflict-resolution timestamping for `googleAutoSave`:** Before `googleAutoSave` pushes a local change to Apps Script, compare the remote `ts` from `parseBackup()` against the local `ts` so a freshly signed-in browser with older cached state prompts the user (`diffSettings()`) instead of overwriting newer Google account settings.

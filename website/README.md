# Ingredient Check website

[Open the web checker](https://ingrediantcheck-website.vercel.app/) · [Search Console](https://search.google.com/search-console?resource_id=https%3A%2F%2Fingrediantcheck-website.vercel.app%2F)

## Customer research

Run `npm run insights` from the linked repository root in a terminal signed in to the owner's Vercel team. It reports 30 days of daily totals, usage events and survey answer counts. For seven days use `npm run insights -- 7`. The Vercel CLI may warn that one secret cannot be pulled. The report only uses the linked private Blob token. Never publish that token. The script only reads counts/.

These are voluntarily shared events and self-selected survey responses. Look at unreadable checks, preferred stores, reasons for using the product and interest in paid features. Clicks do not prove installation. Repeat actions count, and missing consent, bots or simultaneous writes can skew totals. Search Console separately tracks Google queries, clicks and impressions after processing begins.

## Build and test

From the repo root with Node 22.15+ and npm, run:

```sh
npm ci --prefix website
npm install --no-save --no-package-lock --ignore-scripts playwright@1.63.0
npx playwright install chromium
npm run website:check
node scripts/account-check.mjs
```

The browser tests build website/dist, exercise the public pages, compare the samples to the extension, test consent and run virtual passkeys against an in-memory store. The build reads the original food rules from ../src/engine. Keep the module order aligned with manifest.json. Only the dist output and api functions are deployed. Keep canonical links and the sitemap in sync. Update download URLs in install.html when releasing new packages. Screenshots show sample products.

## Operations

Vercel uses main, root website, access to files outside that directory, Node 24, npm run build and dist. Production needs a **private** Blob store linked as BLOB_READ_WRITE_TOKEN and a randomly generated server-only IC_AUTH_SECRET (at least 32 random bytes). Never give preview deployments access to production data. Secret rotation invalidates sign-in sessions. Passkeys are bound to the production hostname. Plan migration before changing domains. Sign-in replaces any previous session. Losing the only passkey loses access.

After a deployment run `npm run website:check -- --url https://ingrediantcheck-website.vercel.app`. Verify an account save, sign-out, sign-in and deletion. Check function errors and Blob operations in Vercel. The burst limiter is per instance. Configure platform limits before a large traffic campaign. For a regression, roll back to the previous healthy deployment in Vercel, keeping the store and Google verification tag intact. Check the sitemap in Search Console after changes.

The site's optional analytics are separate from extension diagnostics. See [website privacy](https://ingrediantcheck-website.vercel.app/privacy#website).

# Third-party SEO, AI-search, schema, marketing, launch, OG-image and extension-listing skills for Ingredient Check (as of 2026-12-12)

All install counts below were read on **2026-12-12** from the skills.sh registry (via `npx -y skills find <query>`, which prints each skill's skills.sh URL, and from skills.sh skill pages). Star counts were read the same day from GitHub repository pages or skills.sh. The GitHub REST API was closed to this session, so stars and commit dates come from the GitHub web pages. Nothing was installed. No search or request named the project, its owner or its domain.

Local facts about the site come from the repository files, read the same day:
- All seven pages already have their own `<title>`, `meta description`, `og:title`, `og:description`, `og:url` and `canonical` (`website/*.html`). The privacy page's description is only 55 characters ("How the Ingredient Check extension handles your data.").
- Every page uses `og:image` = `/img/icon-128.png`, a 128×128 icon. No page has a `twitter:` tag or any JSON-LD.
- There is no `sitemap.xml` and no `llms.txt`. `robots.txt` is `User-agent: * / Allow: /` and has no `Sitemap:` line.
- CSP (`website/vercel.json`): `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'none'; …`.
- The install buttons on `index.html` and `install.html` link to GitHub Releases (`/releases/latest`), not to a store listing. `install.html`'s description reads "which file to download".
- `docs/store-listing/1.19.0.md` says: "This file prepares a reviewable submission; it does not claim a store listing was published."
- `website/README.md` says: "Keep claims on these pages to what `docs/` supports (`STORES.md`, `ACCURACY.md`, `PRIVACY.md`)". Pages are listed in `PAGES` in `scripts/website-check.mjs`.

## Which SEO / AI-SEO / schema / marketing / CRO / copywriting / launch / OG / listing / analytics skills are most installed and best regarded, and which fit this project?

### Takeaway
One repository dominates the field: **coreyhaines31/marketingskills**. It has about 65.9k stars, was last committed on 2026-12-11, is MIT-licensed, and its main skills have 100K–290K installs each. Its `schema`, `seo-audit`, `copywriting`/`copy-editing`, `launch` and `directory-submissions` skills fit this site well and need no paid tools.

Three other projects are worth noting:
- **addyosmani/web-quality-skills `seo`** (62.4K installs) is the best lightweight technical checker. It is Lighthouse-based and needs no keys.
- **AgriciDaniel/claude-seo** (35.6k stars, v2.7.1, 2026-12-01) is the most capable SEO suite, but it is heavy: a Python runtime plus headless Chromium.

No widely used skill exists for Chrome Web Store or AMO **listing optimisation**. The only popular Chrome Web Store skill is about release automation, and the `aso` skills cover the Apple App Store and Google Play only. The official Chrome and Mozilla listing guidance has to serve as the checklist. OG-image skills and privacy-analytics skills have negligible adoption (under 300 installs).

### Cited Findings

#### 1. coreyhaines31/marketingskills (the core marketing suite)
- Repository: 65.9k stars, 9.8k forks, MIT licence, 1,869 commits, 53 skills. Install options include `npx skills add coreyhaines31/marketingskills --skill <name>`, `/plugin marketplace add coreyhaines31/marketingskills` then `/plugin install marketing-skills`, and `claude plugin install marketing-skills@marketingskills` — [GitHub](https://github.com/coreyhaines31/marketingskills)
- Latest commits are dated 2026-12-11, including "fix: small fixes from roadmap triage (2.14.59)" — [GitHub commits](https://github.com/coreyhaines31/marketingskills/commits/main)
- A v2.0 upgrade renamed 17 skills. The current names are `schema`, `cro`, `social`, `launch` and `analytics`. Older names such as `schema-markup`, `page-cro`, `social-content`, `launch-strategy` and `analytics-tracking` still carry separate install counts — [GitHub](https://github.com/coreyhaines31/marketingskills)
- The core skills state no required API keys. Ahrefs, Semrush, DataForSEO and GSC appear only through optional partner integrations (AISA, Manifold). The repo includes `validate-skills.sh`, `scripts/` and `tools/` directories. No framework is assumed — [GitHub](https://github.com/coreyhaines31/marketingskills)
- Install counts on 2026-12-12 (from skills.sh via `npx skills find`):

  | Skill | Installs |
  |---|---|
  | copywriting | 286.5K |
  | seo-audit | 283.8K |
  | marketing-psychology | 199.9K |
  | ai-seo | 188.7K |
  | programmatic-seo | 180.4K |
  | marketing-ideas | 176K |
  | product-marketing | 117.4K |
  | schema | 110.2K |
  | launch | 107.3K |
  | social-content | 67K |
  | page-cro | 57.5K |
  | schema-markup (legacy name) | 55.5K |
  | conversion-tracking | 30.8K |

  Sources: [seo-audit](https://skills.sh/coreyhaines31/marketingskills/seo-audit), [ai-seo](https://skills.sh/coreyhaines31/marketingskills/ai-seo), [schema](https://skills.sh/coreyhaines31/marketingskills/schema), [schema-markup](https://skills.sh/coreyhaines31/marketingskills/schema-markup), [copywriting](https://skills.sh/coreyhaines31/marketingskills/copywriting), [launch](https://skills.sh/coreyhaines31/marketingskills/launch), [page-cro](https://skills.sh/coreyhaines31/marketingskills/page-cro), [social-content](https://skills.sh/coreyhaines31/marketingskills/social-content), [programmatic-seo](https://skills.sh/coreyhaines31/marketingskills/programmatic-seo)
- **seo-audit**
  - First seen 2026-01-19. skills.sh security checks: Gen Agent Trust Hub Pass, Socket Pass, Snyk Warn.
  - Install: `npx skills add https://github.com/coreyhaines31/marketingskills --skill seo-audit`.
  - Checks crawlability and indexing (robots, sitemaps, canonicals, redirects), technical items (Core Web Vitals with a Lighthouse fallback, mobile, HTTPS, URLs), on-page items (titles, descriptions, headings, images, internal links, cannibalisation), content (thin content, E-E-A-T, freshness dates) and authority.
  - Says schema should be checked with browser tools or the Rich Results Test, because static HTML inspection can miss JS-injected markup.
  - No API keys.
  - Source: [skills.sh](https://skills.sh/coreyhaines31/marketingskills/seo-audit)
- **ai-seo**
  - 188.9K installs on its page, first seen 2026-02-19, same security results as seo-audit.
  - Three pillars: Structure (extractable blocks), Authority (citations, statistics, expert attribution) and Presence (third-party mentions, Wikipedia, review sites).
  - Audits 10–20 priority queries. Lists "blocking AI bots" as a common mistake.
  - Names Otterly, Peec and ZipTie for monitoring, or a do-it-yourself monthly audit.
  - Source: [skills.sh](https://skills.sh/coreyhaines31/marketingskills/ai-seo)
- **schema** (v2.0.5)
  - Covers Organization, WebSite, Article, Product, SoftwareApplication, FAQPage, HowTo, BreadcrumbList, LocalBusiness and Event, and multi-type `@graph`.
  - States "Google stopped showing FAQ rich results on May 7, 2026" and that HowTo rich results were retired in September 2023.
  - For static sites it recommends putting JSON-LD in the HTML template. It validates with the Rich Results Test, the Schema.org Validator and Search Console. No framework code.
  - It does **not** warn against fabricated or self-serving `aggregateRating` or reviews.
  - Source: [SKILL.md](https://raw.githubusercontent.com/coreyhaines31/marketingskills/main/skills/schema/SKILL.md)
- **directory-submissions** (v2.2.2)
  - Covers Product Hunt, AlternativeTo, Show HN, G2/Capterra, SourceForge, awesome lists and MCP registries in 13 tiers, with a nine-question readiness gate.
  - Says to use free tiers only and avoid paid submission services.
  - Does **not** mention the Chrome Web Store, AMO or extension directories.
  - Source: [SKILL.md](https://raw.githubusercontent.com/coreyhaines31/marketingskills/main/skills/directory-submissions/SKILL.md)
- **launch** (v2.3.0)
  - Readiness gate: Simple, Lovable, Complete (SLC).
  - ORB channels: owned, rented, borrowed.
  - Five phases: Internal, Alpha, Beta, Early Access, Full. Includes a Product Hunt playbook and checklists.
  - No extension stores are mentioned. No API keys. It names SparkToro, Listen Notes, Introw and Navattic without stating prices.
  - Source: [SKILL.md](https://raw.githubusercontent.com/coreyhaines31/marketingskills/main/skills/launch/SKILL.md)
- **aso** (v2.1.2)
  - Covers the Apple App Store and Google Play **only**, not the Chrome Web Store or Firefox Add-ons.
  - Scores title, subtitle, description, visuals, ratings, metadata and conversion on 0–10 scales, weighted to 100.
  - Uses WebFetch and screenshots, plus an optional read-only App Store Connect CLI. No paid tools are named.
  - Source: [SKILL.md](https://raw.githubusercontent.com/coreyhaines31/marketingskills/main/skills/aso/SKILL.md)
- The repo also lists `copy-editing`, `cro`, `image` ("creating and optimizing marketing images"), `analytics`, `conversion-tracking`, `popups`, `social` and `site-architecture` — [GitHub](https://github.com/coreyhaines31/marketingskills)

#### 2. AgriciDaniel/claude-seo (the full SEO plugin)
- Repository: 35.6k stars, 4.6k forks, MIT licence, 772 commits.
  - Install: `/plugin marketplace add AgriciDaniel/claude-seo`, then `/plugin install claude-seo@agricidaniel-claude-seo`, then `/seo setup`.
  - Manual install: `git clone` plus `bash install.sh`, pinned to v2.7.1.
  - Requires Python 3.11–3.14 and Node. `/seo setup` installs an isolated Python runtime and headless Chromium.
  - Source: [GitHub](https://github.com/AgriciDaniel/claude-seo)
- Latest commits: 2026-12-01 "fix(release): claude-seo v2.7.1 (#561)" and 2026-11-30 "ship claude-seo v2.7.0" — [GitHub commits](https://github.com/AgriciDaniel/claude-seo/commits/main)
- Main commands: `/seo audit|page|technical|sitemap <url | generate>|images|schema|geo|agentic` (the last covers llms.txt, Markdown and WebMCP), plus `|content|hreflang|drift|local|maps|backlinks|ecommerce`. It has 20 sub-agents, Sonnet by default — [GitHub](https://github.com/AgriciDaniel/claude-seo)
- External services, all optional:
  - Google PageSpeed, CrUX, Search Console and GA4 through `/seo google setup`.
  - SE Ranking, Profound, Bing Webmaster and IndexNow, Unlighthouse, and Banana image generation as extensions.
  - Backlink data from Moz, Bing and Common Crawl.
  - A DataForSEO spend-budget guard hook.
  - Source: [GitHub](https://github.com/AgriciDaniel/claude-seo)
- Credentials and DataForSEO spend records stay in `~/.config/claude-seo/` after uninstall. A full `/seo audit` uses noticeably more Claude plan capacity — [GitHub](https://github.com/AgriciDaniel/claude-seo)
- skills.sh installs on 2026-12-12: `seo` 12.3K, `seo-audit` 10.6K, `seo-geo` 9.9K, `seo-schema` 9.7K — [seo](https://skills.sh/agricidaniel/claude-seo/seo), [seo-schema](https://skills.sh/agricidaniel/claude-seo/seo-schema), [seo-geo](https://skills.sh/agricidaniel/claude-seo/seo-geo)

#### 3. addyosmani/web-quality-skills `seo`
- 62.4K installs, 3.2K stars, first seen 2026-01-20. Install: `npx skills add https://github.com/addyosmani/web-quality-skills --skill seo`. Security: Pass, Pass, Warn — [skills.sh](https://skills.sh/addyosmani/web-quality-skills/seo)
- Checks meta and robots tags, canonicals, robots.txt and XML sitemaps (including submission), and JSON-LD templates for Organization, Article, Product, FAQ and Breadcrumb. Also checks hreflang, headings, image SEO, internal links and mobile layout.
- Runs a live Lighthouse SEO and "Agentic Browsing" audit through Chrome DevTools MCP, or falls back to the Lighthouse CLI.
- No framework assumption, no API keys. Open Graph is not mentioned.
- Source: [skills.sh](https://skills.sh/addyosmani/web-quality-skills/seo)

#### 4. Anthropic knowledge-work-plugins `marketing`
- Install: `claude plugin marketplace add anthropics/knowledge-work-plugins`, then `claude plugin install marketing@knowledge-work-plugins`.
- Commands: `/draft-content`, `/campaign-plan`, `/brand-review`, `/competitive-brief`, `/performance-report`, `/seo-audit`, `/email-sequence`.
- It "works with" Slack, Canva, Figma, HubSpot, Amplitude, Notion, Ahrefs, Similarweb, Klaviyo and Supermetrics.
- It is designed mainly for Cowork.
- Source: [GitHub](https://github.com/anthropics/knowledge-work-plugins/tree/main/marketing)
- skills.sh: `seo-audit` has 4.2K installs and the repo has 37.9K stars. First seen 2026-03-13. Security: Pass, Pass, Warn — [skills.sh](https://skills.sh/anthropics/knowledge-work-plugins/seo-audit)
- `seo-ai-visibility` has 604 installs on 2026-12-12 — [skills.sh](https://skills.sh/anthropics/knowledge-work-plugins/seo-ai-visibility). This skill is **not** listed on the plugin's GitHub page as fetched — [GitHub](https://github.com/anthropics/knowledge-work-plugins/tree/main/marketing). The two sources conflict, and the cause is unverified.

#### 5. "SEO-AEO-GEO Ultimate" (oegeyilmaz9/seo-aeo-geo-ultimate)
- Repository: 12 stars, 1 fork, 14 commits, Apache-2.0, "Version 3.3.0", 27 skills.
  - Install: `/plugin marketplace add oegeyilmaz9/seo-aeo-geo-ultimate`, then `/plugin install seo-aeo-geo-ultimate@oegeyilmaz9-skills`.
  - Ships Python scripts such as `install_runtime.py` and `verify_live_release.py`.
  - Claims "no MCP servers, hooks, background monitors, credentials, telemetry, or automatic network actions".
  - Calls llms.txt a "low-cost future-readiness layer rather than a ranking requirement".
  - Source: [GitHub](https://github.com/oegeyilmaz9/seo-aeo-geo-ultimate)
- It is listed as a free 27-skill suite on agensi.io — [agensi.io](https://www.agensi.io/skills/seo-aeo-geo-ultimate-27-skill-suite)

#### 6. Bright Data `seo-audit`
- 1.9K installs, 273 stars, first seen 2026-04-26. Install: `npx skills add https://github.com/brightdata/skills --skill seo-audit`.
- Security: **Gen Agent Trust Hub Fail**, Snyk Warn.
- Requires the `bdata` CLI, which is installed with a curl script and needs `bdata login`.
- Pages and queries are routed through Bright Data's rendering and search services.
- Source: [skills.sh](https://skills.sh/brightdata/skills/seo-audit)
- Note: it is already present in this session as `brightdata-plugin:seo-audit` (local skill listing). coreyhaines31's `seo-audit` and `copywriting` also appear installed: their descriptions match.

#### 7. Other SEO and GEO skills seen in the registry (not examined in depth)
- Installs on 2026-12-12:
  - iannuttall/seo@seo: 63.1K
  - resciencelab/opc-skills@seo-geo: 61.3K
  - firecrawl/firecrawl-workflows@firecrawl-seo-audit: 32.6K
  - affaan-m/ecc@seo: 12.9K
  - sanity-io/agent-toolkit@seo-aeo-best-practices: 8.3K
  - every-app/open-seo@seo-audit: 6.9K
  - squirrelscan/skills@seo-audit: 5.6K
  - aaron-he-zhu/seo-geo-claude-skills@schema-markup-generator: 5K
  - zubair-trabzada/geo-seo-claude@geo-llmstxt: 1.7K
  - zubair-trabzada/geo-seo-claude@geo: 1.4K
  - Sources: [iannuttall seo](https://skills.sh/iannuttall/seo/seo), [opc seo-geo](https://skills.sh/resciencelab/opc-skills/seo-geo), [firecrawl](https://skills.sh/firecrawl/firecrawl-workflows/firecrawl-seo-audit), [geo-llmstxt](https://skills.sh/zubair-trabzada/geo-seo-claude/geo-llmstxt)

#### 8. Chrome Web Store, AMO and ASO skills
- Chrome Web Store, installs on 2026-12-12:
  - brianlovin/agent-config@chrome-webstore-release-blueprint: 2.8K
  - samber/developer-platform-skills@chrome-web-store-playbook: 28
  - iannuttall/skills@chrome-webstore-release-blueprint: 8
  - shineforever/…@chrome-webstore-policy-review: 4
  - crper/agent-skills@chrome-web-store-submission: 2
  - Sources: [brianlovin](https://skills.sh/brianlovin/agent-config/chrome-webstore-release-blueprint), [samber](https://skills.sh/samber/developer-platform-skills/chrome-web-store-playbook)
- **chrome-webstore-release-blueprint**
  - 381 stars, first seen 2026-02-18, all three security checks pass.
  - Covers "Chrome Web Store release automation from scratch": dashboard setup, repo scripts and workflows, uploading secrets through `gh`, and polling for PUBLISHED or PENDING_REVIEW.
  - Says nothing about titles, descriptions, screenshots or keywords.
  - Source: [skills.sh](https://skills.sh/brianlovin/agent-config/chrome-webstore-release-blueprint)
- Firefox: no listing or AMO skill found. Top results were debugging and devtools skills with under 70 installs, e.g. codeatcode/oss-ai-skills@firefox-extension at 36 — [skills.sh](https://skills.sh/codeatcode/oss-ai-skills/firefox-extension)
- ASO, installs on 2026-12-12: dpearson2699/swift-ios-skills 3.4K, sickn33/agentic-awesome-skills 1.9K, alirezarezvani/claude-skills 942. All are app-store oriented — [skills.sh](https://skills.sh/dpearson2699/swift-ios-skills/app-store-optimization), [skills.sh](https://skills.sh/alirezarezvani/claude-skills/app-store-optimization)

#### 9. OG and social-card image skills
- **stevysmith/og-image-skill `og-image`**
  - 238 installs, 106 stars, first seen 2026-01-27, all security checks pass.
  - Detects the framework from `package.json` (Next.js, Vite, Astro, Remix), reads the Tailwind config and design tokens, creates an `/og-image` page, screenshots it, and sets meta tags.
  - The skill page states no image size.
  - Source: [skills.sh](https://skills.sh/stevysmith/og-image-skill/og-image)
- Others, installs on 2026-12-12: andrelandgraf/fullstackrecipes@og-image-generation 253, richtabor/agent-skills@og-images 65, html2png/skills@og-image 42, illyism/seo-skills@seo-blog-images 1.1K — [skills.sh](https://skills.sh/andrelandgraf/fullstackrecipes/og-image-generation), [skills.sh](https://skills.sh/html2png/skills/og-image)

#### 10. Copywriting, launch and privacy-analytics alternatives
- Copywriting, installs on 2026-12-12: miqdadbadjuber/anti-slop@antislop-copywriting 13.9K, samber/cc-skills@copywriting-hooks 7.2K, samber/cc-skills@copywriting-cta 5.8K, kostja94/marketing-skills@copywriting 4.2K — [skills.sh](https://skills.sh/miqdadbadjuber/anti-slop/antislop-copywriting)
- Product Hunt, installs on 2026-12-12: resciencelab/opc-skills@producthunt 2.8K, ognjengt/founder-skills@product-hunt-launch-plan 1.4K, kostja94/marketing-skills@product-hunt-launch 1.2K — [skills.sh](https://skills.sh/ognjengt/founder-skills/product-hunt-launch-plan)
- Privacy analytics, installs on 2026-12-12: mukul975/privacy-data-protection-skills@designing-privacy-preserving-analytics 43, moh-obaida/readyvibe-skills@analytics-privacy 25 — [skills.sh](https://skills.sh/mukul975/privacy-data-protection-skills/designing-privacy-preserving-analytics)
- Some counts look odd:
  - Three autonnel/autonnel-skills skills sit at 158.8K–161.3K each.
  - At least seven different `*/superpowers` repos each list `app-store-screenshots` and `landing-page-design` at 42K–74K installs.
  - Sources: [autonnel](https://skills.sh/autonnel/autonnel-skills/landing-page-conversion-audit), [101-skills](https://skills.sh/101-skills/superpowers/app-store-screenshots)

### Inferences

**Ratings and first tasks** (my judgement, based on the findings above):

| Skill | Rating | Concrete first task here | Conflicts / trust notes |
|---|---|---|---|
| coreyhaines31 `schema` | **Adopt** | Add one static `<script type="application/ld+json">` `@graph` to `index.html` with WebSite + SoftwareApplication (`applicationCategory: "BrowserApplication"`, `operatingSystem: "Chrome, Firefox"`, `offers.price: 0`, existing description, screenshot). Add no `aggregateRating` until real store ratings exist. Extend `scripts/website-check.mjs` to JSON-parse the block. | The skill doesn't guard against invented ratings; add that rule yourself. FAQPage gives no Google rich result after 2026-05-07. |
| coreyhaines31 `seo-audit` (already installed) | **Adopt** | Audit the seven pages. Expected fixes: add `sitemap.xml` (seven clean URLs) and a `Sitemap:` line in robots.txt, lengthen the privacy description, add `twitter:card`, `og:image:width/height/alt`, check alt text on the WebP screenshots. | Its "verify schema in a browser" warning doesn't apply: JSON-LD here would be static. |
| addyosmani/web-quality-skills `seo` | **Adopt** | Run a Lighthouse SEO/Agentic Browsing pass against a local preview using the preinstalled Chromium. | Needs Lighthouse CLI or Chrome DevTools MCP. Snyk "Warn". |
| coreyhaines31 `copywriting` (installed) + `copy-editing` | **Trial** | Rewrite the index hero, the 132-character Chrome Web Store summary and a longer AMO summary (up to 250 characters). Check against `docs/ACCURACY.md`, `STORES.md` and the language-honesty table, then pass through the installed `stop-slop`/`humanizer`. | Benefit-led copy can drift into health claims. Keep "not health or allergy advice" and the "best on English US/UK/CA/AU labels" wording. |
| coreyhaines31 `ai-seo` | **Trial** | Make FAQ and scoring answers extractable and dated, cite the accuracy evidence, confirm robots.txt allows AI crawlers (it allows all). | Its "statistics/authority" advice must use only numbers `docs/` supports. Monitoring tools (Otterly, Peec, ZipTie) are third-party. |
| coreyhaines31 `launch` + `directory-submissions` | **Trial** (once the store listings are live) | Plan the launch across owned (site, GitHub), rented (Chrome Web Store, AMO, Reddit) and borrowed channels. Submit to AlternativeTo, Show HN and Product Hunt with fair positioning. | Neither covers extension stores; pair with the official Chrome and Mozilla checklists. |
| coreyhaines31 `cro`/`page-cro` | **Trial** | Review `install.html`. The biggest friction is that installing means downloading a GitHub release, not a one-click store install. | Skip any popup, urgency or `offers` tactics: a free, privacy-led tool should not use them. |
| coreyhaines31 `aso` | **Assess** | Adapt its 0–10 scoring rubric to a Chrome Web Store/AMO listing review. | App Store/Play only. |
| AgriciDaniel/claude-seo | **Trial** (one-off, sandboxed) | Run `/seo page`, `/seo schema` and `/seo sitemap generate` against a local preview (e.g. `npx serve`, which handles clean URLs; `python3 -m http.server` does not). Use `/seo agentic` to judge llms.txt. | Heavy: Python runtime plus Chromium, bash installer, optional Google APIs, Moz/Bing/Common Crawl calls, credentials left in `~/.config`. Most sub-skills (local, maps, ecommerce, backlinks) are irrelevant to a seven-page site. |
| coreyhaines31 `programmatic-seo` | **Skip** | (none) | Template pages at scale would create thin pages and push unsupported per-product claims. |
| coreyhaines31 `analytics`, `conversion-tracking`, `popups` | **Skip** | (none) | Pixels, GA4 and tag scripts break `script-src 'none'` and the privacy positioning. |
| Anthropic knowledge-work `marketing` | **Skip** (Assess only if already on Cowork with Ahrefs/Similarweb) | (none) | Its value depends on paid connectors. It duplicates coreyhaines31 and has low installs (4.2K). |
| SEO-AEO-GEO Ultimate | **Skip** (Assess later) | (none) | 12 stars and 14 commits: unproven. Its Python install runtime is overkill for seven pages. |
| Bright Data `seo-audit` (installed) | **Skip** for this site | (none) | Gen Agent Trust Hub **Fail**, routes pages through a third party, and JS rendering adds nothing to a no-JS site. |
| brianlovin `chrome-webstore-release-blueprint` | **Assess** (later) | Only if Chrome Web Store uploads are to be automated. | Needs Chrome Web Store API credentials in CI. That clashes with CLAUDE.md's rule that `release.yml` "installs and downloads nothing", and with its pinned-action and `--ignore-scripts` rules. Not a listing-growth tool. |
| stevysmith `og-image` | **Skip** | (none) | Assumes `package.json`, a framework and Tailwind; the site has none. |
| zubair-trabzada `geo-llmstxt` and other llms.txt skills | **Skip** | (none) | Hand-write `llms.txt` if wanted. Google says it is not used (see question 3). |
| Privacy-analytics skills (43 and 25 installs) | **Skip** | (none) | Negligible adoption. Use store-side UTM measurement instead (see question 3). |

Further inferences:
- The best OG-image route is to hand-build one 1200×630 HTML card and render it once to a PNG with the repo's pinned Playwright and the preinstalled Chromium. Commit it to `website/img/`. Nothing then runs on the site.
- Install counts are a weak quality signal. The `superpowers` mirrors and autonnel clusters look like copies or inflated counts. Only coreyhaines31, addyosmani and AgriciDaniel combine high installs, many stars and 2026 commits.
- The largest growth lever is not a skill: it is publishing the Chrome Web Store and AMO listings and pointing the site's install buttons at them. Store ranking uses ratings and installs versus uninstalls (question 2), which GitHub-release installs do not feed.

### Gaps
- No last-commit date was found for addyosmani/web-quality-skills, brianlovin/agent-config, brightdata/skills or stevysmith/og-image-skill. Their skills.sh pages showed only "first seen", and the GitHub API was blocked.
- The licence was not verified for web-quality-skills, agent-config, brightdata/skills, og-image-skill or knowledge-work-plugins.
- Several popular skills were not examined: iannuttall/seo (63.1K), resciencelab seo-geo (61.3K), firecrawl seo-audit (likely needs a Firecrawl key, unverified) and sanity-io seo-aeo-best-practices.
- Not read: the full text of coreyhaines31 `copy-editing`, `cro`, `image` and `social`, and their current install counts under the v2 names.
- samber `chrome-web-store-playbook` (28 installs) was not read. It may be the only listing-focused Chrome Web Store skill.
- No weekly install trends: skills.sh pages showed totals only.
- It is unverified whether coreyhaines31's partner monitoring tools (Otterly, Peec, ZipTie) are paid.

## For each skill: what it checks/produces, paid tools or keys, framework assumptions, and what it would change on this site or listing

### Takeaway
None of the recommended skills (coreyhaines31 schema, seo-audit, ai-seo, copywriting, launch and directory-submissions; addyosmani seo) needs a paid tool, an API key or a JS framework. claude-seo needs a local Python and Chromium runtime, and its Google, SE Ranking and Profound links are optional. Bright Data needs its own CLI and account. og-image needs a framework.

The site already has good per-page titles, descriptions and canonicals. It lacks:
- a sitemap and a `Sitemap:` line in robots.txt
- JSON-LD
- a real 1200×630 share image
- Twitter card tags
- a fuller privacy description

The store listing work should follow Chrome and Mozilla's own rules: 132- and 250-character summaries, 1280×800 screenshots, no keyword stuffing, no superlatives.

### Cited Findings
- **Requirements by skill.** These repeat the cards above:
  - coreyhaines31 core skills: no required keys; paid data only through optional partners — [GitHub](https://github.com/coreyhaines31/marketingskills)
  - claude-seo: Python 3.11–3.14, Node and headless Chromium; Google APIs optional; SE Ranking, Profound and Bing are bring-your-own extensions — [GitHub](https://github.com/AgriciDaniel/claude-seo)
  - addyosmani `seo`: Lighthouse through Chrome DevTools MCP or the CLI, no keys — [skills.sh](https://skills.sh/addyosmani/web-quality-skills/seo)
  - Bright Data: `bdata` CLI plus login — [skills.sh](https://skills.sh/brightdata/skills/seo-audit)
  - og-image: framework detected from `package.json` — [skills.sh](https://skills.sh/stevysmith/og-image-skill/og-image)
  - knowledge-work marketing: designed to work with Ahrefs, Similarweb, HubSpot and other connectors — [GitHub](https://github.com/anthropics/knowledge-work-plugins/tree/main/marketing)
- **Chrome Web Store listing rules:**
  - Summary of 132 characters or less, plain text. Avoid superlatives ("greatest", "fastest") and references to competitors.
  - Description: an overview paragraph plus a short feature list. Keyword spam can get an item suspended.
  - Screenshots: at least one, preferably five, at 1280×800 or 640×400, full bleed, minimal text, showing the latest version.
  - Small promo tile 440×280. Marquee 1400×560. No "Editor's Choice" or "Number One" style claims.
  - Ranking uses ratings and usage statistics (downloads compared with uninstalls over time).
  - Fill in the website and support URLs.
  - Source: [Chrome for Developers](https://developer.chrome.com/docs/webstore/best-listing)
- **AMO listing rules** (page last updated 2019-03-18):
  - Summary limited to 250 characters.
  - Screenshots at 1280×800 or a 1.6:1 ratio. Keep text out of the images.
  - Up to two categories. Use tags; forced keywords "don't improve search ranking".
  - Provide a homepage, support email and support page, and a privacy policy if personal data is used.
  - Localize the listing per supported language.
  - Ask for reviews only after users have had time with the add-on; never pre-fill ratings.
  - Source: [Firefox Extension Workshop](https://extensionworkshop.com/documentation/develop/create-an-appealing-listing/)
- **SoftwareApplication rich results:**
  - `name` is required, and one of `aggregateRating` or `review` must be included.
  - "If the app is available without payment, set `offers.price` to `0`".
  - `BrowserApplication`, `ShoppingApplication`, `HealthApplication` and `UtilitiesApplication` are among the 22 listed `applicationCategory` values.
  - Source: [Google Search Central](https://developers.google.com/search/docs/appearance/structured-data/software-app)
- **FAQ rich results:** Google's FAQPage documentation records "Deprecating the FAQ rich result feature" (2026-05-08), saying it "will no longer appear in Google Search results starting May 7, 2026", and "Removing documentation for the FAQ rich result feature" (2026-06-15) — [Google Search Central](https://developers.google.com/search/docs/appearance/structured-data/faqpage)
- **The repo's own listing checklist** already matches Chrome's specs: 1280×800 screenshots, 440×280 tile, 1400×560 marquee, summary taken from `appDescription` with the 132-character cap, "Do not invent promo images". It also has a language-honesty table and the line "Do not claim 'works equally on all Amazon grocery stores'" — `docs/store-listing/README.md` (local)

### Inferences
**What each adopted skill would change here:**
- **schema:** one JSON-LD block on `index.html`, perhaps a WebSite/Organization block site-wide, and BreadcrumbList on detail pages.
  - Without genuine ratings, SoftwareApplication cannot earn the Google rich result, so its value is entity description for search and AI systems. That benefit is plausible but unmeasured.
  - Once the store listings have real ratings, an `aggregateRating` could be added only if it mirrors them truthfully and is kept current. Even so, the site does not host those reviews; check Google's review-snippet policy first (not verified here).
- **seo-audit / web-quality `seo`:**
  - Add `website/sitemap.xml` and a `Sitemap:` line in robots.txt, and register the new file in `scripts/website-check.mjs` if that script checks files.
  - Add `twitter:card=summary_large_image`, `og:image:width/height/alt`, and a 1200×630 `og:image` that replaces `icon-128.png` on all seven pages.
  - Lengthen the privacy page description (55 characters now).
  - Check H1/H2 order and screenshot alt text.
- **ai-seo:** short definition-first answers on `faq.html` and `scoring.html`, visible "last updated" dates, and links to the accuracy evidence.
- **copywriting:** sharper hero copy and store summaries. Chrome's ban on superlatives and keyword spam already lines up with the project's claim discipline.
- **AMO opportunity:** the 250-character AMO summary can say more than the 132-character Chrome Web Store summary. AMO allows localized listings, and the extension already ships a `de` locale.
- **launch / directory-submissions / page-cro:** the main changes are off-site. Publish the store listings, switch the CTAs from GitHub Releases to the stores, then launch.

### Gaps
- Google's review-snippet and self-serving-review rules were not fetched. Whether store ratings may be mirrored in on-site `aggregateRating` is unverified.
- The minimum or recommended `og:image` size per platform (Facebook, X, LinkedIn, Slack) was not fetched. 1200×630 is the brief's target, not sourced here.
- Whether `scripts/website-check.mjs` would need changes for `sitemap.xml` or JSON-LD was not inspected beyond confirming that no test greps for `<script>` in `website/`.

## Which recommendations conflict with the no-JS, no-tracking and supportable-claims constraints, and how to apply the rest (including whether CSP blocks JSON-LD)

### Takeaway
JSON-LD is compatible with `script-src 'none'`. In the HTML "prepare the script element" algorithm, a `<script>` whose type is not a JavaScript MIME type (such as `application/ld+json`) is a data block. The algorithm returns at step 15, before the CSP inline check at step 23, so no CSP change, hash or nonce is needed.

The real conflicts are these:
- analytics and pixel skills and Vercel Web Analytics, which all need a client script
- popups and urgency or offer tactics
- programmatic page generation
- fabricated ratings in schema
- AI-SEO "statistics and authority" advice that could tempt unsupported health claims
- treating llms.txt as a ranking lever: Google says it is not used

Installs can be measured without any site script, by adding UTM parameters to links that point at the store listings.

### Cited Findings
- **The HTML spec on data blocks:**
  - Step 15 of "prepare the script element": "Otherwise, return. (No script is executed, and el's type is left as null.)" This applies to types that are not classic, module, importmap or speculationrules.
  - Step 23, the "Should element's inline behavior be blocked by Content Security Policy?" check, comes later, so data blocks never reach it.
  - The spec also says: "Setting the attribute to any other value means that the script is a data block, which is not processed by the user agent."
  - Source: [WHATWG HTML Standard, scripting](https://html.spec.whatwg.org/multipage/scripting.html)
- MDN's `script-src` page documents that `script-src 'none'` blocks executable scripts. It does not discuss data blocks — [MDN](https://developer.mozilla.org/docs/Web/HTTP/Headers/Content-Security-Policy/script-src)
- **Vercel Web Analytics** on plain HTML requires an inline `<script>window.va = …</script>` and `<script defer src="/<unique-path>/script.js"></script>`. It then sends a Fetch/XHR request to `/<unique-path>/view`. Docs last updated 2026-06-08 — [Vercel docs](https://vercel.com/docs/analytics/quickstart)
- **Chrome Web Store measurement:**
  - The Developer Dashboard's Impressions tab breaks store page views down by `utm_source`, `utm_medium` and `utm_campaign`.
  - Optionally, the store listing can be linked to a Google Analytics property, with two-month retention and de-identification, and installs marked as conversions.
  - Sources: [Chrome for Developers: GA with the Chrome Web Store](https://developer.chrome.com/docs/webstore/google-analytics), [Chrome blog: CWS analytics revamp](https://developer.chrome.com/blog/cws-analytics-revamp)
- **AMO measurement:** standard UTM parameters on listing-page links appear as sources on the download dashboard, each value capped at 40 characters. Installs from `.xpi` downloads outside the listing page are not counted — [Firefox Extension Workshop](https://extensionworkshop.com/documentation/manage/monitoring-extension-usage-statistics)
- **llms.txt and Google:**
  - Google says llms.txt files "won't help or hurt" search rankings — [Search Engine Land](https://searchengineland.com/google-says-llms-txt-files-wont-harm-or-help-your-search-rankings-480264)
  - Trade press reports that Google's 2026 generative-AI guide "mythbusts" llms.txt as not needed for AI Overviews or AI Mode — [Search Engine Journal](https://www.searchenginejournal.com/what-googles-new-ai-guide-actually-debunks-and-what-it-doesnt/575497/)
  - Earlier: "No AI system currently uses LLMs.txt" (John Mueller, 2025) — [Search Engine Roundtable](https://www.seroundtable.com/google-llms-txt-39607.html)
  - Secondary sources only; Google's own page was not fetched.
- **Ahrefs on llms.txt:** "We Analyzed 137K Sites: 97% of llms.txt Files Never Get Read" (title only; methodology not read) — [Ahrefs](https://www.ahrefs.com/blog/llmstxt-study/)
- **FAQ rich results** ended on 2026-05-07 — [Google Search Central](https://developers.google.com/search/docs/appearance/structured-data/faqpage)
- coreyhaines31 `schema` has no guidance against fake or self-serving reviews — [SKILL.md](https://raw.githubusercontent.com/coreyhaines31/marketingskills/main/skills/schema/SKILL.md)
- Chrome forbids misleading status claims ("Editor's Choice", "Number One"), superlatives and keyword spam in listings — [Chrome for Developers](https://developer.chrome.com/docs/webstore/best-listing)

### Inferences
- **Conflicts to reject:**
  - coreyhaines31 `analytics`, `conversion-tracking` and `popups`, and claude-seo's GA4 link: all add client scripts or tracking.
  - Vercel Web Analytics: would need `script-src` relaxed, which breaks the site's "no JS" promise.
  - `programmatic-seo`: thin pages, and per-product or brand claims the docs cannot support.
  - `offers` and urgency CRO patterns.
  - Any `aggregateRating` or `review` not taken verbatim from real store data.
  - Bright Data's third-party rendering.
- **Apply with guards:**
  - ai-seo: add only "statistics/citations" that already exist in `docs/ACCURACY.md`. Never health-outcome claims.
  - copywriting: keep the "not health or allergy advice" line and the language-honesty wording.
  - Schema `description` fields should reuse the existing meta descriptions, so claims stay in one reviewed place.
- **Measure without a script:** once the store listings exist, link the site's install buttons to them with `?utm_source=website&utm_medium=<page>&utm_campaign=<release>`, keeping each value under 40 characters for AMO. Read the results in the Chrome Web Store Impressions tab and the AMO sources dashboard.
  - The site stays script-free.
  - Leave the Chrome Web Store Google Analytics opt-in off: the UTM breakdown already exists without it, and the opt-in adds Google Analytics to the store listing.
  - GitHub release asset download counts could cover the interim period. They are exposed by the GitHub releases API (known, not verified this session).
- **JSON-LD and CSP:** since data blocks are not processed, the JSON-LD block needs no `'unsafe-inline'`, hash or nonce. Search engines read it from the HTML whatever the CSP says. Keep it valid JSON: a parse error is silent in the browser, which is why a JSON-parse check in `website-check.mjs` would be worthwhile.
- **llms.txt** is optional, cheap and harmless. If added, hand-write a short file that links the seven pages and the key docs. Do not install a skill for it, and do not expect Google traffic from it.

### Gaps
- No browser-vendor or W3C CSP text explicitly naming `application/ld+json` was found. The conclusion rests on the WHATWG algorithm's step order and the spec's data-block definition, which together are sufficient.
- Not checked: whether Vercel offers server-side, script-free page analytics such as log drains on the current plan.
- Google's primary "optimizing for generative AI features" guide was not fetched. The llms.txt position is from trade press quoting Google.

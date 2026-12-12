# Installed and catalog agent skills: rated inventory for Ingredient Check

Researched 2026-12-12. Read-only: nothing in the repository was changed and no skill script was run. Local sources are cited by path.
`$PS` = `/root/.claude/plugins/synced/0a93bd54-b882-4c48-a21b-16a7823b326c_12be281b-fc42-42d2-b846-eba9cd8ca789`; `$AS` = `/root/.claude/skills/synced/0a93bd54-b882-4c48-a21b-16a7823b326c_12be281b-fc42-42d2-b846-eba9cd8ca789`; `$R` = `/home/user/ingrediant_check`.
Ratings: **Adopt** (use now), **Trial** (one run on a named task), **Assess** (maybe later), **Skip** (irrelevant or conflicts). Surfaces: **W** = website/, **U** = extension UI pages (src/options/), **L** = Chrome Web Store / AMO listing and screenshots, **E** = engineering (tests, security, CI, release).

## What does each available skill or plugin do, which surface does it apply to, and how is it rated?

### Takeaway
About 150 skills are reachable. Roughly 15 are worth using now or trying once. For the website: `seo-audit` (standalone), `web-design-guidelines` and `copywriting`. For the extension UI: `web-design-guidelines`, `uiuxpromax`, `dataviz`, and the catalog Design plugin's `accessibility-review`. For engineering: superpowers' verify, debug and TDD skills, built-in `code-review`, and `claude-security`, with `securitymaxxing:llm` and `:secrets` for targeted runs. The rest duplicate these, conflict with the no-JS / no-framework / no-dependency rules, need paid accounts, or have nothing to do with this project.

### Cited Findings

#### Project facts that the ratings depend on
- The website is seven static pages plus `styles.css`, `robots.txt`, `vercel.json` and `img/`. There is no `sitemap.xml`, no `404.html` and no web manifest — [ls of $R/website](file:///home/user/ingrediant_check/website)
- `robots.txt` is only `User-agent: *` / `Allow: /`, with no `Sitemap:` line — [$R/website/robots.txt](file:///home/user/ingrediant_check/website/robots.txt)
- Every page uses `og:image` = `img/icon-128.png`, the 128 px icon, not a 1200×630 card. No page has a `twitter:` meta tag or JSON-LD. `canonical`/`og:url` point at a `*.vercel.app` project domain. The home page `<title>` is only the brand name — [$R/website/index.html](file:///home/user/ingrediant_check/website/index.html) and grep of all `website/*.html`
- The README says the canonical/social metadata and listing `/privacy` URL must move to the final domain once one is chosen, and that "No live URL is invented or claimed by this source-only setup" — [$R/website/README.md](file:///home/user/ingrediant_check/website/README.md)
- The CSP is `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'none'; … form-action 'none'; frame-ancestors 'none'`, and `vercel.json` sets no `Cache-Control` headers — [$R/website/vercel.json](file:///home/user/ingrediant_check/website/vercel.json)
- `scripts/website-check.mjs` asserts `!state.scripts`, where `scripts: document.scripts.length`, so any `<script>` element fails CI, a JSON-LD data block included. Its local server also returns 404 for any file outside `index.html`, the six PAGES, `styles.css`, `robots.txt` and `img/*.webp|png`, so a new `sitemap.xml` or `404.html` also needs a checker change — [$R/scripts/website-check.mjs lines 25, 45–51](file:///home/user/ingrediant_check/scripts/website-check.mjs)
- The HTML standard defines a `<script>` with a non-JavaScript MIME type as a data block, "not processed by the user agent, but instead by author script or other tools" — [WHATWG HTML, scripting](https://html.spec.whatwg.org/multipage/scripting.html)
- An earlier UI round "applies the uploaded UI UX Pro Max skill's minimalist layout, progressive disclosure, responsive layout, and accessibility guidance" and "keeps its existing semantic green theme and system fonts. No remote assets or runtime dependencies are introduced" — [$R/docs/UI-DESIGN.md](file:///home/user/ingrediant_check/docs/UI-DESIGN.md)
- The store-listing checklist asks for screenshots at 1280×800 or 640×400, an optional 440×280 small promo tile and an optional 1400×560 marquee. It says "Do not invent promo images", and it has a language-honesty table that limits claims — [$R/docs/store-listing/README.md](file:///home/user/ingrediant_check/docs/store-listing/README.md). The existing `docs/screenshots/*.png` are 708–720 px wide (e.g. 720×586), not listing size (read from PNG headers).
- Chrome Web Store: the icon is 128×128, with at least one and ideally five screenshots at 1280×800 or 640×400. The small promo tile is 440×280, and listings without one are shown after those that have one. The marquee is 1400×560. Screenshots should "show the actual user experience" — [Chrome for Developers: Web Store images](https://developer.chrome.com/docs/webstore/images)
- The extension UI pages are `popup.html`, `options.html`, `sidepanel.html`, `welcome.html`, `history.html` (charts in `history-dashboard.js`), `report.html`, `library.html` and `sorted.html`, styled by `ui.css` and `simple-ui.css` — [ls $R/src/options](file:///home/user/ingrediant_check/src/options)
- The opt-in AI feature lives in `src/worker/ai.js` and `src/engine/db/ai-ratings.js` (OpenRouter). Google sign-in code is in `src/options/google-auth.js` — [$R/CLAUDE.md](file:///home/user/ingrediant_check/CLAUDE.md), grep of `src/`
- CI workflows (`test.yml`, `release.yml`) use only SHA-pinned `actions/checkout` and `actions/setup-node`, with no AI-agent action — [$R/.github/workflows](file:///home/user/ingrediant_check/.github/workflows)
- Environment: Node v22.23.5. `/opt/pw-browsers/chromium` → `chromium-1243`. Python Playwright is not installed (`ModuleNotFoundError`), and `agent-browser` and `bdata` are not on PATH (shell checks this session).

#### Rated inventory: installed skills active in this session

| Skill (source) | What it actually does | Surface | Rating | Basis |
|---|---|---|---|---|
| `seo-audit` (standalone; marketingskills v2.2.1, account upload) | Technical and on-page SEO checklist: robots, XML sitemap, canonicals, hreflang, titles, meta, schema detection caveats. Points to sibling skills `schema`, `ai-seo` and `programmatic-seo`, which are **not installed** | W | **Adopt** | [$PS/seo-audit/skills/seo-audit/SKILL.md](file://$PS/seo-audit/skills/seo-audit/SKILL.md) |
| `brightdata-plugin:seo-audit` (Bright Data v1.8.0) | Same audit, but every finding must come from `bdata scrape`/`bdata search`. Needs `curl … cli.brightdata.com/install.sh` and `bdata login` | W | **Skip** (Assess one `site:` check after launch) | [$PS/bd39dcc3-…/skills/seo-audit/SKILL.md](file://$PS/bd39dcc3-beff-421e-9fed-dd356d18d304/skills/seo-audit/SKILL.md) |
| `web-design-guidelines` (Vercel v1.0.0) | Fetches Vercel's Web Interface Guidelines from raw.githubusercontent.com at run time and reports `file:line` violations | W, U | **Adopt** | [$PS/web-design-guidelines/…/SKILL.md](file://$PS/web-design-guidelines/skills/web-design-guidelines/SKILL.md) |
| `uiuxpromax` | Local Python BM25 search over 119 UX rules, palettes, fonts and charts, plus a priority table (accessibility first). Already used on this repo | U, W | **Trial** | [$PS/uiuxpromax/…/SKILL.md](file://$PS/uiuxpromax/skills/uiuxpromax/SKILL.md); [$R/docs/UI-DESIGN.md](file:///home/user/ingrediant_check/docs/UI-DESIGN.md) |
| `frontend-design` (Anthropic v1.1.1) | Opinionated art direction: a token plan, then a critique of "AI-default" looks such as cream and terracotta, the SaaS card kit and all-caps eyebrows | W | **Trial** (website only, scoped) | [$PS/2ca4e30e-…/skills/frontend-design/SKILL.md](file://$PS/2ca4e30e-2482-4c94-8644-6c26adf27391/skills/frontend-design/SKILL.md) |
| `design` (claudekit v2.1.0) | Brand, tokens, logo generation (Gemini, Atlas Cloud, MuAPI), banners, social photos rendered from HTML to PNG with headless Chrome. Sends UI work to `uistyling` | L, W | **Assess** | [$PS/design/skills/design/SKILL.md](file://$PS/design/skills/design/SKILL.md) |
| `uistyling` (claudekit) | shadcn/ui + Radix + Tailwind, for React frameworks | — | **Skip** (conflicts) | [$PS/uistyling/…/SKILL.md](file://$PS/uistyling/skills/uistyling/SKILL.md) |
| `copywriting` (marketingskills v2.3.1) | Conversion copy. "Diagnose the situation first" so good existing copy is kept. Bundles `ai-tells.md` | W, L | **Trial** | [$PS/copywriting/…/SKILL.md](file://$PS/copywriting/skills/copywriting/SKILL.md) |
| `stop-slop` | Absolute prose rules: no adverbs, no passive voice, no em dashes, score below 35/50 means revise | W, L | **Assess** | [$PS/stop-slop/…/SKILL.md](file://$PS/stop-slop/skills/stop-slop/SKILL.md) |
| `humanizer` v3.1.0 | Removes clustered AI-prose signs; aimed at essays and application materials | — | **Skip** (overlap) | [$PS/humanizer/…/SKILL.md](file://$PS/humanizer/skills/humanizer/SKILL.md) |
| `webapp-testing` (Anthropic) | Python Playwright scripts plus a `with_server.py` helper | W, U | **Assess** | [$PS/webapp-testing/…/SKILL.md](file://$PS/webapp-testing/skills/webapp-testing/SKILL.md) |
| `agent-browser` (hidden) | Stub that loads usage from a Rust CDP CLI (`npm i -g agent-browser && agent-browser install`) | — | **Skip** | [$PS/agent-browser/…/SKILL.md](file://$PS/agent-browser/skills/agent-browser/SKILL.md) |
| `hyperframes` | Video and motion graphics through `npx hyperframes`, with usage metering (`npx hyperframes usage --json`) | L | **Skip** | [$PS/hyperframes/…/SKILL.md](file://$PS/hyperframes/skills/hyperframes/SKILL.md) |
| `frontendslides` | HTML slide decks | — | **Skip** | [$PS/frontendslides/…/SKILL.md](file://$PS/frontendslides/skills/frontendslides/SKILL.md) |
| `dataviz` (built-in) | Chart form, palette validator, light/dark rules | U | **Trial** | session skill list; `history-dashboard.js` has SVG/chart code (grep) |
| `artifact-design`, `artifact-diagramming`, `artifact-capabilities`, `anthropic-skills:artifact-emulator` | Rules for publishing claude.ai Artifacts | — | **Skip** for the repo (use only if this audit is published) | session skill list; [$AS/artifact-emulator/SKILL.md](file://$AS/artifact-emulator/SKILL.md) |
| `superpowers:verification-before-completion` (superpowers v7.1.0) | No success claim without fresh command output | E | **Adopt** | [$PS/6ba53849-…/skills/verification-before-completion/SKILL.md](file://$PS/6ba53849-2ee0-4cf0-957e-31c122ea1dd1/skills/verification-before-completion/SKILL.md) |
| `superpowers:systematic-debugging` | Root-cause-first debugging (bundles 2 scripts) | E | **Adopt** | same plugin, `skills/systematic-debugging` |
| `superpowers:test-driven-development` | Red-green-refactor discipline | E | **Adopt** | same plugin |
| `superpowers:writing-plans` + `executing-plans` | Written plan, then step-by-step execution | E | **Trial** | same plugin |
| `superpowers:brainstorming` | Design dialogue before any feature (355-line version) | E, W, U | **Trial** | same plugin |
| `superpowers:requesting-code-review` / `receiving-code-review` | Review request template; rules for checking review feedback before acting on it | E | **Trial** | same plugin |
| `superpowers:subagent-driven-development`, `dispatching-parallel-agents` | Fan-out execution | E | **Assess** | same plugin |
| `superpowers:using-git-worktrees`, `finishing-a-development-branch` | Branch isolation and merge/PR decision | E | **Assess** | same plugin |
| `superpowers:writing-skills` | Writing and testing a skill | E | **Assess** | same plugin |
| `superpowers:using-superpowers` (SessionStart hook) / `diagnosing-superpowers` | Router injected at startup; post-mortem of superpowers sessions | — | **Assess** / **Skip** | [$PS/6ba53849-…/hooks/hooks.json](file://$PS/6ba53849-2ee0-4cf0-957e-31c122ea1dd1/hooks/hooks.json) |
| Standalone `brainstorming`, `systematic-debugging`, `verification-before-completion`, `requesting-code-review`, `using-superpowers` (account uploads) | Older or edited copies of the superpowers skills | E | **Skip** (prefer `superpowers:`) | diff results under the overlap question below |
| `tdd` (Matt Pocock style) | Test only at seams agreed in advance. Calls a `codebase-design` skill that is **not installed** and reads GLOSSARY.md/ADRs, which this repo does not have | E | **Assess** | [$PS/tdd/skills/tdd/SKILL.md](file://$PS/tdd/skills/tdd/SKILL.md); `find` for codebase-design: none |
| `diagnosing-bugs` (Pocock) | "Phase 1: Build a feedback loop … This is the skill", then bisect and instrument. Redacts secrets | E | **Trial** (performance regressions, harness-only failures) | [$PS/diagnosing-bugs/…/SKILL.md](file://$PS/diagnosing-bugs/skills/diagnosing-bugs/SKILL.md) |
| `improve-codebase-architecture` (manual-only) | Finds "deepening" refactors and writes an HTML report. Also depends on the missing `codebase-design` | E | **Assess** | [$PS/improve-codebase-architecture/…/SKILL.md](file://$PS/improve-codebase-architecture/skills/improve-codebase-architecture/SKILL.md) |
| `grill-me` (manual-only) | Its whole body is "Call the Skill tool with 'grilling'", and no `grilling` skill is installed | — | **Skip** (broken) | [$PS/grill-me/skills/grill-me/SKILL.md](file://$PS/grill-me/skills/grill-me/SKILL.md) |
| `teach` (manual-only) | Builds a learning workspace (`lessons/`, `MISSION.md`, …) in the current directory | — | **Skip** | [$PS/teach/skills/teach/SKILL.md](file://$PS/teach/skills/teach/SKILL.md) |
| `setup-matt-pocock-skills` (manual-only) | Writes issue-tracker config, triage labels and a glossary/ADR layout, and edits CLAUDE.md/AGENTS.md | — | **Skip** | [$PS/setup-matt-pocock-skills/…/SKILL.md](file://$PS/setup-matt-pocock-skills/skills/setup-matt-pocock-skills/SKILL.md) |
| `ponytail` | "ACTIVE EVERY RESPONSE" minimalism ladder: YAGNI, then reuse, then stdlib, before adding dependencies | E | **Trial** (lite level) | [$PS/ponytail/…/SKILL.md](file://$PS/ponytail/skills/ponytail/SKILL.md) |
| `planning-with-files` v3.24.3 | Hooks on UserPromptSubmit, PreToolUse, PostToolUse, Stop and PreCompact keep `task_plan.md`, `findings.md` and `progress.md` on disk | — | **Skip** | [$PS/planning-with-files/…/SKILL.md](file://$PS/planning-with-files/skills/planning-with-files/SKILL.md) frontmatter |
| `auto-using-skills` | Chinese-language router to `debug`, `scope`, `implement` and `handoff` (WheelMaker) skills, none of which are installed | — | **Skip** | [$PS/auto-using-skills/…/SKILL.md](file://$PS/auto-using-skills/skills/auto-using-skills/SKILL.md) |
| `find-skills` | Discovers and installs skills with `npx skills find/add` | — | **Assess** | [$PS/find-skills/…/SKILL.md](file://$PS/find-skills/skills/find-skills/SKILL.md) |
| `anthropic-skills:skill-creator`, `applyskillbestpractices`, `agentevaluation` | Writing and evaluating skills | E | **Assess** (only to write a project skill) | [$AS/skill-creator/SKILL.md](file://$AS/skill-creator/SKILL.md) |
| `auditcontextbuilding` | Pre-audit context mapping. Tells you to run `/auditcontextbuilding:audit-context`, which writes `audit-context/DOSSIER.md`, but the installed plugin has **no commands folder** | E | **Assess** (partly broken) | [$PS/auditcontextbuilding/…/SKILL.md](file://$PS/auditcontextbuilding/skills/auditcontextbuilding/SKILL.md); `ls $PS/auditcontextbuilding` = `skills` only |
| `claude-security:claude-security` (Anthropic v0.13.1) | Scans the whole codebase or a diff; triages SARIF; patches as files. "Every reported finding is challenged by an independent verifier panel … nothing is auto-applied … never commits, pushes, or opens a pull request" | E | **Adopt** | [$PS/a800bba9-…/skills/claude-security/SKILL.md](file://$PS/a800bba9-a6dd-4c1b-8aec-3ee7a1e798bd/skills/claude-security/SKILL.md) |
| `claude-security:attack-surface-analysis` | Three stages: attack-surface reduction, reachability audit, configuration | E | **Trial** (host permissions, message allow-list) | same plugin |
| `claude-security:threat-model` (manual-only, has hooks) | Threat model document | E | **Trial** | same plugin |
| `claude-security:ci-review` / `hosted` / `install-cli` | Unattended GitHub Action scan / reads findings from hosted Claude Security / CLI install | E | **Skip** (Assess ci-review later) | same plugin |
| `securitymaxxing:*` (community, Kenji Tubera v0.2.1): commands `audit, api, authn, authz, crypto, deps, diff, explain, fix, harden, injection, llm, redteam, secrets, ship-check, threat-model, vibe-check`; auto skills `secure-coding`, `security-review-method`, `llm-app-security` | Evidence-traced audits: "No finding without a traced path … Zero findings is a valid result". No browser-extension-specific content (grep for "browser extension", "content script" and "manifest v3" found nothing) | E | `llm` **Trial**, `secrets` **Trial**, `injection` **Trial**, `authn` **Assess** (google-auth.js), `deps`/`ship-check`/`audit` **Assess**, `api`/`authz`/`crypto`/`harden`/`redteam`/`vibe-check` **Skip**, `diff`/`fix`/`explain` as needed; auto skills **Assess** (passive) | [$PS/aea665da-…/README.md](file://$PS/aea665da-d0c8-4c7e-8efb-100f642c7433/README.md), `commands/` listing |
| Built-in `code-review` | Reviews a diff for bugs, plus broken CLAUDE.md rules from medium effort up | E | **Adopt** | session skill list |
| Built-in `security-review` / `simplify` / `run` | Pending-change security review / cleanup / launch and drive the app | E, W | **Trial** each | session skill list |
| Built-in `init` / `claude-api` / `update-config` / `fewer-permission-prompts` / `keybindings-help` / `loop` / `plugin-authoring` | CLAUDE.md generator / Anthropic SDK reference / harness configuration | — | **Skip** (CLAUDE.md is curated; the AI feature uses OpenRouter, not the Anthropic API) | session skill list; [$R/CLAUDE.md](file:///home/user/ingrediant_check/CLAUDE.md) |
| `agenticactionsauditor` | Static audit of GitHub workflows that call Claude, Gemini or Codex actions | E | **Skip** (no such action in this repo's workflows) | [$PS/agenticactionsauditor/…/SKILL.md](file://$PS/agenticactionsauditor/skills/agenticactionsauditor/SKILL.md); grep of workflows |
| `engineering:deploy-checklist` (Anthropic v1.2.0) | Pre-deploy checklist template | E, L | **Trial** (release) | [$PS/2da0c8d9-…/skills/deploy-checklist/SKILL.md](file://$PS/2da0c8d9-1e96-4394-b0f4-3249613186f8/skills/deploy-checklist/SKILL.md) |
| `engineering:tech-debt` / `testing-strategy` / `documentation` / `architecture` | Debt triage / test pyramid / docs / ADRs | E | **Assess** | same plugin |
| `engineering:code-review` / `debug` / `system-design` / `incident-response` / `standup` | Generic versions of skills above / not applicable | — | **Skip** | same plugin |
| `session-start-hook` (`startup-hook-skill`) | Commits a SessionStart hook that installs dependencies | E | **Assess** | [/root/.claude/skills/session-start-hook/SKILL.md](file:///root/.claude/skills/session-start-hook/SKILL.md) |
| `anthropic-skills:deep-research` | Multi-agent research reports | — | **Assess** (competitor or listing research) | [$AS/deep-research/SKILL.md](file://$AS/deep-research/SKILL.md) |
| `anthropic-skills:chrome-browser` / `built-in-browser` / `computer-use` | Drive the user's own Chrome or desktop | E | **Assess** (`chrome-browser` for live-retailer QA on the user's machine); others **Skip** | [$AS/chrome-browser/SKILL.md](file://$AS/chrome-browser/SKILL.md) |
| `anthropic-skills:docx/pdf/pptx/xlsx/docs/google-workspace/import-memory/morning` | Office files, Docs, memory, morning brief | — | **Skip** | `$AS/*` |
| `brightdata-plugin:*` other than seo-audit (scrape, search, data-feeds, price-comparison, competitive-intel, brand-listening, live-research, discover-api, rag-pipeline, scraper-builder, scraper-studio, proxy, SDK best practices, brd-browser-debug, agent-onboarding, bright-data-mcp, brightdata-cli, design-mirror) | Paid Bright Data scraping, SERP and proxy services | — | `competitive-intel` **Assess**; rest **Skip** | [$PS/bd39dcc3-…/skills/](file://$PS/bd39dcc3-beff-421e-9fed-dd356d18d304/skills) |
| `vercel-react-best-practices`, `supabase-postgres-best-practices` | React/Next.js performance; Postgres | — | **Skip** | session skill list |
| `finance:*` (8), `essay-submission-pipeline`, `secondary-essay-drafter`, `fifty-fifty-blend`, `cold-email`, `interpretingcultureindex`, `algorandvulnerabilityscanner`, `aflpp`, `zeroizeaudit`, `telegram:*`, `cowork-plugin-management:*` | Unrelated domains | — | **Skip** | session skill list; `$PS` listing |

#### Rated inventory: catalog plugins (not enabled)

| Plugin (author, tier) | What it does | Surface | Rating | Basis |
|---|---|---|---|---|
| **Modern Web Guidance** (Google Chrome; Knowledge Work catalog v0.0.194, and an older Anthropic Directory copy v0.0.192) | Skills `modern-web-guidance` (about 280 features and 210 use-case guides with browser-compatibility data) and `chrome-extensions` ("~175 tokens: Guidance on Manifest V3, background workers, extension APIs, and Chrome Web Store publishing"). Its CLI "works completely offline (once cached)" with "no search API calls or API keys", but "sends anonymous usage telemetry" when online, which `DISABLE_TELEMETRY=1` turns off | W, U, E | **Trial** | SearchPlugins result; [GitHub: googlechrome/modern-web-guidance](https://github.com/googlechrome/modern-web-guidance) |
| **Design** (Anthropic v1.2.0). Already downloaded at `$PS/afe29730-…` but has no `.in_use` marker and SearchPlugins reports `enabled:false` | `accessibility-review` (WCAG 2.1 AA quick reference), `design-critique`, `ux-copy`, `design-system`, `design-handoff`, `research-synthesis`, `user-research`. Optional Figma, Slack and other MCP servers | U, W, L | `accessibility-review` **Trial→Adopt**, `ux-copy` **Trial**, `design-critique` **Assess**, rest **Skip** | [$PS/afe29730-…/skills/](file://$PS/afe29730-8d0c-470c-801a-a52a510c0510/skills); SearchPlugins |
| **Marketing** (Anthropic v1.2.0) | brand-review, campaign-plan, competitive-brief, content-creation, draft-content, email-sequence, performance-report, seo-audit. MCPs: Ahrefs, Similarweb, Amplitude, HubSpot, Klaviyo, Canva and others | W, L | **Assess** (`brand-review` only); `performance-report` **Skip** (the site has no analytics) | SearchPlugins |
| **Vercel** (partner, v0.58.1) | 44 skills, including `client-side-security` ("CSP on Vercel … vercel.json"), `cdn-caching`, `domains`, `deployments-cicd`, `vercel-cli` and `verification`. SessionStart context "only kicks in for empty directories and detected Vercel, Next.js, or eve projects". "Telemetry is on by default" (`VERCEL_PLUGIN_TELEMETRY=off`) | W | **Assess** | SearchPlugins; [GitHub: vercel/vercel-plugin](https://github.com/vercel/vercel-plugin) |
| **playwright** MCP (Microsoft, partner) | Interactive browser automation MCP | W, U | **Assess** | SearchPlugins |
| **Chrome Extension Builder** (Khadin Akbar, community, v2.3.0) | 23 skills (audit, security, testing, ux-design, performance, prepare-release, release, …), 5 commands (`audit-extension`, `improve-extension`, `release-extension`, …), 12 agents, and an optional local Studio | E, U, L | **Trial** (read-only audit only) | SearchPlugins |
| **Extenshi** (extenshi.io, community, v0.9.0). Not in the brief's list | `extension-store-readiness`, `extension-icon-design`, `extension-market-research`, `extension-vetting`, `extension-build`, plus a remote `extenshi` MCP | L | **Assess** | SearchPlugins |
| **Security Guidance** (Anthropic tier, v2.0.25; hooks only, "privileged" reach) | "Pattern-based warnings on edits, LLM-powered diff review on Stop, and an agentic commit reviewer" | E | **Assess** | SearchPlugins |
| **SEO-AEO-GEO Ultimate** (community, v3.3.0) | "Autonomous … router that screens 27 evidence-first skills, executes every applicable specialist workflow", including seo-schema, seo-sitemap, seo-images, seo-geo, seo-hreflang and seo-technical | W | **Assess** | SearchPlugins |
| **Spec Security Review** (Trackmind, community, v0.1.0) | SAST, SCA, authz, XSS, supply-chain and AI/LLM tracks; "Read-only by default" | E | **Skip** (a fourth security suite) | SearchPlugins |
| **AI Skills / zizi-skills** (community) | i18n, plain-language, information architecture, app store, marketing (per the brief) | W, L | **Assess** (unverified) | did not appear in either SearchPlugins query |
| **Imagelato Image Optimization** (Waiterio LLC, community) | OAuth connector plus an `image-asset-workflow` skill for remote resize/reformat presets | W | **Skip** | SearchPlugins |
| **SEO Reports by HYPD for Google Search Console** (community) | Read-only GSC analysis: indexing, sitemap health, cannibalization ("never requests indexing, submits sitemaps") | W | **Assess** (after the final domain and GSC verification) | SearchPlugins |
| AdCopilot for GSC (Atromx, community) | GSC with write actions it proposes first, such as submitting a sitemap | W | **Skip** (prefer HYPD, which is read-only) | SearchPlugins |
| appstore-screenshots, Marketing for Life Sciences, Data, Testing (Kobiton), Hopkin, AdCopilot (Ads) | Mobile store screenshots / pharma / SQL / devices / ad platforms | — | **Skip** | SearchPlugins |

### Inferences
- The highest-value unused work is on the website: a sitemap, a real social card, JSON-LD, a 404 page and listing-size screenshots. Every item touches `scripts/website-check.mjs`, so any SEO skill must be told to update that checker alongside the HTML. The checker is the project's real gate.
- JSON-LD fits the "no JavaScript" rule in substance: a data block is not executed. It does not fit the rule as written, because `document.scripts.length` must be 0. Allowing `type="application/ld+json"` is a deliberate policy change for the owner to decide, not something a skill should do quietly.
- No installed skill is specific to browser extensions. The best extension-specific options are catalog ones: Modern Web Guidance's small `chrome-extensions` skill (Google, low risk) and Chrome Extension Builder (community, broad, unverified content).
- The Design plugin is the cheapest catalog win because its files are already on disk; it only needs enabling.

### Gaps
- I could not read the SKILL.md files of uninstalled catalog plugins (Chrome Extension Builder, Extenshi, SEO-AEO-GEO Ultimate, Security Guidance, Spec Security Review, zizi-skills). Their ratings rest on catalog descriptions only, not on their bodies. Whether Chrome Extension Builder's build and frontend skills push a bundler or framework is unknown.
- "AI Skills" / zizi-skills did not appear in my catalog searches, so I could not confirm its contents or availability.
- I found no explicit statement in the CSP specification on whether `script-src 'none'` applies to `application/ld+json` data blocks. The CSP search returned only general spec pages ([W3C CSP3](https://www.w3.org/TR/CSP/)). The HTML-spec statement that data blocks are not processed is the only basis for treating them as allowed.
- The built-in skills (`dataviz`, `code-review`, `security-review`, `simplify`, `run`, `init`, `claude-api`, `artifact-*`) have no SKILL.md files on disk that I could read. They are rated from their session descriptions.
- I did not check whether Vercel serves a root `404.html` automatically for this static configuration.

## What concrete first task would each relevant skill perform on this repo (files named)?

### Takeaway
Start with one offline SEO and metadata pass over `website/` (seo-audit), one guidelines and accessibility pass over `website/` and `src/options/` (web-design-guidelines, then Design:accessibility-review), and one scoped `claude-security` scan of the worker and message surface. Each has a concrete, verifiable file list below.

### Cited Findings
- **seo-audit (Adopt).** Audit `website/{index,features,scoring,stores,install,faq,privacy}.html`, `website/robots.txt` and `website/vercel.json` from the files themselves. Findings confirmed in advance:
  1. No `sitemap.xml`, and no `Sitemap:` line in robots.txt.
  2. `og:image` is the 128 px icon everywhere, and there is no `twitter:card`.
  3. No JSON-LD (candidates: `SoftwareApplication` on index, `FAQPage` on faq).
  4. No `404.html`.
  5. The index `<title>` is the brand only.
  6. canonical and og:url point at a `*.vercel.app` domain pending the final domain.
  7. No Cache-Control headers.

  Any fix must also edit `scripts/website-check.mjs`: the file allowlist on line 25 and the zero-scripts assert on lines 50–51 — [website files](file:///home/user/ingrediant_check/website); [website-check.mjs](file:///home/user/ingrediant_check/scripts/website-check.mjs); [seo-audit SKILL.md](file://$PS/seo-audit/skills/seo-audit/SKILL.md)
- **web-design-guidelines (Adopt).** Run it on `website/*.html website/styles.css`, then on `src/options/{popup,options,sidepanel,welcome,history,report}.html` and `src/options/{ui,simple-ui,history}.css`. Output is `file:line` — [SKILL.md](file://$PS/web-design-guidelines/skills/web-design-guidelines/SKILL.md)
- **Design:accessibility-review (Trial, needs enabling).** A WCAG 2.1 AA pass (1.4.3 contrast at 4.5:1, 1.4.11 non-text contrast at 3:1, and the rest of the checklist) on the same option pages and on the website's `--muted` tokens in both themes. The light theme pairs `--muted:#5c6661` with `--bg:#fafaf7`, and the dark theme pairs `#9aa69f` with `#121714`. These are candidates to measure, not known failures — [accessibility-review SKILL.md](file://$PS/afe29730-8d0c-470c-801a-a52a510c0510/skills/accessibility-review/SKILL.md); [styles.css](file:///home/user/ingrediant_check/website/styles.css)
- **uiuxpromax (Trial).** Run single-domain queries, such as `"focus visible keyboard" --domain ux` for `src/options/*` and `--domain chart` for `history-dashboard.js`. Call the script at its real path, `$PS/uiuxpromax/skills/uiuxpromax/scripts/search.py`. The SKILL.md hard-codes `/Users/a2938/.claude/skills/uiuxpromax/scripts/search.py`, which does not exist here — [SKILL.md](file://$PS/uiuxpromax/skills/uiuxpromax/SKILL.md)
- **dataviz (Trial).** Review the chart code in `src/options/history-dashboard.js` for categorical colour in light and dark themes, and for legends and labels — grep of history-dashboard.js (3 chart/SVG matches)
- **copywriting (Trial).** Diagnose, then tighten the `index.html` hero, lede and `<title>`/`description`, and `features.html`. Keep claims within `docs/STORES.md`, `ACCURACY.md`, `PRIVACY.md` and the store-listing language-honesty table. Also apply it to `_locales/en/messages.json` → `appDescription` (132-character cap), where preflight requires a real German string in `_locales/de` — [website/README.md](file:///home/user/ingrediant_check/website/README.md); [store-listing README](file:///home/user/ingrediant_check/docs/store-listing/README.md); [CLAUDE.md](file:///home/user/ingrediant_check/CLAUDE.md)
- **Design:ux-copy (Trial).** Review the strings in `_locales/en/messages.json` for the popup and settings flows, and keep `$TOKEN$` parity with `de` — [ux-copy SKILL.md](file://$PS/afe29730-8d0c-470c-801a-a52a510c0510/skills/ux-copy/SKILL.md); [CLAUDE.md conventions](file:///home/user/ingrediant_check/CLAUDE.md)
- **design (Assess).** Use only its social-photo/banner path (HTML rendered to PNG with headless Chrome) to compose a 1200×630 `og:image` and a 440×280 small promo tile from the real `website/img/*.webp` screenshots. Render with `/opt/pw-browsers/chromium` and system fonts; skip AI logo generation — [design SKILL.md](file://$PS/design/skills/design/SKILL.md); [social-photos-design.md](file://$PS/design/skills/design/references/social-photos-design.md); [CWS images](https://developer.chrome.com/docs/webstore/images)
- **superpowers:verification-before-completion (Adopt).** Before claiming any change is done, require `npm test`, `npm run lint`, `npm run preflight` and `npm run website:check`, plus `HARNESS_CHROME=/opt/pw-browsers/chromium npm run harness:ci` for UI or engine work, and the `tests/rules-revision.test.js` hash when a rule file changes — [CLAUDE.md commands](file:///home/user/ingrediant_check/CLAUDE.md)
- **superpowers:test-driven-development and systematic-debugging (Adopt).** For "an ingredient hidden by punctuation", write the failing format into `tests/invariants.test.js` first, then fix the parser functions CLAUDE.md names (`cleanText`, `tidy`, `splitTopLevel`, `rejoinWrapped`) — [CLAUDE.md](file:///home/user/ingrediant_check/CLAUDE.md)
- **diagnosing-bugs (Trial).** Build a tight feedback loop for a harness-only or performance regression, for example a `// @serial` millisecond-limit test — [SKILL.md](file://$PS/diagnosing-bugs/skills/diagnosing-bugs/SKILL.md); [CLAUDE.md conventions](file:///home/user/ingrediant_check/CLAUDE.md)
- **Built-in code-review (Adopt).** Run it on every branch diff. It checks CLAUDE.md rules from medium effort up, such as the RULES_REVISION/RULES_HASH bump, new rule files listed in `manifest.json`, the options HTML and the harness pages, and `answer()` use in `background.js` — session skill description; [CLAUDE.md](file:///home/user/ingrediant_check/CLAUDE.md)
- **claude-security (Adopt).** Run "Scan codebase" scoped to `src/background.js`, `src/worker/` (`messages.js` allow-list, `ai.js`, `usda.js`), `src/content/panel.js` and `src/stores/cart.js` (`publicDocument`/`readHtml`). Patches arrive as files. The report lands in `CLAUDE-SECURITY-<timestamp>/` at the repo root — [claude-security SKILL.md](file://$PS/a800bba9-a6dd-4c1b-8aec-3ee7a1e798bd/skills/claude-security/SKILL.md)
- **claude-security:attack-surface-analysis (Trial).** Check whether `manifest.json` host permissions and content-script matches are wider than the stores in `docs/STORES.md` need. The store-listing README says host permissions cover many Amazon storefronts while scoring quality does not — [store-listing README](file:///home/user/ingrediant_check/docs/store-listing/README.md)
- **securitymaxxing:llm (Trial).** Trace label text from `src/worker/ai.js` into the model and back through `src/engine/db/ai-ratings.js`. Confirm that a crafted label cannot pick a class outside the closed list, add points or set a cap, and that ratings stay in the local `p:` row (`sanitizeLocal`) — [CLAUDE.md "AI help is an input, never a judge"](file:///home/user/ingrediant_check/CLAUDE.md)
- **securitymaxxing:secrets (Trial).** Scan git history for an OpenRouter or USDA key. CLAUDE.md says "USDA deactivates keys found in repositories" and that `openrouterKey`/`usdaKey` must stay out of `TOGGLE_DEFAULTS`/`SETTING_KEYS` — [CLAUDE.md](file:///home/user/ingrediant_check/CLAUDE.md)
- **securitymaxxing:injection (Trial).** Retailer DOM text reaches the panel; check the 4 `innerHTML`/`insertAdjacentHTML`/DOMPurify sites in `src/content` and `src/options` — grep count this session
- **engineering:deploy-checklist (Trial).** Generate a release checklist with these steps:
  - Bump the manifest version.
  - Add `docs/releases/<version>.md`.
  - Bump RULES_REVISION and RULES_HASH, then run `node scripts/scoring-audit.mjs`.
  - Run `npm run pack` and `firefox:lint`.
  - Update the `docs/store-listing/<version>.md` copy.
  - Retake screenshots at 1280×800.

  Sources: [CLAUDE.md](file:///home/user/ingrediant_check/CLAUDE.md); [store-listing README](file:///home/user/ingrediant_check/docs/store-listing/README.md)
- **Modern Web Guidance (Trial, catalog).** Check `website/styles.css` and `src/options/*.css` features against Baseline data for Chrome and Firefox. Ask `chrome-extensions` for MV3 service-worker and CWS publishing checks against `manifest.json` — [GitHub: modern-web-guidance](https://github.com/googlechrome/modern-web-guidance)
- **Chrome Extension Builder (Trial, catalog).** Run `audit-extension` read-only on `manifest.json`, `src/background.js` and `src/worker/messages.js`, and compare `prepare-release` with `docs/store-listing/README.md`. Discard any build or framework suggestions — SearchPlugins listing

### Inferences
- Listing-size screenshots (1280×800) are a real gap: the existing ones are about 720 px wide. The project's own Node Playwright harness, run with `HARNESS_CHROME`, is the right tool to retake them. `webapp-testing` and `agent-browser` would duplicate it.
- The release checklist is the strongest use of `engineering:deploy-checklist`, because CLAUDE.md spreads release steps across several rules.

### Gaps
- I did not run any skill, so the first-task outputs (actual findings, contrast ratios) are predictions grounded in the files, not measured results.

## Which skills conflict with the project's constraints, and how can they be used safely, if at all?

### Takeaway
The conflicts come in five kinds: React/Tailwind stacks, web fonts and CDNs that the website CSP blocks, anything that adds a `<script>`, tools that download browsers, and skills that write files or hooks into the repository. Most can still be used if they are pinned to guidance-only output.

### Cited Findings
- `uistyling` targets "React-based frameworks (Next.js, Vite, Remix, Astro)" with shadcn/ui and Tailwind. That conflicts with "no build step" and "Do not add runtime dependencies". **Skip** — [uistyling SKILL.md](file://$PS/uistyling/skills/uistyling/SKILL.md); [CLAUDE.md](file:///home/user/ingrediant_check/CLAUDE.md)
- `vercel-react-best-practices` covers React and Next.js only. **Skip** — session skill description
- `design` (claudekit) sends "shadcn/ui, Tailwind, code" to `uistyling`. Its social-photo template embeds Google Fonts (`fonts.googleapis.com`), and logo generation uses Gemini, Atlas Cloud and MuAPI. Safe use: render PNG assets offline with system fonts and commit only the images. The store-listing README forbids invented promo images, so composite only real screenshots — [design SKILL.md](file://$PS/design/skills/design/SKILL.md); [social-photos-design.md](file://$PS/design/skills/design/references/social-photos-design.md); [store-listing README](file:///home/user/ingrediant_check/docs/store-listing/README.md)
- `frontend-design` asks for typefaces chosen "deliberately, not the default families". The website CSP is `default-src 'self'; style-src 'self'`, so a Google Fonts stylesheet or font is blocked. Self-host WOFF2 files under `website/` or keep system fonts, as `docs/UI-DESIGN.md` does for the extension — [frontend-design SKILL.md](file://$PS/2ca4e30e-2482-4c94-8644-6c26adf27391/skills/frontend-design/SKILL.md); [vercel.json](file:///home/user/ingrediant_check/website/vercel.json); [UI-DESIGN.md](file:///home/user/ingrediant_check/docs/UI-DESIGN.md)
- `uiuxpromax` bundles "17 GSAP presets" (a JavaScript animation library) and stack-specific guidance. Use only the `ux`, `color`, `typography` and `chart` domains and ignore GSAP and framework stacks. The search script uses only the Python standard library ("no external dependencies") — [uiuxpromax SKILL.md](file://$PS/uiuxpromax/skills/uiuxpromax/SKILL.md)
- SEO skills and JSON-LD: a data block is not executed per the HTML spec, but `website-check.mjs` fails on any `<script>`. Do it deliberately (for example, count only scripts without `type="application/ld+json"`) or not at all. Analytics or tag-manager suggestions conflict with `privacy.html` ("This website has no analytics scripts and sets no cookies"). If GSC is wanted, verify by DNS rather than a tag — [WHATWG HTML](https://html.spec.whatwg.org/multipage/scripting.html); [website-check.mjs](file:///home/user/ingrediant_check/scripts/website-check.mjs); [privacy.html](file:///home/user/ingrediant_check/website/privacy.html)
- `agent-browser` needs `npm i -g agent-browser && agent-browser install`, which downloads a browser. The playwright MCP and `webapp-testing` (Python Playwright, not installed) duplicate the pinned Playwright 1.63.0 workflow. CLAUDE.md says "Playwright's pinned browser is not installed and must not be downloaded", and that installing Playwright with `--no-save` prunes the lint tools. Safe use: point any tool at `/opt/pw-browsers/chromium` — [agent-browser SKILL.md](file://$PS/agent-browser/skills/agent-browser/SKILL.md); [CLAUDE.md](file:///home/user/ingrediant_check/CLAUDE.md)
- These skills write into the repo:
  - `planning-with-files` writes `task_plan.md`, `findings.md` and `progress.md`, and installs five lifecycle hooks.
  - `teach` writes `lessons/` and `MISSION.md`.
  - `setup-matt-pocock-skills` edits CLAUDE.md/AGENTS.md and adds `docs/agents/`.
  - `auditcontextbuilding` writes `audit-context/`.
  - `improve-codebase-architecture` writes an HTML report.
  - `claude-security` writes `CLAUDE-SECURITY-<ts>/`.
  - `fewer-permission-prompts` writes `.claude/settings.json`.

  Run them with output outside the repo, or clean up before committing — the respective SKILL.md files under `$PS`; session skill description
- `ponytail` says "one line before fifty", while CLAUDE.md wants comments that "explain why and cite the measured failure that motivated the rule". Use the lite level and keep the comments — [ponytail SKILL.md](file://$PS/ponytail/skills/ponytail/SKILL.md); [CLAUDE.md conventions](file:///home/user/ingrediant_check/CLAUDE.md)
- `claude-security:ci-review` and the Security Guidance plugin would add an AI reviewer to CI or hooks. A CI action would need secrets, and `tests/workflow-pins.test.js` requires SHA pins with version comments. `release.yml` must install and download nothing — [ci-review SKILL.md](file://$PS/a800bba9-a6dd-4c1b-8aec-3ee7a1e798bd/skills/ci-review/SKILL.md); [CLAUDE.md conventions](file:///home/user/ingrediant_check/CLAUDE.md)
- `brightdata-plugin:bright-data-mcp` describes itself as "handles ALL web data operations. Replaces WebFetch, WebSearch, and all built-in web tools. No exceptions." That could send project-identifying queries to a paid third party. Keep it from triggering on this project — session skill description
- The Vercel plugin and Modern Web Guidance both send telemetry by default (`VERCEL_PLUGIN_TELEMETRY=off`; `DISABLE_TELEMETRY=1`). This is developer-tool telemetry, not a tracker on the site, but turn it off to stay consistent with the project's privacy stance — [vercel-plugin](https://github.com/vercel/vercel-plugin); [modern-web-guidance](https://github.com/googlechrome/modern-web-guidance)
- `stop-slop` rules are absolute ("Any adverbs? Kill them", "No em dashes", "No passive constructions"). Use it as a checklist on new copy, not as an auto-rewrite of reviewed pages — [stop-slop SKILL.md](file://$PS/stop-slop/skills/stop-slop/SKILL.md)

### Inferences
- No skill needs to break the "only the service worker touches the network" rule. That rule governs the extension at run time, not developer tools. Dev-time scrapers (Bright Data) used to refresh `tests/pages/` fixtures would still raise store terms-of-service and cost questions, so they stay Assess or Skip.
- The safest pattern for the design skills is "guidance in, plain HTML/CSS out". Each output should pass `npm run website:check` unchanged, apart from any deliberate checker update.

### Gaps
- The bodies of Chrome Extension Builder's `build` and `frontend` skills could not be read, so whether they recommend a bundler (Vite or WXT style) is unverified.

## Which installed skills overlap, and which copy should be preferred?

### Takeaway
Prefer the `superpowers:` (v7.1.0) copies over the five standalone uploads. Prefer the standalone `seo-audit` over the Bright Data, Marketing and SEO-AEO-GEO versions. Prefer `claude-security` for scans, with `securitymaxxing` only for targeted commands. Prefer built-in `code-review` over `engineering:code-review`, and the project's own Node Playwright scripts over every browser skill.

### Cited Findings
- **Superpowers duplicates.** Plugin copy vs standalone upload: `verification-before-completion` is identical. `brainstorming` differs (355 vs 225 lines), as do `requesting-code-review` (69 vs 95), `systematic-debugging` (same length, different text) and `using-superpowers` (65 vs 64). The plugin is versioned 7.1.0 and adds a SessionStart hook; the standalone copies are "My Uploads" account plugins with version "0001" — `diff -q` this session; [$PS/manifest.json](file://$PS/manifest.json); [superpowers hooks.json](file://$PS/6ba53849-2ee0-4cf0-957e-31c122ea1dd1/hooks/hooks.json)
- **SEO.** The standalone `seo-audit` (v2.2.1, no tools needed) overlaps `brightdata-plugin:seo-audit` (needs `bdata`), the Marketing plugin's `seo-audit`, SEO-AEO-GEO Ultimate's `seo-audit`/`seo-technical`, and the GSC tools (HYPD, AdCopilot). The Bright Data version's advantage is detecting JS-injected schema, which a no-JS site cannot have — both SKILL.md files; SearchPlugins
- **Security (three installed, two in the catalog).** Installed: `claude-security` (Anthropic, verifier panel, patch files), `securitymaxxing` (community, 17 commands plus 3 auto skills) and built-in `security-review`. Catalog: Security Guidance (hooks) and Spec Security Review. Use claude-security for scans, `securitymaxxing:llm`/`secrets`/`injection` for targeted checks, and built-in `security-review` per diff — [claude-security SKILL.md](file://$PS/a800bba9-a6dd-4c1b-8aec-3ee7a1e798bd/skills/claude-security/SKILL.md); [securitymaxxing README](file://$PS/aea665da-d0c8-4c7e-8efb-100f642c7433/README.md)
- **Debugging and TDD.** `superpowers:systematic-debugging`, `diagnosing-bugs` and `engineering:debug` overlap, as do `superpowers:test-driven-development` and `tdd`, and the Pocock `tdd` and `improve-codebase-architecture` both depend on a missing `codebase-design` skill. Use superpowers by default and `diagnosing-bugs` for performance and harness loops — the respective SKILL.md files
- **Code review.** Built-in `code-review` (CLAUDE.md-aware), `engineering:code-review`, `superpowers:requesting-code-review` and the standalone `requesting-code-review` overlap. Use built-in `code-review`, plus `superpowers:receiving-code-review` for acting on feedback — session skill list
- **UI and design.** `web-design-guidelines`, `uiuxpromax`, `frontend-design`, `design`, `uistyling`, Design:`accessibility-review`/`design-critique` and Modern Web Guidance overlap. Use `web-design-guidelines` for rules, Design:`accessibility-review` for WCAG, `uiuxpromax` for targeted look-ups, and `frontend-design` only for a deliberate visual refresh — the respective SKILL.md files
- **Writing.** `copywriting` (which bundles `references/ai-tells.md`), `stop-slop`, `humanizer`, Design:`ux-copy` and Marketing:`brand-review`/`draft-content` overlap. Use `copywriting` for the site and listing, and `ux-copy` for `_locales` strings — [copywriting folder](file://$PS/copywriting/skills/copywriting/references)
- **Planning and routing.** `superpowers:writing-plans` overlaps `planning-with-files`, and `using-superpowers` overlaps `auto-using-skills` (whose target skills are not installed). Keep superpowers — [auto-using-skills SKILL.md](file://$PS/auto-using-skills/skills/auto-using-skills/SKILL.md)
- **Skill authoring.** `anthropic-skills:skill-creator` (bundles 10 scripts), `superpowers:writing-skills`, `applyskillbestpractices` and `agentevaluation` overlap. Use skill-creator if a project skill is ever written — `$AS/skill-creator`
- **Browser automation.** The project's `scripts/website-check.mjs`, `harness-ci`, `ui-review.mjs` (Node Playwright 1.63.0) overlap `webapp-testing` (Python), `agent-browser`, the playwright MCP and `anthropic-skills:chrome-browser`. Keep the project scripts — [package.json scripts](file:///home/user/ingrediant_check/package.json)
- **Vercel.** A Vercel MCP connector already appears among this session's deferred tools (`mcp__Vercel__*`: deployments, domains, firewall, runtime logs, …). It covers deployment inspection without the Vercel plugin's hooks and telemetry. `vercel-react-best-practices` is also duplicated inside the Vercel plugin — session tool list; SearchPlugins

### Inferences
- Disabling the five standalone superpowers copies, `auto-using-skills` and `grill-me` would cut double triggers and dead ends without losing anything.

### Gaps
- I did not check which of two identically named skills the harness picks when both trigger; only that both are listed.

## Which skills need external accounts, API keys, paid services, or network hosts this session may not allow?

### Takeaway
The skills rated Adopt need no account or key. `web-design-guidelines` needs raw.githubusercontent.com, which is reachable here. The Bright Data skills, `design` image generation, hyperframes, Marketing and GSC MCPs, Imagelato and Extenshi all need external accounts or paid services. Several engineering MCP servers are configured but not authorized.

### Cited Findings
- **Reachability from this session** (curl status codes): `raw.githubusercontent.com` 301, `registry.npmjs.org` 200, `skills.sh` 308, `api.github.com` 200, `pypi.org/simple` 200, `cli.brightdata.com` 302, `search.google.com` 301. None were refused by the proxy — shell check this session
- `web-design-guidelines` fetches `https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md` on each run. No key — [SKILL.md](file://$PS/web-design-guidelines/skills/web-design-guidelines/SKILL.md)
- Bright Data skills need `bdata login` or `bdata login --api-key <key>` (Node ≥ 20). `design-mirror` needs `BRIGHTDATA_API_KEY` and `BRIGHTDATA_UNLOCKER_ZONE`. These are paid Bright Data products. A Bright Data MCP connector (`mcp__Bright_Data__*`) is present in this session's deferred tools, but the skills call the CLI, which is not installed — [brightdata-cli SKILL.md](file://$PS/bd39dcc3-beff-421e-9fed-dd356d18d304/skills/brightdata-cli/SKILL.md); [design-mirror SKILL.md](file://$PS/bd39dcc3-beff-421e-9fed-dd356d18d304/skills/design-mirror/SKILL.md)
- `design` scripts reference `GEMINI_API_KEY`/`GOOGLE_API_KEY`, `ATLASCLOUD_API_KEY` and `MUAPI_API_KEY`, with hosts `api.atlascloud.ai` and `api.muapi.ai`. These are for logo and image generation only — grep of [$PS/design](file://$PS/design/skills/design)
- `uiuxpromax` scripts mention `fonts.googleapis.com`/`fonts.gstatic.com` and a `GOOGLE_FONTS_API_KEY`. The core search is local Python — grep of [$PS/uiuxpromax](file://$PS/uiuxpromax/skills/uiuxpromax)
- `hyperframes` runs `npx hyperframes@latest` and checks "remaining usage", so it is a metered service — [hyperframes SKILL.md](file://$PS/hyperframes/skills/hyperframes/SKILL.md)
- `find-skills` uses `npx skills find/add` (npm and the skills.sh registry) and installs third-party code. Treat it as a supply-chain decision — [find-skills SKILL.md](file://$PS/find-skills/skills/find-skills/SKILL.md)
- `agenticactionsauditor` refers to `ANTHROPIC_API_KEY`/`GITHUB_TOKEN` (in its workflow analysis material). `claude-security:hosted` needs a hosted Claude Security connector. `ci-review` needs the plugin's GitHub Action with secrets — grep and SKILL.md files under `$PS`
- Engineering plugin MCP servers: atlassian, datadog, linear, notion and pagerduty "require authentication"; asana and bigquery failed dynamic client registration; github failed to connect. The engineering skills themselves work without them — session MCP status messages; [$PS/2da0c8d9-…/.mcp.json](file://$PS/2da0c8d9-1e96-4394-b0f4-3249613186f8/.mcp.json)
- The Design plugin's `.mcp.json` declares Slack, Figma, Linear, Asana, Atlassian, Notion and others, all optional for `accessibility-review` and `ux-copy` — [$PS/afe29730-…/.mcp.json](file://$PS/afe29730-8d0c-470c-801a-a52a510c0510/.mcp.json)
- Catalog services:
  - Marketing plugin: Ahrefs, Similarweb, Amplitude, HubSpot, Klaviyo, Canva and Supermetrics MCPs (paid accounts).
  - Vercel plugin: MCP sign-in ("Authenticate and grant access to the intended teams").
  - HYPD and AdCopilot: a Google Search Console property.
  - Imagelato: an OAuth connector.
  - Extenshi: a remote MCP.
  - playwright MCP: Microsoft, partner tier, "reach remote".

  Sources: SearchPlugins; [vercel-plugin](https://github.com/vercel/vercel-plugin)
- No key or account is needed for: standalone `seo-audit`, `copywriting`, `stop-slop`, `humanizer`, superpowers, `diagnosing-bugs`, `tdd`, `ponytail`, `securitymaxxing`, `claude-security` (scan; it uses the session's own model and token budget) and the engineering skills — grep for `*_API_KEY|TOKEN` over those folders found none, apart from a `STRIPE_KEY` example in `tdd`
- Modern Web Guidance needs no API key and runs offline once cached, but needs `npx` (npm) for updates and sends telemetry unless disabled — [modern-web-guidance](https://github.com/googlechrome/modern-web-guidance)

### Inferences
- In this cloud session, everything rated Adopt or Trial works today. The Design plugin and Modern Web Guidance need enabling; npm and GitHub raw hosts are reachable.
- `claude-security` runs many subagents, so it costs a lot of tokens. Scope it to the worker, content and store surfaces rather than the whole repo, whose `tests/pages/` fixtures are large.

### Gaps
- I did not check whether any Bright Data, Vercel or GSC account belongs to the user's org beyond the connector tool names in this session, nor what the paid tiers cost.
- I did not verify outbound reachability for `api.muapi.ai`, `api.atlascloud.ai`, or Google's generative-language host, because they are only needed for skills rated Skip or Assess.

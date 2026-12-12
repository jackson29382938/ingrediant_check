# Third-party design, UI, UX and accessibility skills: what fits Ingredient Check (as of 2026-12-12)

Method and dating. All install counts come from `npx skills find <query>` (the skills.sh registry search) run on 2026-12-12, and are cross-checked against the per-skill skills.sh pages fetched the same day. Star counts, "first seen" dates and the three security-audit badges (Gen Agent Trust Hub, Socket, Snyk) come from those skills.sh pages, fetched 2026-12-12. The GitHub API was blocked in this session, so last-commit dates and licences come from read-only shallow `git clone --depth 1` copies taken into the scratchpad on 2026-12-12. Nothing was installed. Install counts are registry counters, not unique users (see Q1 Gaps).

Project facts used for fit come from local files: `website/*.html`, `website/styles.css`, `website/vercel.json`, `docs/UI-DESIGN.md`, `scripts/website-check.mjs`, `scripts/ui-review.mjs`, `src/options/*` and `CLAUDE.md`.

## Q1. Which design/UI/UX/accessibility skills are most installed and best regarded, and how does each rate for this project?

### Takeaway
By installs, the category is led by Anthropic `frontend-design` (1.2M), Vercel `web-design-guidelines` (973K), taste-skill (894K), UI UX Pro Max (508K) and Impeccable (480K). Dedicated accessibility skills are much smaller: Addy Osmani `accessibility` (80.7K) is the largest. For a no-JS static site plus plain HTML/CSS extension pages, the best fits are audit and rulebook skills: Vercel `web-design-guidelines` (already installed here), Addy Osmani `accessibility`, Jakub Krehel `better-layout`/`better-accessibility`/`better-colors`, ibelick `fixing-accessibility`, and AccessLint for real WCAG 2.2 scans. Generative "taste" skills mostly assume React/Tailwind, would add fonts or motion, or, in Impeccable's case, run a native binary.

### Cited Findings

#### Leaderboard context (skills.sh, 2026-12-12)
- Visible all-time leaderboard ranks: #3 `design-mobile-apps` (designed-by-ai/skills, 2.0M), #15 `frontend-design` (anthropics/skills, 1.2M), #18 `ui-taste` (uizze.sh, 1.2M). The page collapses ranks 11–14, 21–23 and 32–40, so other design skills may sit in those ranks. — [skills.sh leaderboard](https://skills.sh/)
- `uizze.sh@ui-taste` shows 1.2M installs in the CLI search, but its skills.sh page (`/uizze.sh/ui-taste`) returned HTTP 404 on 2026-12-12, and it is domain-hosted rather than on GitHub. Its content could not be verified. — [skills.sh search result](https://skills.sh/uizze.sh/ui-taste)
- A search result attributes to Vercel the statement that people tried to inflate install counts within days of launch, and that an agent now looks for install spikes that have no external signal. The page returned 404 when fetched, so this rests on the search snippet only. — [Vercel blog (snippet only)](https://vercel.com/blog/building-a-self-driving-skills-sh-leaderboard)

#### Skill cards (numbers dated 2026-12-12 unless stated)

**1. web-design-guidelines (Vercel): ADOPT. Already installed in this session.**
- Repo: vercel-labs/agent-skills. Skill page: https://skills.sh/vercel-labs/agent-skills/web-design-guidelines. Install: `npx skills add https://github.com/vercel-labs/agent-skills --skill web-design-guidelines`. — [skills.sh](https://skills.sh/vercel-labs/agent-skills/web-design-guidelines)
- Popularity: 973.2K installs (CLI) / 973.9K (page); 35.8K stars; first seen 2026-01-19. Audits: Pass / Pass / Pass. — [skills.sh](https://skills.sh/vercel-labs/agent-skills/web-design-guidelines)
- Last commit to the repo: 2026-12-11. No LICENSE file at the repo root in the clone. — [GitHub](https://github.com/vercel-labs/agent-skills)
- Behaviour: the current SKILL.md says the rules are bundled in `references/command.md`, to be read before each review, and states "Do not fetch rules from the network". The rules are pinned to upstream commit `434b7f9` of vercel-labs/web-interface-guidelines. — [SKILL.md](https://github.com/vercel-labs/agent-skills/blob/HEAD/skills/web-design-guidelines/SKILL.md)
- Conflicting earlier accounts: the skills.sh summary text and Snyk's 2026-03-02 article both say the skill fetches guidelines at runtime. The current SKILL.md contradicts this, so the Snyk description is outdated. — [Snyk article](https://snyk.io/articles/top-claude-skills-ui-ux-engineers/); [SKILL.md](https://github.com/vercel-labs/agent-skills/blob/HEAD/skills/web-design-guidelines/SKILL.md)
- Rule content: `command.md` has 191 lines. Rules relevant here include:
  - "include skip link for main content"
  - `:focus-visible` over `:focus`
  - honour `prefers-reduced-motion`
  - `…` not `...`, and non-breaking spaces
  - `font-variant-numeric: tabular-nums` for number columns
  - `text-wrap: balance` on headings
  - `color-scheme: dark` on `<html>` for dark themes
  - `<meta name="theme-color">` matching the background
  - `translate="no"` on brand names

  Some fixes use Tailwind wording, for example "`focus-visible:ring-*` or equivalent". Output is terse `file:line` findings. — [command.md](https://github.com/vercel-labs/agent-skills/blob/HEAD/skills/web-design-guidelines/references/command.md)
- Fit: both the website and the extension UI. It is read-only review, works on plain HTML/CSS and needs no scripts or keys.

**2. accessibility, plus the rest of web-quality-skills (Addy Osmani): accessibility ADOPT; web-quality-audit TRIAL; seo, performance, core-web-vitals and best-practices ASSESS.**
- Repo: addyosmani/web-quality-skills, MIT licence (copyright 2026 Addy Osmani). Last commit 2026-08-24. — [GitHub](https://github.com/addyosmani/web-quality-skills)
- Popularity: accessibility 80.7K installs; 3.2K stars; first seen 2026-01-20; audits Pass / Pass / Pass. Other installs: seo 62.4K, performance 49.3K, web-quality-audit 43.6K. — [skills.sh](https://skills.sh/addyosmani/web-quality-skills/accessibility)
- Install: `npx skills add https://github.com/addyosmani/web-quality-skills --skill accessibility`. — [skills.sh](https://skills.sh/addyosmani/web-quality-skills/accessibility)
- Content: the accessibility SKILL.md (464 lines) targets WCAG 2.2. Sections include:
  - skip links (2.4.1)
  - focus not obscured (2.4.11)
  - target size (2.5.8)
  - motion (2.3)
  - page language (3.1.1)
  - consistent help (3.2.6)
  - accessible authentication (3.3.8)

  It lists `npx lighthouse … --only-categories=accessibility` and `axe` as optional automated checks. Examples are plain HTML/CSS. — [SKILL.md](https://github.com/addyosmani/web-quality-skills/blob/HEAD/skills/accessibility/SKILL.md)
- `web-quality-audit` ships a `scripts/` folder and is built around Lighthouse 13+. `performance` includes a Google Fonts `preconnect` example. — [web-quality-audit](https://github.com/addyosmani/web-quality-skills/tree/HEAD/skills/web-quality-audit); [performance](https://github.com/addyosmani/web-quality-skills/blob/HEAD/skills/performance/SKILL.md)
- Fit: both the website and the extension UI. Only the optional Lighthouse and axe steps need network or npx.

**3. Jakub Krehel `skills` (better-accessibility, better-layout, better-colors, better-typography, better-interface, interface-review, viewport-audit): better-layout, better-accessibility and better-colors TRIAL; interface-review ASSESS; viewport-audit SKIP.**
- Repo: jakubkrehel/skills, MIT licence, last commit 2026-12-10. — [GitHub](https://github.com/jakubkrehel/skills)
- Popularity: 14.0K stars; better-accessibility first seen 2026-07-23 with 47.1K installs on the page; audits Pass / Pass / Pass. — [skills.sh](https://skills.sh/jakubkrehel/skills/better-accessibility)
- Installs from the CLI: better-ui 59.4K, better-typography 54.7K, better-colors 50.5K, better-layout 48.6K, better-interface 47.2K, better-accessibility 47K. The separate repo jakubkrehel/make-interfaces-feel-better has 81.2K. — [skills.sh](https://skills.sh/jakubkrehel/skills/better-layout)
- Install: `npx skills add https://github.com/jakubkrehel/skills --skill better-accessibility` (same pattern for the others). — [skills.sh](https://skills.sh/jakubkrehel/skills/better-accessibility)
- better-layout covers "room for translated text". It says: "Translated strings grow, and short ones grow proportionally more, so a one-word button label is the riskiest thing on the screen." — [better-layout SKILL.md](https://github.com/jakubkrehel/skills/blob/HEAD/skills/better-layout/SKILL.md)
- better-accessibility reviews keyboard, focus, ARIA, forms, announcements, motion and zoom against WCAG 2.2, and has a skip-link section. It hands contrast to better-colors and language metadata to better-typography. — [better-accessibility SKILL.md](https://github.com/jakubkrehel/skills/blob/HEAD/skills/better-accessibility/SKILL.md)
- Some reference files mention React or Tailwind: four better-accessibility reference files and several better-colors files matched a grep. The rules are mostly CSS and HTML. — [better-accessibility folder](https://github.com/jakubkrehel/skills/tree/HEAD/skills/better-accessibility)
- viewport-audit "saves annotated before and after screenshots to your desktop" and ships `measure.js` and `sweep.mjs`. — [viewport-audit SKILL.md](https://github.com/jakubkrehel/skills/blob/HEAD/skills/viewport-audit/SKILL.md)

**4. ibelick fixing-accessibility: TRIAL. ibelick baseline-ui: SKIP.**
- Popularity: fixing-accessibility 25.1K installs; 12.1K stars on ibelick/ui-skills; first seen 2026-01-22; audits Pass / Pass / Pass. baseline-ui has 28.2K installs. — [skills.sh](https://skills.sh/ibelick/ui-skills/fixing-accessibility)
- Install as listed: `npx skills add https://github.com/ibelick/ui-skills --skill fixing-accessibility`. — [skills.sh](https://skills.sh/ibelick/ui-skills/fixing-accessibility)
- Repo drift: the default branch of ibelick/ui-skills is now the ui-skills.com Astro website and contains no SKILL.md. Its registry points to `raw.githubusercontent.com/ibelick/skills/main/skills/...`, so the skill files now live in ibelick/skills (MIT, last commit 2026-12-11). — [ui-skills registry.ts](https://github.com/ibelick/ui-skills/blob/HEAD/src/data/registry.ts); [ibelick/skills](https://github.com/ibelick/skills)
- fixing-accessibility (135 lines) has no framework mentions. It covers names, keyboard, focus, semantics, forms, announcements, contrast and media, and prefers native HTML over ARIA with minimal changes. — [SKILL.md](https://github.com/ibelick/skills/blob/HEAD/skills/fixing-accessibility/SKILL.md); [skills.sh](https://skills.sh/ibelick/ui-skills/fixing-accessibility)
- baseline-ui requires the React and Tailwind stack. Its rules say:
  - "MUST use Tailwind CSS defaults"
  - "MUST use `motion/react`"
  - "MUST use `cn` utility (`clsx` + `tailwind-merge`)"
  - "MUST use accessible component primitives … (`Base UI`, `React Aria`, `Radix`)"

  — [baseline-ui SKILL.md](https://github.com/ibelick/skills/blob/HEAD/skills/baseline-ui/SKILL.md)

**5. AccessLint skills (accessibility-audit, scan, fix, inspect, diff): TRIAL for the website only.**
- Repo: accesslint/skills, last commit 2026-11-29. No LICENSE file was found at the root. — [GitHub](https://github.com/accesslint/skills)
- Installs from the CLI: accessibility-audit 1.8K, accessibility-scan 1.6K, accessibility-fix 1.5K, accessibility-inspect 1.5K, accessibility-diff 1.5K. — [skills.sh](https://skills.sh/accesslint/skills/accessibility-audit)
- Install: `npx skills add accesslint/skills@accessibility-audit` (CLI form). — [skills.sh](https://skills.sh/accesslint/skills/accessibility-audit)
- Behaviour:
  - accessibility-audit runs a full WCAG 2.2 audit "following the WCAG-EM methodology".
  - accessibility-scan runs `npx -y @accesslint/chrome@latest ensure` and then `npx -y @accesslint/cli@latest scan`.
  - accessibility-inspect expects `chrome-devtools-mcp@latest`.
  - The skills call AccessLint MCP tools (`mcp__plugin_accesslint_accesslint__audit_html`).

  — [accessibility-scan SKILL.md](https://github.com/accesslint/skills/blob/HEAD/plugins/accesslint/skills/accessibility-scan/SKILL.md); [accessibility-audit SKILL.md](https://github.com/accesslint/skills/blob/HEAD/plugins/accesslint/skills/accessibility-audit/SKILL.md)
- Snyk's March 2026 list includes AccessLint and notes that it bundles an MCP server. — [Snyk](https://snyk.io/articles/top-claude-skills-ui-ux-engineers/)

**6. Impeccable (Paul Bakaus): TRIAL for website critique and polish, run with care.**
- Repo: pbakaus/impeccable, Apache 2.0, last commit 2026-12-12. — [GitHub](https://github.com/pbakaus/impeccable)
- Popularity: impeccable 480.1K installs (CLI) / 481.0K (page); 125.4K stars; first seen 2026-04-08. Audits: Gen Agent Trust Hub Pass, **Socket Warn, Snyk Warn**. Older listings: polish 85.2K, frontend-design 53.2K, teach-impeccable 50K. — [skills.sh](https://skills.sh/pbakaus/impeccable/impeccable)
- Install: `npx skills add https://github.com/pbakaus/impeccable --skill impeccable`. — [skills.sh](https://skills.sh/pbakaus/impeccable/impeccable)
- Skill v4.13.8 has one entry point with sub-commands: audit, critique, polish, typeset, layout, clarify, harden ("Production errors, i18n"), adapt, distill, quieter, init (writes PRODUCT.md), document (writes DESIGN.md) and others. It chooses a mode per surface: Persuade (marketing), Operate (tools), Read (docs). Its principles say "Refinement preserves; redesign replaces." — [SKILL.md](https://github.com/pbakaus/impeccable/blob/HEAD/.claude/skills/impeccable/SKILL.md)
- Launcher: `scripts/impeccable` is a shell script that runs a platform binary, engine 0.1.42. It checks a version-pinned cache and download against `engine-checksums.txt`. It can offer design hooks that "run this launcher on every edit", and an `npx -y … hooks install-codex`. — [launcher](https://github.com/pbakaus/impeccable/blob/HEAD/.claude/skills/impeccable/scripts/impeccable)
- Reviews:
  - Builder.io (2026-11-24) calls it "the first thing I load whenever I start UI work" and notes that it "burns through tokens".
  - Comparison blogs found by search rank it at or near the top for generating polished UI. These were not fetched and their methods vary.

  — [Builder.io](https://www.builder.io/blog/claude-skills-for-designers)

**7. Anthropic `frontend-design`: ASSESS. Already installed in this session.**
- Repo: anthropics/skills, last commit 2026-12-04. The skill folder has its own LICENSE.txt. — [GitHub](https://github.com/anthropics/skills/tree/HEAD/skills/frontend-design)
- Popularity: 1.2M installs; 207.1K stars; first seen 2026-01-19; audits Pass / Pass / Pass. — [skills.sh](https://skills.sh/anthropics/skills/frontend-design)
- Install: `npx skills add https://github.com/anthropics/skills --skill frontend-design`. — [skills.sh](https://skills.sh/anthropics/skills/frontend-design)
- Content: a 71-line generative brief. It asks for aesthetic direction, a two-pass plan with a "compact token system", and sparing motion. It says to "Choose your typefaces deliberately, not the default families you would reach for on any other project". — [SKILL.md](https://github.com/anthropics/skills/blob/HEAD/skills/frontend-design/SKILL.md)
- Builder.io: "It never did much for me, so it isn't here." — [Builder.io](https://www.builder.io/blog/claude-skills-for-designers)

**8. UI UX Pro Max: SKIP as a new adoption. Already installed and already applied.**
- Repo: nextlevelbuilder/ui-ux-pro-max-skill, MIT, last commit 2026-12-12. — [GitHub](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
- Popularity: 507.5K installs (CLI) / 507.7K (page); 162.6K stars; first seen 2026-01-19; audits Pass / Pass / Pass. — [skills.sh](https://skills.sh/nextlevelbuilder/ui-ux-pro-max-skill/ui-ux-pro-max)
- Install: `npx skills add https://github.com/nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max`. — [skills.sh](https://skills.sh/nextlevelbuilder/ui-ux-pro-max-skill/ui-ux-pro-max)
- How it works: a local Python 3 search (`search.py`, `core.py`) over CSV data. The data covers 80 styles, 194 palettes, 74 font pairings, 141 UX guidelines and a `google-fonts.csv`. — [SKILL.md](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/HEAD/.claude/skills/ui-ux-pro-max/SKILL.md)
- Its 23 stack files have no plain HTML/CSS stack; `html-tailwind` is the closest. — [data/stacks](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/HEAD/src/ui-ux-pro-max/data/stacks)
- Snyk says the Python tool queries local CSV and advises reading `scripts/search.py` first. — [Snyk](https://snyk.io/articles/top-claude-skills-ui-ux-engineers/)
- The project already applied it: "This round applies the uploaded UI UX Pro Max skill's … guidance … Its marketing-page templates do not match this utility, so the app keeps its existing semantic green theme and system fonts." — [docs/UI-DESIGN.md](docs/UI-DESIGN.md)

**9. taste-skill `design-taste-frontend`: SKIP.**
- Repo: leonxlnx/taste-skill, MIT, last commit 2026-11-27. — [GitHub](https://github.com/leonxlnx/taste-skill)
- Popularity: 893.5K installs (CLI) / 894.4K (page); 128.3K stars; first seen 2026-02-21. Audits: **Gen Agent Trust Hub Fail**, Socket Pass, **Snyk Warn**. — [skills.sh](https://skills.sh/leonxlnx/taste-skill/design-taste-frontend)
- Install: `npx skills add https://github.com/leonxlnx/taste-skill --skill design-taste-frontend`. — [skills.sh](https://skills.sh/leonxlnx/taste-skill/design-taste-frontend)
- Scope: the 381-line SKILL.md is aimed at work "inside an existing React, Next.js, Vue, Svelte, Astro or Tailwind project". — [SKILL.md](https://github.com/leonxlnx/taste-skill/blob/HEAD/skills/taste-skill/SKILL.md)
- Builder.io: "taste-skill builds a company or marketing site from a short brief." — [Builder.io](https://www.builder.io/blog/claude-skills-for-designers)
- Sibling listings exist but are not in the current repo HEAD, which has only `skills/taste-skill`: high-end-visual-design 459K, minimalist-ui 425.2K, industrial-brutalist-ui 397K. — [skills.sh search](https://skills.sh/leonxlnx/taste-skill/design-taste-frontend)

**10. GoogleChrome modern-web-guidance: ASSESS. Its `chrome-extensions` skill: TRIAL for the extension.**
- Repo: GoogleChrome/modern-web-guidance, Apache 2.0, last commit 2026-12-07. — [GitHub](https://github.com/GoogleChrome/modern-web-guidance)
- Popularity: 112.4K installs (CLI) / 112.7K (page); 30.3K stars; first seen 2026-05-19. Audits: Pass, Pass, **Snyk Fail**. chrome-extensions has 24K installs. — [skills.sh](https://skills.sh/googlechrome/modern-web-guidance/modern-web-guidance)
- Install: `npx skills add https://github.com/googlechrome/modern-web-guidance --skill modern-web-guidance`. — [skills.sh](https://skills.sh/googlechrome/modern-web-guidance/modern-web-guidance)
- At run time the skill executes `npx -y modern-web-guidance@latest search "<query>" --skill-version 2026_12_03-43a3eefc` and `… retrieve "<id>"`. That means an npm download on every use, at an unpinned `@latest`. It triggers on dialogs, tables, dark mode, forms and similar topics. — [SKILL.md](https://github.com/GoogleChrome/modern-web-guidance/blob/HEAD/skills/modern-web-guidance/SKILL.md)
- chrome-extensions (530 lines) has 20 "Mandatory Rules" for MV3, for example "Side panel: you MUST provide a way to open it" and "Service workers are ephemeral". It also has a Chrome Web Store section that creates a `CHROMEWEBSTORE.md`. It is mostly not about visual design. — [chrome-extensions SKILL.md](https://github.com/GoogleChrome/modern-web-guidance/blob/HEAD/skills/chrome-extensions/SKILL.md)

**11. Anthropic knowledge-work "design" plugin (accessibility-review, design-critique, ux-copy, design-system, design-handoff, user-research, research-synthesis): ux-copy and design-system TRIAL; accessibility-review and design-critique ASSESS.**
- Repo: anthropics/knowledge-work-plugins, Apache 2.0, last commit 2026-12-08. The marketplace is named `knowledge-work-plugins` and the plugin `design` ("critique, design system management, UX writing, accessibility audits…"). — [marketplace.json](https://github.com/anthropics/knowledge-work-plugins/blob/HEAD/.claude-plugin/marketplace.json)
- Popularity: accessibility-review 5.0K installs; 37.9K stars; first seen 2026-02-24; audits Pass, Pass, **Snyk Warn**. From the CLI: design-critique 7.1K, ux-copy 5.9K. — [skills.sh](https://skills.sh/anthropics/knowledge-work-plugins/accessibility-review)
- Install a single skill with `npx skills add https://github.com/anthropics/knowledge-work-plugins --skill accessibility-review`. — [skills.sh](https://skills.sh/anthropics/knowledge-work-plugins/accessibility-review)
- accessibility-review is a "WCAG 2.1 AA" quick reference. It lists "2.5.5 Touch target >= 44x44 CSS pixels" among the AA criteria, and it does not list 3.1.1, 2.4.1 or 1.4.10. — [SKILL.md](https://github.com/anthropics/knowledge-work-plugins/blob/HEAD/design/skills/accessibility-review/SKILL.md)
- In WCAG 2.1, 2.5.5 Target Size is Level AAA. — [W3C WCAG 2.1](https://www.w3.org/TR/WCAG21/#target-size)
- design-system audits "naming inconsistencies or hardcoded values across components". — [SKILL.md](https://github.com/anthropics/knowledge-work-plugins/blob/HEAD/design/skills/design-system/SKILL.md)

**12. mgifford accessibility-skills (34 skills, among them progressive-enhancement, light-dark-mode, color-contrast, keyboard, plain-language, cli-audit): TRIAL for progressive-enhancement and color-contrast.**
- Repo: mgifford/accessibility-skills, **AGPL-3.0**, last commit 2026-12-09. The README says the skills are "derived from `examples/` best practice guides". — [GitHub README](https://github.com/mgifford/accessibility-skills)
- Installs from the CLI: keyboard 253, forms 248, color-contrast 244, plain-language 239, accessibility-general 198, light-dark-mode 195, progressive-enhancement 161. — [skills.sh](https://skills.sh/mgifford/accessibility-skills/color-contrast)
- light-dark-mode is 1,032 lines. It includes `<meta name="color-scheme" content="light dark">` and also JS `matchMedia` toggle patterns. — [light-dark-mode SKILL.md](https://github.com/mgifford/accessibility-skills/blob/HEAD/skills/light-dark-mode/SKILL.md)

**13. Smaller or not-inspected candidates.**
- owl-listener/designer-skills `dark-mode-design`: ASSESS. MIT, last commit 2026-11-30, 111 skills. dark-mode-design has 3.3K installs and is 39 lines on adapting an existing palette to dark mode; typography-scale has 3.5K. — [SKILL.md](https://github.com/owl-listener/designer-skills/blob/HEAD/ui-design/skills/dark-mode-design/SKILL.md)
- uxpilot-ai/frontend-design-skill `ui-design`: SKIP. 255.5K installs; Apache 2.0; last commit 2026-11-25. It requires adding the remote MCP server `https://mcp.uxpilot.net/mcp`, signing in to a UX Pilot account, and spending credits for generated designs. — [SKILL.md](https://github.com/uxpilot-ai/frontend-design-skill/blob/HEAD/skills/ui-design/SKILL.md)
- Not inspected (gap): wshobson/agents `accessibility-compliance` 16.1K and `wcag-audit-patterns` 13.8K; github/awesome-copilot `web-design-reviewer` 14.9K; addyosmani/agent-skills `accessibility-engineering` 11.8K; wondelai/skills `web-typography` 11.3K; vojtaholik/good-css 2.4K. — [skills.sh search](https://skills.sh/wshobson/agents/wcag-audit-patterns)

### Inferences
- Rating summary for this project:

  | Rating | Skills |
  |---|---|
  | Adopt | web-design-guidelines (already present), Addy Osmani accessibility |
  | Trial | Krehel better-layout / better-accessibility / better-colors; ibelick fixing-accessibility; AccessLint (website only); Impeccable critique and polish; Chrome `chrome-extensions`; knowledge-work ux-copy and design-system; mgifford progressive-enhancement and color-contrast |
  | Assess | frontend-design; modern-web-guidance; knowledge-work accessibility-review and design-critique; owl-listener dark-mode-design; Addy seo, performance, core-web-vitals and best-practices; Krehel interface-review |
  | Skip | UI UX Pro Max (already applied), taste-skill, ibelick baseline-ui, Krehel viewport-audit, UX Pilot ui-design, uizze.sh ui-taste, design-mobile-apps |

- Popularity and fit are inversely related here. The most-installed skills are generators tuned for React/Tailwind marketing pages. The best fits for a finished, no-JS, deliberately system-font site are small rulebook and audit skills.
- Trust ranking by observable signals, from strongest to weakest:
  - Pass on all three audits and no scripts: WIG, Addy accessibility, Krehel, ibelick fixing-accessibility.
  - Local Python scripts: UI UX Pro Max.
  - Unpinned `npx @latest` at run time: modern-web-guidance, AccessLint.
  - Native binary plus hooks: Impeccable.
  - Gen Agent Trust Hub Fail: taste-skill.

### Gaps
- Weekly install trends were not shown on any skills.sh page fetched. Star counts for accesslint, mgifford, owl-listener and uxpilot were not obtained because the GitHub API was blocked.
- Installs for Addy `best-practices` and `core-web-vitals` were not obtained.
- The contents of anthropics/claude-plugins-official were not verified. The exact Claude plugin command for the knowledge-work design plugin is inferred from the marketplace and plugin names (`/plugin install design@knowledge-work-plugins`) and was not tested.
- Whether `npx skills add …/ibelick/ui-skills` still resolves after the files moved to ibelick/skills was not tested.
- The claim about inflated install counts on skills.sh comes from a search snippet; the source page returned 404. Independent comparison blogs (uxplanet, claudeskills.info, pasqualepillitteri.it) were not fetched.

## Q2. What does each skill check or produce, does it work on plain HTML/CSS, what does it need (scripts, network, keys), and what would it change here?

### Takeaway
Every Adopt/Trial skill works on plain HTML/CSS. Only AccessLint, modern-web-guidance, Impeccable and the optional Lighthouse/axe steps need network or executables. The changes they would propose are small and concrete:
- a skip link and `:focus-visible` styles on the site
- `theme-color` and `color-scheme` meta tags
- typographic details such as `…`, `text-wrap: balance` and `tabular-nums`
- setting the document language on the localized extension pages
- German-length layout checks
- tokenizing hard-coded colours in the extension CSS

The generators would push typefaces, motion or frameworks that the project has deliberately declined.

### Cited Findings
- The site's constraints:
  - CSP `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'none'; … form-action 'none'`
  - `framework: null`, `buildCommand: null`

  Third-party fonts and any script are therefore blocked. Self-hosted fonts would fall under `default-src 'self'`. — [website/vercel.json](website/vercel.json)
- The site uses system fonts (`system-ui, -apple-system, "Segoe UI", Roboto`). Its light/dark tokens sit on `:root` under `prefers-color-scheme` and `[data-theme]`, and dark screenshots are swapped with `<picture><source media="(prefers-color-scheme: dark)">`. — [website/styles.css](website/styles.css); [website/index.html](website/index.html)
- The extension UI decision: "keeps its existing semantic green theme and system fonts. No remote assets or runtime dependencies are introduced". It already has a skip link, visible focus, reduced motion and wrapping navigation. — [docs/UI-DESIGN.md](docs/UI-DESIGN.md)

Requirements per skill:

| Skill | Needs | Source |
|---|---|---|
| WIG | Read only; rules bundled; no network | [SKILL.md](https://github.com/vercel-labs/agent-skills/blob/HEAD/skills/web-design-guidelines/SKILL.md) |
| Addy accessibility | None; Lighthouse/axe via npx optional | [SKILL.md](https://github.com/addyosmani/web-quality-skills/blob/HEAD/skills/accessibility/SKILL.md) |
| Krehel skills | None for review; viewport-audit runs browser scripts and writes screenshots to the desktop | [viewport-audit](https://github.com/jakubkrehel/skills/blob/HEAD/skills/viewport-audit/SKILL.md) |
| ibelick fixing-accessibility | None | [SKILL.md](https://github.com/ibelick/skills/blob/HEAD/skills/fixing-accessibility/SKILL.md) |
| AccessLint | `npx -y @accesslint/cli@latest`, `@accesslint/chrome@latest`, an MCP server, Chrome | [scan SKILL.md](https://github.com/accesslint/skills/blob/HEAD/plugins/accesslint/skills/accessibility-scan/SKILL.md) |
| Impeccable | Native engine binary (checksum-verified), optional hooks, screenshots | [launcher](https://github.com/pbakaus/impeccable/blob/HEAD/.claude/skills/impeccable/scripts/impeccable) |
| UI UX Pro Max | Python 3, local CSV | [SKILL.md](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/HEAD/.claude/skills/ui-ux-pro-max/SKILL.md) |
| modern-web-guidance | `npx -y modern-web-guidance@latest` on each query | [SKILL.md](https://github.com/GoogleChrome/modern-web-guidance/blob/HEAD/skills/modern-web-guidance/SKILL.md) |
| UX Pilot | Remote MCP, account, credits | [SKILL.md](https://github.com/uxpilot-ai/frontend-design-skill/blob/HEAD/skills/ui-design/SKILL.md) |

- None of the inspected skills requires an API key, except UX Pilot's account sign-in. — Sources as in the table above.
- frontend-design's "Choose your typefaces deliberately, not the default families" conflicts with the project's system-font decision. UI UX Pro Max ships `google-fonts.csv` font pairings, which would be blocked by the CSP if loaded from Google. — [frontend-design SKILL.md](https://github.com/anthropics/skills/blob/HEAD/skills/frontend-design/SKILL.md); [UI UX Pro Max data](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/HEAD/src/ui-ux-pro-max/data); [website/vercel.json](website/vercel.json)
- baseline-ui mandates Tailwind, `motion/react`, `cn` and React primitives. — [baseline-ui SKILL.md](https://github.com/ibelick/skills/blob/HEAD/skills/baseline-ui/SKILL.md)
- taste-skill targets React, Next.js, Vue, Svelte, Astro or Tailwind projects. — [taste SKILL.md](https://github.com/leonxlnx/taste-skill/blob/HEAD/skills/taste-skill/SKILL.md)
- WIG rules that the site currently misses, all verified locally on 2026-12-12:
  - None of the seven pages has `<meta name="theme-color">` or `<meta name="color-scheme">`. The CSS does set `color-scheme` on `:root`.
  - `styles.css` has no `text-wrap`, no `prefers-reduced-motion`, and only one `:focus-visible` rule (on `.link-card`).

  — [command.md](https://github.com/vercel-labs/agent-skills/blob/HEAD/skills/web-design-guidelines/references/command.md); [website/styles.css](website/styles.css)
- Extension CSS has hard-coded colour literals outside tokens, for example `.reformulation-delta.drop{background:#fdecea;color:#9e1c0e}` and its dark override `#471c18`/`#ffb4ab`. This is a direct target for knowledge-work `design-system` ("hardcoded values") or Krehel `better-colors`. — [src/options/history.css](src/options/history.css)

### Inferences
Concrete first task per Adopt/Trial skill:
1. **WIG** (already installed): review `website/*.html` and `website/styles.css`, then `src/options/{popup,options,sidepanel,history,library}.html` and their CSS. Expected findings:
   - a skip link on the site
   - `theme-color` and `color-scheme` meta tags
   - `text-wrap: balance` on `.hero h1` and `.page-head h1`
   - `tabular-nums` on the `.grid` and `.files` tables and on score numbers
   - `translate="no"` on the "Ingredient Check" brand
   - `…` in German and English strings

   Ignore its Tailwind-phrased fixes.
2. **Addy accessibility**: a WCAG 2.2 AA pass on the extension pages, led by 3.1.1 Language of Page (see Q4). Then check 2.5.8 target size on popup controls and 2.4.11 focus-not-obscured.
3. **Krehel better-layout**: render the popup, settings and side panel with `_locales/de` strings at narrow widths, and fix truncation or overflow from German expansion. `scripts/ui-review.mjs` loads only `_locales/en/messages.json`. Better-colors: audit the hard-coded colours in `history.css` against tokens and both themes.
4. **ibelick fixing-accessibility**: minimal-diff a11y fixes on dynamic extension UI in `popup.js` and `simple-ui.js`: names, live announcements, focus after disclosure.
5. **AccessLint**: serve `website/` locally, the way `website-check.mjs` already does, run accessibility-scan or accessibility-audit (WCAG-EM sample of the seven pages), and triage. Pin the `@accesslint/*` versions by hand to honour the project's pinning rule.
6. **Impeccable**: `critique` of `index.html` in Persuade mode and `polish` of `install.html` and `faq.html` in Read mode, in a scratch branch. Decline the hooks, and tell it to keep system fonts and add no JS.
7. **knowledge-work `ux-copy`**: review empty states, errors and CTAs in `_locales/en` and `_locales/de` messages. `design-system`: produce a token inventory across `ui.css`, `simple-ui.css`, `history.css`, `library.css` and `sorted.css`.
8. **chrome-extensions**: check the popup and side panel against its MV3 rules, for example that a side panel needs an open path. Optionally draft a store listing. It is not a design tool.
9. **mgifford progressive-enhancement**: confirm the no-JS patterns hold. The FAQ uses native `<details>`, and theme follows `prefers-color-scheme` plus `<picture>`. This is mostly a validation pass. Do not copy AGPL text into the repo.

### Gaps
- No skill was actually run, so the expected findings above are predictions from each skill's rule text matched against the repo's current files.
- Whether the knowledge-work `ux-copy` skill handles German copy was not checked.

## Q3. Which skills would duplicate what the repo already enforces?

### Takeaway
`website-check.mjs` and `ui-review.mjs` already enforce, at fixed widths and in light and dark themes:
- alt text
- broken images
- horizontal overflow
- theme loading
- no scripts plus the CSP header
- navigation `aria-current`
- anchor targets
- page errors

Skills whose value is mainly viewport or overflow sweeps (Krehel `viewport-audit`), header and security hygiene (Addy `best-practices`) or alt and image checks add little. The un-enforced areas are WCAG semantics beyond alt, contrast, focus styling, page language, and German-locale layout.

### Cited Findings
- `website-check.mjs` loops over `['light', 'dark']` × widths `[390, 1280]` × every route. It asserts:
  - the CSP includes `script-src 'none'`, plus `X-Content-Type-Options: nosniff`
  - each page has an `h1`
  - no overflow, no scripts, no missing anchors, no broken images and no missing alt (`noAlt`)
  - the theme matches the emulated scheme
  - each page marks itself in the navigation
  - the privacy page discloses the OAuth scope
  - every on-site link and `#hash` target exists

  — [scripts/website-check.mjs](scripts/website-check.mjs)
- `ui-review.mjs` (`npm run ui:check`) renders the real settings, popup, label library, purchase-history and report pages. It checks settings search, detail-level change, keyboard goal tabs, label scoring, dark appearance, page errors and overflow at 375px, and takes screenshots. — [docs/UI-DESIGN.md](docs/UI-DESIGN.md)
- `ui-review.mjs` reads only `_locales/en/messages.json`, so German strings are never rendered in that check. — [scripts/ui-review.mjs](scripts/ui-review.mjs)
- `CLAUDE.md` already has a project-wide rule on one readability gate. `tests/languages.test.js` fails if a content script copies the threshold. These are not design-related, but they show the project's test-first habit. — [CLAUDE.md](CLAUDE.md)
- The installed `seo-audit` skill (session list) overlaps with Addy `seo` and ibelick `fixing-metadata`. — this session's available-skills list (2026-12-12)

### Inferences
- **Duplicates**:
  - Krehel viewport-audit duplicates the overflow sweeps at 375, 390 and 1280px.
  - Addy best-practices duplicates the CSP, nosniff and no-script checks.
  - The alt-text portions of every a11y skill duplicate the `noAlt` and `brokenImages` checks.
  - WIG's dark-mode `color-scheme` advice partly overlaps the existing theme assertion; the CSS already sets `color-scheme`.
- **Not duplicated, so these are where skills add value**:
  - contrast ratios
  - focus-indicator styling
  - skip link and landmarks
  - 3.1.1 language on localized extension pages
  - German text expansion
  - typography micro-rules
  - token hygiene in the extension CSS
  - copy quality
- Any useful finding a skill produces could be turned into an assertion in `website-check.mjs` or `ui-review.mjs`, for example a `lang` check or a German locale pass. That fits the repo's habit of encoding rules as tests.

### Gaps
- `tests/*.test.js` were not read in full, so a unit test may cover some a11y attribute (for example `aria-*` on the panel) that is not listed here.

## Q4. Which accessibility gaps would a skill likely catch on this no-JS static site and the extension UI?

### Takeaway
The clearest real gap is on the extension pages. Every page in `src/options/` hard-codes `<html lang="en">` while `data-i18n` swaps the text to German, and no script updates `lang`. That is likely a WCAG 3.1.1 (Level A) failure for German users. On the website the gaps are best-practice rather than conformance:
- no skip link (the `<main>` landmark may satisfy 2.4.1)
- default-only focus rings except on `.link-card`
- no `theme-color` or `color-scheme` meta tags
- no `text-wrap`

Text contrast passes AA in both themes. No skill was needed to find these, but Addy accessibility, Krehel better-layout and WIG would each surface them.

### Cited Findings
- All eight extension pages declare `lang="en"`: history, library, options, popup, report, sidepanel, sorted and welcome. — [src/options/*.html](src/options/popup.html)
- `popup.html` has 43 and `options.html` has 178 `data-i18n`/`__MSG_` hooks. `popup.js` and `library.js` replace `textContent` from `data-i18n`. A grep of `src/**/*.js` found no `documentElement.lang`, `setAttribute('lang'` or `getUILanguage`. — [src/options/popup.js](src/options/popup.js); [src/options/library.js](src/options/library.js)
- WCAG 3.1.1 Language of Page is Level A and requires the default human language of each page to be programmatically determinable. — [W3C Understanding 3.1.1](https://www.w3.org/WAI/WCAG22/Understanding/language-of-page.html)
- The seven site pages have `lang="en"`. No page has a skip link; the only "skip" text match is FAQ prose. The pages use `<header>`, `<nav aria-label="Main navigation">` and `<main>`. — [website/index.html](website/index.html)
- WCAG 2.4.1 Bypass Blocks lists ARIA landmarks and headings among its sufficient techniques, so a skip link is not strictly required where `<main>` exists. — [W3C Understanding 2.4.1](https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html)
- The extension already has a skip link (`.ui-skip` in `simple-ui.css`, used by `options.html` and `welcome.html`), `:focus-visible` outlines in `history.css`, `library.css` and `sorted.css`, and `prefers-reduced-motion` blocks in `ui.css` and `simple-ui.css`. — [src/options/simple-ui.css](src/options/simple-ui.css); [src/options/history.css](src/options/history.css)
- Contrast ratios computed locally from the `website/styles.css` tokens with the WCAG relative-luminance formula:

  | Pair | Light theme | Dark theme |
  |---|---|---|
  | `--muted` on `--bg` | 5.69:1 | 7.19:1 |
  | `--accent` on `--bg` | 4.82:1 | 8.01:1 |
  | `--accent-ink` on `--accent` | 5.04:1 | 8.20:1 |
  | `--text` on `--bg` | 15.15:1 | not computed |
  | `--line` borders on their background | 1.21:1 | 1.26:1 |

  All text pairs pass AA 4.5:1. The `--accent` pair matters most for the small uppercase `.eyebrow` text. — [website/styles.css](website/styles.css); [WCAG contrast definition](https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio)
- WCAG 1.4.11 Non-text Contrast does not require a visible boundary on a button that is identified by its text. So the 1.21:1 border on the secondary `.btn` is likely not a failure, though a design skill may flag it. — [W3C Understanding 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- The site's only transition is `.link-card { transition: border-color .15s }`, and there are no animations. — [website/styles.css](website/styles.css)

### Inferences
- **Highest-value fix, extension.** Set the document language from the resolved message locale. The safest form is a message key such as `"lang": "en"` / `"de"` in each `_locales/*/messages.json`, applied in the shared i18n loop. `chrome.i18n.getUILanguage()` is the wrong source: a French browser falls back to English strings but would get `lang="fr"`. Then add a `lang` assertion and a German-locale render to `ui-review.mjs`. Preflight's rule against `de` messages that equal the English text would be satisfied, since "de" ≠ "en".
- **Website, low-cost polish.** Add:
  - a visually hidden skip link (CSS only, works without JS)
  - an explicit `:focus-visible` outline using `--accent` with offset, because the default ring on the green `.btn.primary` may be hard to see
  - `<meta name="color-scheme" content="light dark">` to prevent a flash before the CSS loads
  - `<meta name="theme-color">` for each scheme
  - `text-wrap: balance` on headings
  - a `prefers-reduced-motion` guard, which is a formality given a single 0.15s colour transition

  All of these work under `script-src 'none'`.
- **German expansion.** This is the most likely layout risk in the extension UI. Fixed widths such as `.filters input{max-width:185px}`, `td:nth-child(2){min-width:180px}` and px font sizes in `history.css` and `library.css` are candidates for Krehel better-layout's "room for translated text" checks.
- **Rule of thumb from the cited audit text.** The skills most likely to catch the 3.1.1 issue are those that list "Page language (3.1.1)" explicitly: Addy accessibility and WIG's i18n section. The Anthropic accessibility-review quick reference does not list 3.1.1, so it would likely miss it.

### Gaps
- No screen-reader or real-keyboard testing was done. Focus-ring visibility on `.btn.primary` is an inference, not a measurement.
- Contrast was computed for the site tokens only. The extension's `ui.css` tokens and the hard-coded colours in `history.css` were not measured.
- Whether any page in `src/options/` sets `lang` by some other route, for example a shared script outside `src/` loaded by the HTML, was checked only by grepping `src/**/*.js`.

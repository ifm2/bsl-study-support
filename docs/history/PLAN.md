# Deaf History Challenge — implementation plan

## Purpose

Deliver the History section described in [SPEC.md](SPEC.md) as a staged addition to the existing static BSL Study Support site. Keep the historical dataset separate from application code, preserve Study Guide and Resources behaviour, and keep Version 1.0 within the specified scope.

The lead developer owns architecture, coordination, integration and final verification. Use actual specialist subagents when development begins and when they are available. Limit initial parallel work to three agents, with clear file ownership and shared interfaces. Do not begin parallel implementation until the discovery decisions below are reviewed and approved by the lead.

## Phase 1 — repository and source discovery

**Lead / Repository Explorer (read-only initially)**

- Reconfirm repository instructions, static-site architecture, navigation, styles, reusable components, existing tests and deployment process.
- Fetch and inspect the published spreadsheet CSV, including its actual headers, representative rows, quoting, multiline values, and current data quality. Do not infer existing column names from the proposed metadata list in the spec.
- Report current fields, proposed field mappings, missing metadata, CORS or hosting constraints, and integration risks. Do not modify spreadsheet columns or invent historical material.
- Return a short implementation proposal identifying likely files to add or change, without changing code.

**Exit gate:** Lead records decisions for field mapping, shared card model, category definitions, game state, persistence schema, module boundaries, test strategy and file ownership. Confirm the approach fits the current repository before delegation.

## Phase 2 — shared interfaces and architecture

The lead defines and documents interfaces before independent implementation begins:

- Normalised historical card fields, optional metadata, validation outcomes and review eligibility.
- Category identifiers and multi-category filter semantics (OR).
- Stable card IDs and deterministic deck input/order rules.
- Game state and result shapes shared by UI, game engines and persistence.
- Chronological comparison rules, including date precision and same-year placement.
- Versioned local storage keys, migration/reset behaviour and daily result semantics.
- Browser module boundaries and test seams compatible with the repository's plain HTML/CSS/JavaScript conventions.

Keep CSV field mapping in the data layer. Solo and Daily Challenge must call the same chronological placement engine. Avoid dependencies and backend infrastructure unless specifically approved.

## Phase 3 — parallel implementation

After the exit gate, delegate up to three concurrent workstreams. Each assignment must include context, interfaces, file ownership, acceptance criteria and deliverables. Use isolated worktrees or branches when practical; avoid overlapping edits.

1. **Data Engineer:** CSV parser/loader, field mapping, validation/normalisation, category filtering, stable IDs, duplicate prevention, seeded selection support, fallback behaviour and `DATA_SCHEMA.md`.
2. **Game Developer:** Guess the Year scoring and state, chronological placement engine, same-year/date-precision handling, Solo Challenge and deterministic Daily Challenge. Keep rules and scoring in testable modules independent of UI.
3. **UI/UX Developer:** History navigation and landing page, game configuration, reusable card presentation, responsive timeline controls, feedback, result/revision screens, Sources & Credits and accessible visual styling.

Progress tracking depends on the agreed game and card interfaces. Once those are stable, assign localStorage, statistics, daily completion/streaks, preference and reset behaviour either to a dedicated persistence agent or a clearly scoped follow-up. Do not assign multiple agents the same files.

**Acceptance for each workstream:** matches agreed interfaces and existing conventions; no fabricated content, citations, translations, image rights or media URLs; handles documented error cases; includes relevant unit-level coverage; reports assumptions, blockers and unresolved questions.

## Phase 4 — integration

The lead reviews each contribution and integrates the data layer, game engines, persistence and UI. Resolve interface differences before merging changes. Confirm that:

- Guess the Year excludes imprecise dates from exact scoring unless an explicit fair range exists.
- Solo and Daily use one placement engine, and same-year events follow the selected displayed precision.
- Daily selection is stable by date and card IDs, independent of CSV row order, using Europe/London dates.
- Filtering does not duplicate multi-category cards and insufficient decks never silently shrink.
- Progress works when localStorage is missing, disabled or corrupt, and replay does not overwrite the first official daily result.
- Historical copy and image information retain citations, review state, credit and licence metadata; unreviewed cards can be withheld.
- No existing Study Guide or Resources functionality is unintentionally changed.

Update `DATA_SCHEMA.md` with observed CSV columns and mappings from discovery, and document material architectural decisions.

## Phase 5 — independent QA and accessibility review

After integration, ask a QA/accessibility reviewer who did not implement the reviewed feature to review and test it. Request severity-ranked, actionable findings covering:

- CSV parsing, validation, filtering, deck generation and deterministic daily selection.
- Scoring boundaries, correct/incorrect placements, equal-year events, date precision and insufficient-card cases.
- Persistence, migrations, daily streaks, interrupted sessions and reset.
- Keyboard-only play, focus visibility, semantic labels, live feedback, contrast, non-colour cues, zoom, touch target sizes and reduced motion against WCAG 2.2 AA principles.
- Desktop, tablet and mobile usability, including the long timeline and absence of page-wide horizontal overflow.
- Regression checks for Study Guide and Resources, maintainability and dependency necessity.

Resolve critical and high-priority findings before completion. Record accepted lower-priority issues and limitations.

## Phase 6 — verification and handoff

The lead reviews all changes, runs the available and newly added tests, verifies integrated navigation and game flows, checks responsive layouts, and confirms no unnecessary dependencies or backend services were introduced. Update usage, spreadsheet update and schema documentation.

Final handoff reports agents and delegated work, architecture decisions, features and files changed, tests and results, accessibility findings, content/licensing gaps, known limitations and next steps. Do not consider the work complete until integration and lead verification are finished.

## Current discovery notes

The repository is a static HTML/CSS/JavaScript site, with shared styling in `style.css`, root-level pages, plain browser scripts and GitHub Pages serving the repository root. The supplied 92-record, 26-column CSV remains the provisional source of truth. All rows are enabled, marked `Needs review`, and use year-level precision; descriptions and source URLs are blank, and image rights are unverified for 91 records. Under the revised beta direction, all valid enabled rows are playable, while original external images remain unused and locally generated, content-informed SVG illustrations are displayed. See the beta delivery plan above; the old review gate is no longer in force for this beta.

Implementation uses browser globals for the data and game helpers to fit the no-build architecture. A generated JavaScript copy of the CSV supports opening the site from `file://`; regenerate it with `python tools/generate_history_data.py` after updating the source CSV. The focused checks are `node tests/history-data.cjs` and `node tests/history-game.cjs`; existing site checks and browser prerequisites are documented in the repository README.

## Beta delivery plan (current direction)

The owner has superseded prior review-gate and artwork assumptions for the beta. This section governs the current release; see [the beta direction in the spec](SPEC.md#19-challenge-flow-revision).

1. **Data integration:** preserve the supplied 92-row CSV and all source text, dates, URLs, and metadata. Make valid enabled records playable regardless of content or image-rights review status. Keep validation and duplicate-ID protection.
2. **Game logic:** retain Guess the Year scoring and the shared timeline engine. Daily always uses the same six total events (five placements plus its anchor) for everyone on a Europe/London date, without filters. Custom supports category OR and difficulty filters, quick theme groups, configurable total event counts of 6/10/15/20, and exact-year Hard mode. Custom deck selection is fresh on each launch.
3. **Card illustrations and UI:** provide local symbolic SVG illustrations selected from card wording and themed with the first category. Do not depict named people, copy third-party branding, or load original historical URLs. Default the central `BSLHistoryConfig.usePlaceholderImages` switch to `true`. Add a Beta label and one discreet beta notice. Keep controls keyboard and touch friendly, responsive, and reduced-motion aware.
4. **Integration and QA:** lead agent checks all three end-to-end modes, score/results, filters, progress, no external original image requests, no page-wide mobile overflow, existing Study Guide and Resources behavior, and relevant unit/browser tests. Fix high-impact findings before handoff.
5. **Publication preparation:** keep the static GitHub Pages root deployment. Confirm the final files are deployable by that existing process without adding a server or backend. Do not push or deploy as part of local verification.

Historical content verification, source citations, original image rights, and finished artwork remain later editorial work and are not beta blockers. The local History Reviewer remains available for that phase. The beta does not convert provisional status into a claim that content or image rights have been verified.


## Current challenge flow update

The current UI has two entry points: Daily Challenge and Custom Challenge. Daily is a fixed deterministic six-card deck per Europe/London date with no settings. Custom combines the former Solo timeline and Guess the Year into one builder: quick theme launches and full tag/difficulty/count customisation, with exact-year Hard mode disabled by default. Daily score summaries and spoiler-free sharing use browser localStorage and Web Share/clipboard where supported. There is no cookie or backend persistence. The daily stats helper and game/UI tests cover these behaviors.


## Timeline interaction update

Use a four-button compact placement row (`<<`, `<`, `>`, `>>`), put years above card titles, and allow unlimited timeline retries without revealing the answer. Deduct 0.2 of the card's one point for each incorrect attempt, clamp at zero, and offer Skip after the first miss for zero points. Check retry, skip, feedback, fractional daily totals and responsive controls in the browser flow test. The landing page reports the card count in its single beta notice instead of a separate readiness block.


## Setup refinements

Daily hides its display settings behind an accessible top-right cog. Custom has six direct-launch theme buttons and a Quick Launch dual-handle year slider defaulting to 1900 through the latest eligible year. Full customisation uses a clamped dual-handle inclusive year range. Browser tests verify Quick Launch and full custom date ranges, mode-specific display-settings visibility and each theme shortcut surface.


## Feedback and sharing update

Incorrect placement feedback is shown on the card: red when wrong, blue after moving again, with retained attempted-position notes until a correct placement. Daily sharing offers native share, WhatsApp, copyable spoiler-free text and a downloadable vertical PNG for manual social posting. Instagram and TikTok do not receive direct web posts from this static site.

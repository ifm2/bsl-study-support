# Project instructions

## Project purpose

This website is an educational resource for British Sign Language students. It supports language learning, revision, and understanding British Deaf history and culture.

## Repository conventions

- Follow the existing architecture and coding conventions. This is a static site built with plain HTML, CSS, and browser JavaScript; reuse its pages, styles, and JavaScript helpers where practical.
- Keep solutions simple and maintainable, avoid unnecessary dependencies, and preserve existing functionality.
- Keep educational content separate from application logic. For existing vocabulary, treat the CSV files in `data/` as editable masters and regenerate `data/data.js` and `data/data.json` with `python tools/generate_data.py` after editing them. Do not treat generated files or test fixtures as masters.
- Resource page runtime data is generated from the resource master; follow `RESOURCE_EDITOR.md` and preserve the distinction between private master data and public exports.
- Use British English throughout user-facing text. Do not introduce backend infrastructure without approval.
- There is no frontend build step. The static site is served from the repository root by GitHub Pages. Local editor and video-verification servers are maintenance tools; keep them local and follow their guides.
- Record significant architectural decisions in the relevant documentation. Report assumptions, blockers, and unresolved issues.

## Accessibility and responsive design

- Aim for WCAG 2.2 AA. Never require audio to understand or operate a feature; provide visual and textual feedback.
- Support keyboard navigation and touchscreens, use semantic HTML and accessible names/status announcements, and do not rely on colour alone.
- Prioritise responsive mobile layouts and respect `prefers-reduced-motion`.

## Educational content and rights

- Respect Deaf culture, identity, and linguistic diversity. Do not invent historical facts, references, or BSL translations.
- Distinguish verified information from unverified content and preserve historical source references. Flag potentially inaccurate or culturally insensitive content for review.
- Do not assume publicly accessible images are licensed for reuse. Preserve image attribution and licensing metadata, do not invent copyright permissions, and flag uncertain image rights for review.
- Avoid copying third-party branding or distinctive designs.

## Collaboration

- Use specialist subagents when available and beneficial. Establish shared interfaces before parallel implementation, assign clear file ownership, and avoid conflicting concurrent edits.
- Prefer no more than three concurrently active subagents unless additional parallelism is justified. Use independent review for significant features. The lead agent remains responsible for integration and final verification.

## Quality assurance

- Run relevant checks before completing changes and check for regressions. The documented checks are `python -m unittest discover -s tests -v` and `node tests/browser.cjs`; the browser suite requires Playwright and Microsoft Edge (see `README.md`).
- Check responsive layouts for UI changes. Existing browser coverage exercises 320, 390, 768, and 1280 pixel widths; external media is aborted, so this does not verify live media availability or signing accuracy.
- Report checks performed and any failures or limitations.

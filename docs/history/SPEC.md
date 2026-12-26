# Project: BSL Website — History Section, Version 1.0

## Objective

Create a new section of my existing BSL educational website called **History**.

The purpose of this section is to help British Sign Language students learn about the history, culture, language, achievements and experiences of the Deaf community in the UK through interactive educational card games.

The main feature will be called **Deaf History Challenge**.

The chronological placement mechanic is inspired by historical card games, but this project must have its own visual identity, independently written rules, original implementation and educational features. Do not reproduce the branding, artwork, instructions or distinctive visual design of any commercial game.

## 1. Existing website integration

Before implementing anything:

- Inspect the existing repository.
- Identify the current technology stack, navigation, styling conventions, reusable components and directory structure.
- Follow the existing website's design language.
- Reuse existing components where appropriate.
- Avoid introducing unnecessary frameworks or dependencies.
- Do not unnecessarily modify the existing Study Guide or Resources sections.

Add History as a new top-level navigation item alongside Study Guide and Resources.

The History section should be designed so additional educational activities can be introduced later.

## 2. Card database

Use the following published Google Sheets CSV as the primary source of historical card data:

https://docs.google.com/spreadsheets/d/e/2PACX-1vQUqF-jL5wNS9yt8myYKda_Un34rcKvG63C1UTkWolg_8G8bGcOfbPtpcRcWLAzqT2vBOn4Dmj3_-IM/pub?output=csv

This spreadsheet is also used to create physical cards through Dextrous.

Inspect the actual CSV headers and data before implementing the data loader. Preserve compatibility with the existing spreadsheet structure.

Do not rename or remove existing spreadsheet columns.

The spreadsheet will be extended separately with additional metadata. The application should support the following fields where available:

- ID
- Title
- Year
- DateDisplay
- DatePrecision
- Description
- Significance
- Categories
- Difficulty
- CoreEvent
- Location
- ImageURL
- ImageAlt
- ImageCredit
- ImageLicence
- ImageSourceURL
- SourceURL
- Hint
- BSLVideoURL
- RelatedCards
- ContentWarning
- ReviewStatus
- Enabled

Map existing CSV fields to the application's internal data model rather than assuming these are the current column names.

Additional fields should be optional unless essential to gameplay.

Do not invent historical information, dates, sources, image licences or image attribution.

### Data handling

- Use a reliable CSV parser that supports quoted fields, commas, Unicode and multiline descriptions.
- Convert CSV records into a consistent internal card object.
- Validate records before making them available for gameplay.
- Exclude cards with missing or invalid essential data.
- Exclude explicitly disabled cards.
- Prevent duplicate cards within a game.
- Handle missing optional fields gracefully.
- Display a suitable placeholder when an image is unavailable.
- Do not expose technical error messages directly to students.
- Support future spreadsheet updates without requiring changes to game logic.
- Maintain a local fallback dataset where appropriate.
- Document the expected CSV schema and field mappings.
- Never silently modify historical dates to resolve validation errors.

## 3. Card categories

Cards may belong to multiple categories.

Use the following standard category names and icons:

- 💻 Technology
- ✊ Activism
- 🎓 Education
- 🏛️ Organisations
- ⚖️ Rights
- 🤟 Language
- 👤 People
- 🎭 Arts
- 🏅 Sport
- 📺 Media
- 🤝 Community
- 🌍 Global

Categories will be stored as semicolon-separated values in the CSV.

Example:

`Education;Language;Global`

Implement multi-select category filters.

By default, selecting multiple categories should include cards belonging to any selected category (OR logic).

Include Select All and Clear All controls.

Display the number of eligible cards after applying filters.

Cards belonging to multiple selected categories must not be duplicated in the resulting deck.

Use text labels as well as icons.

## 4. History landing page

Create an attractive, responsive landing page introducing the Deaf History Challenge.

Suggested heading:

**Deaf History Challenge**

Suggested introductory text:

Discover the people, events and milestones that shaped the British Deaf community. Test your knowledge, explore historical events and learn something new with every challenge.

Display three prominent game mode selection cards.

### Guess the Year

How well do you know your Deaf history? Guess when important historical events took place.

### Daily Challenge

A new historical challenge every day. Put your knowledge to the test and see how well you do.

### Solo Challenge

Build a chronological timeline by placing historical events in the correct order.

Each mode should have a clear description, an appropriate icon and a prominent play button.

Where available, display locally saved personal statistics.

Keep the interface uncluttered and consistent with the existing website.

## 5. Game mode: Guess the Year

Present historical event cards individually.

Each card should display:

- Historical image, where available.
- Event title.
- Category tags.
- Optional date-free hint.

The correct year must initially be hidden.

Allow the player to enter a numerical year and submit their answer.

After submission, reveal:

- Correct year.
- Player's guessed year.
- Difference between the guessed and correct year.
- Points awarded.
- Historical description.
- Historical significance, where available.
- Source link and image attribution, where available.

Use the following initial scoring system:

| Difference from correct year | Points |
|---|---:|
| Exact year | 100 |
| Within 1–5 years | 80 |
| Within 6–10 years | 60 |
| Within 11–25 years | 40 |
| Within 26–50 years | 20 |
| More than 50 years | 0 |

Keep scoring thresholds configurable in a central configuration object.

Cards with approximate or disputed dates should be excluded from exact-year scoring unless a fair acceptance range is explicitly defined.

Before starting, allow the player to select:

- Number of cards: 5, 10, 15 or 20.
- Categories.
- Difficulty, where sufficient metadata is available.
- Whether hints are enabled.

Default to 10 cards and all categories.

At the end, display total score, exact guesses, average absolute year error and a review of the cards played.

Allow players to practise missed cards or start a new game.

## 6. Game mode: Solo Challenge

Create a chronological card-placement game.

Start with one randomly selected historical event already placed on the timeline with its date revealed.

Present the player with a new historical event whose date is hidden.

The player must select where the event belongs in the existing timeline.

For example, if the timeline contains events from 1880, 1890 and 2003, the player should be able to select any of the four insertion positions.

Support:

- Before the first event.
- Between any two events.
- After the final event.

After the player confirms their selection:

1. Reveal the correct date.
2. Indicate whether the placement was correct.
3. Explain the historical event.
4. Insert the card into its correct chronological position, even if the player's answer was incorrect.
5. Allow the player to continue when ready.

Award one point for each correct placement.

Incorrect answers should be treated as learning opportunities rather than ending the game.

Events from the same year should be accepted in either order when playing at year-level precision.

Do not require users to distinguish dates more precisely than the game displays.

Before starting, allow the player to select:

- Number of challenge cards: 5, 10, 15 or 20.
- Categories.
- Difficulty, where available.
- Whether hints are enabled.

The starting anchor card is additional to the selected number of challenge cards.

Default to 10 challenge cards and all categories.

At the end, display:

- Correct placements.
- Total attempted placements.
- Accuracy percentage.
- Completed chronological timeline.
- Historical events to revise.

Allow the player to review the completed timeline, practise missed cards or start a new challenge.

## 7. Game mode: Daily Challenge

Reuse the Solo Challenge game engine.

Provide a fixed challenge consisting of one starting anchor card and five historical events each day.

All users should receive the same cards in the same order on a given day, provided they are using the same daily dataset.

Use the Europe/London time zone to determine the current challenge date.

Use deterministic seeded selection based on the date and stable card identifiers.

Ensure that CSV row ordering does not affect deterministic selection.

Consider dataset versioning or daily deck snapshots so that updates to the spreadsheet do not unexpectedly change an existing daily challenge.

The Daily Challenge should:

- Use all eligible categories.
- Have a fixed number of cards.
- Have no category or difficulty configuration.
- Use the same chronological placement rules as Solo Challenge.
- Save completion status locally.
- Save the first completed attempt as the official personal daily result.
- Allow replay for practice without overwriting the original result.

Display:

- Current challenge date.
- Completion status.
- Daily score.
- Current streak.
- Best streak.

Optionally provide a copyable, spoiler-free results summary.

Do not introduce user accounts, online leaderboards or multiplayer servers in Version 1.0.

## 8. Card presentation

Create a reusable card component shared by all game modes.

Cards should have two logical states.

### Unrevealed

- Historical image.
- Event title.
- Category tags.
- Hidden date.
- Optional hint.

### Revealed

- Historical image.
- Event title.
- Category tags.
- Correct date.
- Historical description.
- Historical significance.
- Source link.
- Image attribution.

Do not accidentally reveal the answer through visible filenames, image alternative text, captions or unrevealed descriptions.

Where images contain printed dates, flag them for content review rather than attempting to alter historical images automatically.

Use an expandable information panel if the amount of historical text would make cards too large during gameplay.

Design the cards independently of the physical Dextrous card layout while maintaining a consistent visual identity.

## 9. Responsive timeline interface

The timeline must work on desktop, tablet and mobile.

Use a horizontal scrollable timeline where appropriate.

Provide clearly visible insertion controls between cards.

The primary interaction should be:

1. Select the intended position.
2. Confirm the placement.
3. Reveal the result.

Drag-and-drop may be provided as an optional enhancement, but it must not be the only interaction method.

On smaller screens:

- Keep the current challenge card easy to access.
- Ensure insertion controls have large touch targets.
- Allow users to inspect existing historical cards.
- Scroll newly placed cards into view where appropriate.
- Avoid page-wide horizontal overflow.
- Ensure the timeline remains usable with at least 21 cards.

Consider a vertical timeline or another responsive alternative if it provides a better mobile experience.

## 10. Accessibility

Accessibility is particularly important because this website serves BSL students and relates to the Deaf community.

Aim for WCAG 2.2 AA accessibility.

Requirements:

- No essential audio cues.
- Visual and textual feedback for all actions.
- Do not rely on colour alone to communicate correctness.
- Full keyboard operation.
- Visible keyboard focus indicators.
- Accessible form labels.
- Appropriate semantic HTML.
- Meaningful image alternative text.
- Screen reader announcements for gameplay results.
- Sufficient colour contrast.
- Large touch targets.
- Support for reduced-motion preferences.
- No compulsory timers.
- Clear, concise English.
- Support for browser zoom.

Provide a future extension point for signed BSL instructions and historical explanations.

Do not add placeholder BSL videos or invent video URLs.

## 11. Learning progress

Use browser localStorage for initial progress tracking.

Store only information necessary for the learning experience.

Track, where appropriate:

- Games completed.
- Correct answers.
- Incorrect answers.
- Best scores.
- Card-level attempts.
- Category-level performance.
- Daily Challenge completion dates.
- Daily streaks.
- User preferences.

Use stable card IDs rather than titles as storage keys.

Version the storage schema to allow future migration.

Provide a clear option to reset saved progress, with confirmation.

Handle unavailable, corrupted or disabled localStorage gracefully.

The games must remain playable without saved progress.

Do not introduce analytics, tracking services or external AI APIs.

## 12. Historical and copyright considerations

The historical content and sourced images are being reviewed separately.

Do not assume that an image is licensed for reuse simply because it is publicly accessible or included in the existing CSV.

Support image attribution and licence metadata.

Provide a Sources & Credits area within the History section.

Do not invent missing citations or permissions.

Where appropriate, support excluding cards from production until their content and image rights have been reviewed.

Avoid copying the rules, branding, artwork or distinctive presentation of existing commercial card games.

Use independently written instructions and original interface components.

## 13. Error handling and edge cases

Account for:

- CSV download failures.
- Cross-origin request restrictions.
- Empty datasets.
- Invalid CSV records.
- Missing images.
- Duplicate card IDs.
- Invalid dates.
- Multiple events occurring in the same year.
- Approximate or disputed dates.
- Insufficient cards after filtering.
- Missing difficulty metadata.
- Interrupted games.
- Accidental page refreshes.
- Repeated submissions.
- Daily Challenge date changes.
- Corrupted saved progress.

If the selected filters produce insufficient cards, explain the problem and allow the player to adjust their selections.

Do not silently reduce the requested challenge length.

## 14. Code organisation

Separate the following responsibilities into reusable modules or components, following the existing repository conventions:

- CSV loading and parsing.
- Card validation and normalisation.
- Category filtering.
- Deck generation.
- Seeded randomisation.
- Guess the Year game logic.
- Chronological placement game logic.
- Daily Challenge configuration.
- Scoring.
- Card rendering.
- Timeline rendering.
- Local progress storage.
- Results and review screens.

Avoid duplicating game logic between Solo Challenge and Daily Challenge.

Keep the historical dataset separate from the presentation and game logic.

Do not introduce unnecessary dependencies or backend infrastructure.

## 15. Testing

Implement appropriate automated tests for the existing technology stack.

At minimum, test:

- CSV parsing and validation.
- Multi-category filtering.
- Duplicate prevention.
- Deck generation.
- Guess the Year scoring boundaries.
- Correct and incorrect chronological placements.
- Same-year events.
- Deterministic daily deck selection.
- Insufficient card handling.
- Saved progress.
- Daily streak calculations.

Test the interface at desktop, tablet and mobile viewport sizes.

Verify that the existing Study Guide and Resources sections continue to function.

## 16. Version 1.0 scope

Include:

- History navigation and landing page.
- Guess the Year.
- Daily Challenge.
- Solo Challenge.
- Category filters.
- Configurable challenge lengths.
- Historical card reveals.
- Results screens.
- Mistake review.
- Local progress tracking.
- Responsive and accessible design.
- Sources and credits support.

Exclude for now:

- Computer opponents.
- Pass-and-play multiplayer.
- Online multiplayer.
- User accounts.
- Online leaderboards.
- Server-side databases.
- AI-generated historical content.
- Compulsory timed challenges.
- Advanced spaced repetition.
- Classroom management.

Design the architecture so these features can be added later without rewriting the core game engines.

## 17. Implementation workflow

First, inspect the repository and the published CSV.

Provide a brief implementation plan identifying:

- Existing technology stack.
- Actual CSV columns.
- Proposed field mappings.
- Files and components to create or modify.
- Any missing data.
- Potential technical limitations.

Then implement the feature in logical stages.

Use the existing card data wherever possible. Do not invent historical events to fill gaps.

Where additional metadata is not yet available, ensure the relevant features degrade gracefully.

After implementation, run the available tests, inspect the responsive layouts and fix identified issues.

Finally, provide:

- A summary of the implemented features.
- A list of files created or modified.
- Instructions for updating the card spreadsheet.
- Documentation of the CSV schema.
- Instructions for running and testing the website.
- Any outstanding content, licensing or technical issues.

Prioritise a polished, maintainable and enjoyable educational experience over unnecessary complexity.

## 18. Beta release direction (supersedes conflicting requirements above)

The immediate release target is a fully playable and publishable beta for owner evaluation. Historical accuracy, detailed educational content, citations, and final card artwork will be reviewed separately with the local History Reviewer later.

- Preserve all 92 supplied records, original historical wording, dates, original image URLs, categories, difficulty ratings, and available metadata. Enable every valid enabled record for all game modes even when `ReviewStatus` is `Needs review` or `ImageRightsStatus` is `Unverified`. Do not fact-check, rewrite, or invent missing material during beta development. Dextrous compatibility is not required.
- Do not request or display any original external historical image in beta. Keep the URLs in data for future use. Generate local symbolic SVG illustrations from card wording and theme them with the first category. Use consistent dimensions, no dates or answer-revealing details, no named-person likenesses, no copied branding, and no external assets. `BSLHistoryConfig.usePlaceholderImages` defaults to `true` as the central switch for a later reviewed-image release.
- Focus only on Guess the Year, Daily Challenge, and Solo Challenge. Category selection uses OR logic without duplicating cards. Difficulty filtering works in each configured mode. Daily selection remains stable for a date, selected filters, and card set. Maintain the existing score rules, useful completion/replay screens, mobile and desktop usability, keyboard access, reduced-motion support, and local progress tracking.
- In timeline games, place the candidate's Move earlier and Move later controls above its illustration. Candidate Position Details default to Off and Tags default to Hidden; both are controlled from the in-game display settings. After a correct placement, show the event once in the timeline with a green border and tick beside its year, and put a Next Card button beside it. Do not repeat its image below the timeline. After an incorrect placement, replace the movable candidate before showing the card reveal so the same card is not rendered twice.
- Daily Challenge starts with six total event cards, including the starting anchor, all tags selected, and any difficulty. Put tag and difficulty filters behind a Settings button so players can adjust them before starting. Daily uses the same date-and-filter-stable card set for everyone; Solo starts a fresh random deck on each run and lets players choose challenge length.
- Label the landing page Beta and show this discreet notice once: “Deaf History Challenge is currently in beta. Historical content is undergoing review, and card illustrations are temporary.” Do not add repeated per-card warnings.
- Historical verification and original image licensing do not block beta publication because original images are not displayed. Keep the existing static GitHub Pages deployment model; do not add backend services.

Beta acceptance requires all 92 cards to be playable, all three modes to work from start to finish, filters and scoring to work, daily selection to be deterministic, local progress to work, responsive layouts and existing-site regressions to be checked, and relevant automated checks to pass. Prepare the site for the existing deployment process; publication itself remains a separate deployment action.


## 19. Challenge flow revision

This section supersedes conflicting game-mode and daily-settings details above for the current beta.

- The landing page offers exactly two entry points: Daily Challenge and Custom Challenge. Guess the Year is now the Custom Challenge Hard mode (exact-year entry); Solo Challenge is renamed Custom Challenge because every mode is played solo.
- Daily Challenge is a shared, fixed six-event set per Europe/London calendar date, including one starting anchor and five scored placements. It has no pre-start filters or settings. The same six unique cards and order must be shown to everyone for that date, independent of local preferences. A browser may store one official result per date.
- Custom Challenge provides Quick Launch with six cards by default, theme groups (including Education and Activism, Sports and People), card count selection and Hard mode off by default. Full customisation provides category OR filtering, difficulty, card count, hints and Hard mode. In timeline play, the selected count includes the anchor; in Hard mode all selected cards require exact-year input. Hard mode awards 100 for an exact year and zero otherwise.
- Daily score history is local to the browser. Show today's score, yesterday's score, a rolling seven-calendar-day average and current streak. Provide spoiler-free share text through native share or clipboard when available. No cookies, account, backend, cross-device sync or online leaderboard are required.


## 20. Timeline retry and card presentation update

- Replace the large placement controls with four compact, accessible buttons in one row: `<<` moves to the first insertion position, `<` moves one position earlier, `>` moves one position later, and `>>` moves to the last insertion position. Disable controls at their respective boundaries.
- Show a revealed year at the top of its card, larger and in a distinct high-contrast colour. Timeline cards also place their year above the event title.
- In Daily and Custom timeline play, an incorrect placement keeps the same candidate active and gives feedback without revealing the correct position, year, or a hint. Allow unlimited retries. Each incorrect attempt reduces that card's possible score by 0.2 points, to a minimum of zero. A correct placement on the first attempt earns 1 point. After the first incorrect attempt, show a Skip control; skipping reveals the event's correct timeline position and awards 0 points.
- Final timeline results report placement points out of the number of challenge cards and the number of cards ultimately placed. Daily local score history and sharing use the fractional score out of five.
- Remove the separate landing readiness card-count message. Include the live count in the single beta notice, for example: “Deaf History Challenge is currently in beta. Currently 92 cards are available, but historical content is undergoing review and card illustrations are temporary.”


## 21. Challenge setup refinements

- In Daily Challenge, collapse Display settings by default behind a cog button at the top right. The cog expands/collapses the existing accessible settings panel. Custom Challenge keeps its display settings available.
- Label the timeline “Timeline (Past -> Present)”.
- Quick Launch has six theme buttons: Education and Activism; Sports and People; Language and Rights; Technology and Education; Arts and Media; Community and Organisations. Remove the other theme dropdown, launch button and helper sentence. Each theme button launches with the chosen card count, Hard Mode state and Quick Launch year range.
- Quick Launch and Full customisation both use an accessible dual-handle inclusive year range slider. Quick Launch starts at 1900 and ends at the latest eligible year, representing the 1900s and 2000s. Full customisation starts with the full eligible year range.
- Full customisation uses an accessible two-handle year range slider with inclusive start/end years, alongside the existing tags, difficulty, count and Hard Mode settings. Its initial range covers the complete eligible card dataset.
- Label exact-year input as “Hard Mode (Must enter exact year)”.


## 22. Placement feedback and score sharing refinements

- On an incorrect placement, keep the candidate visible with a red border and red cross. Add a short attempt summary at the bottom of the card that names the attempted relation to the adjacent timeline years (for example, “Not after 1680”). Moving the card returns the border to blue while retaining the summary. Correct placement removes the attempt summaries. Keep the status announcement short and do not reveal the answer.
- Quick Launch and Full customisation both use dual-handle year-range sliders. Quick Launch defaults to 1900 through the latest eligible year; Full customisation defaults to the full eligible date range.
- Daily score sharing provides spoiler-free text, native sharing where supported, WhatsApp, copy-to-clipboard, and a downloadable vertical PNG score card for manual upload to Instagram or TikTok. Do not claim or attempt direct posting to Instagram/TikTok from the static site.

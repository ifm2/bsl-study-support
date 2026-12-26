# History card data schema

The initial source is `data/history-cards.csv`, copied from the user-supplied enriched spreadsheet export. Preserve its source column names and order when updating it. The browser loader in `history-data.js` maps columns into camel-case application fields; optional blank metadata stays empty. `data/history-cards.js` is a generated string snapshot so the site works from `file://` as well as GitHub Pages, without a fetch or server requirement. After replacing the CSV with a newer spreadsheet export, run `python tools/generate_history_data.py` to refresh that snapshot; do not edit the generated JavaScript by hand.

## Source columns and mappings

| CSV column | Application field | Handling |
|---|---|---|
| Year | `year` | Integer year; required for game eligibility. |
| Event | `title` | Required display title. |
| Image | `imageUrl` | Original HTTP(S) URL retained for future review; do not request or display in the beta. |
| ID | `id` | Stable identifier; required and unique. |
| Categories | `categories` | Semicolon-separated labels; multi-select matching uses OR and deduplicates cards. |
| Difficulty | `difficulty` | Optional number. |
| CoreEvent | `coreEvent` | TRUE/1/yes maps to true. |
| Location | `location` | Semicolon-separated values. |
| DateDisplay | `dateDisplay` | Optional learner-facing date text. |
| DatePrecision | `datePrecision` | Optional precision label; do not infer finer precision than supplied. |
| Description | `description` | Optional historical explanation. |
| Significance | `significance` | Optional context. |
| Hint | `hint` | Optional hint. |
| SourceURL | `sourceUrl` | Optional valid HTTP(S) citation URL. |
| ImageAlt | `imageAlt` | Optional alternative text. |
| ImageCredit | `imageCredit` | Optional creator/credit. |
| ImageLicence | `imageLicence` | Optional licence statement; never infer permission. |
| ImageSourceURL | `imageSourceUrl` | Optional valid HTTP(S) image source. |
| BSLVideoURL | `bslVideoUrl` | Optional valid HTTP(S) URL; do not invent URLs. |
| RelatedCards | `relatedCards` | Semicolon-separated stable IDs. |
| ContentWarning | `contentWarning` | Optional learner-facing warning. |
| ReviewStatus | `reviewStatus` | Preserved provisional review metadata; does not gate beta gameplay. |
| LastVerified | `lastVerified` | Optional source review date/text. |
| Enabled | `enabled` | FALSE/0/no disables a record. |
| ImageRightsStatus | `imageRightsStatus` | Preserved original-image rights metadata; does not gate beta gameplay because original images are replaced by local placeholders. |
| ReviewNotes | `reviewNotes` | Editorial-only; do not expose in learner UI. |

Required columns are `Year`, `Event`, `ID`, `Categories`, and `Enabled`. The loader excludes invalid, duplicate-ID, and explicitly disabled records from gameplay. The beta allows enabled valid cards regardless of `ReviewStatus` and `ImageRightsStatus`. `BSLHistoryConfig.usePlaceholderImages` defaults to `true`; when enabled, the UI uses a local illustration themed by the first category and must not assign/request the original `imageUrl`. Original image fields remain in the data model for later review. `imageEligible` remains a separate rights-gated property for a future verified-image mode and does not control beta gameplay or placeholder display. The parser supports quoted commas, escaped quotes, Unicode, and multiline cells with LF, CRLF, or CR line endings.

The supplied provisional set contains 92 enabled records, all marked `Needs review` and using year precision. Difficulty values are 1, 2, and 3. Descriptions and source citations are blank; image rights are unverified for 91 image URLs and one record has no image URL. All 92 valid records are available for beta gameplay. The original wording, dates, URLs, and remaining metadata are preserved; no historical content is generated or corrected. Temporary local SVG illustrations are selected from the card's title, description, significance, and first category. They are symbolic topic art, not depictions of named people or third-party logos, and contain no dates or external assets. Original image URLs remain unused until separately reviewed.


## Challenge and progress data

Challenge options do not alter card records. Theme presets filter a card when it has any selected category (OR matching); difficulty is an additional exact-value filter. A timeline count includes its anchor. Daily deck generation uses all enabled year-precision cards, stable IDs sorted before seeded selection, and a Europe/London date key. It always returns six unique cards: one anchor and five placement cards. Custom deck selection is random per launch.

Daily completion is stored inside the versioned `bslHistoryProgress` localStorage object under `dailyResults[YYYY-MM-DD]`, with score, correct count, total and completion time. The same date's first result is retained. The interface derives yesterday, rolling seven-day average and streak from that local object. Score sharing includes no card titles or answer details. No cookies or remote service are used, so saved scores are limited to the current browser profile.

## Current score and sharing details

Timeline daily scores may be fractional from 0 to 5: a correct placement begins at 1 point and each prior incorrect attempt deducts 0.2 points, with skipped or fully depleted cards scoring zero. `dailyResults[date].correct` remains the count of cards ultimately placed correctly; `score` is the retry-adjusted total. Spoiler-free share text includes a five-cell result board. The vertical share image is generated locally as SVG and converted to PNG in the browser; WhatsApp uses a `wa.me` share link. Instagram and TikTok are supported through manual upload of the downloaded image, as direct publishing is not available to this static site.

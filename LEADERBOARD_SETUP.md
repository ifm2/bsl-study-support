# Daily Challenge leaderboard setup

The website is hosted on GitHub Pages, which cannot securely accept and store scores on its own. The leaderboard uses a small Cloudflare Worker API and a Cloudflare D1 database. Players do not need Cloudflare or website accounts. You need a Cloudflare account to create and deploy the service.

The public board is intentionally disabled until you put the Worker URL in `history-leaderboard-config.js`. No names or scores are sent while that setting is blank.

## What the service stores

For a submitted daily score, D1 stores the chosen display name (up to 24 characters), score, correct count, challenge date, submission time, and a hash of a random browser identifier. It does not store email addresses or raw browser IDs. Cloudflare supplies the connecting IP for a short-lived rate-limit hash; expired rate-limit rows are removed by later score submissions. A basic server-side rude-word filter rejects some common terms, but it is not exhaustive. The local moderator can remove individual entries or clear a day.

Scores are self-reported by the browser and are not cheat-proof. The Worker checks the six-card score range, one submission per browser per date, and a basic per-network submission rate. Treat the board as a friendly challenge, not an audited competition.

## 1. Create the Cloudflare database

1. Create or sign in to your Cloudflare account.
2. Install a current Node.js LTS release if Node and npm are not already installed.
3. Open a terminal in the repository root and sign in to Wrangler:

   ```sh
   npx wrangler login
   ```

4. Create the D1 database:

   ```sh
   npx wrangler d1 create bsl-daily-leaderboard
   ```

5. Copy the database ID from Wrangler’s output. In `leaderboard-worker/wrangler.toml`, replace `REPLACE_WITH_D1_DATABASE_ID` with that ID. Keep the database name as `bsl-daily-leaderboard`.
6. Apply the database schema remotely:

   ```sh
   npx wrangler d1 migrations apply bsl-daily-leaderboard --remote --config leaderboard-worker/wrangler.toml
   ```

## 2. Set the admin secret and deploy

1. Generate a long random admin token locally. For example:

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

2. Save the token in your password manager. Set it as a Cloudflare Worker secret:

   ```sh
   npx wrangler secret put ADMIN_TOKEN --config leaderboard-worker/wrangler.toml
   ```

   Paste the token when Wrangler prompts you. **Do not put it in the repository, `history-leaderboard-config.js`, a public issue, or a message to me.** The public page never needs this token.

3. Deploy the Worker:

   ```sh
   npx wrangler deploy --config leaderboard-worker/wrangler.toml
   ```

4. Wrangler prints a URL similar to `https://bsl-daily-leaderboard.<your-subdomain>.workers.dev`. Keep that URL; it is the public API address, not a secret.

The Worker’s allowed origins are set in `leaderboard-worker/wrangler.toml` for the GitHub Pages site and the local moderation tool. If the website later moves to a custom domain, add that domain’s origin to `ALLOWED_ORIGINS` and redeploy.

## 3. Connect the website

Set `window.BSL_LEADERBOARD_API_BASE` in `history-leaderboard-config.js` to the Worker URL, without a trailing slash. For example:

```js
window.BSL_LEADERBOARD_API_BASE = 'https://bsl-daily-leaderboard.example.workers.dev';
```

Then commit and push that file so the public site can load and submit scores. You can do this yourself or give me the Worker URL and I can update and push the public configuration. **Only share the Worker URL; never share the admin token.**

## 4. Run the local moderator

From the repository root, start a local static server:

```sh
python3 -m http.server 4176 --bind 127.0.0.1
```

Open <http://127.0.0.1:4176/tools/leaderboard-admin.html>. Enter the Worker URL, admin token, and date, then select **Load scores**. Use the row’s **Delete** button for an individual entry. **Clear this day** permanently deletes every score for that date after a confirmation prompt.

The moderator refuses to run from a public hostname. It does not save the admin token in browser storage. Stop the local server with Ctrl+C when finished.

## Free tier and limits

Cloudflare’s pricing pages list Workers Free at 100,000 requests per day and D1 Free at 5 million rows read per day, 100,000 rows written per day and 5 GB total storage. A small daily board should fit within those allowances. Limits and plan terms can change; check [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) before deploying. If a free-tier limit is reached, submissions may be unavailable until usage resets or the account changes plan.

## Endpoints

- `GET /api/leaderboard?date=YYYY-MM-DD` — public scores for a day.
- `POST /api/scores` — submit today’s six-card score.
- `GET /api/admin/scores?date=YYYY-MM-DD` — token-protected moderation list.
- `DELETE /api/admin/scores/{id}` — token-protected removal of one entry.
- `DELETE /api/admin/scores?date=YYYY-MM-DD` — token-protected removal of all entries for a day.

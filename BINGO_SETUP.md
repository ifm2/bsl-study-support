# Classroom Bingo setup

The Bingo page uses the existing `bsl-daily-leaderboard` Cloudflare Worker and its existing D1 database. It adds separate Bingo tables through a migration; it does not change or delete leaderboard data. The site can be hosted on GitHub Pages as it is now. Players do not need accounts, Cloudflare logins, or app installs.

## What the service does

- A host chooses words from one or more lessons or topics, selects individual words or a random sample, enters a custom word list, or chooses a number range. The host also chooses a 3×3, 4×4, or 5×5 card.
- For lesson vocabulary, the host can group by lesson or topic, then choose checklist-eligible words or a random sample. Fast, Medium, and Slow pace apply to lesson words, custom word lists, and number ranges; they build caller pools of about 1×, 2×, or 3.5× the card size (16, 32, or 56 items for a 4×4 card).
- The Worker creates a short join code and gives each student a shuffled card from that pool.
- The host chooses whether late joiners receive all matching previous calls pre-marked, about half selected randomly, or none. Late joiners keep a full-size card, and the host is alerted by name when someone joins after calling starts.
- The host draws items one by one. Only the host screen receives and shows the drawn-item history, so students must watch and follow the caller in the room.
- The host has an ordered, numbered reference grid of the game pool with called items crossed out, plus the selected game setup and pace in the host view.
- Students mark squares locally on their own device. When they press **Bingo!**, the Worker checks the selected row, column, or diagonal against that student’s server-stored card and the host’s called items. After a valid line, they can keep marking and submit another line; a fully marked card can be submitted as **Full House**.
- Claim validation reads the primary D1 session so a recently committed caller draw is visible to an immediate Bingo check.
- The host page checks for claims every 2 seconds and shows valid claims by the name or nickname supplied when joining.
- Each distinct valid line or Full House is recorded as a separate claim. A claim opens host controls to finish the game or continue calling. If the host continues, players who already called Bingo can keep marking their cards and claim further lines or Full House. The player sees a short confetti celebration after each new claim; reduced-motion preferences disable the animation.
- Player screens check successful claims every 2 seconds; when another player gets a Bingo, they see that player's name in an announcement and confetti. Each player's own claim is celebrated immediately.
- Player names are checked by the Worker against the shared rude-word filter before they can join. The same server-side filter is used for public leaderboard names.
- The host sees players who currently have a complete line in the called items but have not submitted a valid claim. Ending the game shows a final summary of successful claims and these unclaimed opportunities before the game data is deleted.
- Player pages check game status every 2 seconds. When the host ends a game, each player is returned to the join form and can join another game.
- When the host ends a game, the room is marked closed and its student cards and claims are deleted immediately. The small closed-room status record expires after three hours; a daily Worker schedule deletes expired room records. Expired rooms are also cleaned up when a new game is created.

The Worker stores the room’s shuffled draw order, its progress, each player’s name and card, and valid claims. It stores no email address or account details. A room code is not a secret, so only share it with the class. Use first names or nicknames. This is intended for a classroom activity, not a high-stakes competition; it does not identify or authenticate students.

## Cloudflare steps

Your account, D1 database, API token, GitHub Actions secrets, and leaderboard Worker are already configured. **Do not create another Worker or database, and do not create another API token.** The same deployment workflow will apply the new migration and publish the updated Worker.

1. Save and push the website changes to the repository’s `main` branch. The existing **Deploy Daily Challenge leaderboard** workflow already runs when files under `leaderboard-worker/` change.
2. In GitHub, open the repository’s **Actions** tab and select **Deploy Daily Challenge leaderboard**. If the automatic run has not started, choose **Run workflow** and confirm the `main` branch.
3. Open the run and wait for the green **Success** status. Its migration step should apply `0004_bingo_multiple_claims.sql` along with any earlier unapplied migrations, and the deploy step should publish the Worker. The existing Worker URL remains the same.
4. Open the published site’s **Bingo** tab. Create a small test game with at least nine words, then open the site in a second browser or device and join using its code.
5. On the host screen, draw items. On the student screen, mark squares and try a claim. A claim should appear on the host within about two seconds. End the test game from the host screen; that deletes its room data.

The page is configured to use `https://bsl-daily-leaderboard.ifm2.workers.dev`, the Worker URL you supplied earlier. That URL is public configuration, not a secret. If the Worker URL changes, update `bingo-config.js` and `history-leaderboard-config.js` to the new URL.

If the Action run fails, open the first failed step. This change needs the existing Worker API token to retain **Workers Scripts: Edit** and **D1: Edit** permissions. The database ID and API token are read from the existing GitHub Actions configuration; neither belongs in the website files. If the failure is a migration or schema error, do not create another D1 database—review the failed migration output first.

## Endpoints added

- `POST /api/bingo/games` — create a word or number game.
- `POST /api/bingo/join` — join with a room code and receive a full-size shuffled card plus the matching pre-marked indices based on the host’s late-join policy.
- `POST /api/bingo/host/{code}/draw` — draw the next item; host token required.
- `GET /api/bingo/host/{code}` — get called-item history, the ordered game pool, player count, late joiners, late-join policy, valid claims, and unclaimed Bingo opportunities; host token required.
- `GET /api/bingo/player/{code}/status` — check whether a restored player card is still active; player token required while the game is open.
- `POST /api/bingo/player/{code}/claim` — submit a claimed winning line; player token required.
- `DELETE /api/bingo/host/{code}` — close the game, return its final claim and unclaimed-opportunity summary, then delete student cards and claims; host token required.

All endpoints are restricted by the same allowed-origin setting as the existing leaderboard Worker.

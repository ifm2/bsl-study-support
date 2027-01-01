# BSL Study Support

**BSL Study Support** is a free, browser-based study site for people learning British Sign Language. It brings course vocabulary, signing videos and short practice activities together so learners can revisit what they have learned between lessons.

Open the live site: [ifm2.github.io/bsl-study-support](https://ifm2.github.io/bsl-study-support/)

## Explore the site

- **Study** — browse vocabulary by level, lesson or topic, look up a word, watch available sign videos and practise with flashcards or quizzes. Level 1 Lesson 0 introduces the fingerspelling alphabet.
- **Links** — browse dictionaries, learning resources and other useful sites.
- **History** — try the Daily Challenge or build a custom Deaf history timeline challenge. Daily and archive scores can be compared on the public leaderboard.
- **Tools** — open classroom and conversation activities, including Conversation Bingo, Classroom Bingo and About Handshapes. The handshape section includes illustrated study cards and a name quiz.

The site is a learning aid to use alongside a qualified BSL teacher and course materials. Signs and fingerspelling can vary by region, person and context. Video availability and verification also vary; a working video link does not by itself confirm that a sign is right for every situation. Video rights remain with their respective owners.

## Use it locally

The site uses plain HTML, CSS and JavaScript and has no build step. Clone or download the repository, then open `index.html` in a browser. An internet connection is needed for hosted videos and the public leaderboard. Classroom Bingo also needs its Cloudflare Worker and D1 database configured; see [Bingo setup](BINGO_SETUP.md).

## Project data

The study dictionary is maintained in CSV files under `data/`. After editing the CSV masters, regenerate the browser data files with:

```sh
python tools/generate_data.py
```

Deaf history cards are maintained in `data/history-cards.csv`; regenerate their browser copy with:

```sh
python tools/generate_history_data.py
```

For history data structure and feature details, see [the data schema](docs/history/DATA_SCHEMA.md) and [the feature spec](docs/history/SPEC.md). The local resource and video review tools have their own instructions in [the resource editor guide](RESOURCE_EDITOR.md) and in the `VerifyVideo.html` page.

## Checks

The project includes Python and Node checks. Run the full test suite with:

```sh
python -m unittest discover -s tests -v
node tests/browser.cjs
```

The browser suite requires Playwright and Chromium. Set `CHROMIUM_PATH` if Chromium is not at `/usr/bin/chromium`, and set `NODE_PATH` if Playwright is installed outside Node's default module paths.

## Support

If you find the project useful, you can [support it on Ko-fi](https://ko-fi.com/S6S24KS6O). Suggestions and feedback are welcome through the email link in the site footer.

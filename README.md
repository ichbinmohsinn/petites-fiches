# Petites Fiches

Petites Fiches is a browser app for practising beginner French vocabulary. It contains 1,576 vocabulary cards across 52 themed decks, with French audio, quizzes and scheduled reviews.

[Try the live demo](https://petites-fiches.vercel.app/). You can start studying as a guest, and the browser saves your progress on that device.

## Study tools

- Browse decks or search the vocabulary in French or English.
- Study flashcards in either direction and hear the French pronunciation using browser speech synthesis.
- Take quizzes with distractors drawn from the vocabulary catalogue.
- Review cards when they are due. Correct answers move cards to longer intervals, while missed cards return sooner.
- Track points, streaks and daily progress on the device you use to study.

The repository also contains a Supabase prototype for user accounts, cloud progress, a leaderboard and multiplayer quizzes. The public demo has account features disabled.

## How it works

The app uses HTML, CSS and JavaScript and runs without a build step. Navigation uses URL fragments, so a static host can serve every app screen from `index.html`.

| File | Purpose |
| --- | --- |
| `index.html` | App entry point and metadata |
| `app.js` | Navigation, rendering, study sessions and optional Supabase integration |
| `app.css` | Layout, themes and responsive styles |
| `config.js` | Browser configuration |
| `vocabulary-full.json` | Editable vocabulary catalogue |
| `vocabulary.json` | Compact vocabulary file loaded by the app |
| `build_vocab.py` | Converts the editable catalogue to the compact format |
| `schema.sql` | Database schema for the Supabase prototype |
| `privacy.html` | Study data and account privacy notice |

## Run locally

From the repository root, start a static server:

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). The app fetches its vocabulary over HTTP.

## Edit the vocabulary

Update `vocabulary-full.json`, then regenerate the runtime file:

```sh
python3 build_vocab.py
```

Keep existing card IDs when correcting a word or changing its category. Saved progress uses those IDs to identify cards.

## Optional Supabase setup

Use a separate test project if you want to try the account or multiplayer prototype.

1. Run `schema.sql` in the Supabase SQL Editor.
2. Set the project URL and browser publishable key in `config.js`. Keep database credentials and privileged keys out of client files.
3. In Supabase Auth, set the site URL and allow the exact app URL as a redirect. Add the local URL if you are testing locally.
4. Test signup, progress saving and live games with test accounts. Public email signup requires a configured email provider.

The prototype calculates game scores in the host browser and submits profile points from the learner’s browser. Server validation is needed before these scores can be used for competitive rankings.

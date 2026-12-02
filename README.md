# Petites Fiches

Petites Fiches is a browser app for practising French vocabulary from A1 to B2. It contains 1,696 vocabulary cards across 64 themed decks, with French audio, quizzes and scheduled reviews.

[Try the live demo](https://petites-fiches.vercel.app/). You can start studying as a guest, and the browser saves your progress on that device.

## Study tools

- Browse A1, A2, B1 and B2 decks or search the current level in French or English.
- Unlock the next level by recalling every card in the current one at least once. Existing learned cards count toward completion.
- Study flashcards in either direction and hear the French pronunciation using browser speech synthesis.
- Take quizzes with distractors drawn from the vocabulary catalogue.
- Review cards when they are due. Correct answers move cards to longer intervals, while missed cards return sooner.
- Track points, streaks and daily progress on the device you use to study.

## How it works

The app uses HTML, CSS and JavaScript and runs without a build step. Navigation uses URL fragments, so a static host can serve every app screen from `index.html`.

| File | Purpose |
| --- | --- |
| `index.html` | App entry point and metadata |
| `app.js` | Navigation, rendering and study sessions |
| `app.css` | Layout, themes and responsive styles |
| `config.js` | Browser configuration |
| `vocabulary-full.json` | Editable vocabulary catalogue |
| `vocabulary.json` | Compact vocabulary file loaded by the app |
| `build_vocab.py` | Converts the editable catalogue to the compact format |
| `privacy.html` | Privacy notice |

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

Each deck has a level from A1 to B2. The levels are practical difficulty estimates for vocabulary practice. Keep existing card IDs when correcting a word or changing its category so saved progress still matches.

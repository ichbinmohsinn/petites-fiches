# Petites Fiches

Petites Fiches is a browser app for practising French vocabulary from A1 to B2. It contains 1,856 vocabulary cards across 80 themed decks, with French audio, quizzes and scheduled reviews.

[Try the live demo](https://petites-fiches.vercel.app/). You can start studying as a guest, and the browser saves your progress on that device.

## Study tools

- Browse A1, A2, B1 and B2 decks or search the current level in French or English.
- Take a 12 question vocabulary exam in each level. A score of at least 10 unlocks the next level. Passing B2 completes the sequence.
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

## Vocabulary references

The levels are difficulty estimates for this app. The exams assess vocabulary and do not award a CEFR qualification.

- [Council of Europe CEFR global scale](https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-%20cefr-3.3-common-reference-levels-global-scale)
- [France Éducation international DELF A1 sample tasks](https://www.france-education-international.fr/en/document/delf-a1-tout-public-po)
- [La Poste delivery and collection vocabulary](https://www.laposte.fr/conseils-pratiques/recuperez-vos-courriers-et-colis-apres-un-premier-passage-du-facteur)
- [Assurance Maladie vocabulary for generic medicines](https://www.ameli.fr/assure/sante/medicaments/comprendre-les-differents-medicaments/medicaments-generiques/utiliser-medicaments-generiques)
- [Service Public guidance on renting](https://www.service-public.fr/particuliers/vosdroits/F31301)
- [Insee terminology for income, purchasing power and poverty](https://www.insee.fr/fr/statistiques/8996928)

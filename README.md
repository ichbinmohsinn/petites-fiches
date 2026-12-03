# Petites Fiches

Petites Fiches is a French vocabulary app with 1,856 cards across 80 decks from A1 to B2.

You can [study in your browser](https://petites-fiches.vercel.app/) without an account. Progress stays in the browser you use.

Claude Code and Codex assisted with development.

## Study tools

- Browse A1, A2, B1 and B2 decks or search the current level in French or English.
- Pass the vocabulary exam with at least 10 correct answers out of 12 to unlock the next level. Passing the B2 exam completes the sequence.
- Study flashcards in either direction and hear the French pronunciation using browser speech synthesis.
- Practise translations with multiple choice quizzes.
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

Keep a card’s ID when correcting a translation or moving it to another deck. The browser uses that ID to match the card to saved progress.

## Vocabulary references

The level labels indicate approximate difficulty. The exams assess the vocabulary covered in the app.

- [Council of Europe CEFR global scale](https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-%20cefr-3.3-common-reference-levels-global-scale)
- [France Éducation international DELF A1 sample tasks](https://www.france-education-international.fr/en/document/delf-a1-tout-public-po)
- [La Poste delivery and collection vocabulary](https://www.laposte.fr/conseils-pratiques/recuperez-vos-courriers-et-colis-apres-un-premier-passage-du-facteur)
- [Assurance Maladie vocabulary for generic medicines](https://www.ameli.fr/assure/sante/medicaments/comprendre-les-differents-medicaments/medicaments-generiques/utiliser-medicaments-generiques)
- [Service Public guidance on renting](https://www.service-public.fr/particuliers/vosdroits/F31301)
- [Insee terminology for income, purchasing power and poverty](https://www.insee.fr/fr/statistiques/8996928)

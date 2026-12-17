# IQ Web

A website that runs a 30-question reasoning test and reports an estimated score with an analysis of strengths and areas to develop.

## Use it

Published with GitHub Pages at https://riyad1961.github.io/iq-web/. On an iPhone, open that address in Safari, then Share → Add to Home Screen.

## Run it locally

No build step or dependencies. Either open `index.html` in a browser, or serve the folder:

```powershell
python -m http.server 5173 --bind 127.0.0.1
```

Then open http://localhost:5173.

## Structure

- `index.html` – page shell
- `css/styles.css` – styling (light and dark themes, mobile layout, print)
- `js/questions.js` – area descriptions and the SVG figure helpers
- `js/generator.js` – question generators; the day selects the question types and every start builds a new 30-question set
- `js/app.js` – home screen, test flow, timer, scoring and results

## How scoring works

- Five areas (logical, numerical, verbal, spatial, working memory), six questions each, two per difficulty level.
- A correct answer earns 1, 2 or 3 points by difficulty, for a maximum of 60.
- The estimated score is `100 + 15 × (share of points − 0.5) / 0.2`, so half the points gives 100 and the range is 63 to 138.
- An area with 70% or more of its points is a strength. An area under 50% is an area to develop.

The test has not been normed against a population sample, so the score is an estimate and not a clinical IQ measurement.

## Adding questions

Questions are generated, not stored. Each area and difficulty level in `GENERATORS` (in `js/generator.js`) has a pool of four or five template functions.

- **The calendar day picks the templates.** Each pool uses two templates per day, chosen so that two consecutive days never share one. All 30 question types therefore change at midnight (device time), and a pool of five repeats its pairing every five days.
- **Every start fills them with new content.** Names, numbers, words and figures are random each time, so retaking on the same day gives the same kinds of question with different content.

To add a template, write a function that returns `prompt`, four `options` with the correct one first, and an `explain` text, then add it to the right pool. Keep every pool at four or more templates, or consecutive days will overlap. Figure questions also need `optionLabels` for screen readers and the answer review. Verbal questions draw on the word lists at the top of the verbal section, so adding words there increases variety.

## Optional: password-protected version

`tools/build-secure.mjs` packages the whole app into one encrypted HTML page that is safe to host publicly:

```powershell
node tools/build-secure.mjs
```

It asks for a password (typed hidden, never stored), encrypts the app with AES-256-GCM using a key derived by PBKDF2-SHA256 with 600,000 iterations, and writes the result to `secure/`. That folder holds the unlock page, icons and manifest, and is the only part meant to be published. It is ignored by this repository and belongs in its own public one served by GitHub Pages.

This is not used for the published site, which is open to anyone with the address. It is kept in case the app ever needs to be private. In that case, publish `secure/` instead, and rebuild after changing the app or the password.

Anyone can download the encrypted page and try passwords offline, so the password is the only protection. Use a long one that you do not use anywhere else.

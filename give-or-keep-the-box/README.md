# Give or Keep the Box — Flyers Grammar

A self-contained classroom game show for practising A2 Flyers-style question formation. It uses the 20 author-written Flyers grammar questions from [Turbo Race](https://github.com/onomastika/turbo-race/blob/da23ffbfd30bb66e019fda53fc12545b3883b13a/game.js), with the documented grammar correction to F14. These are practice items, not official Cambridge exam questions.

## Run

Open `index.html` in a modern browser (ES modules may require a static server), or run `python3 -m http.server 8000` from this directory and visit `http://localhost:8000`.

Run logic tests with `npm test` (Node's built-in test runner; no installed packages required).

## Play

Choose 2–4 teams, edit their names, and start. Teams take turns choosing a letter, completing and saying the full question, then keeping the hidden box or giving it to another team. Wrong answers consume the letter but award no points. Your game saves locally and resumes after refresh. Sound and fullscreen are controlled from the top bar.

The teacher can end a game early from the top bar; the current score then determines the winner.

The 20 box values are a shuffled zero-sum set, one of each from +10 to +500 and the matching negatives. Three-team games use 18 turns and omit +10/−10.

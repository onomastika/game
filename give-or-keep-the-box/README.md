# Give or Keep the Box — Flyers Grammar

A self-contained classroom game show with 20 A2 Flyers-style Part 2 gap-fill questions and four Speaking Part 4 “Tell me…” prompts. Every game includes all four speaking prompts and draws a random set of gap-fill questions. The gap-fill items are original practice questions; the speaking prompts are examples from Cambridge and Collins preparation materials, not a full official exam script.

## Run

Open `index.html` in a modern browser (ES modules may require a static server), or run `python3 -m http.server 8000` from this directory and visit `http://localhost:8000`.

Run logic tests with `npm test` (Node's built-in test runner; no installed packages required).

## Play

Choose 2–4 teams, edit their names, and start. Teams take turns choosing a letter. Gap-fill prompts use four choices; for “Tell me…” prompts the student answers aloud and the teacher confirms the response. Then the active team can keep the hidden box or give it to another team. Wrong gap-fill answers consume the letter but award no points. Your game saves locally and resumes after refresh. Sound and fullscreen are controlled from the top bar.

The teacher can end a game early from the top bar; the current score then determines the winner.

The 20 box values are a shuffled zero-sum set, one of each from +10 to +500 and the matching negatives. Three-team games use 18 turns and omit +10/−10.

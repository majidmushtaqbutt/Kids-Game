# Little Learner Arcade 🚀

A modular, kid-friendly educational game arcade built with **Vite + TypeScript** — designed to grow over time with new puzzles, skill tracking, collectible stickers, and **parent-managed real-world rewards**.

Zero trackers, zero ads, zero paid backend required. Runs free on **GitHub Pages** and installs on phones/tablets as a PWA.

## Included Games
**Numbers & Math**
- **Count & Pick** — Interactive tap-to-count objects in clean ten-frames
- **Number Match** — Match numerals to accurate five-frame visual groups
- **What's Next?** — Number train sequences (bounded to the chosen range)
- **More or Less** — Compares both *more* and *fewer* with tap-to-count
- **Little Adding** — Visual addition with tap-to-count toy groups

**Logic & Patterns**
- **Pattern Puzzle** — AB, AAB, ABB, and ABC repeating patterns
- **Odd One Out** — Spot which item doesn't belong in the group

## Rewards & Grown-up Corner
- Kids earn **2 stars** on a first-try solve and **1 star** when succeeding after a gentle retry hint.
- **Collectible Sticker Book:** Kids spend stars to unlock fun stickers while lifetime earned stars never decrease.
- **Real-Life Family Rewards:** Parents can add custom incentives (e.g., *Extra Bedtime Story*, *Pick Tonight's Snack*, *Park Trip*) inside the math-locked **Grown-up Corner**, approve or refund reward tickets, award bonus stars for good effort, adjust difficulty/range, and export/import JSON backups.

## Local Development
```bash
npm install
npm run dev        # Start local dev server
npm test           # Run unit tests
npm run typecheck  # Verify TypeScript types
npm run build      # Build production site into dist/
```

## Deploy Free to GitHub Pages
1. Create a new repository on GitHub (e.g. `little-learner-arcade`).
2. Push this project to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial Little Learner Arcade setup"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. In your GitHub repo go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
4. The included workflow (`.github/workflows/deploy.yml`) will automatically typecheck, test, build, and publish your site on every push to `main`!

## Adding a New Puzzle or Game
1. Create a new folder under `src/games/<your-game>/index.ts` implementing `GameModule` from `src/core/types.ts`.
2. Register it in `src/core/registry.ts` — the home screen, scoring, rewards, and skill analytics update automatically.
3. Unit tests in `src/games/games.test.ts` automatically verify every registered game generator across all difficulty levels!

> Your original single-file game is safely backed up at `legacy/index-original.html`, and existing browser progress (`numberAdventureProgress`) automatically migrates into the new version.

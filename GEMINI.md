# Little Learner Arcade — Project Memory & Guidelines

This file records the architecture, built features, user preferences, and workflow for **Little Learner Arcade** (targeting an **LKG student, ages ~3.5–4.5**).

## Live Repo & Deployment
- **Repository:** `https://github.com/majidmushtaqbutt/Kids-Game` (`main` branch)
- **Live GitHub Pages URL:** `https://majidmushtaqbutt.github.io/Kids-Game/`
- **CI/CD:** `.github/workflows/deploy.yml` runs `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and deploys `dist/` on every push to `main`.
- **Stack:** Vite + TypeScript (strict) + Vitest + zero runtime dependencies + relative `base: './'` in `vite.config.ts`.
- **PWA Ready:** `public/manifest.webmanifest` + `public/favicon.svg`.
- **Backup:** Original single-file app preserved at `legacy/index-original.html` (auto-migrates legacy `numberAdventureProgress` localStorage key).

## User Preferences & Conventions
- **Target audience:** LKG child — keep interactions visual, tactile, encouraging, ad-free, and voice-assisted (`en-IN` default, configurable in Grown-up Corner).
- **Drag-and-drop first for placement puzzles:** Use **Pointer Events** (`pointerdown`/`pointermove`/`pointerup`/`pointercancel`) so dragging works identically on desktop mouse and touch tablets/phones, with a **tap-to-place fallback**.
- **Correction before submit:** Every placement puzzle must allow **dragging placed items back to the tray** (highlighting tray with `.is-return-hover`) **or swapping directly between slots** before clicking **Check**.
- **Truly random puzzles:** Never hard-pin the first letter (`A` or `ا`) visible — any position on the board can randomly be missing.
- **Win/Lose effects:** Custom interactive games use `burstVictoryEffect()` (confetti + floating stars/emojis + rainbow wave + `'win'` fanfare) and `burstOopsEffect()` (playful raindrop/cloud fall + board shake + `'lose'` gentle tone + glowing gold reveal of missed answers).
- **Git workflow:** After verifying `typecheck`, `test`, and `build`, proactively stage, commit, and push updates to `origin main` (user prefers not having to run git commands manually).

## Dashboard Structure (Subject Worlds)
Main dashboard (`src/ui/home.ts`) shows **Subject World cards** + top quick-jump pills:
1. **English (`english`)** — 1 puzzle
   - `alphabet` (`src/games/alphabet/index.ts`): Missing Letters (`A–Z`, 5-col pastel lined worksheet tiles, Starter = 10-letter slice / 4 missing, Explorer = A–Z / 7 missing, Superstar = A–Z / 10 missing + 2 distractors).
2. **Math (`math`)** — 8 puzzles
   - `count` (tap-to-count + ten-frames)
   - `match` (accurate five-frame visual groups)
   - `sequence` (number train clamped inside `maxNumber`)
   - `num-before`, `num-after`, `num-between` (`src/games/numberOrder/index.ts`): **4-row drag-and-drop boards** strictly within `1–20`, 4 unique answers in tray, check all 4 at once, 3 hearts.
   - `compare` (asks both MORE and FEWER with tap-to-count on both sides)
   - `add` (tap-to-count visual addition)
3. **Urdu (`urdu`)** — 1 puzzle
   - `urdu-haruf` (`src/games/urduAlphabet/index.ts`): Missing Urdu Haruf **RTL** (`dir="rtl"`) strictly from **Alif (`ا`) to Zal (`ذ`)** — 13 letters: `ا ب پ ت ٹ ث ج چ ح خ د ڈ ذ`. Missing counts: Starter = 4, Explorer = 6, Superstar = 8. Clean Naskh script font stack with phonetic captions & spoken names.
4. **Match Puzzle (`matching`)** — 9 LKG puzzles (`src/games/matchPuzzle/data.ts` + `index.ts`)
   - Reusable SVG curved-line drag-and-match engine (plus tap-to-match fallback, 3 hearts, ResizeObserver-safe redraw):
   - `match-case` (Capital ↔ Small `A–a`), `match-letter-pic` (Letter ↔ Picture `A–Z`), `match-num-obj` (Number ↔ Objects `1–10`), `match-shapes` (inline SVG shapes ↔ real objects), `match-colors` (paint splash ↔ object), `match-animal-food`, `match-go-together`, `match-shadow` (`brightness(0)` silhouettes), `match-opposites`.
5. **Logic & Patterns (`logic`)** — 2 puzzles
   - `pattern` (`AB`, `AAB`, `ABB`, `ABC`)
   - `odd-one-out` (category odd one out)

**Total registered games:** 21 (`src/core/registry.ts`).

## Key Core Systems
- **Plugin contract:** `src/core/types.ts` (`GameModule`, `customMode?: boolean`, `reportCustomResult`).
- **Rewards & Parent Incentives:** `src/core/rewards.ts`, `src/ui/rewardsView.ts`, `src/ui/parentView.ts`
  - Stars earned: choice games (`2 ⭐` first try, `1 ⭐` retry), custom drag/match games (`3 ⭐` perfect, `2 ⭐` with mistake).
  - Lifetime `totalStars` never decreases; spendable `starBalance` unlocks collectible stickers or parent-defined **real-life family rewards** (tickets awaiting parent approval).
  - Math-locked **Grown-up Corner**: settings, difficulty (`Starter`/`Explorer`/`Superstar`), number range, custom rewards CRUD, approve/refund claims, bonus stars, per-game accuracy table, JSON export/import backup, double-tap reset.
- **Audio & FX:** Single reused `AudioContext` + Web Speech wrapper (`src/core/audio.ts`); confetti, sparkles, victory emoji burst & oops rain effect (`src/ui/confetti.ts`).
- **Storage:** Versioned `localStorage` (`littleLearnerArcade.v1`) in `src/core/storage.ts`.

## Verification Commands
```bash
npm run typecheck
npm test        # 2 test files, 76 tests passing as of last update
npm run build
```

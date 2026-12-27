# Little Learner Arcade 🚀

A modular, kid-friendly educational game arcade built with **Vite + TypeScript** for **LKG learners (ages ~3.5–4.5)** — with **21 puzzles across 5 subjects**, skill tracking, collectible stickers, and **parent-managed real-world rewards**.

Zero trackers, zero ads, zero paid backend required. Live on **GitHub Pages**: **https://majidmushtaqbutt.github.io/Kids-Game/**

## Subjects & Included Games (21 Total)

**🔤 English**
- **Missing Alphabet (`A–Z`)** — Drag-and-drop pastel lined tiles (tap-to-place fallback, drag back/swap before check, 3 hearts, win/lose effects)

**🔢 Math**
- **Count & Pick** — Interactive tap-to-count objects in clean ten-frames
- **Number Match** — Match numerals to accurate five-frame visual groups
- **What's Next?** — Number train sequences bounded to the chosen range
- **What Comes Before? (`1–20`)** — 4-row drag-and-drop board, check all 4 at once
- **What Comes After? (`1–20`)** — 4-row drag-and-drop board, check all 4 at once
- **What Comes Between? (`1–20`)** — 4-row drag-and-drop board, check all 4 at once
- **More or Less** — Compares both *more* and *fewer* with tap-to-count
- **Little Adding** — Visual addition with tap-to-count toy groups

**ذ Urdu**
- **Missing Urdu Haruf (`ا–ذ`)** — True right-to-left (RTL) drag-and-drop board covering **Alif (`ا`) to Zal (`ذ`)**, with phonetic captions and spoken names

**🔗 Match Puzzle (LKG Match the Following — 9 Themes)**
- Interactive SVG curved-line matching (drag-to-draw line or tap left → tap right):
  - **Capital ↔ Small** · **Letter ↔ Picture** · **Number ↔ Objects** · **Shape Match** · **Color Match** · **Animal ↔ Food** · **Go Together** · **Shadow Match** · **Opposites**

**🧩 Logic & Patterns**
- **Pattern Puzzle** — AB, AAB, ABB, and ABC repeating patterns
- **Odd One Out** — Spot which item doesn't belong in the group

## Rewards & Grown-up Corner
- Kids earn **stars** for solving puzzles (higher reward for first-try solves, gentle hints on retries).
- **Collectible Sticker Book:** Spend stars on stickers while lifetime earned stars never decrease.
- **Real-Life Family Rewards:** Add custom incentives (e.g., *Extra Bedtime Story*, *Pick Tonight's Snack*, *Park Trip*) inside the math-locked **Grown-up Corner**, approve or refund tickets, award bonus stars for effort, configure difficulty/range/voice accent, view per-game accuracy, and export/import JSON backups.

## Local Development
```bash
npm install
npm run dev        # Start local dev server
npm test           # Run unit tests (76 tests)
npm run typecheck  # Verify TypeScript types
npm run build      # Build production site into dist/
```

## Adding a New Puzzle or Game
1. Create `src/games/<your-game>/index.ts` implementing `GameModule` from `src/core/types.ts` (use `customMode: true` for drag-and-drop / interactive boards).
2. Register it in `src/core/registry.ts` — the subject dashboard, scoring, rewards, and skill analytics update automatically.
3. Add generator assertions to `src/games/games.test.ts` (every registered game is automatically tested across all difficulty levels).

> Project memory and guidelines for future updates live in [GEMINI.md](./GEMINI.md). The original single-file game is backed up at `legacy/index-original.html`.

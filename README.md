# Puzzle Maze

A browser-based pathfinding puzzle game — 15 handcrafted levels across four difficulty tiers, with a multi-agent level pipeline, star ratings, confetti win screens, hints, and mobile touch support.

---

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Generating Levels](#generating-levels)
- [Running the Web Game](#running-the-web-game)
- [Project Structure](#project-structure)
- [How to Play](#how-to-play)
- [Agent Architecture](#agent-architecture)
- [Level Schema](#level-schema)
- [Scoring System](#scoring-system)
- [Android Build (Capacitor)](#android-build-capacitor)
- [Development Guide](#development-guide)
- [Documentation](#documentation)

---

## Overview

| Detail | Value |
|---|---|
| Genre | Puzzle / Pathfinding |
| Platform | Web (vanilla JS) + Android via Capacitor |
| Grid | 8 × 8 |
| Levels | 15 (6 medium · 3 hard · 3 expert × 2 tiers) |
| Tech stack | HTML · CSS · Vanilla JS · Node.js pipeline |

Players draw a path from a **Start** cell to an **End** cell, collecting all **Waypoint** cells along the way while routing around fixed **Wall** obstacles.

---

## Prerequisites

| Tool | Minimum version | Check |
|---|---|---|
| Node.js | 18 LTS or higher | `node --version` |
| npm | bundled with Node | `npm --version` |

> **Windows note:** After installing Node.js you may need to open a new terminal for `node` to be in your PATH.

---

## Installation

```bash
# 1. Clone or download the repository
git clone <your-repo-url>
cd puzzle-maze

# 2. Install dependencies (only 'serve' for local dev)
npm install
```

That's it. There is no bundler or build step for the web game.

---

## Generating Levels

The level pipeline is a Node.js multi-agent system. It reads `data/levelConfigs.json`, validates all 15 levels with BFS path-finding, scores them, and writes the final `data/levels.json` and `game/levels.json`.

### Step 1 — Generate

```bash
node agents/orchestrator.js
```

Output:

```
  Level 1 [medium]  score=15.5  path=14  walls=3  waypoints=0
  Level 2 [medium]  score=16    path=14  walls=4  waypoints=0
  ...
  Level 15 [expert] score=41    path=24  walls=16 waypoints=3

Done. 15/15 levels generated.
Output: data/levels.json
Log:    data/agent_run_log.json
```

### Step 2 — Validate and add optimal moves

```bash
node agents/validateAllLevels.js
```

This re-validates every level with an exhaustive BFS over all waypoint orderings and adds an `optimalMoves` field used by the star rating system. It also copies the result into `game/levels.json`.

```
  ✓ Level 1  [medium]  optimalMoves=14
  ...
  ✓ Level 15 [expert]  optimalMoves=24

✓ All levels valid — levels.json updated with optimalMoves.
```

> **Important:** Run `validateAllLevels.js` whenever you edit `data/levelConfigs.json`. The web game reads `optimalMoves` for star ratings.

---

## Running the Web Game

### Option A — npx serve (simplest)

```bash
npx serve game/
```

Open `http://localhost:3000` in any browser.

### Option B — npm script

```bash
npm run serve
```

### Option C — Python (no Node required for serving)

```bash
python -m http.server 8080 --directory game/
```

Open `http://localhost:8080`.

### Option D — Any static file server

Point your server's document root at the `game/` folder. No server-side logic is required — it is 100% static HTML/CSS/JS.

---

## Project Structure

```
puzzle-maze/
├── agents/
│   ├── orchestrator.js       ← Manager agent: orchestrates the full pipeline
│   ├── generatorAgent.js     ← Team agent 1: builds level objects from configs
│   ├── validatorAgent.js     ← Team agent 2: BFS solvability check
│   ├── scorerAgent.js        ← Team agent 3: calculates score + difficulty tier
│   ├── rendererAgent.js      ← Team agent 4: builds renderGrid 2D array
│   └── validateAllLevels.js  ← Post-generation validator; writes optimalMoves
│
├── data/
│   ├── levelConfigs.json     ← Input: 15 hand-authored level definitions
│   ├── levels.json           ← Output: validated, scored, rendered levels
│   └── agent_run_log.json    ← Output: per-level agent trace (attempts, scores)
│
├── game/                     ← Static web app (served as-is)
│   ├── index.html            ← Entry point
│   ├── game.js               ← Game logic, state, all UI interactions
│   ├── renderer.js           ← DOM grid rendering, HUD updates
│   ├── styles.css            ← All styles (responsive, animations, modals)
│   └── levels.json           ← Copy of data/levels.json served to the browser
│
├── docs/
│   ├── GDD.md                ← Game Design Document v1.0
│   └── IMPROVEMENT_PLAN_v1.1.md ← Full improvement plan (all 4 sprints)
│
├── android/                  ← Capacitor Android wrapper (add after web build)
├── package.json
└── README.md
```

---

## How to Play

1. **Draw a path** — click or drag adjacent cells starting from the green **Start** cell
2. **Collect waypoints** — touch every orange diamond (◆) before reaching the End
3. **Reach the End** — step onto the purple **★** cell to complete the level
4. **Backtrack** — click any cell already on your path to trim back to it
5. **Reset** — click ↺ Reset to clear your path and try again

### Controls

| Button | Action |
|---|---|
| ◀ Prev / Next ▶ | Navigate between levels |
| ↺ Reset | Clear current path |
| 💡 Hint | Highlight the next 3 cells of the optimal route (once per level) |
| 🔇 / 🔊 | Toggle sound effects |
| ? | Re-open How to Play tutorial |
| Jump to level | Dropdown to jump to any level directly |

### Star Rating

Stars are awarded based on how close you are to the optimal (shortest possible) path:

| Stars | Condition |
|---|---|
| ★★★ | Your moves ≤ optimal + 2 |
| ★★☆ | Your moves ≤ optimal + 6 |
| ★☆☆ | Your moves > optimal + 6 |

Progress and star scores are saved in `localStorage` and persist across page refreshes.

---

## Agent Architecture

The level generation system follows a **Manager + Team** pattern:

```
orchestrator.js  (Manager)
    │
    ├─► generatorAgent.js   — validates placement, returns structured level object
    ├─► validatorAgent.js   — BFS over all waypoint permutations; confirms solvability
    ├─► scorerAgent.js      — computes score, assigns difficulty tier
    └─► rendererAgent.js    — builds renderGrid 2D array for the web game
```

### Flow per level

```
levelConfig → generator → validator → [retry up to 5×] → scorer → renderer → output
```

The orchestrator writes two files on completion:

- `data/levels.json` — all 15 levels, ready for the game
- `data/agent_run_log.json` — attempt counts, validation results, and final scores per level

---

## Level Schema

```jsonc
{
  "id": 7,
  "difficulty": "medium",        // "easy" | "medium" | "hard" | "expert"
  "gridSize": 8,
  "obstacleType": "fixed",       // future: "moving" | "timed"
  "wallCount": 10,
  "waypointCount": 1,
  "start": { "row": 7, "col": 0 },
  "end":   { "row": 0, "col": 7 },
  "walls": [ { "row": 1, "col": 2 }, ... ],
  "waypoints": [ { "row": 4, "col": 4 } ],
  "score": 22.0,
  "shortestPathLength": 14,
  "optimalMoves": 14,            // added by validateAllLevels.js
  "valid": true,
  "renderGrid": [                // 8×8 array of cell-type strings
    ["empty","empty","wall","empty","empty","end","empty","empty"],
    ...
    ["start","empty","empty","empty","empty","empty","empty","empty"]
  ]
}
```

### Cell types

| Type | Appearance | Description |
|---|---|---|
| `empty` | Dark navy | Passable, no content |
| `start` | Green ▶ | Path origin |
| `end` | Purple ★ | Path destination |
| `wall` | Mid-gray | Impassable |
| `waypoint` | Orange ◆ (pulsing) | Must be collected before End |
| `path` | Blue | Player's drawn path |

---

## Scoring System

```
score = (shortestPathLength × 1.0) + (wallCount × 0.5) + (waypointCount × 3.0)
```

| Score range | Difficulty |
|---|---|
| < 15 | easy |
| 15 – 24 | medium |
| 25 – 34 | hard |
| ≥ 35 | expert |

> **Note:** With Start at `(7,0)` and End at `(0,7)` the minimum path is 14 steps, so no level in this configuration scores below 14. The difficulty distribution for these 15 levels is: 9 medium · 3 hard · 3 expert.

---

## Android Build (Capacitor)

After the web game works correctly in a browser:

```bash
# Install Capacitor
npm install @capacitor/core @capacitor/cli @capacitor/android

# Initialise (run once)
npx cap init "Puzzle Maze" "com.puzzlemaze.mvp"

# Add Android platform (run once)
npx cap add android

# Sync web assets to Android
npx cap copy android

# Open in Android Studio
npx cap open android
```

`capacitor.config.json`:

```json
{
  "appId": "com.puzzlemaze.mvp",
  "appName": "Puzzle Maze",
  "webDir": "game",
  "bundledWebRuntime": false
}
```

The `game/` folder becomes the Android WebView content. No native code is required for the MVP.

---

## Development Guide

### Editing levels

1. Edit `data/levelConfigs.json`
2. Run `node agents/orchestrator.js`
3. Run `node agents/validateAllLevels.js`
4. Refresh the browser — `game/levels.json` is updated automatically

### Difficulty tuning

Adjust the scoring thresholds in [agents/scorerAgent.js](agents/scorerAgent.js):

```javascript
if (score < 15)       difficulty = 'easy';
else if (score < 25)  difficulty = 'medium';
else if (score < 35)  difficulty = 'hard';
else                  difficulty = 'expert';
```

### Adding new levels

Add entries to `data/levelConfigs.json` following the existing schema. The orchestrator will pick them up automatically. Maximum 5 BFS retries per level — if a level repeatedly fails, inspect the wall placement for disconnected graph regions.

### Feedback data

Player feedback is stored in `localStorage['mazeFeedback']` as a JSON array. To inspect it from the browser console:

```javascript
JSON.parse(localStorage.getItem('mazeFeedback'))
```

Each entry: `{ levelId, difficulty, comment, moves, ts }`.

### Resetting progress

To clear all saved stars and progress:

```javascript
localStorage.removeItem('mazeProgress');
localStorage.removeItem('howToPlaySeen');
```

---

## Documentation

Full design and planning documents are in the `docs/` folder:

| File | Description |
|---|---|
| [`docs/GDD.md`](docs/GDD.md) | Game Design Document v1.0 — mechanics, level configs, agent architecture |
| [`docs/IMPROVEMENT_PLAN_v1.1.md`](docs/IMPROVEMENT_PLAN_v1.1.md) | Improvement Plan v1.1 — all 4 sprints, visual improvements, EC2 deployment guide |

---

## Licence

MIT

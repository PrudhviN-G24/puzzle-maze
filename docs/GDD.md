# Puzzle Maze — Game Design Document
### Version 1.0 · MVP Build Spec

---

## 1. Game Overview

**Game name:** Puzzle Maze  
**Genre:** Puzzle / Pathfinding  
**Platform target:** Web (React) first, Android via Capacitor second  
**MVP scope:** 15 playable levels, fixed obstacles, progressive difficulty  
**Grid size:** 8×8 cells  

### Core concept
The player draws or navigates a path from a Start cell to an End cell on an 8×8 grid. Fixed wall obstacles block direct routes. In later levels, intermediate Waypoint cells must be touched in any order before reaching the End. The challenge comes from obstacle placement that forces creative routing decisions.

---

## 2. Game Mechanics

### 2.1 Grid
- 8 rows × 8 columns (64 cells total)
- Row 0 = top, Row 7 = bottom
- Column 0 = left, Column 7 = right
- Cell types: `empty`, `start`, `end`, `wall`, `waypoint`, `path`

### 2.2 Player interaction
- Player taps/clicks adjacent cells to draw a path
- Movement: 4-directional (up, down, left, right). No diagonal movement.
- Player cannot move through `wall` cells
- Path can be drawn cell by cell or via swipe/drag

### 2.3 Win condition
- All waypoints have been visited (touched)
- The path ends on the `end` cell
- Order of waypoint visits does not matter

### 2.4 Fail / reset
- No explicit fail state in MVP
- Player can reset the current path at any time without penalty
- No move limit or timer in MVP (can be added post-MVP based on feedback)

### 2.5 Obstacles
- Fixed walls only in MVP
- Walls are placed at generation time and never move
- Design flag `obstacleType: "fixed"` allows future swap to `"moving"` or `"timed"`

---

## 3. Level Design

### 3.1 Difficulty tiers

| Tier | Level IDs | Waypoints | Wall count | Description |
|------|-----------|-----------|------------|-------------|
| Easy | 1–6 | 0 | 3–8 | Pure pathfinding, learn controls |
| Medium | 7–9 | 1 | 10–12 | Introduces waypoint mechanic |
| Hard | 10–12 | 2 | 12–14 | Two waypoints, tighter obstacle layout |
| Expert | 13–15 | 3 | 14–16 | Three waypoints, obstacles create routing trade-offs |

### 3.2 Level config schema (JSON)

Each level is a JSON object. The full set of 15 levels lives in `data/levelConfigs.json`.

```json
{
  "id": 1,
  "difficulty": "easy",
  "gridSize": 8,
  "obstacleType": "fixed",
  "wallCount": 3,
  "waypointCount": 0,
  "start": { "row": 7, "col": 0 },
  "end": { "row": 0, "col": 7 },
  "walls": [
    { "row": 3, "col": 2 },
    { "row": 4, "col": 4 },
    { "row": 5, "col": 5 }
  ],
  "waypoints": []
}
```

### 3.3 All 15 level definitions

```json
[
  {
    "id": 1, "difficulty": "easy", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 3, "waypointCount": 0,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":3,"col":2},{"row":4,"col":4},{"row":5,"col":5}],
    "waypoints": []
  },
  {
    "id": 2, "difficulty": "easy", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 4, "waypointCount": 0,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":2,"col":3},{"row":3,"col":5},{"row":5,"col":2},{"row":6,"col":4}],
    "waypoints": []
  },
  {
    "id": 3, "difficulty": "easy", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 5, "waypointCount": 0,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":1,"col":3},{"row":2,"col":5},{"row":3,"col":2},{"row":5,"col":4},{"row":6,"col":3}],
    "waypoints": []
  },
  {
    "id": 4, "difficulty": "easy", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 6, "waypointCount": 0,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":1,"col":2},{"row":2,"col":4},{"row":3,"col":6},{"row":4,"col":3},{"row":5,"col":1},{"row":6,"col":5}],
    "waypoints": []
  },
  {
    "id": 5, "difficulty": "easy", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 7, "waypointCount": 0,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":1,"col":4},{"row":2,"col":2},{"row":3,"col":5},{"row":4,"col":1},{"row":4,"col":6},{"row":5,"col":3},{"row":6,"col":5}],
    "waypoints": []
  },
  {
    "id": 6, "difficulty": "easy", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 8, "waypointCount": 0,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":1,"col":3},{"row":1,"col":5},{"row":3,"col":2},{"row":3,"col":6},{"row":4,"col":4},{"row":5,"col":1},{"row":5,"col":5},{"row":6,"col":3}],
    "waypoints": []
  },
  {
    "id": 7, "difficulty": "medium", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 10, "waypointCount": 1,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":1,"col":2},{"row":1,"col":5},{"row":2,"col":3},{"row":3,"col":1},{"row":3,"col":6},{"row":4,"col":2},{"row":5,"col":5},{"row":5,"col":6},{"row":6,"col":4},{"row":6,"col":5}],
    "waypoints": [{"row":4,"col":4}]
  },
  {
    "id": 8, "difficulty": "medium", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 11, "waypointCount": 1,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":0,"col":3},{"row":1,"col":5},{"row":2,"col":1},{"row":2,"col":6},{"row":3,"col":3},{"row":4,"col":5},{"row":5,"col":2},{"row":5,"col":4},{"row":6,"col":1},{"row":6,"col":6},{"row":7,"col":4}],
    "waypoints": [{"row":3,"col":5}]
  },
  {
    "id": 9, "difficulty": "medium", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 12, "waypointCount": 1,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":0,"col":2},{"row":1,"col":4},{"row":2,"col":6},{"row":3,"col":1},{"row":3,"col":5},{"row":4,"col":3},{"row":4,"col":6},{"row":5,"col":1},{"row":5,"col":4},{"row":6,"col":2},{"row":6,"col":6},{"row":7,"col":5}],
    "waypoints": [{"row":2,"col":3}]
  },
  {
    "id": 10, "difficulty": "hard", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 12, "waypointCount": 2,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":0,"col":3},{"row":1,"col":1},{"row":1,"col":4},{"row":2,"col":2},{"row":3,"col":4},{"row":3,"col":6},{"row":4,"col":1},{"row":4,"col":5},{"row":5,"col":6},{"row":6,"col":2},{"row":6,"col":3},{"row":6,"col":5}],
    "waypoints": [{"row":5,"col":3},{"row":2,"col":5}]
  },
  {
    "id": 11, "difficulty": "hard", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 13, "waypointCount": 2,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":0,"col":4},{"row":1,"col":2},{"row":1,"col":6},{"row":2,"col":4},{"row":3,"col":1},{"row":3,"col":5},{"row":4,"col":3},{"row":4,"col":6},{"row":5,"col":1},{"row":5,"col":4},{"row":6,"col":2},{"row":6,"col":5},{"row":7,"col":3}],
    "waypoints": [{"row":4,"col":2},{"row":1,"col":5}]
  },
  {
    "id": 12, "difficulty": "hard", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 14, "waypointCount": 3,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":0,"col":2},{"row":0,"col":5},{"row":1,"col":4},{"row":2,"col":1},{"row":2,"col":6},{"row":3,"col":3},{"row":3,"col":5},{"row":4,"col":2},{"row":4,"col":6},{"row":5,"col":4},{"row":6,"col":1},{"row":6,"col":4},{"row":7,"col":2},{"row":7,"col":5}],
    "waypoints": [{"row":5,"col":2},{"row":3,"col":1},{"row":1,"col":5}]
  },
  {
    "id": 13, "difficulty": "expert", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 14, "waypointCount": 3,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":0,"col":3},{"row":1,"col":1},{"row":1,"col":5},{"row":2,"col":3},{"row":2,"col":6},{"row":3,"col":2},{"row":3,"col":4},{"row":4,"col":1},{"row":4,"col":5},{"row":5,"col":3},{"row":5,"col":6},{"row":6,"col":2},{"row":6,"col":4},{"row":7,"col":5}],
    "waypoints": [{"row":6,"col":3},{"row":3,"col":5},{"row":1,"col":3}]
  },
  {
    "id": 14, "difficulty": "expert", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 15, "waypointCount": 3,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":0,"col":2},{"row":0,"col":5},{"row":1,"col":4},{"row":2,"col":1},{"row":2,"col":5},{"row":3,"col":3},{"row":3,"col":6},{"row":4,"col":2},{"row":4,"col":4},{"row":5,"col":1},{"row":5,"col":5},{"row":6,"col":3},{"row":6,"col":6},{"row":7,"col":2},{"row":7,"col":4}],
    "waypoints": [{"row":5,"col":3},{"row":3,"col":1},{"row":1,"col":6}]
  },
  {
    "id": 15, "difficulty": "expert", "gridSize": 8, "obstacleType": "fixed",
    "wallCount": 16, "waypointCount": 3,
    "start": {"row":7,"col":0}, "end": {"row":0,"col":7},
    "walls": [{"row":0,"col":2},{"row":0,"col":4},{"row":1,"col":3},{"row":1,"col":6},{"row":2,"col":1},{"row":2,"col":4},{"row":3,"col":5},{"row":3,"col":6},{"row":4,"col":3},{"row":4,"col":6},{"row":5,"col":1},{"row":5,"col":4},{"row":5,"col":5},{"row":6,"col":1},{"row":7,"col":3},{"row":7,"col":5}],
    "waypoints": [{"row":6,"col":3},{"row":3,"col":2},{"row":1,"col":5}]
  }
]
```

> **Level 15 note:** The original GDD level 15 was unsolvable due to disconnected graph components. Walls `(4,0)` and `(6,4)` were replaced with `(1,6)` and `(3,6)` to restore connectivity while maintaining expert difficulty (score 41, optimalMoves 24).

---

## 4. Agent Architecture

The level generation system uses a Manager + Team agent pattern implemented as a Node.js pipeline.

### 4.1 Manager agent — `orchestrator.js`

Responsibilities:
- Reads the level config array (15 entries)
- Dispatches each config to the Generator agent
- Passes generated grids to Validator agent
- If validation fails, requests a new grid (max 5 retries per level)
- Passes valid grids to Difficulty Scorer
- Collects all outputs into final `levels.json`
- Writes run log to `agent_run_log.json`

```
orchestrator.js
  └── for each levelConfig in configs:
        grid = generatorAgent(levelConfig)
        result = validatorAgent(grid)
        if result.valid:
          scored = scorerAgent(grid)
          output.push(scored)
        else:
          retry (max 5 times)
  └── write levels.json
  └── write agent_run_log.json
```

### 4.2 Team agent 1 — `generatorAgent.js`

Input: level config object  
Output: level object with fully populated `walls` and `waypoints` arrays

Skills:
- Build empty 8×8 grid
- Place `start` at config position (default: row 7, col 0)
- Place `end` at config position (default: row 0, col 7)
- Place `waypoints` — ensure no overlap with start/end/walls
- Place `walls` — ensure no wall blocks start, end, or waypoints
- Return complete level object

### 4.3 Team agent 2 — `validatorAgent.js`

Input: level object  
Output: `{ valid: boolean, reason: string, shortestPathLength: number }`

Skills:
- Run BFS (breadth-first search) from `start` to each `waypoint`, then from last waypoint to `end`
- Try all permutations of waypoint visit order; return shortest total path
- If any segment has no path: return `{ valid: false, reason: "no path from X to Y" }`
- If all segments reachable: return `{ valid: true, shortestPathLength: totalSteps }`

### 4.4 Team agent 3 — `scorerAgent.js`

Input: level object + validation result (includes `shortestPathLength`)  
Output: level object with added `score` and confirmed `difficulty` fields

```
score = (shortestPathLength × 1.0) + (wallCount × 0.5) + (waypointCount × 3.0)
```

Difficulty mapping:
- score < 15 → `"easy"`
- score 15–24 → `"medium"`
- score 25–34 → `"hard"`
- score ≥ 35 → `"expert"`

### 4.5 Team agent 4 — `rendererAgent.js`

Input: validated, scored level object  
Output: level object with added `renderGrid` field — a 2D array of cell type strings

```json
"renderGrid": [
  ["empty","empty","wall","empty","empty","end","empty","empty"],
  ...
  ["start","empty","empty","empty","empty","empty","empty","empty"]
]
```

---

## 5. File Structure

```
puzzle-maze/
├── agents/
│   ├── orchestrator.js       ← Manager agent
│   ├── generatorAgent.js     ← Team agent 1
│   ├── validatorAgent.js     ← Team agent 2
│   ├── scorerAgent.js        ← Team agent 3
│   └── rendererAgent.js      ← Team agent 4
├── data/
│   ├── levelConfigs.json     ← Input: 15 level configs
│   ├── levels.json           ← Output: generated, validated levels
│   └── agent_run_log.json    ← Output: per-level agent trace
├── game/
│   ├── index.html            ← Web entry point
│   ├── game.js               ← Game logic (path drawing, win detection)
│   ├── renderer.js           ← Grid rendering (reads levels.json)
│   └── styles.css            ← Game UI styles
├── android/                  ← Capacitor wrapper (add after web build works)
├── package.json
└── README.md
```

---

## 6. Web Game Implementation

### 6.1 Game state

```javascript
const gameState = {
  currentLevel: 0,           // index into levels array
  levels: [],                // loaded from levels.json
  path: [],                  // array of {row, col} cells player has touched
  visitedWaypoints: new Set(), // waypoint cells already touched
  solved: false,
  hintUsed: false,
  hintCells: new Set(),
};
```

### 6.2 Grid rendering

Read `renderGrid` from the level object. Map each cell type to a CSS class:

| Cell type | CSS class | Visual |
|-----------|-----------|--------|
| `empty` | `.cell-empty` | Dark navy `#1e2235` |
| `start` | `.cell-start` | Green `#16a34a` |
| `end` | `.cell-end` | Purple `#7c3aed` |
| `wall` | `.cell-wall` | Mid-gray `#4b5563` |
| `waypoint` | `.cell-waypoint` | Orange `#ea580c` + pulse animation |
| `waypoint-visited` | `.cell-waypoint-visited` | Green `#22c55e` |
| `path` | `.cell-path` | Blue `#3b82f6` + appear animation |
| `hint` | `.cell-hint` | Amber `#fbbf24` + glow animation |

### 6.3 Win condition

```javascript
function checkWinCondition(level) {
  const last = path[path.length - 1];
  const onEnd = last.row === level.end.row && last.col === level.end.col;
  if (!onEnd) return;

  const allWaypointsVisited = level.waypoints.every(
    wp => visitedWaypoints.has(`${wp.row},${wp.col}`)
  );

  if (allWaypointsVisited) triggerWin();
}
```

### 6.4 Star rating

```javascript
function calcStars(moves, optimal) {
  const diff = moves - optimal;
  if (diff <= 2) return 3;  // ★★★ — optimal route
  if (diff <= 6) return 2;  // ★★☆ — good solve
  return 1;                  // ★☆☆ — completed
}
```

---

## 7. Android Build (Capacitor)

See the main [README.md](../README.md#android-build-capacitor) for full Capacitor setup instructions.

---

## 8. Build Instructions

### Step 1 — Generate levels
```bash
node agents/orchestrator.js
```

### Step 2 — Validate and score
```bash
node agents/validateAllLevels.js
```

### Step 3 — Run web game
```bash
npx serve game/
```

Open browser and play each level. Smoke test levels 1, 7, 10, and 15.

### Step 4 — Android APK
Follow Section 7 / README Android section.

---

## 9. MVP Success Criteria

The MVP is considered testable when:

1. All 15 levels load without error
2. Player can draw a path by tapping/clicking cells
3. Walls block movement correctly
4. Waypoints register as visited when touched
5. Win condition triggers only when all waypoints are visited AND player is on the end cell
6. Reset clears path and waypoint state
7. Level progression works (next level loads after win)
8. Web build runs in Chrome/Safari without console errors
9. Star rating reflects distance from optimal path
10. Android APK installs and runs on a physical Android device

---

## 10. Post-MVP Expansion Hooks

- `obstacleType: "fixed"` → can become `"moving"` or `"timed"` for dynamic obstacles
- `gridSize: 8` → increase to 10 or 12 for harder levels
- `waypointCount` → no hard cap, scale as needed
- Difficulty scorer formula is parameterised — adjust weights based on user testing data
- Agent run log captures retry counts per level — use to identify which configs are hard to generate

---

*Document version 1.0 — original design session spec.*

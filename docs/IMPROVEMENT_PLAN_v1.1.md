# Puzzle Maze — Improvement Plan v1.1
**Based on:** Screenshot analysis of localhost:3000 build  
**Goal:** EC2-hosted, user-testable, feedback-ready product  
**Status:** Sprints 1–4 fully implemented

---

## Current State Analysis (From Screenshot)

### What's Working Well
- Grid renders cleanly at 8×8
- Level counter (13/15) and difficulty badge (EXPERT) visible in header
- Move counter is live
- Waypoints show collected state (checkmark ✓) vs uncollected (diamond ◆)
- Path cells render in blue
- Prev/Next/Reset navigation works
- Jump-to-level dropdown exists
- Legend at bottom labels all cell types

### Problems Identified (Visual Analysis)

**Critical — breaks usability:**
1. Wall cells (gray) and empty cells (dark gray) have very low contrast — nearly impossible to distinguish quickly
2. Waypoints (orange) and walls (gray) look similar at glance — players may think a waypoint is a wall
3. No instructions anywhere — a new user has zero context on what to do
4. No solution validator — unclear if all 15 levels have valid BFS solutions
5. No win/completion state with star feedback

**High — hurts experience:**
6. Legend at bottom requires reading
7. No touch/swipe path drawing optimised for mobile
8. No responsive layout — fixed-width grid overflows on small phones
9. No feedback between moves — static path, no animation

**Medium — affects retention:**
10. No progress persistence — refreshing loses all progress
11. No "how to play" walkthrough
12. No star rating system after completion
13. No confetti or visual reward on level completion

---

## Improvement Plan — Prioritised

---

## PHASE 1 — Fix Immediate Risks ✅ DONE
**Why:** These cause testers to give up in the first 60 seconds.

---

### 1.1 — Fix Visual Contrast ✅

Updated colour palette:

| Cell Type | Old | New |
|---|---|---|
| Empty cell | `#2d2d3d` | `#1e2235` (deeper navy) |
| Wall cell | `#888780` (near empty) | `#4b5563` (clear mid-gray) |
| Waypoint uncollected | Orange `#D85A30` | Orange `#ea580c` + **pulsing glow** |
| Waypoint collected | Dark orange `#7a3318` | Bright green `#22c55e` + ✓ |
| Start | `#1D9E75` | `#16a34a` (vivid green) |
| End | `#534AB7` | `#7c3aed` (vivid purple) |
| Path cell | Blue | Blue + **150ms fade-in animation** |

CSS animations added:

```css
@keyframes waypoint-pulse {
  0%,100% { box-shadow: 0 0 0 0 rgba(234,88,12,0.55); }
  50%     { box-shadow: 0 0 0 7px rgba(234,88,12,0); }
}

@keyframes path-appear {
  from { opacity: 0.3; transform: scale(0.82); }
  to   { opacity: 1;   transform: scale(1); }
}
```

---

### 1.2 — Validate All 15 Levels ✅

`agents/validateAllLevels.js` runs BFS over all waypoint permutations for every level and:
- Confirms all 15 are solvable (fails with exit code 1 if any are not)
- Writes `optimalMoves` field to both `data/levels.json` and `game/levels.json`
- `optimalMoves` is used by the star rating system

**Results:**

| Level | Difficulty | optimalMoves |
|---|---|---|
| 1–6 | medium | 14 |
| 7–9 | medium | 14 |
| 10–11 | hard | 14 |
| 12 | hard | 16 |
| 13 | expert | 26 |
| 14 | expert | 28 |
| 15 | expert | 24 |

> Level 15 from the original GDD was unsolvable. Fixed by replacing walls `(4,0)` and `(6,4)` with `(1,6)` and `(3,6)`, restoring connectivity via a bridge at `(6,4)`.

---

### 1.3 — Touch & Mobile Responsiveness ✅

**Touch handlers:** Each cell uses `touchstart` + `touchmove` with `elementFromPoint` to accurately detect drag-drawing on mobile. Both have `{ passive: false }` to allow `preventDefault` and suppress scroll conflicts.

**Responsive grid:**
```css
#grid {
  grid-template-columns: repeat(8, clamp(38px, 10vw, 56px));
  grid-template-rows:    repeat(8, clamp(38px, 10vw, 56px));
}
.cell {
  width:  clamp(38px, 10vw, 56px);
  height: clamp(38px, 10vw, 56px);
  font-size: clamp(0.85rem, 2.5vw, 1.15rem);
}
```

`maximum-scale=1.0, user-scalable=no` in the viewport meta tag prevents iOS zoom on double-tap.

---

## PHASE 2 — How to Play + Win Screen + Star Rating ✅ DONE

---

### 2.1 — "How to Play" Modal with Animated Example ✅

- Shows automatically on first visit (localStorage flag `howToPlaySeen`)
- Contains a 4×4 animated demo grid showing a path routing around a wall
- Demo loops continuously at 380ms per step, 1.4s pause at completion
- Three instruction cards: Draw your path / Collect waypoints / Avoid walls
- Accessible again via the **?** button in the header
- Dismisses on button click or backdrop click

---

### 2.2 — Star Rating on Level Complete ✅

```javascript
function calcStars(moves, optimal) {
  const diff = moves - optimal;
  if (diff <= 2) return 3;  // Perfect
  if (diff <= 6) return 2;  // Good
  return 1;                  // Complete
}
```

Win screen shows:
- 3 animated stars (each pops in with 180ms stagger)
- "Your moves vs Best possible" comparison
- "✓ Optimal route!" badge when moves === optimal
- Context message based on star count
- **Confetti** — canvas-based particle burst (160 particles for 3★, 80 for lower)

---

### 2.3 — Progress Persistence ✅

- Stars saved to `localStorage['mazeProgress']` keyed by `levelId`
- Best score per level is preserved (higher stars don't get overwritten by lower)
- Level select dropdown shows star scores: `1. medium ★★☆`
- Progress bar at top: `X / 15 completed`

---

## PHASE 3 — Feedback Collection ✅ DONE

---

### 3.1 — In-Game Feedback Button ✅

Floating 💬 button (bottom-right corner) opens a modal with:
1. **Level** — auto-filled from game state
2. **Difficulty rating** — Too Easy / Just Right / Too Hard (one click)
3. **Optional comment** — 140 char textarea

Responses saved to `localStorage['mazeFeedback']` as:
```json
{ "levelId": 7, "difficulty": "right", "comment": "...", "moves": 18, "ts": 1714123456789 }
```

To inspect in browser console:
```javascript
JSON.parse(localStorage.getItem('mazeFeedback'))
```

---

### 3.2 — EC2 Deployment

For production hosting, copy `game/` to your EC2 instance and serve with nginx:

```nginx
server {
  listen 80;
  root /home/ubuntu/puzzle-maze/game;
  index index.html;
  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

```bash
sudo apt install nginx
sudo cp puzzle-maze.conf /etc/nginx/sites-available/
sudo ln -s /etc/nginx/sites-available/puzzle-maze.conf /etc/nginx/sites-enabled/
sudo systemctl restart nginx
```

Open port 80 in the EC2 Security Group inbound rules.

---

## PHASE 4 — Polish ✅ DONE

---

### 4.1 — Sound Design ✅

**Toggle button** (🔇/🔊) in header, off by default.

```javascript
function playClick() {   // soft tonal click per cell
  o.frequency.value = 400 + Math.random() * 100;
  g.gain.setValueAtTime(0.07, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
}

function playWin() {    // ascending four-note chime
  [523, 659, 784, 1047].forEach((freq, i) =>
    setTimeout(() => playNote(freq), i * 115)
  );
}
```

---

### 4.2 — Progress Bar ✅

Gradient bar at the top of the page showing `completed / 15` as a percentage. Updates on every level completion.

---

### 4.3 — Hint System ✅

- **💡 Hint** button in controls bar
- Computes full optimal path (BFS over all waypoint permutations)
- Highlights the **next 3 unvisited cells** on the optimal path in amber for 2 seconds
- One use per level (`btn-hint` disables after use, shows "💡 Used")
- No star penalty for using a hint

---

### 4.4 — Share Score Button ✅

In the win screen:

```javascript
const text = `I solved Puzzle Maze Level ${level.id} in ${moves} moves! ${'★'.repeat(stars)}`;
navigator.clipboard.writeText(text);
```

Button shows "✓ Copied!" for 2 seconds after copying.

---

## Success Metrics — First User Test Round

| Metric | Target |
|---|---|
| % of testers who complete level 1 | > 95% |
| % of testers who reach level 7 (waypoints) | > 70% |
| % of testers who complete all 15 levels | > 30% |
| Average star rating across all completions | > 1.8 stars |
| Feedback submissions per session | > 40% of testers |
| Touch path drawing success rate | > 90% |

If level 7 completion drops below 70%, add a dedicated tutorial level with 1 waypoint in an obvious position before level 7.

---

## Remaining Post-MVP Items

These items from the original plan are **not yet implemented** and are candidates for the next development cycle:

| Item | Priority | Notes |
|---|---|---|
| Analytics event flush to server | Medium | Currently in-memory only |
| Google Form or Node feedback endpoint | Medium | Currently localStorage only |
| Star display on level-complete world map | Low | Visual upgrade |
| Hint after watching ad (mobile monetisation) | Low | Post-launch |
| Moving / timed obstacle types | Low | `obstacleType` field ready |
| Larger grid sizes (10×10, 12×12) | Low | `gridSize` field ready |

---

*Document version 1.1 — post-implementation update.*

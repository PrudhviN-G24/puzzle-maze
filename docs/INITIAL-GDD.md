# Initial Game Design Document

## Project

**Title:** Echoes of the Vault  
**Format:** Phase 1 React/HTML demo  
**Genre:** Logic maze puzzle  
**Core promise:** The maze where the shortest path is a trap.

## Purpose

This demo was created to validate the core game loop, mechanic grammar, and visual direction before moving into a larger production build. It is an execution-focused prototype: the supplied GDD, level JSON, and behavior reference define the requirements, and this repository implements them as a playable web demo.

The main question this build answers is:

> Do players enjoy reading a visible maze, identifying why the obvious route fails, and executing the correct sequence of actions?

## Player Experience Goals

- The player should understand movement immediately.
- The board should always be fully visible.
- Every mechanic should be readable by both color and shape.
- The player should feel clever for solving a level, not lucky.
- Failure should be explainable: locked door, wrong beacon order, trap, closed gate, or wrong-way arrow.
- There should be no timers or reflex pressure.

## Core Loop

1. Player enters a chamber.
2. Player reads the board and instruction.
3. Player identifies the tempting but wrong route.
4. Player reasons through required actions.
5. Player moves one tile per input.
6. Player completes the level.
7. Stars are awarded by move count.
8. Player advances or replays for a better score.

## Required Screen Flow

Title Screen -> World Map -> Level Select -> Gameplay -> Level Complete -> Next Level or Level Select

The demo includes:

- Title screen with game identity
- World map grouping levels by theme
- Level cards with best stars
- Gameplay HUD
- How to Play reference
- Completion overlay

## Phase 1 Level Set

The demo implements 12 handcrafted levels:

| Level | Title | World | Focus |
|---:|---|---|---|
| 1 | First Steps | The Entrance | Movement |
| 2 | The Corridor | The Entrance | Movement route reading |
| 3 | Beacon Call | The Beacon Hall | Single checkpoint |
| 4 | Wrong Order | The Beacon Hall | Ordered checkpoints |
| 5 | The Gold Lock | The Vault | Key and door |
| 6 | Chain of Keys | The Vault | Key dependency chain |
| 7 | No Return | Arrow Passage | One-way arrows |
| 8 | Danger Zone | The Trap Floor | Traps and checkpoint safety |
| 9 | Warp Gate | The Rift | Portals |
| 10 | Portal Key | The Rift | Portal and key dependency |
| 11 | The Toggle | Switch Chamber | Switch and gate |
| 12 | The Full Chain | The Core | Combined mechanics |

## Mechanics

### Movement

- One tile per input.
- Four cardinal directions only.
- No diagonal movement.
- Input methods: keyboard, D-pad, and swipe.

### Beacons

- Numbered checkpoints must be visited in ascending order.
- Exit remains locked until all required beacons are activated.
- Traps return the player to the latest activated beacon.

### Keys and Doors

- Keys are collected by stepping onto them.
- Doors block movement until the matching key has been collected.
- Opening a door makes it passable.

### One-Way Arrows

- Arrow tiles can only be entered from the direction they point.
- They create route commitment and block obvious paths.

### Traps

- Traps restart the player at the latest activated beacon or start.
- Traps remain on the board.

### Portals

- Portals teleport the player to a linked twin immediately.
- Portals are used to cross otherwise separated map areas.

### Switches and Gates

- Switches toggle linked gates.
- Closed gates block movement.
- Open gates are passable.

## Visual Direction

The demo uses an ancient underground ruins theme:

- Dark purple-grey stone walls
- Light sandstone floor tiles
- Blue glowing player orb
- Gold glowing exit
- Purple beacons
- Teal arrows
- Red traps
- Cyan portals
- Blue mechanical switches and gates

Visual rules:

- Floors stay light and walls stay dark.
- Mechanics use shape and color, not color alone.
- The full board remains visible on common viewport sizes.
- State changes are reinforced through clear visual feedback.

## UI Requirements

Gameplay HUD includes:

- World and level title
- Instruction text
- Move count
- Star target
- Best star score
- Inventory/status trackers
- Feedback message
- BFS validation badge
- Restart, undo, and D-pad controls

## Technical Requirements

- React/HTML demo using CDN React and Babel.
- No npm install required.
- Canonical level data loaded from `src/levels.json`.
- Game rules isolated in `src/engine.js`.
- UI and rendering isolated in `src/App.jsx`.
- Styles isolated in `src/styles.css`.
- BFS solver validates all levels at runtime.
- Progress stored locally with `localStorage`.

## Acceptance Criteria

- All 12 levels are playable.
- All six mechanics work individually and in combination.
- All levels are BFS-solvable.
- Level completion awards 1-3 stars by move count.
- Undo and restart work.
- The home page, world map, how-to screen, gameplay, and completion overlay are all accessible.
- The UI does not overlap at mobile, tablet, or desktop widths.

# Echoes of the Vault - Phase 1 React Demo

This repository contains the Phase 1 web demo for **Echoes of the Vault**, a logic maze puzzle game built around the thesis:

> The shortest visible path is usually wrong.

The demo turns the supplied GDD, canonical Phase 1 level JSON, and prototype behavior reference into a playable React/HTML implementation with 12 polished levels, ancient ruins styling, and the full core UI flow.

## Why This Was Created

This build exists to validate the game's core puzzle grammar before investing in a production mobile build. The goal is to quickly test whether players understand and enjoy:

- Step-by-step maze movement
- Route planning over reflex play
- Visible "obvious path" traps
- Sequential mechanic reasoning
- A distinctive ancient ruins visual identity
- Short, replayable levels scored by move count

Phase 1 is intentionally web-based so it can be shared, tested, and iterated faster than a native mobile build.

## Included Features

- 12 handcrafted Phase 1 levels from `src/levels.json`
- Ancient ruins visual treatment with high-contrast board readability
- Title screen, world map, level select, gameplay, How to Play, and completion overlay
- Step movement with keyboard, D-pad, and swipe support
- Undo and restart controls
- Move-count star scoring
- BFS solvability validation badges
- Local progress persistence with `localStorage`
- All Phase 1 mechanics:
  - Ordered beacons/checkpoints
  - Keys and doors
  - One-way arrows
  - Traps
  - Portals
  - Switches and gates

## Run Locally

From the repository root:

```powershell
& "C:\Users\Administrator\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe" -m http.server 4173 --bind 127.0.0.1
```

Then open:

```text
http://127.0.0.1:4173/
```

The app uses CDN React/Babel and does not require an npm install.

## Public/Network Access

To expose the same build on a machine IP:

```powershell
& "C:\Users\Administrator\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe" -m http.server 80 --bind 0.0.0.0
```

Then open the machine IP in a browser, for example:

```text
http://52.66.223.225/
```

The host firewall and cloud/security-group rules must allow inbound TCP traffic on the selected port.

## Project Structure

```text
index.html          CDN React/Babel entry point
src/App.jsx         React UI flow and rendering
src/engine.js       Movement, mechanics, undo, scoring, BFS validation
src/levels.json     Canonical Phase 1 level data
src/styles.css      Ancient ruins visual system and responsive layout
docs/INITIAL-GDD.md Initial implementation-focused game design document
```

## Notes

The canonical level JSON is preserved. During runtime, if a provided 3-star threshold is lower than the computed BFS minimum, the demo uses the BFS minimum as the attainable 3-star target so star scoring remains fair.

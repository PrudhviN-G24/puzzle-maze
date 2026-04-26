'use strict';
const fs   = require('fs');
const path = require('path');

function bfs(wallSet, src, dst, gridSize) {
  const key  = (r, c) => `${r},${c}`;
  const queue = [[src.row, src.col, 0]];
  const seen  = new Set([key(src.row, src.col)]);
  const dirs  = [[-1,0],[1,0],[0,-1],[0,1]];
  while (queue.length) {
    const [r, c, d] = queue.shift();
    if (r === dst.row && c === dst.col) return d;
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc, k = key(nr, nc);
      if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) continue;
      if (seen.has(k) || wallSet.has(k)) continue;
      seen.add(k); queue.push([nr, nc, d + 1]);
    }
  }
  return -1;
}

function perms(arr) {
  if (arr.length <= 1) return [arr];
  const out = [];
  arr.forEach((v, i) => {
    const rest = arr.filter((_, j) => j !== i);
    perms(rest).forEach(p => out.push([v, ...p]));
  });
  return out;
}

function optimalMoves(level) {
  const wallSet = new Set(level.walls.map(w => `${w.row},${w.col}`));
  const { start, end, waypoints, gridSize } = level;
  if (!waypoints || waypoints.length === 0) return bfs(wallSet, start, end, gridSize);
  let best = Infinity;
  for (const perm of perms(waypoints)) {
    let total = 0, cur = start, ok = true;
    for (const wp of perm) {
      const d = bfs(wallSet, cur, wp, gridSize);
      if (d === -1) { ok = false; break; }
      total += d; cur = wp;
    }
    if (!ok) continue;
    const dEnd = bfs(wallSet, cur, end, gridSize);
    if (dEnd === -1) continue;
    total += dEnd;
    if (total < best) best = total;
  }
  return best === Infinity ? -1 : best;
}

const DATA = path.join(__dirname, '..', 'data');
const GAME = path.join(__dirname, '..', 'game');
const levels = JSON.parse(fs.readFileSync(path.join(DATA, 'levels.json'), 'utf8'));

let allOk = true;
levels.forEach(lvl => {
  const opt = optimalMoves(lvl);
  if (opt === -1) {
    console.error(`  ✗ Level ${lvl.id}: UNSOLVABLE`);
    allOk = false;
  } else {
    lvl.optimalMoves = opt;
    console.log(`  ✓ Level ${lvl.id} [${lvl.difficulty}]  optimalMoves=${opt}`);
  }
});

if (!allOk) { console.error('\n✗ Fix unsolvable levels.'); process.exit(1); }

fs.writeFileSync(path.join(DATA, 'levels.json'), JSON.stringify(levels, null, 2));
fs.writeFileSync(path.join(GAME, 'levels.json'), JSON.stringify(levels, null, 2));
console.log('\n✓ All levels valid — levels.json updated with optimalMoves.');

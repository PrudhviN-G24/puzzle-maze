'use strict';

/**
 * BFS from src to dst on an 8x8 grid avoiding wall cells.
 * Returns the number of steps in the shortest path, or -1 if unreachable.
 */
function bfs(src, dst, wallSet, gridSize) {
  const key = (r, c) => `${r},${c}`;
  const queue = [[src.row, src.col, 0]];
  const visited = new Set([key(src.row, src.col)]);
  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];

  while (queue.length > 0) {
    const [r, c, dist] = queue.shift();
    if (r === dst.row && c === dst.col) return dist;

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) continue;
      const k = key(nr, nc);
      if (visited.has(k) || wallSet.has(k)) continue;
      visited.add(k);
      queue.push([nr, nc, dist + 1]);
    }
  }
  return -1;
}

function validatorAgent(level) {
  const { start, end, walls, waypoints, gridSize } = level;
  const wallSet = new Set(walls.map(w => `${w.row},${w.col}`));

  // If no waypoints, direct BFS start → end
  if (!waypoints || waypoints.length === 0) {
    const dist = bfs(start, end, wallSet, gridSize);
    if (dist === -1) {
      return { valid: false, reason: `no path from start to end`, shortestPathLength: 0 };
    }
    return { valid: true, reason: 'ok', shortestPathLength: dist };
  }

  // With waypoints: find shortest path touching all waypoints then end.
  // Use permutation over waypoints to find optimal visit order.
  const perms = permutations(waypoints);
  let best = Infinity;

  for (const perm of perms) {
    let total = 0;
    let cur = start;
    let ok = true;

    for (const wp of perm) {
      const d = bfs(cur, wp, wallSet, gridSize);
      if (d === -1) { ok = false; break; }
      total += d;
      cur = wp;
    }

    if (!ok) continue;

    const dEnd = bfs(cur, end, wallSet, gridSize);
    if (dEnd === -1) continue;
    total += dEnd;
    if (total < best) best = total;
  }

  if (best === Infinity) {
    return { valid: false, reason: 'no path visiting all waypoints and reaching end', shortestPathLength: 0 };
  }
  return { valid: true, reason: 'ok', shortestPathLength: best };
}

function permutations(arr) {
  if (arr.length <= 1) return [arr];
  const result = [];
  for (let i = 0; i < arr.length; i++) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const perm of permutations(rest)) {
      result.push([arr[i], ...perm]);
    }
  }
  return result;
}

module.exports = { validatorAgent };

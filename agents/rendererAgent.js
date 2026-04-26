'use strict';

/**
 * Adds a renderGrid field (2D array of cell-type strings) to a level object.
 * Cell types: "empty" | "start" | "end" | "wall" | "waypoint"
 */
function rendererAgent(level) {
  const { gridSize, start, end, walls, waypoints } = level;

  // Build lookup sets for O(1) access
  const wallSet = new Set(walls.map(w => `${w.row},${w.col}`));
  const wpSet   = new Set(waypoints.map(w => `${w.row},${w.col}`));

  const renderGrid = [];
  for (let r = 0; r < gridSize; r++) {
    const row = [];
    for (let c = 0; c < gridSize; c++) {
      const k = `${r},${c}`;
      if (r === start.row && c === start.col)   row.push('start');
      else if (r === end.row && c === end.col)  row.push('end');
      else if (wallSet.has(k))                  row.push('wall');
      else if (wpSet.has(k))                    row.push('waypoint');
      else                                      row.push('empty');
    }
    renderGrid.push(row);
  }

  return { ...level, renderGrid };
}

module.exports = { rendererAgent };

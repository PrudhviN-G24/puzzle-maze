'use strict';

/**
 * Builds a complete level object from a config.
 * The config already contains explicit walls and waypoints from levelConfigs.json,
 * so this agent simply validates placement rules and returns the structured level.
 */
function generatorAgent(config) {
  const { id, difficulty, gridSize, obstacleType, start, end, waypoints, walls } = config;

  const occupied = new Set();
  occupied.add(`${start.row},${start.col}`);
  occupied.add(`${end.row},${end.col}`);
  waypoints.forEach(wp => occupied.add(`${wp.row},${wp.col}`));

  // Ensure no wall lands on a protected cell
  const safeWalls = walls.filter(w => !occupied.has(`${w.row},${w.col}`));

  return {
    id,
    difficulty,
    gridSize,
    obstacleType,
    wallCount: safeWalls.length,
    waypointCount: waypoints.length,
    start,
    end,
    walls: safeWalls,
    waypoints
  };
}

module.exports = { generatorAgent };

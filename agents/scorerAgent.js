'use strict';

/**
 * Scores a validated level and confirms its difficulty tier.
 * score = (shortestPathLength * 1.0) + (wallCount * 0.5) + (waypointCount * 3.0)
 */
function scorerAgent(level, validationResult) {
  const { wallCount, waypointCount } = level;
  const { shortestPathLength } = validationResult;

  const score = (shortestPathLength * 1.0) + (wallCount * 0.5) + (waypointCount * 3.0);

  let difficulty;
  if (score < 15) difficulty = 'easy';
  else if (score < 25) difficulty = 'medium';
  else if (score < 35) difficulty = 'hard';
  else difficulty = 'expert';

  return { ...level, score: parseFloat(score.toFixed(2)), difficulty };
}

module.exports = { scorerAgent };

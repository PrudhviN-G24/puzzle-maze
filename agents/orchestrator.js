'use strict';

const fs   = require('fs');
const path = require('path');

const { generatorAgent }  = require('./generatorAgent');
const { validatorAgent }  = require('./validatorAgent');
const { scorerAgent }     = require('./scorerAgent');
const { rendererAgent }   = require('./rendererAgent');

const DATA_DIR     = path.join(__dirname, '..', 'data');
const CONFIGS_PATH = path.join(DATA_DIR, 'levelConfigs.json');
const OUTPUT_PATH  = path.join(DATA_DIR, 'levels.json');
const LOG_PATH     = path.join(DATA_DIR, 'agent_run_log.json');

const MAX_RETRIES = 5;

function run() {
  const configs = JSON.parse(fs.readFileSync(CONFIGS_PATH, 'utf8'));
  const levels   = [];
  const runLog   = [];

  for (const config of configs) {
    const logEntry = { id: config.id, attempts: 0, valid: false, validationResult: null, finalDifficulty: null };

    let level       = null;
    let validation  = null;
    let succeeded   = false;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      logEntry.attempts = attempt;

      level      = generatorAgent(config);
      validation = validatorAgent(level);

      logEntry.validationResult = validation;

      if (validation.valid) {
        succeeded = true;
        break;
      }

      console.warn(`  Level ${config.id} attempt ${attempt} failed: ${validation.reason}`);
    }

    if (!succeeded) {
      console.error(`  Level ${config.id} FAILED after ${MAX_RETRIES} attempts — skipping.`);
      logEntry.valid = false;
      runLog.push(logEntry);
      continue;
    }

    const scored   = scorerAgent(level, validation);
    const rendered = rendererAgent(scored);

    // Attach validation metadata for downstream inspection
    rendered.valid             = true;
    rendered.shortestPathLength = validation.shortestPathLength;

    logEntry.valid           = true;
    logEntry.finalDifficulty = rendered.difficulty;
    logEntry.score           = rendered.score;
    logEntry.shortestPathLength = validation.shortestPathLength;

    levels.push(rendered);
    runLog.push(logEntry);

    console.log(`  Level ${config.id} [${rendered.difficulty}]  score=${rendered.score}  path=${validation.shortestPathLength}  walls=${rendered.wallCount}  waypoints=${rendered.waypointCount}`);
  }

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(levels, null, 2));
  fs.writeFileSync(LOG_PATH,    JSON.stringify(runLog,  null, 2));

  console.log(`\nDone. ${levels.length}/${configs.length} levels generated.`);
  console.log(`Output: ${OUTPUT_PATH}`);
  console.log(`Log:    ${LOG_PATH}`);
}

run();

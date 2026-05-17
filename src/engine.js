const TILE = { WALL: 0, FLOOR: 1, START: 2, EXIT: 3 };

const DIRS = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
};

function normalizeLevel(raw) {
  return {
    id: raw.id,
    title: raw.title,
    world: raw.world,
    worldIndex: raw.world_index,
    mechanic: raw.mechanic_focus,
    instruction: raw.instruction,
    argument: raw.puzzle_argument,
    width: raw.width,
    height: raw.height,
    grid: raw.grid,
    start: raw.start,
    exit: raw.exit,
    objects: raw.objects || [],
    checkpoints: raw.checkpoints || [],
    thresholds: [
      raw.star_thresholds.three_star,
      raw.star_thresholds.two_star,
    ],
    optimalMoves: raw.optimal_moves,
    notes: raw.designer_notes,
  };
}

function makeInitialState(level) {
  const gates = {};
  level.objects.filter((obj) => obj.t === "gate").forEach((gate) => {
    gates[gate.id] = gate.state;
  });

  return {
    pos: [...level.start],
    moves: 0,
    keys: [],
    openedDoors: [],
    checkpointsDone: [],
    gates,
    exitOpen: level.checkpoints.length === 0,
    history: [],
    done: false,
    stars: 0,
    message: "The vault waits. Choose your first step.",
    lastEvent: "ready",
    trail: new Set([level.start.join(",")]),
  };
}

function cloneSnapshot(state) {
  return {
    pos: [...state.pos],
    moves: state.moves,
    keys: [...state.keys],
    openedDoors: [...state.openedDoors],
    checkpointsDone: [...state.checkpointsDone],
    gates: { ...state.gates },
    exitOpen: state.exitOpen,
    trail: new Set(state.trail),
  };
}

function objectAt(level, row, col, type) {
  return level.objects.find((obj) => obj.t === type && obj.r === row && obj.c === col);
}

function checkpointAt(level, row, col) {
  return level.checkpoints.find((cp) => cp.r === row && cp.c === col);
}

function canEnter(level, state, row, col, dr, dc) {
  if (row < 0 || row >= level.height || col < 0 || col >= level.width) {
    return { ok: false, reason: "The wall refuses." };
  }

  if (level.grid[row][col] === TILE.WALL) {
    return { ok: false, reason: "Stone blocks that route." };
  }

  const arrow = objectAt(level, row, col, "arrow");
  if (arrow) {
    const [adr, adc] = DIRS[arrow.dir];
    if (dr !== adr || dc !== adc) {
      return { ok: false, reason: `The arrow only accepts ${arrow.dir}.` };
    }
  }

  const door = objectAt(level, row, col, "door");
  if (door && !state.openedDoors.includes(door.id) && !state.keys.includes(door.rk)) {
    return { ok: false, reason: `A ${door.color} door needs its key.` };
  }

  const gate = objectAt(level, row, col, "gate");
  if (gate && state.gates[gate.id] === "closed") {
    return { ok: false, reason: "The gate is still sealed." };
  }

  return { ok: true };
}

function stepLevel(level, state, direction) {
  if (state.done) return state;
  const [dr, dc] = DIRS[direction];
  const [row, col] = state.pos;
  const nr = row + dr;
  const nc = col + dc;
  const entry = canEnter(level, state, nr, nc, dr, dc);

  if (!entry.ok) {
    return {
      ...state,
      message: entry.reason,
      lastEvent: "blocked",
    };
  }

  const next = {
    ...state,
    pos: [nr, nc],
    moves: state.moves + 1,
    keys: [...state.keys],
    openedDoors: [...state.openedDoors],
    checkpointsDone: [...state.checkpointsDone],
    gates: { ...state.gates },
    history: [...state.history, cloneSnapshot(state)],
    trail: new Set(state.trail),
    message: "Stone echoes underfoot.",
    lastEvent: "move",
  };
  next.trail.add(`${nr},${nc}`);

  const trap = objectAt(level, nr, nc, "trap");
  if (trap) {
    if (next.checkpointsDone.length) {
      const lastId = next.checkpointsDone[next.checkpointsDone.length - 1];
      const lastCheckpoint = level.checkpoints.find((cp) => cp.id === lastId);
      next.pos = [lastCheckpoint.r, lastCheckpoint.c];
      next.message = "Trap sprung. Returned to the last beacon.";
    } else {
      next.pos = [...level.start];
      next.message = "Trap sprung. Back to the entrance.";
    }
    next.lastEvent = "trap";
    next.trail.add(next.pos.join(","));
    return next;
  }

  const portal = objectAt(level, nr, nc, "portal");
  if (portal) {
    const destination = level.objects.find((obj) => obj.id === portal.link);
    if (destination) {
      next.pos = [destination.r, destination.c];
      next.trail.add(`${destination.r},${destination.c}`);
      next.message = "The rift folds. You emerge elsewhere.";
      next.lastEvent = "portal";
    }
  }

  const [fr, fc] = next.pos;
  const key = objectAt(level, fr, fc, "key");
  if (key && !next.keys.includes(key.id)) {
    next.keys.push(key.id);
    next.message = `${capitalize(key.color)} key claimed.`;
    next.lastEvent = "key";
  }

  const door = objectAt(level, fr, fc, "door");
  if (door && !next.openedDoors.includes(door.id) && next.keys.includes(door.rk)) {
    next.openedDoors.push(door.id);
    next.message = `${capitalize(door.color)} door opened.`;
    next.lastEvent = "door";
  }

  const sw = objectAt(level, fr, fc, "switch");
  if (sw) {
    sw.links.forEach((gateId) => {
      next.gates[gateId] = next.gates[gateId] === "closed" ? "open" : "closed";
    });
    next.message = "Switch engaged. The mechanisms shift.";
    next.lastEvent = "switch";
  }

  const checkpoint = checkpointAt(level, fr, fc);
  if (checkpoint && !next.checkpointsDone.includes(checkpoint.id)) {
    const required = next.checkpointsDone.length + 1;
    if (checkpoint.ord === required) {
      next.checkpointsDone.push(checkpoint.id);
      next.message = `Beacon ${checkpoint.ord} awakened.`;
      next.lastEvent = "checkpoint";
    } else {
      next.message = `Beacon ${checkpoint.ord} is out of sequence.`;
      next.lastEvent = "blocked";
    }
  }

  next.exitOpen = next.checkpointsDone.length === level.checkpoints.length;
  if (fr === level.exit[0] && fc === level.exit[1]) {
    if (next.exitOpen) {
      next.done = true;
      next.stars = scoreStars(level, next.moves);
      next.message = "Level complete.";
      next.lastEvent = "complete";
    } else {
      next.message = "The exit is locked. Finish the beacon order.";
      next.lastEvent = "blocked";
    }
  }

  return next;
}

function undoState(state) {
  if (!state.history.length || state.done) return state;
  const previous = state.history[state.history.length - 1];
  return {
    ...state,
    ...previous,
    history: state.history.slice(0, -1),
    done: false,
    stars: 0,
    message: "The last step is unwound.",
    lastEvent: "undo",
  };
}

function scoreStars(level, moves) {
  if (moves <= level.thresholds[0]) return 3;
  if (moves <= level.thresholds[1]) return 2;
  return 1;
}

function validateLevel(level) {
  const startGates = {};
  level.objects.filter((obj) => obj.t === "gate").forEach((gate) => {
    startGates[gate.id] = gate.state;
  });

  const encode = (row, col, keys, doors, checkpoints, gates) => [
    row,
    col,
    [...keys].sort().join(","),
    [...doors].sort().join(","),
    [...checkpoints].sort().join(","),
    Object.entries(gates).sort().map(([id, state]) => `${id}:${state}`).join(","),
  ].join("|");

  const queue = [{
    row: level.start[0],
    col: level.start[1],
    keys: [],
    doors: [],
    checkpoints: [],
    gates: { ...startGates },
    moves: 0,
  }];
  const visited = new Set([encode(level.start[0], level.start[1], [], [], [], startGates)]);
  const maxIterations = 500000;
  let iterations = 0;

  while (queue.length && iterations < maxIterations) {
    iterations += 1;
    const current = queue.shift();

    for (const [name, [dr, dc]] of Object.entries(DIRS)) {
      let nr = current.row + dr;
      let nc = current.col + dc;
      const tempState = {
        keys: current.keys,
        openedDoors: current.doors,
        checkpointsDone: current.checkpoints,
        gates: current.gates,
      };

      if (!canEnter(level, tempState, nr, nc, dr, dc).ok) continue;
      if (objectAt(level, nr, nc, "trap")) continue;

      const keys = [...current.keys];
      const doors = [...current.doors];
      const checkpoints = [...current.checkpoints];
      const gates = { ...current.gates };

      const portal = objectAt(level, nr, nc, "portal");
      if (portal) {
        const destination = level.objects.find((obj) => obj.id === portal.link);
        if (destination) {
          nr = destination.r;
          nc = destination.c;
        }
      }

      const key = objectAt(level, nr, nc, "key");
      if (key && !keys.includes(key.id)) keys.push(key.id);

      const door = objectAt(level, nr, nc, "door");
      if (door && !doors.includes(door.id) && keys.includes(door.rk)) doors.push(door.id);

      const sw = objectAt(level, nr, nc, "switch");
      if (sw) {
        sw.links.forEach((gateId) => {
          gates[gateId] = gates[gateId] === "closed" ? "open" : "closed";
        });
      }

      const checkpoint = checkpointAt(level, nr, nc);
      if (checkpoint && !checkpoints.includes(checkpoint.id)) {
        const required = checkpoints.length + 1;
        if (checkpoint.ord === required) checkpoints.push(checkpoint.id);
      }

      const exitOpen = checkpoints.length === level.checkpoints.length;
      if (nr === level.exit[0] && nc === level.exit[1] && exitOpen) {
        return {
          solvable: true,
          minMoves: current.moves + 1,
          iterations,
          matchesOptimal: current.moves + 1 === level.optimalMoves,
        };
      }

      const code = encode(nr, nc, keys, doors, checkpoints, gates);
      if (visited.has(code)) continue;
      visited.add(code);
      queue.push({
        row: nr,
        col: nc,
        keys,
        doors,
        checkpoints,
        gates,
        moves: current.moves + 1,
      });
    }
  }

  return {
    solvable: false,
    minMoves: -1,
    iterations,
    matchesOptimal: false,
  };
}

function capitalize(value) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

window.VaultEngine = {
  TILE,
  DIRS,
  normalizeLevel,
  makeInitialState,
  stepLevel,
  undoState,
  validateLevel,
  objectAt,
  checkpointAt,
  scoreStars,
};

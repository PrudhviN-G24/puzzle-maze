'use strict';

// ─── State ────────────────────────────────────────────────────────────────────
const gameState = {
  currentLevel:    0,
  levels:          [],
  path:            [],
  visitedWaypoints: new Set(),
  solved:          false,
  hintUsed:        false,
  hintCells:       new Set(),
  hintTimer:       null,
};

const soundState = { enabled: false, ctx: null };

const analytics = {
  levelAttempts:    {},
  levelAbandons:    {},
  levelCompletions: {},
  sessionStart:     Date.now(),
};

// ─── Audio ────────────────────────────────────────────────────────────────────
function initAudio() {
  if (!soundState.ctx) {
    soundState.ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playClick() {
  if (!soundState.enabled || !soundState.ctx) return;
  const o = soundState.ctx.createOscillator();
  const g = soundState.ctx.createGain();
  o.connect(g); g.connect(soundState.ctx.destination);
  o.frequency.value = 400 + Math.random() * 100;
  g.gain.setValueAtTime(0.07, soundState.ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, soundState.ctx.currentTime + 0.09);
  o.start(); o.stop(soundState.ctx.currentTime + 0.09);
}

function playWin() {
  if (!soundState.enabled || !soundState.ctx) return;
  [523, 659, 784, 1047].forEach((freq, i) => {
    setTimeout(() => {
      const o = soundState.ctx.createOscillator();
      const g = soundState.ctx.createGain();
      o.connect(g); g.connect(soundState.ctx.destination);
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.13, soundState.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, soundState.ctx.currentTime + 0.28);
      o.start(); o.stop(soundState.ctx.currentTime + 0.28);
    }, i * 115);
  });
}

// ─── localStorage helpers ─────────────────────────────────────────────────────
function loadProgress() {
  try { return JSON.parse(localStorage.getItem('mazeProgress') || '{}'); }
  catch { return {}; }
}

function saveProgress(levelId, stars) {
  const p = loadProgress();
  p[levelId] = Math.max(p[levelId] || 0, stars);
  localStorage.setItem('mazeProgress', JSON.stringify(p));
}

function saveFeedback(levelId, difficulty, comment) {
  try {
    const all = JSON.parse(localStorage.getItem('mazeFeedback') || '[]');
    all.push({
      levelId, difficulty, comment,
      moves: Math.max(0, gameState.path.length - 1),
      ts: Date.now(),
    });
    localStorage.setItem('mazeFeedback', JSON.stringify(all));
  } catch (_) {}
}

function trackAttempt(levelId)  { analytics.levelAttempts[levelId]  = (analytics.levelAttempts[levelId]  || 0) + 1; }
function trackAbandon(levelId)  { analytics.levelAbandons[levelId]  = (analytics.levelAbandons[levelId]  || 0) + 1; }
function trackCompletion(id, stars, moves, opt) { analytics.levelCompletions[id] = { stars, moves, opt }; }

// ─── Init ─────────────────────────────────────────────────────────────────────
async function init() {
  const res = await fetch('levels.json');
  gameState.levels = await res.json();
  populateLevelSelect();
  loadLevel(0);
  updateProgressBar();
  if (!localStorage.getItem('howToPlaySeen')) showHowToPlay();
}

function currentLevel() { return gameState.levels[gameState.currentLevel]; }

// ─── Level loading ────────────────────────────────────────────────────────────
function loadLevel(index) {
  const prev = gameState.currentLevel;
  if (prev !== index && gameState.path.length > 1 && !gameState.solved) {
    trackAbandon(gameState.levels[prev]?.id);
  }

  gameState.currentLevel    = index;
  gameState.path            = [];
  gameState.visitedWaypoints = new Set();
  gameState.solved          = false;
  gameState.hintUsed        = false;
  gameState.hintCells       = new Set();
  if (gameState.hintTimer) { clearTimeout(gameState.hintTimer); gameState.hintTimer = null; }

  const level = currentLevel();
  gameState.path.push({ row: level.start.row, col: level.start.col });
  trackAttempt(level.id);

  document.getElementById('level-select').value = index;
  const hintBtn = document.getElementById('btn-hint');
  hintBtn.disabled    = false;
  hintBtn.textContent = '💡 Hint';

  renderGrid(level, gameState, handleCellInteract);
  updateHUD(level, gameState);
  hideWinOverlay();
}

// ─── Level select with stars ──────────────────────────────────────────────────
function populateLevelSelect() {
  const sel      = document.getElementById('level-select');
  const progress = loadProgress();
  sel.innerHTML  = '';
  gameState.levels.forEach((lvl, idx) => {
    const opt     = document.createElement('option');
    opt.value     = idx;
    const stars   = progress[lvl.id] || 0;
    const starStr = stars > 0 ? ' ' + '★'.repeat(stars) + '☆'.repeat(3 - stars) : '';
    opt.textContent = `${idx + 1}. ${lvl.difficulty}${starStr}`;
    sel.appendChild(opt);
  });
  sel.onchange = () => loadLevel(parseInt(sel.value));
}

// ─── Path interaction ─────────────────────────────────────────────────────────
function handleCellInteract(row, col) {
  if (gameState.solved) return;

  const level    = currentLevel();
  const cellType = level.renderGrid[row][col];
  if (cellType === 'wall') return;

  const path = gameState.path;
  if (path.length === 0) return;

  const last = path[path.length - 1];
  if (last.row === row && last.col === col) return;
  if (!isAdjacent(last, { row, col })) return;

  const existingIdx = path.findIndex(p => p.row === row && p.col === col);
  if (existingIdx !== -1) {
    gameState.path = path.slice(0, existingIdx + 1);
    recalculateVisitedWaypoints(level);
    refreshGrid(level, gameState);
    updateHUD(level, gameState);
    playClick();
    return;
  }

  path.push({ row, col });
  if (cellType === 'waypoint') gameState.visitedWaypoints.add(`${row},${col}`);

  playClick();
  refreshGrid(level, gameState);
  updateHUD(level, gameState);
  checkWinCondition(level);
}

function isAdjacent(a, b) {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

function recalculateVisitedWaypoints(level) {
  gameState.visitedWaypoints = new Set();
  for (const p of gameState.path) {
    if (level.renderGrid[p.row][p.col] === 'waypoint') {
      gameState.visitedWaypoints.add(`${p.row},${p.col}`);
    }
  }
}

// ─── Win condition & stars ────────────────────────────────────────────────────
function checkWinCondition(level) {
  const last  = gameState.path[gameState.path.length - 1];
  const onEnd = last.row === level.end.row && last.col === level.end.col;
  if (!onEnd) return;
  const allVisited = level.waypoints.every(wp => gameState.visitedWaypoints.has(`${wp.row},${wp.col}`));
  if (allVisited) triggerWin();
}

function calcStars(moves, optimal) {
  const diff = moves - optimal;
  if (diff <= 2) return 3;
  if (diff <= 6) return 2;
  return 1;
}

function triggerWin() {
  gameState.solved = true;
  const level   = currentLevel();
  const moves   = gameState.path.length - 1;
  const optimal = level.optimalMoves ?? level.shortestPathLength ?? moves;
  const stars   = calcStars(moves, optimal);
  const isLast  = gameState.currentLevel === gameState.levels.length - 1;

  saveProgress(level.id, stars);
  trackCompletion(level.id, stars, moves, optimal);
  populateLevelSelect();
  updateProgressBar();

  const msgs = {
    3: 'Perfect route! You found the optimal path.',
    2: 'Great solve! A shorter path exists — try again?',
    1: 'Level complete! Can you beat it in fewer moves?',
  };

  document.getElementById('win-player-moves').textContent  = moves;
  document.getElementById('win-optimal-moves').textContent = optimal;
  document.getElementById('win-message').textContent       = msgs[stars];
  document.getElementById('optimal-badge').classList.toggle('hidden', moves > optimal);
  document.getElementById('btn-next-level').textContent    = isLast ? '🎊 Play Again' : 'Next Level →';

  [1, 2, 3].forEach(n => {
    const el = document.getElementById(`star-${n}`);
    el.className = `star ${n <= stars ? 'star-filled' : 'star-empty'}`;
    if (n <= stars) setTimeout(() => el.classList.add('star-animate'), n * 180);
  });

  playWin();
  launchConfetti(stars);
  showWinOverlay();
}

function showWinOverlay() { document.getElementById('win-overlay').classList.add('visible'); }
function hideWinOverlay() { document.getElementById('win-overlay').classList.remove('visible'); }

// ─── Confetti ─────────────────────────────────────────────────────────────────
function launchConfetti(stars) {
  const canvas = document.getElementById('confetti-canvas');
  const ctx    = canvas.getContext('2d');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.style.display = 'block';

  const COLORS = ['#22c55e', '#7c3aed', '#f59e0b', '#3b82f6', '#ea580c', '#ec4899'];
  const count  = stars === 3 ? 160 : 80;
  const parts  = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 40,
    vx: (Math.random() - 0.5) * 5,
    vy: 2 + Math.random() * 3,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    w: 6 + Math.random() * 8,
    h: 3 + Math.random() * 5,
    rot: Math.random() * 360,
    rotV: (Math.random() - 0.5) * 9,
  }));

  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const alpha = Math.max(0, 1 - frame / 130);
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.rot += p.rotV;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frame++;
    if (frame < 150) requestAnimationFrame(tick);
    else { ctx.clearRect(0, 0, canvas.width, canvas.height); canvas.style.display = 'none'; }
  }
  tick();
}

// ─── Hint system ─────────────────────────────────────────────────────────────
function bfsPath(wallSet, src, dst, gridSize) {
  const key  = (r, c) => `${r},${c}`;
  const prev = new Map([[key(src.row, src.col), null]]);
  const q    = [[src.row, src.col]];
  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
  while (q.length) {
    const [r, c] = q.shift();
    if (r === dst.row && c === dst.col) {
      const path = [];
      let cur = key(r, c);
      while (cur !== null) {
        const [cr, cc] = cur.split(',').map(Number);
        path.unshift({ row: cr, col: cc });
        cur = prev.get(cur);
      }
      return path;
    }
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc, k = key(nr, nc);
      if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) continue;
      if (prev.has(k) || wallSet.has(k)) continue;
      prev.set(k, key(r, c));
      q.push([nr, nc]);
    }
  }
  return null;
}

function getFullOptimalPath(level) {
  const wallSet = new Set(level.walls.map(w => `${w.row},${w.col}`));
  const { start, end, waypoints, gridSize } = level;

  if (!waypoints || waypoints.length === 0) return bfsPath(wallSet, start, end, gridSize);

  function perms(arr) {
    if (arr.length <= 1) return [arr];
    const out = [];
    arr.forEach((v, i) => {
      perms(arr.filter((_, j) => j !== i)).forEach(p => out.push([v, ...p]));
    });
    return out;
  }

  let best = null, bestLen = Infinity;
  for (const perm of perms(waypoints)) {
    let full = [], cur = start, ok = true;
    for (const wp of perm) {
      const seg = bfsPath(wallSet, cur, wp, gridSize);
      if (!seg) { ok = false; break; }
      full = full.concat(full.length ? seg.slice(1) : seg);
      cur = wp;
    }
    if (!ok) continue;
    const tail = bfsPath(wallSet, cur, end, gridSize);
    if (!tail) continue;
    full = full.concat(tail.slice(1));
    if (full.length < bestLen) { best = full; bestLen = full.length; }
  }
  return best;
}

function showHint() {
  if (gameState.hintUsed || gameState.solved) return;
  gameState.hintUsed = true;
  const btn = document.getElementById('btn-hint');
  btn.disabled    = true;
  btn.textContent = '💡 Used';

  const level   = currentLevel();
  const optimal = getFullOptimalPath(level);
  if (!optimal) return;

  const visited     = new Set(gameState.path.map(p => `${p.row},${p.col}`));
  const toHighlight = optimal.filter(p => !visited.has(`${p.row},${p.col}`)).slice(0, 3);
  gameState.hintCells = new Set(toHighlight.map(p => `${p.row},${p.col}`));
  refreshGrid(level, gameState);

  gameState.hintTimer = setTimeout(() => {
    gameState.hintCells = new Set();
    refreshGrid(currentLevel(), gameState);
    gameState.hintTimer = null;
  }, 2000);
}

// ─── Share ────────────────────────────────────────────────────────────────────
function shareScore() {
  const level   = currentLevel();
  const moves   = gameState.path.length - 1;
  const optimal = level.optimalMoves ?? level.shortestPathLength ?? moves;
  const stars   = calcStars(moves, optimal);
  const text    = `I solved Puzzle Maze Level ${level.id} in ${moves} moves! ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`;

  const btn = document.getElementById('btn-share');
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      btn.textContent = '✓ Copied!';
      setTimeout(() => { btn.textContent = '📋 Share'; }, 2000);
    });
  } else {
    prompt('Copy your score:', text);
  }
}

// ─── HowToPlay modal with animated demo ──────────────────────────────────────
const DEMO_PATH = [[2,0],[1,0],[0,0],[0,1],[0,2]]; // middle cells, skip start (3,0) and end (0,3)
let demoStep = -1, demoTimer = null;

function showHowToPlay() {
  document.getElementById('howtoplay-overlay').classList.add('visible');
  startDemo();
}

function hideHowToPlay() {
  document.getElementById('howtoplay-overlay').classList.remove('visible');
  stopDemo();
  localStorage.setItem('howToPlaySeen', '1');
}

function startDemo() {
  demoStep = -1;
  resetDemo();
  demoTimer = setInterval(() => {
    demoStep++;
    if (demoStep >= DEMO_PATH.length) {
      clearInterval(demoTimer);
      demoTimer = setTimeout(() => startDemo(), 1400);
      return;
    }
    const [r, c] = DEMO_PATH[demoStep];
    const el = document.querySelector(`[data-demo="${r},${c}"]`);
    if (el) { el.classList.remove('cell-empty'); el.classList.add('cell-path'); }
  }, 380);
}

function resetDemo() {
  document.querySelectorAll('[data-demo]').forEach(el => {
    const cls = el.dataset.demoBase;
    if (cls && cls !== 'cell-start' && cls !== 'cell-end' && cls !== 'cell-wall') {
      el.className = `demo-cell ${cls}`;
    }
  });
}

function stopDemo() {
  if (demoTimer) { clearInterval(demoTimer); clearTimeout(demoTimer); demoTimer = null; }
}

// ─── Feedback modal ───────────────────────────────────────────────────────────
let fbDifficulty = null;

function showFeedback() {
  const level = currentLevel();
  document.getElementById('fb-level-display').textContent = level ? level.id : '?';
  document.getElementById('fb-comment').value = '';
  document.getElementById('fb-thanks').classList.add('hidden');
  document.getElementById('btn-submit-feedback').disabled = false;
  fbDifficulty = null;
  document.querySelectorAll('.fb-opt').forEach(b => b.classList.remove('selected'));
  document.getElementById('feedback-overlay').classList.add('visible');
}

function hideFeedback() {
  document.getElementById('feedback-overlay').classList.remove('visible');
}

// ─── Progress bar ─────────────────────────────────────────────────────────────
function updateProgressBar() {
  const progress  = loadProgress();
  const completed = gameState.levels.filter(l => (progress[l.id] || 0) > 0).length;
  const pct       = gameState.levels.length ? (completed / gameState.levels.length) * 100 : 0;
  document.getElementById('progress-fill').style.width  = `${pct}%`;
  document.getElementById('progress-label').textContent = `${completed} / ${gameState.levels.length} completed`;
}

// ─── Button wiring ────────────────────────────────────────────────────────────
function wireButtons() {
  document.getElementById('btn-reset').addEventListener('click', () => loadLevel(gameState.currentLevel));
  document.getElementById('btn-prev').addEventListener('click', () => {
    if (gameState.currentLevel > 0) loadLevel(gameState.currentLevel - 1);
  });
  document.getElementById('btn-next').addEventListener('click', () => {
    if (gameState.currentLevel < gameState.levels.length - 1) loadLevel(gameState.currentLevel + 1);
  });
  document.getElementById('btn-hint').addEventListener('click', showHint);

  document.getElementById('btn-next-level').addEventListener('click', () => {
    hideWinOverlay();
    const isLast = gameState.currentLevel === gameState.levels.length - 1;
    loadLevel(isLast ? 0 : gameState.currentLevel + 1);
  });
  document.getElementById('btn-retry').addEventListener('click', () => {
    hideWinOverlay(); loadLevel(gameState.currentLevel);
  });
  document.getElementById('btn-share').addEventListener('click', shareScore);

  document.getElementById('btn-sound').addEventListener('click', () => {
    initAudio();
    soundState.enabled = !soundState.enabled;
    document.getElementById('btn-sound').textContent = soundState.enabled ? '🔊' : '🔇';
  });
  document.getElementById('btn-help').addEventListener('click', showHowToPlay);
  document.getElementById('btn-got-it').addEventListener('click', hideHowToPlay);

  document.getElementById('btn-feedback-float').addEventListener('click', showFeedback);
  document.getElementById('btn-close-feedback').addEventListener('click', hideFeedback);

  document.querySelectorAll('.fb-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.fb-opt').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      fbDifficulty = btn.dataset.val;
    });
  });

  document.getElementById('btn-submit-feedback').addEventListener('click', () => {
    const comment = document.getElementById('fb-comment').value.trim();
    const level   = currentLevel();
    saveFeedback(level?.id, fbDifficulty, comment);
    document.getElementById('fb-thanks').classList.remove('hidden');
    document.getElementById('btn-submit-feedback').disabled = true;
    setTimeout(hideFeedback, 1600);
  });

  // Close-on-backdrop-click for all overlays
  ['howtoplay-overlay', 'feedback-overlay', 'win-overlay'].forEach(id => {
    document.getElementById(id).addEventListener('click', e => {
      if (e.target.id === id) {
        if (id === 'howtoplay-overlay') hideHowToPlay();
        else if (id === 'feedback-overlay') hideFeedback();
        else hideWinOverlay();
      }
    });
  });
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  wireButtons();
  init();
});

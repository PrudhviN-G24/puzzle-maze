'use strict';

function renderGrid(level, gameState, onCellInteract) {
  const container = document.getElementById('grid');
  container.innerHTML = '';

  for (let r = 0; r < level.gridSize; r++) {
    for (let c = 0; c < level.gridSize; c++) {
      const cell = document.createElement('div');
      cell.dataset.row = r;
      cell.dataset.col = c;
      cell.classList.add('cell');

      updateCellVisual(cell, r, c, level, gameState);

      cell.addEventListener('mousedown',  () => onCellInteract(r, c));
      cell.addEventListener('mouseenter', (e) => { if (e.buttons === 1) onCellInteract(r, c); });
      cell.addEventListener('touchstart', (e) => {
        e.preventDefault();
        onCellInteract(r, c);
      }, { passive: false });
      cell.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const t = e.touches[0];
        const el = document.elementFromPoint(t.clientX, t.clientY);
        if (el && el.dataset.row !== undefined && el.dataset.col !== undefined) {
          onCellInteract(parseInt(el.dataset.row), parseInt(el.dataset.col));
        }
      }, { passive: false });

      container.appendChild(cell);
    }
  }
}

function updateCellVisual(cellEl, r, c, level, gameState) {
  const baseType  = level.renderGrid[r][c];
  const key       = `${r},${c}`;
  const isOnPath  = gameState.path.some(p => p.row === r && p.col === c);
  const isVisited = gameState.visitedWaypoints.has(key);
  const isHint    = gameState.hintCells && gameState.hintCells.has(key);

  cellEl.className = 'cell';

  if (baseType === 'wall') {
    cellEl.classList.add('cell-wall');
    cellEl.textContent = '';
    return;
  }

  if (isHint) {
    cellEl.classList.add('cell-hint');
    cellEl.textContent = '·';
    return;
  }

  if (isOnPath) cellEl.classList.add('cell-path');

  if      (baseType === 'start')    cellEl.classList.add('cell-start');
  else if (baseType === 'end')      cellEl.classList.add('cell-end');
  else if (baseType === 'waypoint') cellEl.classList.add(isVisited ? 'cell-waypoint-visited' : 'cell-waypoint');
  else if (!isOnPath)               cellEl.classList.add('cell-empty');

  cellEl.textContent = '';
  if (baseType === 'start')    cellEl.textContent = '▶';
  if (baseType === 'end')      cellEl.textContent = '★';
  if (baseType === 'waypoint') cellEl.textContent = isVisited ? '✓' : '◆';
}

function refreshGrid(level, gameState) {
  document.querySelectorAll('#grid .cell').forEach(cell => {
    updateCellVisual(cell, parseInt(cell.dataset.row), parseInt(cell.dataset.col), level, gameState);
  });
}

function updateHUD(level, gameState) {
  document.getElementById('level-num').textContent  = `Level ${level.id} / 15`;
  document.getElementById('move-count').textContent = `Moves: ${Math.max(0, gameState.path.length - 1)}`;

  const badge = document.getElementById('difficulty-badge');
  badge.textContent = level.difficulty;
  badge.className   = `badge-${level.difficulty}`;
  badge.id          = 'difficulty-badge';
}

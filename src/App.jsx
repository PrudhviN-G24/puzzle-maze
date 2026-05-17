const {
  normalizeLevel,
  makeInitialState,
  stepLevel,
  undoState,
  validateLevel,
  objectAt,
  checkpointAt,
} = window.VaultEngine;

const WORLD_META = {
  "The Entrance": { accent: "#f59e0b", icon: "I", desc: "Sun-bleached corridors and first movement reads." },
  "The Beacon Hall": { accent: "#7c3aed", icon: "II", desc: "Purple beacons teach ordered objectives." },
  "The Vault": { accent: "#ca8a04", icon: "III", desc: "Gold and blue locks create dependency chains." },
  "Arrow Passage": { accent: "#0d9488", icon: "IV", desc: "One-way markings turn short routes into traps." },
  "The Trap Floor": { accent: "#dc2626", icon: "V", desc: "Red warning tiles punish careless paths." },
  "The Rift": { accent: "#0891b2", icon: "VI", desc: "Linked portals fold broken chambers together." },
  "Switch Chamber": { accent: "#2563eb", icon: "VII", desc: "Ancient switches wake sealed gates." },
  "The Core": { accent: "#f59e0b", icon: "VIII", desc: "Every mechanism combines into the capstone." },
};

const HELP = [
  { icon: "1", title: "Beacons", accent: "#7c3aed", body: "Visit numbered beacons in ascending order. The exit opens only after the full order is complete." },
  { icon: "K", title: "Keys & Doors", accent: "#ca8a04", body: "Collect a colored key, then walk into its matching door to open the route." },
  { icon: ">", title: "One-Way Arrows", accent: "#0d9488", body: "Arrow tiles only accept entry from the direction they point." },
  { icon: "X", title: "Traps", accent: "#dc2626", body: "A trap restarts you at the latest activated beacon, or the level start." },
  { icon: "O", title: "Portals", accent: "#0891b2", body: "Portals immediately teleport you to their linked twin." },
  { icon: "S", title: "Switches & Gates", accent: "#2563eb", body: "Switches toggle linked gates every time you step on them." },
];

function App() {
  const [levels, setLevels] = React.useState([]);
  const [screen, setScreen] = React.useState("title");
  const [levelIndex, setLevelIndex] = React.useState(0);
  const [gameState, setGameState] = React.useState(null);
  const [progress, setProgress] = React.useState(() => readProgress());
  const [validation, setValidation] = React.useState({});
  const [showComplete, setShowComplete] = React.useState(false);
  const [touchStart, setTouchStart] = React.useState(null);
  const [returnScreen, setReturnScreen] = React.useState("title");

  React.useEffect(() => {
    fetch("src/levels.json")
      .then((response) => response.json())
      .then((data) => {
        const loaded = data.levels.map(normalizeLevel);
        const solved = {};
        loaded.forEach((level) => {
          const result = validateLevel(level);
          if (result.solvable && result.minMoves > level.thresholds[0]) {
            level.thresholds = [result.minMoves, Math.max(level.thresholds[1], result.minMoves + 2)];
          }
          solved[level.id] = result;
        });
        setLevels(loaded);
        setGameState(makeInitialState(loaded[0]));
        setValidation(solved);
      });
  }, []);

  React.useEffect(() => {
    localStorage.setItem("vault.phase1.progress", JSON.stringify(progress));
  }, [progress]);

  const level = levels[levelIndex];

  React.useEffect(() => {
    if (!level || screen !== "game") return undefined;
    const handler = (event) => {
      const map = {
        ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
        w: "up", W: "up", s: "down", S: "down", a: "left", A: "left", d: "right", D: "right",
      };
      if (map[event.key]) {
        event.preventDefault();
        move(map[event.key]);
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        undo();
      }
      if (!event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "r") restart();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [level, gameState, screen]);

  function startLevel(index) {
    setLevelIndex(index);
    setGameState(makeInitialState(levels[index]));
    setShowComplete(false);
    setScreen("game");
  }

  function openHow(from) {
    setReturnScreen(from);
    setScreen("how");
  }

  function move(direction) {
    if (!level || !gameState || gameState.done) return;
    const nextState = stepLevel(level, gameState, direction);
    setGameState(nextState);
    if (!gameState.done && nextState.done) {
      setProgress((current) => ({
        ...current,
        [level.id]: Math.max(current[level.id] || 0, nextState.stars),
      }));
      window.setTimeout(() => setShowComplete(true), 250);
    }
  }

  function undo() {
    if (gameState) setGameState(undoState(gameState));
  }

  function restart() {
    if (!level) return;
    setGameState(makeInitialState(level));
    setShowComplete(false);
  }

  function nextLevel() {
    if (levelIndex < levels.length - 1) startLevel(levelIndex + 1);
    else setScreen("map");
  }

  function onTouchEnd(event) {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    setTouchStart(null);
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
  }

  if (!levels.length || !gameState) {
    return (
      <main className="app-shell screen screen-center">
        <div className="title-mark">
          <div className="vault-emblem"><span /></div>
          <p className="eyebrow">Loading the vault</p>
          <h1>Echoes of the Vault</h1>
        </div>
      </main>
    );
  }

  return (
    <main className="app-shell">
      {screen === "title" && (
        <TitleScreen
          onPlay={() => startLevel(firstUnfinishedIndex(levels, progress))}
          onMap={() => setScreen("map")}
          onHow={() => openHow("title")}
        />
      )}
      {screen === "map" && (
        <WorldMap
          levels={levels}
          progress={progress}
          validation={validation}
          activeIndex={levelIndex}
          onBack={() => setScreen("title")}
          onHow={() => openHow("map")}
          onSelect={startLevel}
        />
      )}
      {screen === "how" && <HowToPlay onBack={() => setScreen(returnScreen)} />}
      {screen === "game" && (
        <GameScreen
          level={level}
          levels={levels}
          state={gameState}
          progress={progress}
          validation={validation[level.id]}
          showComplete={showComplete}
          onMove={move}
          onUndo={undo}
          onRestart={restart}
          onNext={nextLevel}
          onMap={() => setScreen("map")}
          onHow={() => openHow("game")}
          onTouchStart={(event) => {
            const touch = event.touches[0];
            setTouchStart({ x: touch.clientX, y: touch.clientY });
          }}
          onTouchEnd={onTouchEnd}
        />
      )}
    </main>
  );
}

function TitleScreen({ onPlay, onMap, onHow }) {
  return (
    <section className="screen screen-center">
      <div className="title-mark">
        <div className="vault-emblem"><span /></div>
        <p className="eyebrow">Phase 1 themed demo</p>
        <h1>Echoes of the Vault</h1>
        <p className="tagline">The maze where the shortest path is a trap. Read the chamber, reason through the mechanism, then move one tile at a time.</p>
        <div className="actions">
          <button className="btn btn-primary" onClick={onPlay}>Begin</button>
          <button className="btn btn-secondary" onClick={onMap}>World Map</button>
          <button className="btn btn-secondary" onClick={onHow}>How to Play</button>
        </div>
      </div>
    </section>
  );
}

function WorldMap({ levels, progress, validation, activeIndex, onBack, onHow, onSelect }) {
  return (
    <section className="screen">
      <p className="title-banner">✦ Echoes of the Vault ✦</p>
      <TopNav title="Vault Codex" subtitle="Twelve chambers sealed across eight ancient ruins" onBack={onBack} onHow={onHow} />
      <div className="map-grid">
        {groupLevels(levels).map((group) => {
          const meta = WORLD_META[group.world] || WORLD_META["The Core"];
          const completed = group.levels.filter((item) => progress[item.level.id]).length;
          const verified = group.levels.every((item) => validation[item.level.id]?.solvable);
          return (
            <button key={group.world} className="world-tile" style={{ "--accent": meta.accent }} onClick={() => onSelect(group.levels[0].index)}>
              <div className="sigil">{meta.icon}</div>
              <h3>{group.world}</h3>
              <p>{meta.desc}</p>
              <div className="world-meta">
                <span>{completed}/{group.levels.length} complete</span>
                <span>{verified ? "BFS verified" : "Needs check"}</span>
              </div>
            </button>
          );
        })}
      </div>
      <div className="level-strip">
        {levels.map((item, index) => {
          const meta = WORLD_META[item.world] || WORLD_META["The Core"];
          return (
            <button key={item.id} className={`level-card ${index === activeIndex ? "active" : ""}`} onClick={() => onSelect(index)}>
              <span className="world-label" style={{ "--world-color": meta.accent }}>Level {item.id}</span>
              <h3>{item.title}</h3>
              <p>{item.world}</p>
              <Stars count={progress[item.id] || 0} />
            </button>
          );
        })}
      </div>
    </section>
  );
}

function HowToPlay({ onBack }) {
  return (
    <section className="screen">
      <p className="title-banner">✦ Echoes of the Vault ✦</p>
      <TopNav title="Ancient Codex" subtitle="The six seals of the Vault — mechanisms and their laws" onBack={onBack} />
      <div className="reference-grid">
        <article className="reference-card" style={{ "--accent": "#f59e0b" }}>
          <div className="glyph">G</div>
          <h3>Goal</h3>
          <p>Reach the golden exit. Some exits are locked until beacons are complete, so the visible shortest route is often wrong.</p>
        </article>
        <article className="reference-card" style={{ "--accent": "#16a34a" }}>
          <div className="glyph">+</div>
          <h3>Controls</h3>
          <p>Swipe, tap the D-pad, or use arrow keys/WASD. Each input moves exactly one tile. Use undo and restart freely.</p>
        </article>
        {HELP.map((item) => (
          <article className="reference-card" key={item.title} style={{ "--accent": item.accent }}>
            <div className="glyph">{item.icon}</div>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function GameScreen(props) {
  const { level, levels, state, progress, validation, showComplete, onMove, onUndo, onRestart, onNext, onMap, onHow, onTouchStart, onTouchEnd } = props;
  const meta = WORLD_META[level.world] || WORLD_META["The Core"];
  const compact = window.innerWidth < 1220;
  const boardMax = compact ? Math.min(340, window.innerWidth - 34) : Math.min(560, Math.max(430, window.innerWidth - 690));
  const cell = Math.floor((boardMax - 28 - ((level.width - 1) * 3)) / level.width);

  return (
    <section className="screen" style={{ "--world-color": meta.accent }}>
      <p className="title-banner">✦ Echoes of the Vault ✦</p>
      <TopNav title={`${level.id}. ${level.title}`} subtitle={`${meta.icon} · ${level.world}`} onBack={onMap} onHow={onHow} />
      <div className="game-layout">
        <aside className="hud-panel side-left">
          <span className="world-label">{meta.icon} · {level.world}</span>
          <h2>{level.title}</h2>
          <p className="inscription">{level.instruction}</p>
          <div className="stat-row"><span className="stat-label">Moves</span><span className="move-count">{state.moves}</span></div>
          <div className="stat-row"><span className="stat-label">Target</span><span className="stars"><span className="on">★★★</span> ≤ {level.thresholds[0]}</span></div>
          <div className="stat-row"><span className="stat-label">Best</span><Stars count={progress[level.id] || 0} /></div>
          <div className={`feedback ${state.lastEvent}`}>{state.message}</div>
          {validation && <div className={`solver-badge ${validation.solvable ? "" : "fail"}`}>{validation.solvable ? `BFS verified: ${validation.minMoves} moves` : "No BFS solution found"}</div>}
        </aside>
        <div className="board-wrap" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <Board level={level} state={state} cell={cell} />
        </div>
        <aside className="hud-panel side-right">
          <Trackers level={level} state={state} />
          <div className="controls">
            <div className="dpad" aria-label="Movement controls">
              <span /><button onClick={() => onMove("up")} aria-label="Move up">▲</button><span />
              <button onClick={() => onMove("left")} aria-label="Move left">◀</button><span className="blank" /><button onClick={() => onMove("right")} aria-label="Move right">▶</button>
              <span /><button onClick={() => onMove("down")} aria-label="Move down">▼</button><span />
            </div>
            <div className="utility-controls">
              <button onClick={onRestart}>↺ Restart</button>
              <button onClick={onUndo} disabled={!state.history.length || state.done}>↶ Undo</button>
            </div>
          </div>
        </aside>
      </div>
      {showComplete && <CompleteOverlay level={level} state={state} isLast={level.id === levels.length} onRetry={onRestart} onNext={onNext} onMap={onMap} />}
    </section>
  );
}

function Board({ level, state, cell }) {
  return (
    <div className={`board-frame event-${state.lastEvent}`} style={{ "--cell": `${cell}px`, gridTemplateColumns: `repeat(${level.width}, var(--cell))` }}>
      {level.grid.flatMap((row, r) => row.map((_, c) => <Cell key={`${r}-${c}`} level={level} state={state} row={r} col={c} />))}
    </div>
  );
}

function Cell({ level, state, row, col }) {
  const isWall = level.grid[row][col] === 0;
  const isPlayer = state.pos[0] === row && state.pos[1] === col;
  const isStart = level.start[0] === row && level.start[1] === col;
  const isExit = level.exit[0] === row && level.exit[1] === col;
  const className = ["cell", isWall ? "wall" : "floor", !isWall && (row + col) % 2 ? "alt" : "", state.trail.has(`${row},${col}`) && !isWall ? "trail" : ""].filter(Boolean).join(" ");
  return (
    <div className={className}>
      {!isWall && isStart && <span className="glyph start-mark" />}
      {!isWall && isExit && <span className={`glyph ${state.exitOpen ? "exit-open" : "exit-locked"}`}>{state.exitOpen ? "✦" : "▣"}</span>}
      {!isWall && renderObject(level, state, row, col)}
      {isPlayer && <span className="player" />}
    </div>
  );
}

function renderObject(level, state, row, col) {
  const key = objectAt(level, row, col, "key");
  if (key && !state.keys.includes(key.id)) return <span className={`glyph key key-${key.color}`}>⚿</span>;

  const door = objectAt(level, row, col, "door");
  if (door) return <span className={`glyph door door-${door.color} ${state.openedDoors.includes(door.id) ? "opened" : ""}`}>{state.openedDoors.includes(door.id) ? "·" : "▥"}</span>;

  const cp = checkpointAt(level, row, col);
  if (cp) return <span className={`glyph checkpoint ${state.checkpointsDone.includes(cp.id) ? "done" : ""}`}>{cp.ord}</span>;

  const arrow = objectAt(level, row, col, "arrow");
  if (arrow) return <span className="glyph arrow">{{ up: "▲", down: "▼", left: "◀", right: "▶" }[arrow.dir]}</span>;

  if (objectAt(level, row, col, "trap")) return <span className="glyph trap">×</span>;

  const portal = objectAt(level, row, col, "portal");
  if (portal) return <span className={`glyph portal portal-${portal.color.toLowerCase()}`}> </span>;

  const sw = objectAt(level, row, col, "switch");
  if (sw) return <span className={`glyph switch switch-${sw.color}`}>⚡</span>;

  const gate = objectAt(level, row, col, "gate");
  if (gate) return <span className={`glyph gate gate-${gate.color} ${state.gates[gate.id] === "open" ? "open" : ""}`}>{state.gates[gate.id] === "open" ? "□" : "▣"}</span>;

  return null;
}

function Trackers({ level, state }) {
  const keys = level.objects.filter((obj) => obj.t === "key");
  const checkpoints = [...level.checkpoints].sort((a, b) => a.ord - b.ord);
  const gates = level.objects.filter((obj) => obj.t === "gate");
  return (
    <div>
      <Tracker label="Keys" items={keys.length ? keys.map((key) => ({ id: key.id, label: key.color, done: state.keys.includes(key.id) })) : [{ id: "none", label: "none" }]} />
      <Tracker label="Beacons" items={checkpoints.length ? checkpoints.map((cp) => ({ id: cp.id, label: cp.ord, done: state.checkpointsDone.includes(cp.id) })) : [{ id: "clear", label: "clear" }]} />
      <Tracker label="Gates" items={gates.length ? gates.map((gate) => ({ id: gate.id, label: state.gates[gate.id], done: state.gates[gate.id] === "open" })) : [{ id: "none", label: "none" }]} />
    </div>
  );
}

function Tracker({ label, items }) {
  return (
    <div className="tracker-row">
      <span className="stat-label">{label}</span>
      <div className="pill-row">{items.map((item) => <span key={item.id} className={`pill ${item.done ? "done" : ""}`}>{item.label}</span>)}</div>
    </div>
  );
}

function CompleteOverlay({ level, state, isLast, onRetry, onNext, onMap }) {
  return (
    <div className="modal-backdrop">
      <article className="complete-card">
        <p className="eyebrow">Chamber Cleared</p>
        <h2>{level.title}</h2>
        <div className="big-stars"><Stars count={state.stars} /></div>
        <p>{state.moves} steps · Optimal seal: {level.thresholds[0]}</p>
        <div className="actions">
          <button className="btn btn-secondary" onClick={onRetry}>↺ Retry</button>
          <button className="btn btn-secondary" onClick={onMap}>Vault Map</button>
          <button className="btn btn-primary" onClick={onNext}>{isLast ? "Vault Map" : "Next Chamber →"}</button>
        </div>
      </article>
    </div>
  );
}

function TopNav({ title, subtitle, onBack, onHow }) {
  return (
    <nav className="top-nav">
      <button className="icon-btn" onClick={onBack} aria-label="Back">←</button>
      <div className="top-title"><b>{title}</b><span>{subtitle}</span></div>
      {onHow ? <button className="icon-btn" onClick={onHow} aria-label="How to play">?</button> : <span style={{ width: 42 }} />}
    </nav>
  );
}

function Stars({ count }) {
  return <span className="stars" aria-label={`${count} stars`}>{[1, 2, 3].map((star) => <span key={star} className={star <= count ? "on" : ""}>★</span>)}</span>;
}

function groupLevels(levels) {
  const map = new Map();
  levels.forEach((level, index) => {
    if (!map.has(level.world)) map.set(level.world, { world: level.world, levels: [] });
    map.get(level.world).levels.push({ level, index });
  });
  return [...map.values()];
}

function firstUnfinishedIndex(levels, progress) {
  const index = levels.findIndex((item) => !progress[item.id]);
  return index === -1 ? 0 : index;
}

function readProgress() {
  try {
    return JSON.parse(localStorage.getItem("vault.phase1.progress")) || {};
  } catch (error) {
    return {};
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);

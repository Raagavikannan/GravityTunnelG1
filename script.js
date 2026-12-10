(() => {
  "use strict";

  const canvas = document.querySelector("#game-canvas");
  const ctx = canvas.getContext("2d");
  const overlay = document.querySelector("#overlay");
  const hud = document.querySelector("#hud");
  const panels = {
    menu: document.querySelector("#menu-panel"),
    levels: document.querySelector("#levels-panel"),
    instructions: document.querySelector("#instructions-panel"),
    result: document.querySelector("#result-panel")
  };
  const ui = {
    score: document.querySelector("#score-value"),
    level: document.querySelector("#level-value"),
    timer: document.querySelector("#timer-value"),
    status: document.querySelector("#player-status"),
    gravity: document.querySelector("#gravity-value"),
    resultKicker: document.querySelector("#result-kicker"),
    resultTitle: document.querySelector("#result-title"),
    resultCopy: document.querySelector("#result-copy"),
    resultScore: document.querySelector("#result-score"),
    resultActions: document.querySelector("#result-actions")
  };

  const WIDTH = 1000;
  const HEIGHT = 562;
  const CENTER = { x: 500, y: 306 };
  const LANES = { inner: 177, outer: 235 };
  const state = {
    screen: "menu",
    panel: "menu",
    level: 1,
    progress: 0,
    score: 0,
    lane: 0,
    elapsed: 0,
    remaining: 70,
    lastFrame: 0,
    hazards: [],
    passed: new Set(),
    flash: 0,
    turnPulse: 0
  };

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * ratio);
    canvas.height = Math.round(bounds.height * ratio);
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  }

  function makeHazards(level) {
    if (level === 1) {
      return [0.82, 1.72, 2.68, 3.57, 4.53, 5.48].map((distance, index) => ({
        distance, lane: index % 2, moving: false, phase: index * 1.3
      }));
    }
    return Array.from({ length: 14 }, (_, index) => ({
      distance: 0.62 + index * 0.86,
      lane: index % 2,
      moving: index % 2 === 1 || index % 4 === 0,
      phase: index * 1.71
    }));
  }

  function startLevel(level) {
    state.level = level;
    state.progress = 0;
    state.score = 0;
    state.lane = 0;
    state.elapsed = 0;
    state.remaining = 70;
    state.flash = 0;
    state.passed = new Set();
    state.hazards = makeHazards(level);
    state.screen = "playing";
    state.panel = null;
    updateUI();
  }

  function showPanel(name) {
    state.panel = name;
    overlay.hidden = false;
    Object.keys(panels).forEach(key => { panels[key].hidden = key !== name; });
  }

  function hidePanel() {
    state.panel = null;
    overlay.hidden = true;
  }

  function showMenu() {
    state.screen = "menu";
    showPanel("menu");
    hud.hidden = true;
  }

  function completeLevel(won) {
    state.screen = won ? "completed" : "gameover";
    state.panel = "result";
    hud.hidden = true;
    ui.resultKicker.textContent = won ? (state.level === 2 ? "ALL SECTORS CLEARED" : "RUN COMPLETE") : "RUN TERMINATED";
    ui.resultTitle.textContent = won ? (state.level === 2 ? "YOU WIN" : "SECTOR CLEAR") : "TUNNEL BREACH";
    ui.resultCopy.textContent = won
      ? (state.level === 2 ? "Every blocker cleared. The tunnel is yours." : "Training complete. Ready to take on the Flux Run?")
      : (state.remaining <= 0 ? "The Flux Run timer expired. Reset your line and try again." : "A blocker caught your lane. Flip earlier next time.");
    ui.resultScore.textContent = String(state.score).padStart(6, "0");
    ui.resultActions.replaceChildren();
    if (won && state.level === 1) {
      addResultButton("NEXT LEVEL", "primary", () => startLevel(2));
    }
    addResultButton(won && state.level === 2 ? "PLAY AGAIN" : "RETRY", "primary", () => startLevel(state.level));
    addResultButton("MAIN MENU", "secondary", showMenu);
    showPanel("result");
  }

  function addResultButton(label, style, handler) {
    const button = document.createElement("button");
    button.className = `button button-${style}`;
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", handler);
    ui.resultActions.append(button);
  }

  function updateUI() {
    hud.hidden = state.screen !== "playing" && state.screen !== "paused";
    ui.score.textContent = String(state.score).padStart(6, "0");
    ui.level.textContent = state.level === 1 ? "01 / TRAINING" : "02 / FLUX RUN";
    ui.timer.textContent = state.level === 1 ? "—" : `${Math.ceil(state.remaining)}s`;
    ui.status.textContent = state.screen === "paused" ? "PAUSED" : state.screen === "playing" ? "RUNNING" : "READY";
    ui.gravity.textContent = state.lane === 0 ? "INNER ↘" : "OUTER ↗";
  }

  function togglePause() {
    if (state.screen === "playing") {
      state.screen = "paused";
      ui.resultKicker.textContent = "MOMENTUM ON HOLD";
      ui.resultTitle.textContent = "PAUSED";
      ui.resultCopy.textContent = "Catch your breath. The tunnel is waiting.";
      ui.resultScore.textContent = String(state.score).padStart(6, "0");
      ui.resultActions.replaceChildren();
      addResultButton("RESUME", "primary", resume);
      addResultButton("RESTART", "secondary", () => startLevel(state.level));
      addResultButton("MAIN MENU", "secondary", showMenu);
      updateUI();
      showPanel("result");
    } else if (state.screen === "paused") {
      resume();
    }
  }

  function resume() {
    state.screen = "playing";
    hidePanel();
    updateUI();
  }

  function rotateGravity() {
    if (state.screen !== "playing") return;
    state.lane = 1 - state.lane;
    state.turnPulse = 0.3;
    updateUI();
  }

  function hazardLane(hazard) {
    if (!hazard.moving) return hazard.lane;
    return Math.sin(state.elapsed * 2.1 + hazard.phase) > 0.28 ? 1 - hazard.lane : hazard.lane;
  }

  function update(delta) {
    state.elapsed += delta;
    state.progress += delta * (state.level === 1 ? 0.78 : 1.0);
    state.turnPulse = Math.max(0, state.turnPulse - delta);
    state.flash = Math.max(0, state.flash - delta);

    if (state.level === 2) {
      state.remaining -= delta;
      if (state.remaining <= 0) {
        state.remaining = 0;
        completeLevel(false);
        return;
      }
    }

    for (let index = 0; index < state.hazards.length; index += 1) {
      const hazard = state.hazards[index];
      const difference = hazard.distance - state.progress;
      if (difference < -0.15 && !state.passed.has(index)) {
        state.passed.add(index);
        state.score += 100;
      }
      if (Math.abs(difference) < 0.14 && state.lane === hazardLane(hazard)) {
        completeLevel(false);
        return;
      }
    }

    const finish = state.level === 1 ? Math.PI * 2 : Math.PI * 4;
    if (state.progress >= finish) {
      if (state.level === 2) state.score += Math.ceil(state.remaining) * 10;
      completeLevel(true);
      return;
    }
    updateUI();
  }

  function roundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
  }

  function drawBackground(time) {
    const gradient = ctx.createRadialGradient(CENTER.x, CENTER.y, 35, CENTER.x, CENTER.y, 490);
    gradient.addColorStop(0, "#121638");
    gradient.addColorStop(0.55, "#0b1027");
    gradient.addColorStop(1, "#070a18");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    ctx.strokeStyle = "rgba(105, 149, 210, .075)";
    ctx.lineWidth = 1;
    for (let x = 25; x < WIDTH; x += 50) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke();
    }
    for (let y = 25; y < HEIGHT; y += 50) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke();
    }
    ctx.fillStyle = "rgba(91, 233, 255, .34)";
    for (let i = 0; i < 38; i += 1) {
      const x = (i * 193 + 57) % WIDTH;
      const y = (i * 97 + 31) % HEIGHT;
      ctx.globalAlpha = 0.24 + (Math.sin(time * 0.001 + i) + 1) * 0.13;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.restore();
  }

  function drawTunnel(time) {
    const rotation = -Math.PI / 2 + state.progress;
    ctx.save();
    ctx.translate(CENTER.x, CENTER.y);

    const ringGlow = ctx.createRadialGradient(0, 0, 155, 0, 0, 275);
    ringGlow.addColorStop(0, "rgba(79, 45, 196, .02)");
    ringGlow.addColorStop(.55, "rgba(66, 133, 255, .08)");
    ringGlow.addColorStop(1, "rgba(65, 231, 255, .01)");
    ctx.fillStyle = ringGlow;
    ctx.beginPath(); ctx.arc(0, 0, 274, 0, Math.PI * 2); ctx.fill();

    [153, 201, 259].forEach((radius, index) => {
      ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = index === 1 ? "rgba(94, 139, 221, .17)" : "rgba(91, 208, 245, .5)";
      ctx.lineWidth = index === 1 ? 1 : 2;
      ctx.shadowBlur = index === 1 ? 0 : 11;
      ctx.shadowColor = index === 0 ? "#9d63ff" : "#4cf4ff";
      ctx.stroke();
    });

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(121, 145, 209, .21)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 40; i += 1) {
      const a = i * Math.PI / 20 + rotation;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 154, Math.sin(a) * 154);
      ctx.lineTo(Math.cos(a) * 258, Math.sin(a) * 258);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0, 0, 200, rotation - 0.56, rotation + 0.56);
    ctx.strokeStyle = "rgba(84, 245, 255, .16)";
    ctx.lineWidth = 12;
    ctx.stroke();

    ctx.restore();
    drawCenter(time);
    drawHazards(time);
    drawRunner(time);
  }

  function drawCenter(time) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(198, 215, 255, .5)";
    ctx.font = "500 10px 'DM Mono', monospace";
    ctx.fillText(state.level === 1 ? "TRAINING LOOP" : "FLUX RUN  /  SECTOR 02", CENTER.x, CENTER.y - 20);
    ctx.fillStyle = "rgba(99, 133, 204, .42)";
    ctx.font = "500 9px 'DM Mono', monospace";
    ctx.fillText(state.screen === "menu" ? "SPACE  /  FLIP GRAVITY" : `${Math.floor(state.progress / (Math.PI * 2)) + 1}  /  ${state.level === 1 ? 1 : 2} LAPS`, CENTER.x, CENTER.y + 2);
    ctx.font = "600 12px 'DM Mono', monospace";
    ctx.fillStyle = state.lane === 0 ? "#b18cff" : "#54f5ff";
    ctx.shadowBlur = 12;
    ctx.shadowColor = ctx.fillStyle;
    ctx.fillText(state.lane === 0 ? "INNER PULL" : "OUTER PULL", CENTER.x, CENTER.y + 26);
    ctx.restore();
  }

  function drawHazards(time) {
    state.hazards.forEach(hazard => {
      const difference = hazard.distance - state.progress;
      if (difference < -0.2 || difference > Math.PI * 2.5) return;
      const angle = -Math.PI / 2 + hazard.distance;
      const lane = hazardLane(hazard);
      const radius = lane === 0 ? LANES.inner : LANES.outer;
      const x = CENTER.x + Math.cos(angle) * radius;
      const y = CENTER.y + Math.sin(angle) * radius;
      const movingOffset = hazard.moving ? Math.sin(time * 0.002 + hazard.phase) * 5 : 0;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.shadowBlur = hazard.moving ? 18 : 13;
      ctx.shadowColor = hazard.moving ? "#ff4f91" : "#ff765f";
      const block = ctx.createLinearGradient(-18, 0, 18, 0);
      block.addColorStop(0, "#ff6d69");
      block.addColorStop(.5, hazard.moving ? "#ff53a4" : "#ffae6e");
      block.addColorStop(1, "#ff625f");
      ctx.fillStyle = block;
      roundedRect(-13 + movingOffset * 0.25, -17, 26, 34, 5);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,.82)";
      ctx.fillRect(-1, -12, 2, 24);
      ctx.restore();
    });
  }

  function drawRunner(time) {
    const angle = -Math.PI / 2 + state.progress;
    const radius = state.lane === 0 ? LANES.inner : LANES.outer;
    const bob = Math.sin(time * 0.018) * 2.2;
    const x = CENTER.x + Math.cos(angle) * radius;
    const y = CENTER.y + Math.sin(angle) * radius;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.translate(0, bob);
    ctx.shadowBlur = 22 + state.turnPulse * 30;
    ctx.shadowColor = state.lane === 0 ? "#b267ff" : "#54f5ff";
    ctx.fillStyle = state.lane === 0 ? "#bd7aff" : "#55f7ff";
    roundedRect(-12, -16, 24, 32, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#0a1830";
    roundedRect(-7, -10, 14, 11, 4);
    ctx.fill();
    ctx.fillStyle = "#e9ffff";
    ctx.fillRect(-5, -8, 3, 3);
    ctx.fillRect(2, -8, 3, 3);
    ctx.strokeStyle = "rgba(225,252,255,.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 12); ctx.lineTo(-10, 18 + Math.sin(time * .02) * 3);
    ctx.moveTo(6, 12); ctx.lineTo(10, 18 - Math.sin(time * .02) * 3);
    ctx.stroke();
    ctx.restore();
  }

  function draw(time) {
    drawBackground(time);
    drawTunnel(time);
    if (state.screen === "paused") {
      ctx.fillStyle = "rgba(5, 8, 22, .4)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
  }

  function frame(time) {
    const delta = state.lastFrame ? Math.min((time - state.lastFrame) / 1000, 0.05) : 0;
    state.lastFrame = time;
    if (state.screen === "playing") update(delta);
    draw(time);
    requestAnimationFrame(frame);
  }

  function handleKey(event) {
    if (event.code === "Space") {
      event.preventDefault();
      rotateGravity();
      return;
    }
    if (event.code === "Escape") {
      event.preventDefault();
      if (state.screen === "playing" || state.screen === "paused") togglePause();
      else if (state.screen === "menu" && state.panel !== "menu") showPanel("menu");
      return;
    }
    if (event.code === "KeyR") {
      startLevel(state.level);
      return;
    }
    if (event.code === "Enter") {
      if (state.screen === "menu") startLevel(state.level);
      else if (state.screen === "paused") resume();
      else if (state.screen === "completed" && state.level === 1) startLevel(2);
      else if (state.screen === "completed") showMenu();
    }
  }

  document.querySelector("#play-button").addEventListener("click", () => startLevel(1));
  document.querySelector("#levels-button").addEventListener("click", () => showPanel("levels"));
  document.querySelector("#instructions-button").addEventListener("click", () => showPanel("instructions"));
  document.querySelector("#restart-button").addEventListener("click", () => startLevel(state.level));
  document.querySelector("#levels-back").addEventListener("click", () => showPanel("menu"));
  document.querySelector("#instructions-back").addEventListener("click", () => showPanel("menu"));
  document.querySelectorAll(".level-option").forEach(button => {
    button.addEventListener("click", () => startLevel(Number(button.dataset.level)));
  });
  document.querySelector("#pause-button").addEventListener("click", togglePause);
  document.querySelector("#brand-home").addEventListener("click", event => {
    event.preventDefault();
    showMenu();
  });
  window.addEventListener("keydown", handleKey);
  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  updateUI();
  requestAnimationFrame(frame);
})();

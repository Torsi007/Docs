(() => {
  const canvas = document.getElementById("table");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const overlayKicker = document.getElementById("overlay-kicker");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayCopy = document.getElementById("overlay-copy");
  const startBtn = document.getElementById("start-btn");
  const playerScoreEl = document.getElementById("player-score");
  const cpuScoreEl = document.getElementById("cpu-score");
  const hint = document.getElementById("hint");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const WIN_SCORE = 7;
  const PADDLE_WIDTH = 14;
  const PADDLE_HEIGHT = 96;
  const BALL_SIZE = 12;
  const PLAYER_X = 28;
  const CPU_X = WIDTH - 28 - PADDLE_WIDTH;

  const keys = new Set();
  const state = {
    mode: "ready",
    playerScore: 0,
    cpuScore: 0,
    playerY: HEIGHT / 2 - PADDLE_HEIGHT / 2,
    cpuY: HEIGHT / 2 - PADDLE_HEIGHT / 2,
    ballX: WIDTH / 2,
    ballY: HEIGHT / 2,
    ballVX: 0,
    ballVY: 0,
    serveToward: 1,
    lastTime: 0,
    pointerY: null,
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function resetBall(toward) {
    state.ballX = WIDTH / 2;
    state.ballY = HEIGHT / 2;
    const angle = (Math.random() * 0.6 - 0.3) * Math.PI;
    const speed = 340;
    state.ballVX = Math.cos(angle) * speed * toward;
    state.ballVY = Math.sin(angle) * speed;
    state.serveToward = toward;
  }

  function updateScoreboard() {
    playerScoreEl.textContent = String(state.playerScore);
    cpuScoreEl.textContent = String(state.cpuScore);
  }

  function showOverlay(kicker, title, copy, buttonLabel) {
    overlayKicker.textContent = kicker;
    overlayTitle.textContent = title;
    overlayCopy.textContent = copy;
    startBtn.textContent = buttonLabel;
    overlay.classList.remove("hidden");
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function startMatch() {
    if (state.mode === "over") {
      state.playerScore = 0;
      state.cpuScore = 0;
      updateScoreboard();
    }
    state.mode = "playing";
    resetBall(state.serveToward || 1);
    hideOverlay();
    hint.textContent = "First to 7. Press Space to pause.";
  }

  function pauseMatch() {
    if (state.mode !== "playing") return;
    state.mode = "paused";
    showOverlay("Paused", "Take a breath", "Press Space or click Resume to keep playing.", "Resume");
  }

  function resumeMatch() {
    if (state.mode !== "paused") return;
    state.mode = "playing";
    hideOverlay();
  }

  function endMatch(playerWon) {
    state.mode = "over";
    showOverlay(
      playerWon ? "You win" : "CPU wins",
      playerWon ? "Nice rally" : "Close one",
      `Final score ${state.playerScore}–${state.cpuScore}. Play again?`,
      "Play again"
    );
    hint.textContent = "Click Play again, or press Space.";
  }

  function canvasYFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const clientY = event.touches ? event.touches[0].clientY : event.clientY;
    return ((clientY - rect.top) / rect.height) * HEIGHT;
  }

  function movePlayer(dt) {
    const speed = 520;
    if (keys.has("w") || keys.has("arrowup")) {
      state.playerY -= speed * dt;
      state.pointerY = null;
    }
    if (keys.has("s") || keys.has("arrowdown")) {
      state.playerY += speed * dt;
      state.pointerY = null;
    }
    if (state.pointerY !== null) {
      state.playerY = state.pointerY - PADDLE_HEIGHT / 2;
    }
    state.playerY = clamp(state.playerY, 0, HEIGHT - PADDLE_HEIGHT);
  }

  function moveCpu(dt) {
    const target = state.ballY - PADDLE_HEIGHT / 2;
    const maxSpeed = 300;
    const diff = target - state.cpuY;
    const step = clamp(diff, -maxSpeed * dt, maxSpeed * dt);
    state.cpuY = clamp(state.cpuY + step, 0, HEIGHT - PADDLE_HEIGHT);
  }

  function bounceOffPaddle(paddleX, paddleY, goingRight) {
    const relative = (state.ballY - (paddleY + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2);
    const bounceAngle = relative * 0.75;
    const speed = Math.min(Math.hypot(state.ballVX, state.ballVY) * 1.05, 620);
    const direction = goingRight ? 1 : -1;
    state.ballVX = Math.cos(bounceAngle) * speed * direction;
    state.ballVY = Math.sin(bounceAngle) * speed;
    state.ballX = goingRight ? paddleX + PADDLE_WIDTH + BALL_SIZE / 2 : paddleX - BALL_SIZE / 2;
  }

  function hitPaddle(paddleX, paddleY) {
    return (
      state.ballX + BALL_SIZE / 2 >= paddleX &&
      state.ballX - BALL_SIZE / 2 <= paddleX + PADDLE_WIDTH &&
      state.ballY + BALL_SIZE / 2 >= paddleY &&
      state.ballY - BALL_SIZE / 2 <= paddleY + PADDLE_HEIGHT
    );
  }

  function scorePoint(playerScored) {
    if (playerScored) {
      state.playerScore += 1;
      state.serveToward = 1;
    } else {
      state.cpuScore += 1;
      state.serveToward = -1;
    }
    updateScoreboard();

    if (state.playerScore >= WIN_SCORE) {
      endMatch(true);
      return;
    }
    if (state.cpuScore >= WIN_SCORE) {
      endMatch(false);
      return;
    }
    resetBall(state.serveToward);
  }

  function update(dt) {
    if (state.mode !== "playing") return;

    movePlayer(dt);
    moveCpu(dt);

    state.ballX += state.ballVX * dt;
    state.ballY += state.ballVY * dt;

    if (state.ballY - BALL_SIZE / 2 <= 0) {
      state.ballY = BALL_SIZE / 2;
      state.ballVY = Math.abs(state.ballVY);
    } else if (state.ballY + BALL_SIZE / 2 >= HEIGHT) {
      state.ballY = HEIGHT - BALL_SIZE / 2;
      state.ballVY = -Math.abs(state.ballVY);
    }

    if (state.ballVX < 0 && hitPaddle(PLAYER_X, state.playerY)) {
      bounceOffPaddle(PLAYER_X, state.playerY, true);
    } else if (state.ballVX > 0 && hitPaddle(CPU_X, state.cpuY)) {
      bounceOffPaddle(CPU_X, state.cpuY, false);
    }

    if (state.ballX < -BALL_SIZE) {
      scorePoint(false);
    } else if (state.ballX > WIDTH + BALL_SIZE) {
      scorePoint(true);
    }
  }

  function drawNet() {
    ctx.fillStyle = "rgba(215, 227, 255, 0.28)";
    for (let y = 12; y < HEIGHT; y += 28) {
      ctx.fillRect(WIDTH / 2 - 2, y, 4, 16);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#10203a";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.strokeStyle = "rgba(94, 234, 212, 0.35)";
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, WIDTH - 20, HEIGHT - 20);

    drawNet();

    ctx.fillStyle = "#5eead4";
    ctx.fillRect(PLAYER_X, state.playerY, PADDLE_WIDTH, PADDLE_HEIGHT);

    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(CPU_X, state.cpuY, PADDLE_WIDTH, PADDLE_HEIGHT);

    ctx.beginPath();
    ctx.fillStyle = "#f8fafc";
    ctx.arc(state.ballX, state.ballY, BALL_SIZE / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function loop(timestamp) {
    const dt = Math.min((timestamp - state.lastTime) / 1000 || 0, 0.033);
    state.lastTime = timestamp;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function handlePrimaryAction() {
    if (state.mode === "ready" || state.mode === "over") startMatch();
    else if (state.mode === "paused") resumeMatch();
    else if (state.mode === "playing") pauseMatch();
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "w", "s"].includes(key) || event.key === " ") {
      event.preventDefault();
    }
    if (key === " " || event.code === "Space") {
      handlePrimaryAction();
      return;
    }
    keys.add(key);
  });

  window.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
  });

  canvas.addEventListener("mousemove", (event) => {
    state.pointerY = canvasYFromEvent(event);
  });

  canvas.addEventListener(
    "touchmove",
    (event) => {
      event.preventDefault();
      state.pointerY = canvasYFromEvent(event);
    },
    { passive: false }
  );

  canvas.addEventListener("click", () => {
    if (state.mode !== "playing") handlePrimaryAction();
  });

  startBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    handlePrimaryAction();
  });

  resetBall(1);
  updateScoreboard();
  draw();
  requestAnimationFrame(loop);
})();

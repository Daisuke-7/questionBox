(() => {
  const COLS = 10;
  const ROWS = 20;
  const BLOCK_SIZE = 30;
  const NEXT_BLOCK_SIZE = 20;

  const COLORS = {
    I: "#06b6d4",
    O: "#eab308",
    T: "#a855f7",
    S: "#22c55e",
    Z: "#ef4444",
    J: "#3b82f6",
    L: "#f97316"
  };

  const SHAPES = {
    I: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ],
    O: [
      [1, 1],
      [1, 1]
    ],
    T: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0]
    ],
    S: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0]
    ],
    Z: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0]
    ],
    J: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0]
    ],
    L: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0]
    ]
  };

  const SCORE_TABLE = [0, 100, 300, 500, 800];

  const boardCanvas = document.getElementById("board");
  const boardCtx = boardCanvas.getContext("2d");
  const nextCanvas = document.getElementById("next");
  const nextCtx = nextCanvas.getContext("2d");

  const scoreEl = document.getElementById("score");
  const linesEl = document.getElementById("lines");
  const levelEl = document.getElementById("level");
  const pauseBtn = document.getElementById("pauseBtn");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayDesc = document.getElementById("overlayDesc");
  const overlayFinal = document.getElementById("overlayFinal");
  const overlayRank = document.getElementById("overlayRank");
  const startBtn = document.getElementById("startBtn");

  let board = [];
  let bag = [];
  let currentPiece = null;
  let nextType = null;

  let score = 0;
  let lines = 0;
  let level = 1;

  let isRunning = false;
  let isPaused = false;
  let isGameOver = false;

  let dropCounter = 0;
  let lastTime = 0;
  let animationId = null;

  function createEmptyBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  }

  function refillBag() {
    const types = ["I", "O", "T", "S", "Z", "J", "L"];
    for (let i = types.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [types[i], types[j]] = [types[j], types[i]];
    }
    bag.push(...types);
  }

  function pullFromBag() {
    if (bag.length === 0) {
      refillBag();
    }
    return bag.pop();
  }

  function cloneMatrix(matrix) {
    return matrix.map((row) => [...row]);
  }

  function createPiece(type) {
    const matrix = cloneMatrix(SHAPES[type]);
    return {
      type,
      matrix,
      x: Math.floor((COLS - matrix[0].length) / 2),
      y: type === "I" ? -1 : 0
    };
  }

  function isValidPosition(piece, offsetX = 0, offsetY = 0, testMatrix = piece.matrix) {
    for (let r = 0; r < testMatrix.length; r++) {
      for (let c = 0; c < testMatrix[r].length; c++) {
        if (!testMatrix[r][c]) continue;
        const newX = piece.x + c + offsetX;
        const newY = piece.y + r + offsetY;

        if (newX < 0 || newX >= COLS || newY >= ROWS) {
          return false;
        }
        if (newY >= 0 && board[newY][newX] !== null) {
          return false;
        }
      }
    }
    return true;
  }

  function rotateMatrixCW(matrix) {
    const size = matrix.length;
    const rotated = Array.from({ length: size }, () => Array(size).fill(0));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        rotated[c][size - 1 - r] = matrix[r][c];
      }
    }
    return rotated;
  }

  function rotatePiece() {
    if (!canControl() || currentPiece.type === "O") return;
    const rotated = rotateMatrixCW(currentPiece.matrix);
    const kicks = [0, -1, 1, -2, 2];

    for (const kickX of kicks) {
      if (isValidPosition(currentPiece, kickX, 0, rotated)) {
        currentPiece.matrix = rotated;
        currentPiece.x += kickX;
        draw();
        return;
      }
    }
  }

  function moveHorizontal(dir) {
    if (!canControl()) return;
    if (isValidPosition(currentPiece, dir, 0)) {
      currentPiece.x += dir;
      draw();
    }
  }

  function softDrop() {
    if (!canControl()) return;
    if (isValidPosition(currentPiece, 0, 1)) {
      currentPiece.y += 1;
      score += 1;
      updateStats();
      dropCounter = 0;
    } else {
      lockPiece();
    }
    draw();
  }

  function hardDrop() {
    if (!canControl()) return;
    let dropped = 0;
    while (isValidPosition(currentPiece, 0, 1)) {
      currentPiece.y += 1;
      dropped += 1;
    }
    score += dropped * 2;
    updateStats();
    lockPiece();
    draw();
  }

  function lockPiece() {
    const { matrix, x, y, type } = currentPiece;
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (!matrix[r][c]) continue;
        const boardY = y + r;
        const boardX = x + c;
        if (boardY < 0) {
          triggerGameOver();
          return;
        }
        board[boardY][boardX] = type;
      }
    }

    clearLines();
    spawnNextPiece();
  }

  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every((cell) => cell !== null)) {
        board.splice(r, 1);
        board.unshift(Array(COLS).fill(null));
        cleared += 1;
        r += 1;
      }
    }

    if (cleared > 0) {
      lines += cleared;
      score += SCORE_TABLE[cleared] * level;
      level = Math.floor(lines / 10) + 1;
      updateStats();
    }
  }

  function spawnNextPiece() {
    currentPiece = createPiece(nextType);
    nextType = pullFromBag();
    drawNext();

    if (!isValidPosition(currentPiece, 0, 0)) {
      triggerGameOver();
    }
  }

  function getGhostY() {
    let ghostY = currentPiece.y;
    while (isValidPosition(currentPiece, 0, ghostY - currentPiece.y + 1)) {
      ghostY += 1;
    }
    return ghostY;
  }

  function drawCell(ctx, x, y, size, color, isGhost = false) {
    const px = x * size;
    const py = y * size;

    if (isGhost) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py + 2, size - 4, size - 4);
      return;
    }

    ctx.fillStyle = color;
    ctx.fillRect(px + 1, py + 1, size - 2, size - 2);

    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillRect(px + 2, py + 2, size - 4, 4);

    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.fillRect(px + 2, py + size - 6, size - 4, 4);
  }

  function drawBoardGrid() {
    boardCtx.fillStyle = "#020617";
    boardCtx.fillRect(0, 0, boardCanvas.width, boardCanvas.height);

    boardCtx.strokeStyle = "rgba(51, 65, 85, 0.35)";
    boardCtx.lineWidth = 1;
    for (let c = 1; c < COLS; c++) {
      boardCtx.beginPath();
      boardCtx.moveTo(c * BLOCK_SIZE, 0);
      boardCtx.lineTo(c * BLOCK_SIZE, boardCanvas.height);
      boardCtx.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      boardCtx.beginPath();
      boardCtx.moveTo(0, r * BLOCK_SIZE);
      boardCtx.lineTo(boardCanvas.width, r * BLOCK_SIZE);
      boardCtx.stroke();
    }
  }

  function draw() {
    drawBoardGrid();

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const type = board[r][c];
        if (type) {
          drawCell(boardCtx, c, r, BLOCK_SIZE, COLORS[type]);
        }
      }
    }

    if (!currentPiece) return;

    const ghostY = getGhostY();
    const { matrix, x, y, type } = currentPiece;

    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (!matrix[r][c]) continue;
        if (ghostY + r >= 0) {
          drawCell(boardCtx, x + c, ghostY + r, BLOCK_SIZE, COLORS[type], true);
        }
      }
    }

    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (!matrix[r][c]) continue;
        if (y + r >= 0) {
          drawCell(boardCtx, x + c, y + r, BLOCK_SIZE, COLORS[type]);
        }
      }
    }
  }

  function drawNext() {
    nextCtx.fillStyle = "#020617";
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    if (!nextType) return;

    const matrix = SHAPES[nextType];
    const rows = matrix.length;
    const cols = matrix[0].length;

    let minR = rows;
    let maxR = -1;
    let minC = cols;
    let maxC = -1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (matrix[r][c]) {
          minR = Math.min(minR, r);
          maxR = Math.max(maxR, r);
          minC = Math.min(minC, c);
          maxC = Math.max(maxC, c);
        }
      }
    }

    const pieceW = (maxC - minC + 1) * NEXT_BLOCK_SIZE;
    const pieceH = (maxR - minR + 1) * NEXT_BLOCK_SIZE;
    const offsetX = (nextCanvas.width - pieceW) / 2;
    const offsetY = (nextCanvas.height - pieceH) / 2;

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        if (!matrix[r][c]) continue;
        const px = offsetX + (c - minC) * NEXT_BLOCK_SIZE;
        const py = offsetY + (r - minR) * NEXT_BLOCK_SIZE;

        nextCtx.fillStyle = COLORS[nextType];
        nextCtx.fillRect(px + 1, py + 1, NEXT_BLOCK_SIZE - 2, NEXT_BLOCK_SIZE - 2);
        nextCtx.fillStyle = "rgba(255, 255, 255, 0.25)";
        nextCtx.fillRect(px + 2, py + 2, NEXT_BLOCK_SIZE - 4, 3);
      }
    }
  }

  function updateStats() {
    scoreEl.textContent = score;
    linesEl.textContent = lines;
    levelEl.textContent = level;
  }

  function getDropInterval() {
    return Math.max(100, 800 - (level - 1) * 70);
  }

  function canControl() {
    return isRunning && !isPaused && !isGameOver && currentPiece !== null;
  }

  function update(time = 0) {
    if (!isRunning || isPaused || isGameOver) return;

    const deltaTime = time - lastTime;
    lastTime = time;
    dropCounter += deltaTime;

    if (dropCounter >= getDropInterval()) {
      if (isValidPosition(currentPiece, 0, 1)) {
        currentPiece.y += 1;
      } else {
        lockPiece();
      }
      dropCounter = 0;
      draw();
    }

    animationId = requestAnimationFrame(update);
  }

  function startGame() {
    if (animationId) {
      cancelAnimationFrame(animationId);
    }

    board = createEmptyBoard();
    bag = [];
    score = 0;
    lines = 0;
    level = 1;
    isRunning = true;
    isPaused = false;
    isGameOver = false;
    dropCounter = 0;
    lastTime = performance.now();

    updateStats();
    pauseBtn.textContent = "PAUSE";
    overlay.hidden = true;
    overlayFinal.hidden = true;
    overlayRank.hidden = true;

    nextType = pullFromBag();
    spawnNextPiece();
    draw();
    animationId = requestAnimationFrame(update);
  }

  function togglePause() {
    if (!isRunning || isGameOver) return;

    isPaused = !isPaused;
    if (isPaused) {
      pauseBtn.textContent = "RESUME";
      overlayTitle.textContent = "PAUSED";
      overlayDesc.textContent = "一時停止中です";
      overlayFinal.hidden = true;
    overlayRank.hidden = true;
      startBtn.textContent = "RESUME";
      overlay.hidden = false;
    } else {
      pauseBtn.textContent = "PAUSE";
      overlay.hidden = true;
      lastTime = performance.now();
      animationId = requestAnimationFrame(update);
    }
  }

  async function reportScore(finalScore) {
    overlayRank.hidden = true;
    if (finalScore <= 0 || !window.tetrisRanking) return;
    overlayRank.textContent = "ランキングに送信中...";
    overlayRank.hidden = false;
    const res = await window.tetrisRanking.submit(finalScore);
    if (!res.ok) {
      overlayRank.textContent = "ランキングの送信に失敗しました";
    } else if (res.improved) {
      overlayRank.textContent = "🎉 自己ベスト更新！ランキングに登録しました";
    } else {
      overlayRank.textContent = "自己ベストには届きませんでした";
    }
  }

  function triggerGameOver() {
    isGameOver = true;
    isRunning = false;
    overlayTitle.textContent = "GAME OVER";
    overlayDesc.textContent = "もう一度挑戦しますか？";
    overlayFinal.textContent = `FINAL SCORE: ${score}`;
    overlayFinal.hidden = false;
    startBtn.textContent = "RETRY";
    reportScore(score);
    overlay.hidden = false;
  }

  startBtn.addEventListener("click", () => {
    if (isPaused) {
      togglePause();
    } else {
      startGame();
    }
  });

  pauseBtn.addEventListener("click", togglePause);

  // PCキーボード操作
  document.addEventListener("keydown", (e) => {
    if (e.key === "p" || e.key === "P") {
      togglePause();
      return;
    }
    if (!canControl()) return;

    switch (e.key) {
      case "ArrowLeft":
        e.preventDefault();
        moveHorizontal(-1);
        break;
      case "ArrowRight":
        e.preventDefault();
        moveHorizontal(1);
        break;
      case "ArrowDown":
        e.preventDefault();
        softDrop();
        break;
      case "ArrowUp":
      case "x":
      case "X":
        e.preventDefault();
        rotatePiece();
        break;
      case " ":
        e.preventDefault();
        hardDrop();
        break;
    }
  });

  // スマホ操作ボタン（長押しリピート対応）
  function bindHoldButton(buttonId, action, repeatable = false) {
    const btn = document.getElementById(buttonId);
    let holdTimeout = null;
    let repeatInterval = null;

    const clearTimers = () => {
      clearTimeout(holdTimeout);
      clearInterval(repeatInterval);
      holdTimeout = null;
      repeatInterval = null;
      btn.classList.remove("is-pressed");
    };

    const startPress = (e) => {
      e.preventDefault();
      btn.classList.add("is-pressed");
      action();

      if (repeatable) {
        holdTimeout = setTimeout(() => {
          repeatInterval = setInterval(action, 75);
        }, 180);
      }
    };

    btn.addEventListener("pointerdown", startPress);
    btn.addEventListener("pointerup", clearTimers);
    btn.addEventListener("pointerleave", clearTimers);
    btn.addEventListener("pointercancel", clearTimers);
  }

  bindHoldButton("btnLeft", () => moveHorizontal(-1), true);
  bindHoldButton("btnRight", () => moveHorizontal(1), true);
  bindHoldButton("btnDown", softDrop, true);
  bindHoldButton("btnHardDrop", hardDrop, false);
  bindHoldButton("btnRotate", rotatePiece, false);

  // 初期盤面描画
  board = createEmptyBoard();
  drawBoardGrid();
})();
(function () {
  'use strict';

  var HIGH_SCORE_KEY = 'hwlp.tetris.highScore';
  var CELL = 24;
  var COLORS = {
    I: '#22d3ee',
    O: '#facc15',
    T: '#c084fc',
    S: '#4ade80',
    Z: '#f87171',
    J: '#60a5fa',
    L: '#fb923c',
    X: '#64748b'
  };
  var GAME_CODES = {
    ArrowLeft: true,
    ArrowRight: true,
    ArrowUp: true,
    ArrowDown: true,
    Space: true,
    KeyP: true
  };

  var engine = window.TetrisEngine;
  var canvas = document.getElementById('board');
  var ctx = canvas.getContext('2d');
  var idlePanel = document.getElementById('idle-panel');
  var playArea = document.getElementById('play-area');
  var overlayPause = document.getElementById('overlay-pause');
  var overlayOver = document.getElementById('overlay-over');
  var btnStart = document.getElementById('btn-start');
  var btnRestart = document.getElementById('btn-restart');
  var idleHighScoreEl = document.getElementById('idle-high-score');
  var hudScoreEl = document.getElementById('hud-score');
  var hudLevelEl = document.getElementById('hud-level');
  var hudHighScoreEl = document.getElementById('hud-high-score');
  var finalScoreEl = document.getElementById('final-score');

  var state = engine.createGame();
  var highScore = readHighScore();
  var timerId = null;

  function readHighScore() {
    try {
      var raw = window.localStorage.getItem(HIGH_SCORE_KEY);
      if (raw == null || raw === '') return 0;
      if (!/^[0-9]+$/.test(raw)) return 0;
      return parseInt(raw, 10);
    } catch (err) {
      return 0;
    }
  }

  function writeHighScore(value) {
    try {
      window.localStorage.setItem(HIGH_SCORE_KEY, String(value));
    } catch (err) {
      /* keep in-memory high score */
    }
  }

  function maybeUpdateHighScore() {
    if (state.score > highScore) {
      highScore = state.score;
      writeHighScore(highScore);
    }
  }

  function stopGravity() {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  }

  function scheduleGravity() {
    stopGravity();
    if (state.status !== 'playing') return;
    timerId = window.setTimeout(function onTick() {
      timerId = null;
      if (state.status !== 'playing') return;
      engine.tick(state);
      afterEngineStep();
    }, engine.gravityIntervalMs(state.level));
  }

  function drawCell(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    ctx.strokeStyle = '#082f49';
    ctx.strokeRect(x * CELL + 0.5, y * CELL + 0.5, CELL - 1, CELL - 1);
  }

  function draw() {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    var r;
    var c;
    for (r = 0; r < engine.ROWS; r += 1) {
      for (c = 0; c < engine.COLS; c += 1) {
        if (state.board[r][c]) {
          drawCell(c, r, COLORS[state.board[r][c]] || COLORS.X);
        }
      }
    }
    if (state.piece) {
      var cells = engine.pieceCells(state.piece);
      for (var i = 0; i < cells.length; i += 1) {
        drawCell(cells[i][0], cells[i][1], COLORS[state.piece.type]);
      }
    }
  }

  function renderHud() {
    idleHighScoreEl.textContent = String(highScore);
    hudScoreEl.textContent = String(state.score);
    hudLevelEl.textContent = String(state.level);
    hudHighScoreEl.textContent = String(highScore);
    finalScoreEl.textContent = String(state.score);
  }

  function renderChrome() {
    var idle = state.status === 'idle';
    idlePanel.hidden = !idle;
    playArea.hidden = idle;
    overlayPause.hidden = state.status !== 'paused';
    overlayOver.hidden = state.status !== 'gameover';
  }

  function render() {
    renderHud();
    renderChrome();
    if (state.status !== 'idle') draw();
  }

  function afterEngineStep() {
    if (state.status === 'gameover') {
      stopGravity();
      maybeUpdateHighScore();
    } else if (state.status === 'playing') {
      scheduleGravity();
    } else {
      stopGravity();
    }
    render();
  }

  function beginRound() {
    stopGravity();
    engine.startGame(state);
    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
    afterEngineStep();
  }

  function onKeyDown(event) {
    if (!GAME_CODES[event.code]) return;
    event.preventDefault();

    if (event.code === 'KeyP') {
      if (event.repeat) return;
      if (state.status !== 'playing' && state.status !== 'paused') return;
      engine.togglePause(state);
      if (state.status === 'paused') stopGravity();
      else scheduleGravity();
      render();
      return;
    }

    if (state.status !== 'playing') return;

    if (event.code === 'ArrowLeft') engine.moveLeft(state);
    else if (event.code === 'ArrowRight') engine.moveRight(state);
    else if (event.code === 'ArrowDown') engine.softDrop(state);
    else if (event.code === 'ArrowUp') {
      if (event.repeat) return;
      engine.rotate(state);
    } else if (event.code === 'Space') {
      if (event.repeat) return;
      engine.hardDrop(state);
    }

    afterEngineStep();
  }

  btnStart.addEventListener('click', beginRound);
  btnRestart.addEventListener('click', beginRound);
  window.addEventListener('keydown', onKeyDown);

  render();
})();

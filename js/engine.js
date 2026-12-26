(function (root) {
  'use strict';

  var COLS = 10;
  var ROWS = 20;
  var PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  var LINE_SCORES = { 1: 100, 2: 300, 3: 500, 4: 800 };
  var SPAWN_X = 3;
  var SPAWN_Y = 0;

  var SHAPES = {
    I: [
      [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
      [[0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0]],
      [[0, 0, 0, 0], [0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0]],
      [[0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0]]
    ],
    O: [
      [[0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
      [[0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
      [[0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
      [[0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
    ],
    T: [
      [[0, 1, 0, 0], [1, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
      [[0, 1, 0, 0], [0, 1, 1, 0], [0, 1, 0, 0], [0, 0, 0, 0]],
      [[0, 0, 0, 0], [1, 1, 1, 0], [0, 1, 0, 0], [0, 0, 0, 0]],
      [[0, 1, 0, 0], [1, 1, 0, 0], [0, 1, 0, 0], [0, 0, 0, 0]]
    ],
    S: [
      [[0, 1, 1, 0], [1, 1, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
      [[0, 1, 0, 0], [0, 1, 1, 0], [0, 0, 1, 0], [0, 0, 0, 0]],
      [[0, 0, 0, 0], [0, 1, 1, 0], [1, 1, 0, 0], [0, 0, 0, 0]],
      [[1, 0, 0, 0], [1, 1, 0, 0], [0, 1, 0, 0], [0, 0, 0, 0]]
    ],
    Z: [
      [[1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
      [[0, 0, 1, 0], [0, 1, 1, 0], [0, 1, 0, 0], [0, 0, 0, 0]],
      [[0, 0, 0, 0], [1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 0, 0]],
      [[0, 1, 0, 0], [1, 1, 0, 0], [1, 0, 0, 0], [0, 0, 0, 0]]
    ],
    J: [
      [[1, 0, 0, 0], [1, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
      [[0, 1, 1, 0], [0, 1, 0, 0], [0, 1, 0, 0], [0, 0, 0, 0]],
      [[0, 0, 0, 0], [1, 1, 1, 0], [0, 0, 1, 0], [0, 0, 0, 0]],
      [[0, 1, 0, 0], [0, 1, 0, 0], [1, 1, 0, 0], [0, 0, 0, 0]]
    ],
    L: [
      [[0, 0, 1, 0], [1, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
      [[0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 1, 0], [0, 0, 0, 0]],
      [[0, 0, 0, 0], [1, 1, 1, 0], [1, 0, 0, 0], [0, 0, 0, 0]],
      [[1, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0], [0, 0, 0, 0]]
    ]
  };

  function emptyBoard() {
    var board = [];
    for (var r = 0; r < ROWS; r += 1) {
      var row = [];
      for (var c = 0; c < COLS; c += 1) row.push(0);
      board.push(row);
    }
    return board;
  }

  function cloneBoard(board) {
    return board.map(function (row) { return row.slice(); });
  }

  function gravityIntervalMs(level) {
    return Math.max(100, 800 - (level - 1) * 70);
  }

  function levelFromLines(linesCleared) {
    return 1 + Math.floor(linesCleared / 10);
  }

  function pieceCells(piece) {
    var matrix = SHAPES[piece.type][piece.rotation];
    var cells = [];
    for (var r = 0; r < 4; r += 1) {
      for (var c = 0; c < 4; c += 1) {
        if (matrix[r][c]) cells.push([piece.x + c, piece.y + r]);
      }
    }
    return cells;
  }

  function isValid(board, piece) {
    var cells = pieceCells(piece);
    for (var i = 0; i < cells.length; i += 1) {
      var x = cells[i][0];
      var y = cells[i][1];
      if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return false;
      if (board[y][x]) return false;
    }
    return true;
  }

  function randomType(state) {
    var n = state.random();
    if (typeof n !== 'number' || n < 0 || n >= 1) n = 0;
    return PIECE_TYPES[Math.floor(n * PIECE_TYPES.length)];
  }

  function spawnPiece(state) {
    var piece = {
      type: randomType(state),
      rotation: 0,
      x: SPAWN_X,
      y: SPAWN_Y
    };
    if (!isValid(state.board, piece)) {
      state.piece = null;
      state.status = 'gameover';
      return false;
    }
    state.piece = piece;
    return true;
  }

  function lockPiece(state) {
    var cells = pieceCells(state.piece);
    for (var i = 0; i < cells.length; i += 1) {
      var x = cells[i][0];
      var y = cells[i][1];
      if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
        state.board[y][x] = state.piece.type;
      }
    }
    state.piece = null;
  }

  function clearLines(state) {
    var kept = [];
    var cleared = 0;
    for (var r = 0; r < ROWS; r += 1) {
      var full = true;
      for (var c = 0; c < COLS; c += 1) {
        if (!state.board[r][c]) {
          full = false;
          break;
        }
      }
      if (full) cleared += 1;
      else kept.push(state.board[r]);
    }
    while (kept.length < ROWS) {
      var empty = [];
      for (var i = 0; i < COLS; i += 1) empty.push(0);
      kept.unshift(empty);
    }
    state.board = kept;
    if (cleared > 0) {
      var levelBefore = state.level;
      state.score += LINE_SCORES[cleared] * levelBefore;
      state.linesCleared += cleared;
      state.level = levelFromLines(state.linesCleared);
    }
    return cleared;
  }

  function settle(state) {
    lockPiece(state);
    clearLines(state);
    spawnPiece(state);
  }

  function tryShift(state, dx, dy) {
    if (state.status !== 'playing' || !state.piece) return false;
    var next = {
      type: state.piece.type,
      rotation: state.piece.rotation,
      x: state.piece.x + dx,
      y: state.piece.y + dy
    };
    if (!isValid(state.board, next)) return false;
    state.piece = next;
    return true;
  }

  function createGame(options) {
    var opts = options || {};
    return {
      status: 'idle',
      board: emptyBoard(),
      piece: null,
      score: 0,
      level: 1,
      linesCleared: 0,
      random: typeof opts.random === 'function' ? opts.random : Math.random
    };
  }

  function startGame(state) {
    state.board = emptyBoard();
    state.piece = null;
    state.score = 0;
    state.level = 1;
    state.linesCleared = 0;
    state.status = 'playing';
    spawnPiece(state);
    return state.status === 'playing';
  }

  function moveLeft(state) {
    return tryShift(state, -1, 0);
  }

  function moveRight(state) {
    return tryShift(state, 1, 0);
  }

  function rotate(state) {
    if (state.status !== 'playing' || !state.piece) return false;
    var next = {
      type: state.piece.type,
      rotation: (state.piece.rotation + 1) % 4,
      x: state.piece.x,
      y: state.piece.y
    };
    if (!isValid(state.board, next)) return false;
    state.piece = next;
    return true;
  }

  function softDrop(state) {
    if (state.status !== 'playing' || !state.piece) return false;
    if (tryShift(state, 0, 1)) return true;
    settle(state);
    return false;
  }

  function hardDrop(state) {
    if (state.status !== 'playing' || !state.piece) return false;
    while (tryShift(state, 0, 1)) {
      /* drop */
    }
    settle(state);
    return true;
  }

  function tick(state) {
    if (state.status !== 'playing' || !state.piece) return false;
    if (tryShift(state, 0, 1)) return true;
    settle(state);
    return false;
  }

  function pauseGame(state) {
    if (state.status !== 'playing') return false;
    state.status = 'paused';
    return true;
  }

  function resumeGame(state) {
    if (state.status !== 'paused') return false;
    state.status = 'playing';
    return true;
  }

  function togglePause(state) {
    if (state.status === 'playing') return pauseGame(state);
    if (state.status === 'paused') return resumeGame(state);
    return false;
  }

  var api = {
    COLS: COLS,
    ROWS: ROWS,
    PIECE_TYPES: PIECE_TYPES,
    LINE_SCORES: LINE_SCORES,
    SHAPES: SHAPES,
    createGame: createGame,
    startGame: startGame,
    moveLeft: moveLeft,
    moveRight: moveRight,
    rotate: rotate,
    softDrop: softDrop,
    hardDrop: hardDrop,
    tick: tick,
    pauseGame: pauseGame,
    resumeGame: resumeGame,
    togglePause: togglePause,
    gravityIntervalMs: gravityIntervalMs,
    pieceCells: pieceCells,
    cloneBoard: cloneBoard
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.TetrisEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

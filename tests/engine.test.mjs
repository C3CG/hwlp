import { createRequire } from 'node:module';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const engine = require('../js/engine.js');

function seqRandom(types) {
  let i = 0;
  return () => {
    const type = types[i % types.length];
    i += 1;
    const idx = engine.PIECE_TYPES.indexOf(type);
    return (idx + 0.01) / engine.PIECE_TYPES.length;
  };
}

function startWith(types) {
  const state = engine.createGame({ random: seqRandom(types) });
  engine.startGame(state);
  return state;
}

function fillRowExcept(board, row, exceptCols) {
  for (let c = 0; c < engine.COLS; c += 1) {
    if (!exceptCols.includes(c)) board[row][c] = 'X';
  }
}

function occupySpawn(board) {
  for (let r = 0; r < 4; r += 1) {
    for (let c = 1; c < engine.COLS; c += 1) {
      board[r][c] = 'X';
    }
  }
}

describe('board and pieces', () => {
  it('starts a 10x20 board with one of seven pieces and no overlap', () => {
    const state = startWith(['T']);
    assert.equal(state.board.length, 20);
    assert.equal(state.board[0].length, 10);
    assert.equal(state.status, 'playing');
    assert.ok(engine.PIECE_TYPES.includes(state.piece.type));
    const cells = engine.pieceCells(state.piece);
    assert.equal(cells.length, 4);
    for (const [x, y] of cells) {
      assert.ok(x >= 0 && x < 10 && y >= 0 && y < 20);
      assert.equal(state.board[y][x], 0);
    }
  });

  it('only generates the seven classic types', () => {
    const seen = new Set();
    for (let n = 0; n < 70; n += 1) {
      const type = engine.PIECE_TYPES[n % 7];
      const state = startWith([type]);
      seen.add(state.piece.type);
      assert.ok(engine.PIECE_TYPES.includes(state.piece.type));
    }
    assert.equal(seen.size, 7);
  });
});

describe('movement and rotation', () => {
  it('moves left and right when the target cells are free', () => {
    const state = startWith(['T']);
    const x0 = state.piece.x;
    assert.equal(engine.moveLeft(state), true);
    assert.equal(state.piece.x, x0 - 1);
    assert.equal(engine.moveRight(state), true);
    assert.equal(state.piece.x, x0);
  });

  it('keeps position when a move would leave the board or hit a locked cell', () => {
    const state = startWith(['O']);
    while (engine.moveLeft(state)) {
      /* slide to wall */
    }
    const xWall = state.piece.x;
    assert.equal(engine.moveLeft(state), false);
    assert.equal(state.piece.x, xWall);

    const blocked = startWith(['T']);
    const cells = engine.pieceCells(blocked.piece);
    const rightMost = Math.max(...cells.map(([x]) => x));
    for (const [, y] of cells) {
      if (rightMost + 1 < engine.COLS) blocked.board[y][rightMost + 1] = 'X';
    }
    const x0 = blocked.piece.x;
    assert.equal(engine.moveRight(blocked), false);
    assert.equal(blocked.piece.x, x0);
  });

  it('rotates clockwise when the next orientation is legal', () => {
    const state = startWith(['T']);
    const r0 = state.piece.rotation;
    assert.equal(engine.rotate(state), true);
    assert.equal(state.piece.rotation, (r0 + 1) % 4);
  });

  it('keeps orientation when rotation would collide or leave the board', () => {
    const state = startWith(['I']);
    while (engine.moveLeft(state)) {
      /* wall */
    }
    engine.rotate(state);
    const rAfterVertical = state.piece.rotation;
    const cells = engine.pieceCells(state.piece);
    for (const [x, y] of cells) {
      if (x + 1 < engine.COLS) state.board[y][x + 1] = 'X';
      if (x - 1 >= 0) state.board[y][x - 1] = 'X';
    }
    assert.equal(engine.rotate(state), false);
    assert.equal(state.piece.rotation, rAfterVertical);
  });
});

describe('drop, lock, score, level', () => {
  it('soft drop moves down one row and does not add score', () => {
    const state = startWith(['O']);
    const y0 = state.piece.y;
    assert.equal(engine.softDrop(state), true);
    assert.equal(state.piece.y, y0 + 1);
    assert.equal(state.score, 0);
  });

  it('soft drop on the floor locks and may spawn the next piece', () => {
    const state = startWith(['O', 'T']);
    while (engine.softDrop(state)) {
      /* fall */
    }
    assert.equal(state.score, 0);
    assert.equal(state.status, 'playing');
    assert.equal(state.piece.type, 'T');
    const locked = state.board.flat().filter(Boolean).length;
    assert.equal(locked, 4);
  });

  it('hard drop locks at the lowest legal row without adding drop score', () => {
    const state = startWith(['O', 'I']);
    engine.hardDrop(state);
    assert.equal(state.score, 0);
    assert.equal(state.piece.type, 'I');
    assert.equal(state.board[19][4], 'O');
    assert.equal(state.board[19][5], 'O');
  });

  it('clears one line and adds 100 times the pre-clear level', () => {
    const state = startWith(['I', 'T']);
    fillRowExcept(state.board, 19, [3, 4, 5, 6]);
    engine.hardDrop(state);
    assert.equal(state.score, 100);
    assert.equal(state.linesCleared, 1);
    assert.equal(state.level, 1);
    assert.equal(state.board[19].every((cell) => cell === 0), true);
  });

  it('clears two, three, and four lines with 300/500/800 times level', () => {
    const two = startWith(['O', 'T']);
    fillRowExcept(two.board, 18, [4, 5]);
    fillRowExcept(two.board, 19, [4, 5]);
    engine.hardDrop(two);
    assert.equal(two.score, 300);
    assert.equal(two.linesCleared, 2);

    const three = startWith(['J', 'T']);
    engine.rotate(three);
    const threeCellsBottom = [];
    const probe = startWith(['J']);
    engine.rotate(probe);
    while (engine.softDrop(probe)) {
      /* land */
    }
    for (let r = 0; r < engine.ROWS; r += 1) {
      if (probe.board[r].some(Boolean)) threeCellsBottom.push(r);
    }
    const threeRows = threeCellsBottom;
    const landed = startWith(['J']);
    engine.rotate(landed);
    engine.hardDrop(landed);
    const occupiedColsByRow = {};
    for (let r = 0; r < engine.ROWS; r += 1) {
      occupiedColsByRow[r] = [];
      for (let c = 0; c < engine.COLS; c += 1) {
        if (landed.board[r][c]) occupiedColsByRow[r].push(c);
      }
    }
    for (const r of threeRows) {
      fillRowExcept(three.board, r, occupiedColsByRow[r]);
    }
    engine.hardDrop(three);
    assert.equal(three.score, 500);
    assert.equal(three.linesCleared, 3);

    const four = startWith(['I', 'T']);
    engine.rotate(four);
    const fourLand = startWith(['I']);
    engine.rotate(fourLand);
    engine.hardDrop(fourLand);
    const fourRows = [];
    const fourColsByRow = {};
    for (let r = 0; r < engine.ROWS; r += 1) {
      fourColsByRow[r] = [];
      for (let c = 0; c < engine.COLS; c += 1) {
        if (fourLand.board[r][c]) {
          fourColsByRow[r].push(c);
          if (!fourRows.includes(r)) fourRows.push(r);
        }
      }
    }
    assert.equal(fourRows.length, 4);
    for (const r of fourRows) fillRowExcept(four.board, r, fourColsByRow[r]);
    engine.hardDrop(four);
    assert.equal(four.score, 800);
    assert.equal(four.linesCleared, 4);
  });

  it('scores with the pre-clear level, then levels up after the 10th line', () => {
    const state = startWith(['I', 'T']);
    state.linesCleared = 9;
    state.level = 1;
    fillRowExcept(state.board, 19, [3, 4, 5, 6]);
    const intervalBefore = engine.gravityIntervalMs(state.level);
    engine.hardDrop(state);
    assert.equal(state.score, 100);
    assert.equal(state.linesCleared, 10);
    assert.equal(state.level, 2);
    assert.ok(engine.gravityIntervalMs(state.level) < intervalBefore);
  });

  it('ends the game when the next spawn overlaps locked cells', () => {
    const state = startWith(['O', 'T']);
    occupySpawn(state.board);
    engine.hardDrop(state);
    assert.equal(state.status, 'gameover');
    assert.equal(state.piece, null);
  });
});

describe('status field and pause gate', () => {
  it('exposes status for the page and ignores actions unless playing', () => {
    const state = engine.createGame({ random: seqRandom(['T']) });
    assert.equal(state.status, 'idle');
    engine.startGame(state);
    assert.equal(state.status, 'playing');
    engine.pauseGame(state);
    assert.equal(state.status, 'paused');
    const x0 = state.piece.x;
    const y0 = state.piece.y;
    assert.equal(engine.moveLeft(state), false);
    assert.equal(engine.tick(state), false);
    assert.equal(state.piece.x, x0);
    assert.equal(state.piece.y, y0);
    engine.resumeGame(state);
    assert.equal(state.status, 'playing');
  });
});

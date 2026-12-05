'use strict';
// Bingo rules: card generation, win patterns ("coverings"), verification.
const { randomInt } = require('crypto');

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- 5x5 patterns (index = row*5+col, centre = 12 is the FREE space)
const row = r => [0, 1, 2, 3, 4].map(c => r * 5 + c);
const col = c => [0, 1, 2, 3, 4].map(r => r * 5 + c);
const D1 = [0, 6, 12, 18, 24], D2 = [4, 8, 12, 16, 20];
const ROWN = ['Row 1 (top)', 'Row 2', 'Row 3 (middle)', 'Row 4', 'Row 5 (bottom)'];
const COLN = ['Column B', 'Column I', 'Column N', 'Column G', 'Column O'];
const LINES = [...[0, 1, 2, 3, 4].map(r => ({ l: ROWN[r], c: row(r) })), ...[0, 1, 2, 3, 4].map(c => ({ l: COLN[c], c: col(c) })), { l: 'Diagonal \\', c: D1 }, { l: 'Diagonal /', c: D2 }];
const ROWS = LINES.slice(0, 5), COLS = LINES.slice(5, 10), DIAGS = LINES.slice(10);
const one = (l, c) => [{ l, c }];
const U = (...arrs) => [...new Set([].concat(...arrs))].sort((a, b) => a - b);

const P75 = [
  { id: 'line', name: 'Any Line', group: 'Lines', masks: LINES, need: 1 },
  { id: 'row', name: 'Horizontal Line', group: 'Lines', masks: ROWS, need: 1 },
  { id: 'col', name: 'Vertical Line', group: 'Lines', masks: COLS, need: 1 },
  { id: 'diag', name: 'Diagonal', group: 'Lines', masks: DIAGS, need: 1 },
  { id: 'two', name: 'Any Two Lines', group: 'Lines', masks: LINES, need: 2 },
  { id: 'three', name: 'Any Three Lines', group: 'Lines', masks: LINES, need: 3 },
  { id: 'rail', name: 'Railroad Tracks (cols I & G)', group: 'Lines', masks: one('Columns I & G', U(col(1), col(3))), need: 1 },
  { id: 'corners', name: 'Four Corners', group: 'Shapes', masks: one('Four corners', [0, 4, 20, 24]), need: 1 },
  { id: 'cornersc', name: 'Four Corners + Center', group: 'Shapes', masks: one('Corners + center', [0, 4, 12, 20, 24]), need: 1 },
  { id: 'stamp', name: 'Postage Stamp (any corner)', group: 'Shapes', masks: [{ l: 'Top-left stamp', c: [0, 1, 5, 6] }, { l: 'Top-right stamp', c: [3, 4, 8, 9] }, { l: 'Bottom-left stamp', c: [15, 16, 20, 21] }, { l: 'Bottom-right stamp', c: [18, 19, 23, 24] }], need: 1 },
  { id: 'frame', name: 'Picture Frame (outside edge)', group: 'Shapes', masks: one('Picture frame', U(row(0), row(4), col(0), col(4))), need: 1 },
  { id: 'inner', name: 'Inner Frame (small square)', group: 'Shapes', masks: one('Inner frame', [6, 7, 8, 11, 12, 13, 16, 17, 18]), need: 1 },
  { id: 'plus', name: 'Plus / Cross', group: 'Shapes', masks: one('Plus sign', U(row(2), col(2))), need: 1 },
  { id: 'x', name: 'Letter X', group: 'Shapes', masks: one('X', U(D1, D2)), need: 1 },
  { id: 'diamond', name: 'Diamond', group: 'Shapes', masks: one('Diamond', [2, 6, 8, 10, 12, 14, 16, 18, 22]), need: 1 },
  { id: 'checker', name: 'Checkerboard', group: 'Shapes', masks: one('Checkerboard', [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24]), need: 1 },
  { id: 'heart', name: 'Heart', group: 'Shapes', masks: one('Heart', [1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 22]), need: 1 },
  { id: 'hourglass', name: 'Hourglass', group: 'Shapes', masks: one('Hourglass', U(row(0), row(4), [6, 8, 12, 16, 18])), need: 1 },
  { id: 'bowtie', name: 'Bow Tie', group: 'Shapes', masks: one('Bow tie', U(col(0), col(4), [6, 8, 12, 16, 18])), need: 1 },
  { id: 'L', name: 'Letter L', group: 'Letters', masks: one('L', U(col(0), row(4))), need: 1 },
  { id: 'T', name: 'Letter T', group: 'Letters', masks: one('T', U(row(0), col(2))), need: 1 },
  { id: 'I', name: 'Letter I', group: 'Letters', masks: one('I', U(row(0), row(4), col(2))), need: 1 },
  { id: 'H', name: 'Letter H', group: 'Letters', masks: one('H', U(col(0), col(4), row(2))), need: 1 },
  { id: 'N', name: 'Letter N', group: 'Letters', masks: one('N', U(col(0), col(4), D1)), need: 1 },
  { id: 'Z', name: 'Letter Z', group: 'Letters', masks: one('Z', U(row(0), row(4), D2)), need: 1 },
  { id: 'U', name: 'Letter U', group: 'Letters', masks: one('U', U(col(0), col(4), row(4))), need: 1 },
  { id: 'C', name: 'Letter C', group: 'Letters', masks: one('C', U(col(0), row(0), row(4))), need: 1 },
  { id: 'blackout', name: 'Blackout / Full Cover', group: 'Full', masks: one('Full card', [...Array(25).keys()]), need: 1 },
];

// ---------- 90-ball tickets: 3 rows x 9 columns, 5 numbers a row (cells = row*9+col)
const r9 = r => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(c => r * 9 + c);
const ROWS9 = [{ l: 'Top line', c: r9(0) }, { l: 'Middle line', c: r9(1) }, { l: 'Bottom line', c: r9(2) }];
const P90 = [
  { id: 'line1', name: 'One Line (any)', group: 'Lines', masks: ROWS9, need: 1 },
  { id: 'line2', name: 'Two Lines', group: 'Lines', masks: ROWS9, need: 2 },
  { id: 'top', name: 'Top Line only', group: 'Lines', masks: [ROWS9[0]], need: 1 },
  { id: 'mid', name: 'Middle Line only', group: 'Lines', masks: [ROWS9[1]], need: 1 },
  { id: 'bot', name: 'Bottom Line only', group: 'Lines', masks: [ROWS9[2]], need: 1 },
  { id: 'house', name: 'Full House', group: 'Full', masks: one('Full house', [...Array(27).keys()]), need: 1 },
];

// ---------- card generation
const RANGES75 = [[1, 15], [16, 30], [31, 45], [46, 60], [61, 75]];
function gen75(free = true) {
  const cells = Array(25).fill(null);
  RANGES75.forEach(([lo, hi], c) => {
    const nums = shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, 5);
    for (let r = 0; r < 5; r++) cells[r * 5 + c] = nums[r];
  });
  if (free) cells[12] = null;
  return cells;
}
function gen90() {
  for (;;) {
    const cnt = Array(9).fill(1); let extra = 6;
    while (extra) { const c = randomInt(9); if (cnt[c] < 3) { cnt[c]++; extra--; } }
    const rows = [0, 0, 0], sel = [];
    for (let c = 0; c < 9; c++) { const rs = shuffle([0, 1, 2]).slice(0, cnt[c]).sort(); sel.push(rs); rs.forEach(r => rows[r]++); }
    if (!rows.every(x => x === 5)) continue;
    const cells = Array(27).fill(null);
    for (let c = 0; c < 9; c++) {
      const lo = c === 0 ? 1 : c * 10, hi = c === 8 ? 90 : c * 10 + 9;
      const nums = shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, cnt[c]).sort((a, b) => a - b);
      sel[c].forEach((r, i) => { cells[r * 9 + c] = nums[i]; });
    }
    return cells;
  }
}
function genCustom(items, free = true) {
  const pick = shuffle(items).slice(0, free ? 24 : 25);
  const cells = []; let k = 0;
  for (let i = 0; i < 25; i++) cells.push(free && i === 12 ? null : pick[k++]);
  return cells;
}

// ---------- evaluation
const covered = (v, called) => v === null || called.has(v);

function evalPattern(cells, pat, called) {
  const info = pat.masks.map(m => ({ m, miss: m.c.filter(i => !covered(cells[i], called)) }));
  const done = info.filter(x => x.miss.length === 0);
  if (done.length >= pat.need) {
    return { win: true, labels: done.map(x => x.m.l), cells: U(...done.map(x => x.m.c)) };
  }
  // how close? take the cheapest (need - done) unfinished masks
  const rest = info.filter(x => x.miss.length > 0).sort((a, b) => a.miss.length - b.miss.length).slice(0, pat.need - done.length);
  const missing = U(...rest.map(x => x.miss));
  return { win: false, missing, cells: U(...done.map(x => x.m.c), ...rest.map(x => x.m.c)) };
}

// pats: array of pattern objects. Returns {win, hits:[{id,name,labels,cells}], cells(union), closest}
function evalCard(cells, called, pats) {
  const hits = []; let closest = null;
  for (const pat of pats) {
    const r = evalPattern(cells, pat, called);
    if (r.win) hits.push({ id: pat.id, name: pat.name, labels: r.labels, cells: r.cells });
    else if (!closest || r.missing.length < closest.missing.length) closest = { id: pat.id, name: pat.name, missing: r.missing, cells: r.cells };
  }
  return { win: hits.length > 0, hits, cells: U(...hits.map(h => h.cells)), closest: hits.length ? null : closest };
}

// the call number (1-based) at which this card first satisfied any pattern; 0 if never
function firstWinCall(cells, order, pats) {
  const s = new Set();
  for (let k = 0; k < order.length; k++) { s.add(order[k]); if (evalCard(cells, s, pats).win) return k + 1; }
  return 0;
}

const letterOf = n => 'BINGO'[Math.min(4, Math.floor((n - 1) / 15))];

module.exports = { P75, P90, gen75, gen90, genCustom, evalCard, firstWinCall, letterOf, shuffle };

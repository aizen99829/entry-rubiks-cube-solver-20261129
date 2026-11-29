// solve.js — Rubik's Cube 3x3x3 solver (two-phase, Kociemba-style), Node.js only.
//
// Usage:
//   node solve.js            smoke check: solves a built-in example, prints moves, exits 0
//   node solve.js cube.txt   reads a 54-letter cube state, prints the solving moves
//   node solve.js <54 chars> solves the state given directly on the command line
//
// Input state: 54 letters, faces in order U R F D L B, 9 stickers each.
// Any six distinct letters work: a face is identified by its centre sticker.
// Output: one line, space-separated Singmaster moves (U U' U2 R ...).
// Applying the printed moves to the input state solves the cube.
'use strict';
const fs = require('fs');

const FACE = ['U', 'R', 'F', 'D', 'L', 'B'];

// Base clockwise quarter turns, cubie convention (Kociemba):
// new.cp[i] = old.cp[cp[i]], new.co[i] = (old.co[cp[i]] + co[i]) % 3, same for edges mod 2.
const BASE = [
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, // U
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2],
    ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, // R
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0],
    ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] }, // F
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, // D
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0],
    ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, // L
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1],
    ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] }, // B
];

function identityCubie() {
  return { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0],
           ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
}

function applyMove(c, m) {
  const ncp = new Array(8), nco = new Array(8), nep = new Array(12), neo = new Array(12);
  for (let i = 0; i < 8; i++) { ncp[i] = c.cp[m.cp[i]]; nco[i] = (c.co[m.cp[i]] + m.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { nep[i] = c.ep[m.ep[i]]; neo[i] = (c.eo[m.ep[i]] + m.eo[i]) % 2; }
  return { cp: ncp, co: nco, ep: nep, eo: neo };
}

function isSolved(c) {
  for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i] !== 0) return false;
  return true;
}

// The 18 moves: index = face * 3 + (0: 90 deg, 1: 180 deg, 2: 270 deg).
const MOVE_NAMES = [];
const MOVES18 = [];
for (let f = 0; f < 6; f++) {
  let cur = identityCubie();
  for (let p = 0; p < 3; p++) {
    cur = applyMove(cur, BASE[f]);
    MOVES18.push(cur);
    MOVE_NAMES.push(FACE[f] + (p === 0 ? '' : p === 1 ? '2' : "'"));
  }
}
// Phase-2 moves: U, U2, U', D, D2, D', R2, L2, F2, B2.
const P2 = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16];

// Facelet layout: U 0-8, R 9-17, F 18-26, D 27-35, L 36-44, B 45-53.
const cornerFacelet = [[8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
                       [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51]];
const cornerColor = [['U', 'R', 'F'], ['U', 'F', 'L'], ['U', 'L', 'B'], ['U', 'B', 'R'],
                     ['D', 'F', 'R'], ['D', 'L', 'F'], ['D', 'B', 'L'], ['D', 'R', 'B']];
const edgeFacelet = [[5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25],
                     [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14]];
const edgeColor = [['U', 'R'], ['U', 'F'], ['U', 'L'], ['U', 'B'], ['D', 'R'], ['D', 'F'],
                   ['D', 'L'], ['D', 'B'], ['F', 'R'], ['F', 'L'], ['B', 'L'], ['B', 'R']];

function cubieToFacelet(c) {
  // Centres never move, so start from the solved pattern and overwrite the rest.
  const f = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'.split('');
  for (let i = 0; i < 8; i++) {
    const j = c.cp[i], o = c.co[i];
    for (let k = 0; k < 3; k++) f[cornerFacelet[i][(k + o) % 3]] = cornerColor[j][k];
  }
  for (let i = 0; i < 12; i++) {
    const j = c.ep[i], o = c.eo[i];
    for (let k = 0; k < 2; k++) f[edgeFacelet[i][(k + o) % 2]] = edgeColor[j][k];
  }
  return f.join('');
}

function faceletToCubie(s) {
  const f = s.split('');
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) {
    const cols = [f[cornerFacelet[i][0]], f[cornerFacelet[i][1]], f[cornerFacelet[i][2]]];
    let j = -1;
    for (let t = 0; t < 8; t++) {
      const cc = cornerColor[t];
      if (cc.every((c) => cols.includes(c))) { j = t; break; }
    }
    if (j < 0) throw new Error('invalid corner at position ' + i);
    cp[i] = j;
    co[i] = cols.indexOf(cornerColor[j][0]);
  }
  for (let i = 0; i < 12; i++) {
    const cols = [f[edgeFacelet[i][0]], f[edgeFacelet[i][1]]];
    let j = -1;
    for (let t = 0; t < 12; t++) {
      const ec = edgeColor[t];
      if (ec.every((c) => cols.includes(c))) { j = t; break; }
    }
    if (j < 0) throw new Error('invalid edge at position ' + i);
    ep[i] = j;
    eo[i] = f[edgeFacelet[i][0]] === edgeColor[j][0] ? 0 : 1;
  }
  return { cp, co, ep, eo };
}

// ---------- coordinates ----------
// twist: corner orientation, 0..2186. flip: edge orientation, 0..2047.
// slice: which 4 of the 12 edge slots hold middle-slice edges, 0..494 (colex rank).
// cp: corner permutation, 0..40319. ep8: permutation of the 8 UD edges, 0..40319.
// sp: permutation of the 4 slice edges, 0..23.
function binom(n, k) {
  if (k < 0 || k > n) return 0;
  if (k > n - k) k = n - k;
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return r;
}

function getTwist(c) { let t = 0; for (let i = 0; i < 7; i++) t = t * 3 + c.co[i]; return t; }
function twistCubie(t) {
  const co = new Array(8).fill(0);
  let s = 0;
  for (let i = 6; i >= 0; i--) { co[i] = t % 3; s += co[i]; t = Math.floor(t / 3); }
  co[7] = (3 - (s % 3)) % 3;
  return { cp: [0, 1, 2, 3, 4, 5, 6, 7], co, ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: new Array(12).fill(0) };
}

function getFlip(c) { let f = 0; for (let i = 0; i < 11; i++) f = f * 2 + c.eo[i]; return f; }
function flipCubie(f) {
  const eo = new Array(12).fill(0);
  let s = 0;
  for (let i = 10; i >= 0; i--) { eo[i] = f & 1; s += eo[i]; f >>= 1; }
  eo[11] = s % 2;
  return { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: new Array(8).fill(0), ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo };
}

function getSlice(c) {
  // Colex rank of the 4 slice-edge slots, inverted so the solved state is 0.
  let idx = 0, j = 0;
  for (let i = 0; i < 12; i++) if (c.ep[i] >= 8) { idx += binom(i, j + 1); j++; }
  return 494 - idx;
}
function sliceCubie(s) {
  const pos = new Array(4);
  let rem = 494 - s;
  for (let j = 3; j >= 0; j--) {
    let p = j;
    while (binom(p + 1, j + 1) <= rem) p++;
    pos[j] = p;
    rem -= binom(p, j + 1);
  }
  const ep = new Array(12);
  let si = 0, ui = 0;
  for (let i = 0; i < 12; i++) {
    if (pos.includes(i)) ep[i] = 8 + si++;
    else ep[i] = ui++;
  }
  return { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: new Array(8).fill(0), ep, eo: new Array(12).fill(0) };
}

function permToIndex(p) {
  // Lehmer code: index of permutation p of 0..n-1.
  let idx = 0;
  const n = p.length;
  for (let i = 0; i < n; i++) {
    let c = 0;
    for (let j = i + 1; j < n; j++) if (p[j] < p[i]) c++;
    idx = idx * (n - i) + c;
  }
  return idx;
}
function indexToPerm(idx, n) {
  const digits = new Array(n);
  for (let i = n - 1; i >= 0; i--) { digits[i] = idx % (n - i); idx = Math.floor(idx / (n - i)); }
  const pool = [];
  for (let i = 0; i < n; i++) pool.push(i);
  return digits.map((d) => pool.splice(d, 1)[0]);
}

function getCP(c) { return permToIndex(c.cp); }
function cpCubie(idx) {
  return { cp: indexToPerm(idx, 8), co: new Array(8).fill(0),
           ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: new Array(12).fill(0) };
}
function getEP8(c) {
  const u = [];
  for (let i = 0; i < 12; i++) if (c.ep[i] < 8) u.push(c.ep[i]);
  return permToIndex(u);
}
function epCubie(idx) {
  const u = indexToPerm(idx, 8);
  const ep = u.concat([8, 9, 10, 11]);
  return { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: new Array(8).fill(0), ep, eo: new Array(12).fill(0) };
}
function getSP(c) {
  return permToIndex([c.ep[8] - 8, c.ep[9] - 8, c.ep[10] - 8, c.ep[11] - 8]);
}
function spCubie(idx) {
  const p = indexToPerm(idx, 4).map((v) => v + 8);
  const ep = [0, 1, 2, 3, 4, 5, 6, 7].concat(p);
  return { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: new Array(8).fill(0), ep, eo: new Array(12).fill(0) };
}

// ---------- move tables + pruning tables (built once, lazily) ----------
let twistMove, flipMove, sliceMove, cpMove, epMove, spMove;
let twistDist, flipSliceDist, cpDist, epDist, spDist;
let tablesReady = false;

function bfsPrune(size, nextOf, nMoves) {
  const dist = new Int8Array(size).fill(-1);
  const queue = new Int32Array(size);
  let head = 0, tail = 0;
  dist[0] = 0;
  queue[tail++] = 0;
  while (head < tail) {
    const s = queue[head++];
    const d = dist[s] + 1;
    for (let m = 0; m < nMoves; m++) {
      const ns = nextOf(s, m);
      if (dist[ns] < 0) { dist[ns] = d; queue[tail++] = ns; }
    }
  }
  return dist;
}

function buildTables() {
  if (tablesReady) return;
  twistMove = new Int32Array(2187 * 18);
  flipMove = new Int32Array(2048 * 18);
  sliceMove = new Int32Array(495 * 18);
  for (let t = 0; t < 2187; t++) {
    const c = twistCubie(t);
    for (let m = 0; m < 18; m++) twistMove[t * 18 + m] = getTwist(applyMove(c, MOVES18[m]));
  }
  for (let f = 0; f < 2048; f++) {
    const c = flipCubie(f);
    for (let m = 0; m < 18; m++) flipMove[f * 18 + m] = getFlip(applyMove(c, MOVES18[m]));
  }
  for (let s = 0; s < 495; s++) {
    const c = sliceCubie(s);
    for (let m = 0; m < 18; m++) sliceMove[s * 18 + m] = getSlice(applyMove(c, MOVES18[m]));
  }
  cpMove = new Int32Array(40320 * 10);
  epMove = new Int32Array(40320 * 10);
  spMove = new Int32Array(24 * 10);
  for (let i = 0; i < 40320; i++) {
    const cc = cpCubie(i), ec = epCubie(i);
    for (let k = 0; k < 10; k++) {
      cpMove[i * 10 + k] = getCP(applyMove(cc, MOVES18[P2[k]]));
      epMove[i * 10 + k] = getEP8(applyMove(ec, MOVES18[P2[k]]));
    }
  }
  for (let i = 0; i < 24; i++) {
    const c = spCubie(i);
    for (let k = 0; k < 10; k++) spMove[i * 10 + k] = getSP(applyMove(c, MOVES18[P2[k]]));
  }
  twistDist = bfsPrune(2187, (s, m) => twistMove[s * 18 + m], 18);
  // Combined flip+slice table: index = flip * 495 + slice (1,013,760 states).
  flipSliceDist = bfsPrune(2048 * 495, (s, m) => {
    const fl = (s / 495) | 0, sl = s % 495;
    return flipMove[fl * 18 + m] * 495 + sliceMove[sl * 18 + m];
  }, 18);
  cpDist = bfsPrune(40320, (s, k) => cpMove[s * 10 + k], 10);
  epDist = bfsPrune(40320, (s, k) => epMove[s * 10 + k], 10);
  spDist = bfsPrune(24, (s, k) => spMove[s * 10 + k], 10);
  tablesReady = true;
}

// ---------- two-phase search (IDA*) ----------
function dfs1(tw, fl, sl, depth, maxD, prevFace, path) {
  const h = Math.max(twistDist[tw], flipSliceDist[fl * 495 + sl]);
  if (h === 0) return true;
  if (depth + h > maxD) return false;
  for (let m = 0; m < 18; m++) {
    const f = (m / 3) | 0;
    if (f === prevFace) continue;
    // Opposite faces commute: only allow them in one order (smaller face first).
    if (prevFace >= 0 && (f + 3) % 6 === prevFace && f < prevFace) continue;
    path.push(m);
    if (dfs1(twistMove[tw * 18 + m], flipMove[fl * 18 + m], sliceMove[sl * 18 + m],
             depth + 1, maxD, f, path)) return true;
    path.pop();
  }
  return false;
}

function solvePhase1(c) {
  const tw = getTwist(c), fl = getFlip(c), sl = getSlice(c);
  for (let maxD = 0; maxD <= 14; maxD++) {
    const path = [];
    if (dfs1(tw, fl, sl, 0, maxD, -1, path)) return path;
  }
  throw new Error('phase 1 failed');
}

function dfs2(cp, ep, sp, depth, maxD, prevFace, path) {
  const h = Math.max(cpDist[cp], epDist[ep], spDist[sp]);
  if (h === 0) return true;
  if (depth + h > maxD) return false;
  for (let k = 0; k < 10; k++) {
    const m = P2[k], f = (m / 3) | 0;
    if (f === prevFace) continue;
    if (prevFace >= 0 && (f + 3) % 6 === prevFace && f < prevFace) continue;
    path.push(m);
    if (dfs2(cpMove[cp * 10 + k], epMove[ep * 10 + k], spMove[sp * 10 + k],
             depth + 1, maxD, f, path)) return true;
    path.pop();
  }
  return false;
}

function solvePhase2(c) {
  const cp = getCP(c), ep = getEP8(c), sp = getSP(c);
  for (let maxD = 0; maxD <= 20; maxD++) {
    const path = [];
    if (dfs2(cp, ep, sp, 0, maxD, -1, path)) return path;
  }
  throw new Error('phase 2 failed');
}

// Merge consecutive moves on the same face (R R -> R2, R R2 -> R', ...).
function simplify(moves) {
  const out = [];
  for (const m of moves) {
    const f = (m / 3) | 0, p = (m % 3) + 1; // quarter turns clockwise
    if (out.length && out[out.length - 1].f === f) {
      const top = out[out.length - 1];
      top.p = (top.p + p) % 4;
      if (top.p === 0) out.pop();
    } else {
      out.push({ f, p });
    }
  }
  return out.map((o) => o.f * 3 + (o.p - 1));
}

function solveCubie(c) {
  buildTables();
  const p1 = solvePhase1(c);
  let c2 = c;
  for (const m of p1) c2 = applyMove(c2, MOVES18[m]);
  const p2 = solvePhase2(c2);
  return simplify(p1.concat(p2));
}

// ---------- input / output ----------
// A state built by a single R turn: the smoke-check example (solved by R').
const EXAMPLE_STATE = 'UUFUUFUUFRRRRRRRRRFFDFFDFFDDDBDDBDDBLLLLLLLLLUBBUBBUBB';

function parseState(raw) {
  const s = raw.replace(/\s+/g, '').toUpperCase();
  if (s.length !== 54) throw new Error('cube.txt must hold exactly 54 letters, got ' + s.length);
  const centres = [s[4], s[13], s[22], s[31], s[40], s[49]];
  if (new Set(centres).size !== 6) throw new Error('the six centre stickers must all differ');
  const map = {};
  for (let i = 0; i < 6; i++) map[centres[i]] = FACE[i];
  let norm = '';
  for (const ch of s) {
    if (!(ch in map)) throw new Error('unknown sticker letter: ' + ch);
    norm += map[ch];
  }
  for (let i = 0; i < 6; i++) {
    let n = 0;
    for (const ch of norm) if (ch === FACE[i]) n++;
    if (n !== 9) throw new Error('face ' + FACE[i] + ' has ' + n + ' stickers, expected 9');
  }
  const c = faceletToCubie(norm);
  // Cube invariants: corner/edge parity must match, twists sum to 0 mod 3, flips to 0 mod 2.
  const parity = (arr) => {
    let inv = 0;
    for (let i = 0; i < arr.length; i++)
      for (let j = i + 1; j < arr.length; j++) if (arr[j] < arr[i]) inv++;
    return inv % 2;
  };
  if (parity(c.cp) !== parity(c.ep)) throw new Error('unsolvable state: corner/edge parity mismatch');
  if (c.co.reduce((a, b) => a + b, 0) % 3 !== 0) throw new Error('unsolvable state: corner twist sum');
  if (c.eo.reduce((a, b) => a + b, 0) % 2 !== 0) throw new Error('unsolvable state: edge flip sum');
  return c;
}

function solveState(raw) {
  return solveCubie(parseState(raw)).map((m) => MOVE_NAMES[m]);
}

function main() {
  try {
    run();
  } catch (err) {
    console.error('error: ' + err.message);
    process.exit(1);
  }
}

function run() {
  const arg = process.argv[2];
  let raw;
  if (arg && /^[A-Za-z]{54}$/.test(arg.replace(/\s+/g, ''))) {
    raw = arg;
  } else if (arg) {
    raw = fs.readFileSync(arg, 'utf8');
  } else if (fs.existsSync('cube.txt')) {
    raw = fs.readFileSync('cube.txt', 'utf8');
  } else {
    raw = EXAMPLE_STATE; // smoke check: no cube.txt yet, solve the built-in example
  }
  const moves = solveState(raw);
  console.log(moves.join(' '));
}

if (require.main === module) main();

module.exports = {
  solveState, solveCubie, parseState, faceletToCubie, cubieToFacelet,
  applyMove, identityCubie, isSolved, MOVES18, MOVE_NAMES, EXAMPLE_STATE, buildTables,
  getTwist, twistCubie, getFlip, flipCubie, getSlice, sliceCubie,
  getCP, cpCubie, getEP8, epCubie, getSP, spCubie, P2, solvePhase1, solvePhase2, simplify, main,
  tables: () => ({ twistMove, flipMove, sliceMove, cpMove, epMove, spMove,
                   twistDist, flipSliceDist, cpDist, epDist, spDist }),
};

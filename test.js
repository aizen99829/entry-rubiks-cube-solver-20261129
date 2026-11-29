// test.js — local checks for solve.js. Run: node test.js
'use strict';
const S = require('./solve.js');

let failures = 0;
function check(cond, msg) {
  if (!cond) { failures++; console.error('FAIL: ' + msg); }
  else console.log('ok: ' + msg);
}
function eqCubie(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function applySeq(c, moves) { for (const m of moves) c = S.applyMove(c, S.MOVES18[m]); return c; }
function nameToMove(name) { return S.MOVE_NAMES.indexOf(name); }

// 1. Every quarter turn applied 4x returns to solved.
for (let f = 0; f < 6; f++) {
  let c = S.identityCubie();
  for (let i = 0; i < 4; i++) c = S.applyMove(c, S.MOVES18[f * 3]);
  check(S.isSolved(c), '4x ' + 'URFDLB'[f] + ' = identity');
}

// 2. The commutator (R U R' U') has order 6.
{
  let c = S.identityCubie();
  const seq = ['R', 'U', "R'", "U'"].map(nameToMove);
  for (let i = 0; i < 6; i++) c = applySeq(c, seq);
  check(S.isSolved(c), "(R U R' U')^6 = identity");
}

// 3. Hand-computed facelet strings for single moves.
const R_STR = 'UUFUUFUUFRRRRRRRRRFFDFFDFFDDDBDDBDDBLLLLLLLLLUBBUBBUBB';
const U_STR = 'UUUUUUUUUBBBRRRRRRRRRFFFFFFDDDDDDDDDFFFLLLLLLLLLBBBBBB';
{
  const fromStr = S.faceletToCubie(R_STR);
  const fromMove = S.applyMove(S.identityCubie(), S.MOVES18[3]); // R
  check(eqCubie(fromStr, fromMove), 'R facelet string matches R move cube');
  const fromStrU = S.faceletToCubie(U_STR);
  const fromMoveU = S.applyMove(S.identityCubie(), S.MOVES18[0]); // U
  check(eqCubie(fromStrU, fromMoveU), 'U facelet string matches U move cube');
}

// 4. Round trip: render(parse(x)) == x for a scrambled state.
{
  let c = S.identityCubie();
  c = applySeq(c, ['R', 'U', 'F', "D'", "L2", "B'"].map(nameToMove));
  const s = S.cubieToFacelet(c);
  check(S.cubieToFacelet(S.faceletToCubie(s)) === s, 'render(parse(x)) == x');
}

// 5. Solve the single-R state: must be exactly R'.
{
  const moves = S.solveState(R_STR);
  check(moves.length === 1 && moves[0] === "R'", 'solve(R state) = R\' (got ' + moves.join(' ') + ')');
  const solved = applySeq(S.faceletToCubie(R_STR), moves.map(nameToMove));
  check(S.isSolved(solved), 'applying R\' solves the R state');
}

// 6. Solved cube -> empty solution.
check(S.solveState('UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB').length === 0,
  'solved cube -> empty solution');

// 7. Random scrambles: solve and verify by applying the solution.
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261129);
let maxLen = 0, totalLen = 0, maxMs = 0;
const N = 40;
for (let n = 0; n < N; n++) {
  let c = S.identityCubie();
  const scramble = [];
  for (let i = 0; i < 25; i++) {
    const m = Math.floor(rnd() * 18);
    scramble.push(m);
    c = S.applyMove(c, S.MOVES18[m]);
  }
  const state = S.cubieToFacelet(c);
  const t0 = Date.now();
  const moves = S.solveState(state);
  const ms = Date.now() - t0;
  const solved = applySeq(S.faceletToCubie(state), moves.map(nameToMove));
  if (!S.isSolved(solved)) { failures++; console.error('FAIL: random scramble ' + n + ' not solved'); }
  maxLen = Math.max(maxLen, moves.length);
  totalLen += moves.length;
  maxMs = Math.max(maxMs, ms);
  if (n < 3) console.log('  scramble ' + n + ': ' + moves.length + ' moves in ' + ms + 'ms');
}
console.log('random: ' + N + '/' + N + ' solved, avg len ' + (totalLen / N).toFixed(1) +
  ', max len ' + maxLen + ', max time ' + maxMs + 'ms');

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('ALL TESTS PASSED');

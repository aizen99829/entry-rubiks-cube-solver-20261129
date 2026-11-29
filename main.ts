// main.ts — batch entrypoint for the Rubik's Cube solver (make.fun).
//
// Grader contract: `node /bot/main.ts` reads every /input/<id>/cube.txt
// and writes /output/<id>/solution.txt. Plain JavaScript syntax only
// (no type annotations), so Node can run this .ts file directly.
//
//   MAKEFUN_INPUT_DIR  input root (default /input)
//   MAKEFUN_OUTPUT_DIR output root (default /output)
//
// No input directory (e.g. grader smoke check): solve the built-in
// example state, print the moves, exit 0.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const solver = require(path.join(path.dirname(fileURLToPath(import.meta.url)), 'solve.js'));

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || '/input';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function solveOne(raw) {
  const moves = solver.solveState(raw);
  return moves.join(' ');
}

function main() {
  if (!fs.existsSync(INPUT_DIR) || !fs.statSync(INPUT_DIR).isDirectory()) {
    // Smoke-check mode: no input at all — solve the built-in example.
    console.log(solveOne(solver.EXAMPLE_STATE));
    return;
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  // Batch mode: one instance per subdirectory of the input root.
  // A cube.txt directly in the input root counts as a single instance.
  let instances = fs.readdirSync(INPUT_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  const rootCube = path.join(INPUT_DIR, 'cube.txt');
  if (instances.length === 0 && fs.existsSync(rootCube)) instances = ['.'];

  let failed = 0;
  for (const id of instances) {
    const inDir = id === '.' ? INPUT_DIR : path.join(INPUT_DIR, id);
    const cubeFile = path.join(inDir, 'cube.txt');
    if (!fs.existsSync(cubeFile)) {
      console.error('skip ' + id + ': no cube.txt');
      failed++;
      continue;
    }
    try {
      const raw = fs.readFileSync(cubeFile, 'utf8');
      const solution = solveOne(raw);
      const outDir = id === '.' ? OUTPUT_DIR : path.join(OUTPUT_DIR, id);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'solution.txt'), solution + '\n');
      console.log(id + ': ' + (solution === '' ? '(already solved)' : solution));
    } catch (err) {
      console.error('error ' + id + ': ' + err.message);
      failed++;
    }
  }
  if (failed > 0) console.error(failed + ' instance(s) failed');
}

main();

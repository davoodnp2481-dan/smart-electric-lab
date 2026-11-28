import { solveCircuit } from '../src/engine.js';
let fail = 0;
const ok = (name, got, exp, tol) => { const p = Math.abs(got - exp) <= tol; if (!p) fail++; console.log(p ? 'PASS' : 'FAIL', name, got.toFixed(5), 'expected', exp); };
let s = solveCircuit(3, [{ k: 'V', a: 1, b: 0, v: 12, r: 1e-6 }, { k: 'R', a: 1, b: 2, r: 100 }, { k: 'R', a: 2, b: 0, r: 200 }]);
ok('voltage divider', s.V[2], 8, 1e-4);
s = solveCircuit(2, [{ k: 'V', a: 1, b: 0, v: 12, r: 0.5 }, { k: 'R', a: 1, b: 0, r: 100 }, { k: 'R', a: 1, b: 0, r: 100 }]);
ok('parallel+Rint current', -s.I[0], 12 / 50.5, 1e-6);
ok('terminal voltage', s.V[1], 12 - 0.5 * 12 / 50.5, 1e-6);
ok('power V*I', s.V[1] * s.I[1], s.V[1] ** 2 / 100, 1e-9);
s = solveCircuit(3, [{ k: 'V', a: 1, b: 0, v: 12, r: 0.3 }, { k: 'R', a: 1, b: 2, r: 470 }, { k: 'D', a: 2, b: 0 }]);
ok('LED current = series R current (KCL)', s.I[2], s.I[1], 1e-7); ok('LED Vf', s.V[2], 2.0, 0.35);
s = solveCircuit(3, [{ k: 'V', a: 1, b: 0, v: 12, r: 0.3 }, { k: 'R', a: 1, b: 2, r: 470 }, { k: 'D', a: 0, b: 2 }]);
ok('LED reverse', Math.abs(s.I[2]), 0, 1e-9);
s = solveCircuit(2, [{ k: 'V', a: 1, b: 0, v: 12, r: 0.3 }, { k: 'R', a: 1, b: 0, r: 1e9 }]);
ok('open circuit', Math.abs(s.I[0]), 0, 1e-6);
// باتری شناور (بدون زمین) + لامپ 28.8Ω
s = solveCircuit(3, [{ k: 'V', a: 1, b: 2, v: 1.5, r: .2 }, { k: 'R', a: 1, b: 2, r: 28.8 }]);
ok('floating battery current', s.I[1], 1.5 / 29, 1e-6);
// موتور در حالت قفل شده: I = V/(Ra+Rint)
s = solveCircuit(3, [{ k: 'V', a: 1, b: 2, v: 1.5, r: .2 }, { k: 'V', a: 1, b: 2, v: 0, r: 2 }]);
ok('stalled motor current', s.I[1], 1.5 / 2.2, 1e-6);
console.log(fail ? fail + ' FAILED' : 'ALL TESTS PASSED'); process.exit(fail ? 1 : 0);

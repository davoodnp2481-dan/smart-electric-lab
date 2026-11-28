import { solveCircuit } from '../src/engine.js';
// سیم 1.5mm² و 1m: اتصال کوتاه 100A باید در چند ثانیه (با شتاب ۱۵) به ذوب برسد
const TS = 15; let T = 25, t = 0; const A = 1.5e-6, L = 1, Cw = 1.3 * 8960 * A * L * 385, S = Math.PI * (2 * Math.sqrt(A / Math.PI) + .002) * L;
while (T < 1085 && t < 100) { const r = .0175 * L / 1.5 * (1 + .00393 * (T - 20)); const loss = 10 * S * (T - 25) + .5 * 5.67e-8 * S * ((T + 273) ** 4 - 298 ** 4); T += (200 * 200 * r - loss) / Cw * .01 * TS; t += .01; }
console.log('wire melts after', t.toFixed(2), 's @200A  T=', T.toFixed(0)); if (t >= 100) process.exit(1);
// 10A دائمی نباید سیم 1.5mm² را بسوزاند
T = 25; for (let k = 0; k < 60000; k++) { const r = .0175 / 1.5 * (1 + .00393 * (T - 20)); const loss = 10 * S * (T - 25) + .5 * 5.67e-8 * S * ((T + 273) ** 4 - 298 ** 4); T += (100 * r - loss) / Cw * .01 * TS; }
console.log('steady 10A wire T =', T.toFixed(0), '°C'); if (T > 100) process.exit(1);
// فیوز 3A: نباید در 3A بسوزد ولی در 6A بسوزد
const fuse = I => { let T = 25, t = 0; while (T < 230 && t < 3600) { T += (I * I * .04 * (1 + .0015 * (T - 25)) - .0028 * (T - 25)) / .02 * .001; t += .001; } return t; };
console.log('fuse 3A', fuse(3).toFixed(1), 's | 6A', fuse(6).toFixed(2), 's | 30A', fuse(30).toFixed(3), 's');
if (fuse(3) < 3600 || fuse(6) > 10) process.exit(1);
console.log('THERMAL OK');

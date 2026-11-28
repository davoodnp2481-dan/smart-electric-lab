// موتور محاسبات مدار (مستقل از گرافیک) - تحلیل گره‌ای MNA/Nodal + نیوتن-رافسون برای دیود
// گره 0 = زمین. عناصر: R{a,b,r}  V{a,b,v,r}(منبع واقعی نورتن)  D{a,b} (LED/دیود شاکلی)
export const LED_VT = 0.1, LED_IS = 0.02 / Math.exp(2 / 0.1); // Vf≈2V در 20mA
function gauss(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    const d = A[i][i] || 1e-30;
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / d; if (!f) continue;
      for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      b[r] -= f * b[i];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c];
    x[i] = s / (A[i][i] || 1e-30);
  }
  return x;
}
const diodeI = v => LED_IS * (Math.exp(Math.min(v / LED_VT, 40)) - 1);
export function solveCircuit(n, els) {
  const m = n - 1, V = new Array(n).fill(0), vd = els.map(() => 0);
  const nl = els.some(e => e.k === 'D');
  for (let it = 0; it < (nl ? 300 : 1); it++) {
    const A = Array.from({ length: m }, () => new Array(m).fill(0)), b = new Array(m).fill(0);
    const sg = (a, c, g) => {
      if (a > 0) A[a - 1][a - 1] += g;
      if (c > 0) A[c - 1][c - 1] += g;
      if (a > 0 && c > 0) { A[a - 1][c - 1] -= g; A[c - 1][a - 1] -= g; }
    };
    const si = (a, i) => { if (a > 0) b[a - 1] += i; };
    for (let i = 0; i < m; i++) A[i][i] += 1e-12; // gmin
    els.forEach((e, k) => {
      if (e.k === 'R') sg(e.a, e.b, 1 / e.r);
      else if (e.k === 'V') { sg(e.a, e.b, 1 / e.r); si(e.a, e.v / e.r); si(e.b, -e.v / e.r); }
      else {
        const ex = Math.exp(Math.min(vd[k] / LED_VT, 40));
        const gd = LED_IS / LED_VT * ex + 1e-12, ieq = diodeI(vd[k]) - gd * vd[k];
        sg(e.a, e.b, gd); si(e.a, -ieq); si(e.b, ieq);
      }
    });
    const x = gauss(A, b); let err = 0;
    for (let i = 1; i < n; i++) { err = Math.max(err, Math.abs(x[i - 1] - V[i])); V[i] = x[i - 1]; }
    els.forEach((e, k) => {
      if (e.k !== 'D') return;
      let nv = V[e.a] - V[e.b];
      if (nv > vd[k] + 0.3) nv = vd[k] + 0.3;
      if (nv < -60) nv = -60;
      err = Math.max(err, Math.abs(nv - vd[k])); vd[k] = nv;
    });
    if (err < 1e-9) break;
  }
  const I = els.map((e, k) => e.k === 'R' ? (V[e.a] - V[e.b]) / e.r
    : e.k === 'V' ? ((V[e.a] - V[e.b]) - e.v) / e.r : diodeI(V[e.a] - V[e.b]));
  return { V, I };
}

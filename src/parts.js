// کاتالوگ قطعات: هر قطعه مدل ۳بعدی + نقاط اتصال + مدل الکتریکی مستقل دارد.
// برای افزودن قطعه جدید فقط یک ورودی به DEFS اضافه کنید.
import * as THREE from 'three';
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .1, ...o });
const mesh = (geo, c, x = 0, y = 0, z = 0, o) => { const m = new THREE.Mesh(geo, M(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const box = (w, h, d, c, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, o);
const cyl = (r, h, c, x, y, z, o) => mesh(new THREE.CylinderGeometry(r, r, h, 24), c, x, y, z, o);
function screen(g, w, h, x, y, z, fs = 30) {
  const cv = document.createElement('canvas'); cv.width = 192; cv.height = 64;
  const t = new THREE.CanvasTexture(cv);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
  p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); g.add(p); let last = '';
  return txt => { if (txt === last) return; last = txt; const c = cv.getContext('2d'); c.fillStyle = '#bcd0a4'; c.fillRect(0, 0, 192, 64); c.fillStyle = '#111'; c.font = `bold ${fs}px monospace`; c.textAlign = 'center'; c.fillText(txt, 96, 42); t.needsUpdate = true; };
}
const OPEN = 1e9, CLOSED = .005;
const RES = [100, 220, 470, 1000];
export const CATS = ['برق ساختمان', 'ابزار اندازه‌گیری', 'حفاظتی'];
export const DEFS = {
  src: { name: 'منبع تغذیه DC (محدود به ۲۰A، Rint=0.3Ω)', cat: -1, terms: [[2.6, 2.8, 2.2], [3.8, 2.8, 2.2]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'],
    info: 'روی بدنه لمس کنید تا ولتاژ ۶/۱۲/۲۴ ولت تغییر کند. ترمینال راست = منفی (زمین مرجع).',
    init: () => ({ v: 12, on: false, sc: 1, read: '' }),
    build(g) { g.add(box(8, 2.4, 5.4, 0xcfd3d8, 0, 1.2, 0)); g.add(box(8.1, .3, 5.5, 0x8a929c, 0, 2.5, 0)); const d = screen(g, 4, 1.3, -1.6, 2.66, 0, 24); return s => d(s.read || (s.on ? '...' : 'OFF')); },
    els: (n, s) => s.on ? [{ k: 'V', a: n[0], b: n[1], v: s.v * s.sc, r: .3, main: 1 }, { k: 'R', a: n[1], b: 0, r: 1e-6 }]
      : [{ k: 'R', a: n[0], b: n[1], r: OPEN, main: 1 }, { k: 'R', a: n[1], b: 0, r: 1e-6 }],
    tap: s => { s.v = s.v === 12 ? 24 : s.v === 24 ? 6 : 12; },
    post: (s, vd, i) => { s.read = s.on ? `${vd.toFixed(1)}V ${(-i).toFixed(2)}A` : 'OFF'; } },
  lamp: { name: 'لامپ رشته‌ای ۱۲V / ۵W', cat: 0, icon: '💡', terms: [[-1.7, .45, 0], [1.7, .45, 0]],
    info: 'مقاومت رشته با دما تغییر می‌کند: سرد ≈۲Ω و گرم ≈۲۸٫۸Ω (جریان راه‌اندازی). روی ۲۴V می‌سوزد.',
    init: () => ({ T: 300, B: 0 }),
    build(g) { g.add(cyl(1.15, .6, 0xeeeeee, 0, .3, 0)); g.add(cyl(.5, .8, 0xb0a090, 0, 1, 0)); g.add(box(1.4, .15, .5, 0xcccccc, -1.2, .35, 0), box(1.4, .15, .5, 0xcccccc, 1.2, .35, 0));
      const bm = M(0xffffee, { transparent: true, opacity: .6, emissive: 0xffaa33, emissiveIntensity: 0 });
      const b = new THREE.Mesh(new THREE.SphereGeometry(.95, 24, 16), bm); b.position.y = 2.1; g.add(b);
      const L = new THREE.PointLight(0xffaa44, 0, 18); L.position.y = 2.2; g.add(L);
      return s => { const k = s.burnt ? 0 : s.B; bm.emissiveIntensity = k * 2.5; L.intensity = k * 35; bm.color.set(s.burnt ? 0x333333 : 0xffffee); } },
    els: (n, s) => [{ k: 'R', a: n[0], b: n[1], r: s.burnt ? OPEN : 28.8 * Math.pow(s.T / 2800, 1.2), main: 1 }],
    post(s, vd, i, dt) { const P = Math.abs(vd * i), Te = 300 + Math.min(P / 5, 4) * 2500; s.T += (Te - s.T) * (1 - Math.exp(-dt / .15)); s.B = Math.min(1.3, Math.pow((s.T - 300) / 2500, 2)); if (s.T > 3500) s.burnt = true; } },
  led: { name: 'لامپ LED قرمز', cat: 0, icon: '🔴', terms: [[-.8, .2, 0], [.8, .2, 0]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'],
    info: 'مدل شاکلی (Vf≈2V). پای چپ آند (+). بدون مقاومت محدودکننده (≥۴۷۰Ω روی ۱۲V) می‌سوزد و معکوس روشن نمی‌شود.',
    init: () => ({ B: 0 }),
    build(g) { g.add(cyl(.45, .4, 0xaa2222, 0, .2, 0)); const m = M(0xff2222, { transparent: true, opacity: .8, emissive: 0xff0000, emissiveIntensity: 0 }); const d = new THREE.Mesh(new THREE.SphereGeometry(.45, 16, 12), m); d.position.y = .75; g.add(d); g.add(box(1.6, .06, .08, 0xbbbbbb, 0, .2, 0)); return s => { m.emissiveIntensity = s.burnt ? 0 : s.B * 2; m.color.set(s.burnt ? 0x222222 : 0xff2222); }; },
    els: (n, s) => s.burnt ? [{ k: 'R', a: n[0], b: n[1], r: OPEN, main: 1 }] : [{ k: 'D', a: n[0], b: n[1], main: 1 }],
    post(s, vd, i) { s.B = Math.min(1.5, Math.max(0, i / .02)); if (i > .04) s.burnt = true; s.rev = vd < -.5; } },
  res: { name: 'مقاومت', cat: 0, icon: '▭', terms: [[-1.5, .4, 0], [1.5, .4, 0]], info: 'برای تغییر مقدار لمس کنید: ۱۰۰ / ۲۲۰ / ۴۷۰ / ۱۰۰۰ اهم. توان مجاز ۰٫۲۵W.',
    init: () => ({ i: 2, burnt: false }), build(g) { g.add(box(2, .5, .7, 0xd9c9a0, 0, .4, 0)); g.add(box(.2, .52, .72, 0x7a3b1a, -.5, .4, 0), box(.2, .52, .72, 0x7a3b1a, 0, .4, 0), box(.2, .52, .72, 0xcc2222, .5, .4, 0)); return () => { }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: n[1], r: s.burnt ? OPEN : RES[s.i], main: 1 }], tap: s => { s.i = (s.i + 1) % 4; },
    post(s, vd, i) { if (vd * i > .25) s.burnt = true; } },
  sw1: { name: 'کلید یک‌پل', cat: 0, icon: '🔲', terms: [[-1.8, .45, 0], [1.8, .45, 0]], info: 'لمس = تغییر وضعیت. بسته: ۵mΩ، باز: مدار باز.',
    init: () => ({ on: false }), build(g) { g.add(box(2.6, .5, 2.4, 0xf2f2f2, 0, .25, 0)); const r = box(1.1, .35, 1.6, 0xe0e0e0, 0, .65, 0); g.add(r); return s => { r.rotation.z = s.on ? -.18 : .18; }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: n[1], r: s.on ? CLOSED : OPEN, main: 1 }], tap: s => { s.on = !s.on; } },
  sw2: { name: 'کلید تبدیل (SPDT)', cat: 0, icon: '🔀', terms: [[-1.8, .45, 0], [1.8, .45, -.9], [1.8, .45, .9]], info: 'ترمینال چپ مشترک است؛ لمس = اتصال به ترمینال بالا یا پایین.',
    init: () => ({ pos: 0 }), build(g) { g.add(box(2.6, .5, 2.6, 0xf2f2f2, 0, .25, 0)); const r = box(1.1, .35, 1.6, 0xdde6ff, 0, .65, 0); g.add(r); return s => { r.rotation.z = s.pos ? -.18 : .18; }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: s.pos ? n[2] : n[1], r: CLOSED, main: 1 }, { k: 'R', a: n[0], b: s.pos ? n[1] : n[2], r: OPEN }], tap: s => { s.pos ^= 1; } },
  tblock: { name: 'ترمینال ۴تایی', cat: 0, icon: '▦', terms: [[-1.5, .6, 0], [-.5, .6, 0], [.5, .6, 0], [1.5, .6, 0]], info: 'هر چهار پیچ داخلی به هم متصل‌اند (شینه مشترک).',
    build(g) { g.add(box(4.4, .7, 1.5, 0x9aa0a8, 0, .35, 0)); return () => { }; },
    els: n => [1, 2, 3].map(j => ({ k: 'R', a: n[0], b: n[j], r: .001 })) },
  ammeter: { name: 'آمپرمتر (مقاومت داخلی ۰٫۰۱Ω)', cat: 1, icon: '🅐', terms: [[-1.9, .6, 0], [1.9, .6, 0]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'], info: 'باید سری بسته شود. اگر موازی بسته شود تقریباً اتصال کوتاه ایجاد می‌کند!',
    init: () => ({ read: '0.000A' }), build(g) { g.add(box(3.4, 1, 2.2, 0xd8a400, 0, .5, 0)); const d = screen(g, 2.4, .9, 0, 1.02, 0, 30); return s => d(s.read); },
    els: n => [{ k: 'R', a: n[0], b: n[1], r: .01, main: 1 }], post: (s, vd, i) => { s.read = i.toFixed(3) + 'A'; } },
  voltmeter: { name: 'ولت‌متر (۱۰MΩ)', cat: 1, icon: '🅥', terms: [[-1.9, .6, 0], [1.9, .6, 0]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'], info: 'باید موازی بسته شود. ترمینال چپ مثبت است؛ اتصال معکوس ولتاژ منفی نشان می‌دهد.',
    init: () => ({ read: '0.00V' }), build(g) { g.add(box(3.4, 1, 2.2, 0x2f9e5b, 0, .5, 0)); const d = screen(g, 2.4, .9, 0, 1.02, 0, 30); return s => d(s.read); },
    els: n => [{ k: 'R', a: n[0], b: n[1], r: 1e7, main: 1 }], post: (s, vd) => { s.read = vd.toFixed(2) + 'V'; } },
  fuse: { name: 'فیوز شیشه‌ای ۳A', cat: 2, icon: '🧪', terms: [[-1.9, .55, 0], [1.9, .55, 0]], info: 'منحنی I²t: جریان بالاتر از ۳A گرما جمع می‌کند و می‌سوزد. لمس = تعویض فیوز.',
    init: () => ({ heat: 0, blown: false }),
    build(g) { const t = cyl(.35, 2.6, 0xdff3ff, 0, .55, 0, { transparent: true, opacity: .6 }); t.rotation.z = Math.PI / 2; g.add(t); const c1 = cyl(.4, .5, 0xb8b8b8, -1.3, .55, 0), c2 = cyl(.4, .5, 0xb8b8b8, 1.3, .55, 0); c1.rotation.z = c2.rotation.z = Math.PI / 2; g.add(c1, c2); const w = box(2, .04, .04, 0xdddddd, 0, .55, 0); g.add(w); return s => { w.material.color.set(s.blown ? 0x222222 : 0xdddddd); w.visible = !s.blown || true; t.material.color.set(s.blown ? 0x555555 : 0xdff3ff); }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: n[1], r: s.blown ? OPEN : .02, main: 1 }],
    tap: s => { s.blown = false; s.heat = 0; },
    post(s, vd, i, dt) { const r = i * i / 9; s.heat = Math.max(0, s.heat + (r - 1) * dt); if (s.heat > 1) s.blown = true; } },
  mcb: { name: 'کلید مینیاتوری B6 تک‌پل', cat: 2, icon: '🔌', terms: [[-1.9, 1, 0], [1.9, 1, 0]], info: 'مشخصه B: حرارتی برای اضافه‌بار و مغناطیسی فوری بالای ۱۸A. لمس = وصل/قطع/ریست.',
    init: () => ({ on: false, tr: false, heat: 0 }),
    build(g) { g.add(box(3, 2, 1.6, 0xf0f0f0, 0, 1, 0)); const l = box(.6, .8, .5, 0x2266dd, 0, 2.2, 0); g.add(l); return s => { l.rotation.z = s.on ? -.35 : .35; l.material.color.set(s.tr ? 0xdd2222 : 0x2266dd); }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: n[1], r: s.on && !s.tr ? .01 : OPEN, main: 1 }],
    tap: s => { if (s.tr) { s.tr = false; s.heat = 0; } else s.on = !s.on; },
    post(s, vd, i, dt) { if (!s.on) return; const r = i * i / 36; s.heat = Math.max(0, s.heat + (r - 1) * dt); if (Math.abs(i) > 18 || s.heat > 3) { s.tr = true; s.on = false; } } },
};

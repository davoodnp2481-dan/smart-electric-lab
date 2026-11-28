// کاتالوگ قطعات: مدل ۳بعدی + نقاط اتصال + مدل الکتریکی و حرارتی مستقل. افزودن قطعه = افزودن یک ورودی به DEFS.
import * as THREE from 'three';
export const TS = 15, TA = 25; // TS: شتاب زمانی فقط برای اجسام کندگرم (سیم، مقاومت، باتری، موتور)
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .1, ...o });
const mesh = (geo, c, x = 0, y = 0, z = 0, o) => { const m = new THREE.Mesh(geo, M(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const box = (w, h, d, c, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, o);
const cyl = (r, h, c, x, y, z, o) => mesh(new THREE.CylinderGeometry(r, r, h, 24), c, x, y, z, o);
const cylx = (r, l, c, x, y, z, o) => { const m = cyl(r, l, c, x, y, z, o); m.rotation.z = Math.PI / 2; return m; };
const tube = (pts, r, c) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), 12, r, 6), c, 0, 0, 0, { metalness: .8 });
let _glow; export const GLOW = () => { if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return _glow = new THREE.CanvasTexture(c); };
// رنگ تابش جسم سیاه تقریبی بر حسب دمای مطلق (K)
export const bbColor = T => { const t = cl((T - 800) / 2000); return new THREE.Color(1, .12 + .83 * Math.pow(t, 1.3), .85 * Math.pow(t, 2.6)); };
function screen(g, w, h, x, y, z, fs = 30) {
  const cv = document.createElement('canvas'); cv.width = 192; cv.height = 64; const t = new THREE.CanvasTexture(cv);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); g.add(p); let last = '';
  return txt => { if (txt === last) return; last = txt; const c = cv.getContext('2d'); c.fillStyle = '#b9cf9e'; c.fillRect(0, 0, 192, 64); c.fillStyle = '#10150c'; c.font = `bold ${fs}px monospace`; c.textAlign = 'center'; c.fillText(txt, 96, 42); t.needsUpdate = true; };
}
function txt(g, text, w, h, x, y, z, bg, fg, fs = 64) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w); const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = fg; c.font = `bold ${fs}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cv.width / 2, cv.height / 2);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) })); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); g.add(p); return p;
}
const OPEN = 1e9, CLOSED = .005, RES = [100, 220, 470, 1000], BANDS = [[1, 0, 1], [2, 2, 1], [4, 7, 1], [1, 0, 2]];
const BC = [0x000000, 0x7a3b1a, 0xd02020, 0xf08010, 0xeedd10, 0x28a028, 0x2030d0, 0x8830b8, 0x888888, 0xffffff];
export const CATS = ['برق ساختمان', 'ابزار اندازه‌گیری', 'حفاظتی', 'کارگاه اختراع'];
const rocker = (g, n) => { const rk = new THREE.Group(); rk.position.set(0, .8, 0); rk.add(box(1.3, .45, 1.7, 0xffffff, 0, 0, 0), box(1.0, .02, .12, 0x999999, 0, .24, .45)); g.add(rk); return rk; };
export const DEFS = {
  src: { name: 'منبع تغذیه رومیزی (قابل تنظیم)', cat: -1, terms: [[2.6, 2.9, 2.2], [3.8, 2.9, 2.2]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'],
    info: 'ولتاژ و حد جریان را از «تجهیزات ← منبع تغذیه» تنظیم کنید. ترمینال سیاه (راست) منفی و مرجع زمین است. Rint=0.1Ω.',
    init: () => ({ v: 12, lim: 20, on: false, sc: 1, read: '' }),
    build(g) {
      g.add(box(8, 2.6, 5.4, 0xd7dbe0, 0, 1.3, 0, { roughness: .4 }), box(8.05, .15, 5.45, 0x59616d, 0, 2.65, 0));
      for (let k = 0; k < 7; k++) g.add(box(.1, 1.3, .18, 0x30353c, -4.02, 1.3, -2 + k * .66));
      g.add(box(4.3, .06, 1.6, 0x111418, -1.3, 2.74, -1.3)); const d = screen(g, 4, 1.3, -1.3, 2.78, -1.3, 22);
      const mk = x => { const k = new THREE.Group(); k.position.set(x, 2.75, -1.3); k.add(cyl(.55, .5, 0x22262c, 0, .25, 0), box(.1, .1, .55, 0xffffff, 0, .52, -.2)); g.add(k); return k; };
      const kv = mk(2.0), ki = mk(3.5);
      const led = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 8), new THREE.MeshStandardMaterial({ color: 0x114411, emissive: 0x00ff44, emissiveIntensity: 0 })); led.position.set(-3.2, 2.8, 1.9); g.add(led);
      return s => { d(s.read || (s.on ? '...' : 'OFF')); kv.rotation.y = 2.4 - s.v / 48 * 4.8; ki.rotation.y = 2.4 - Math.log(s.lim / .5) / Math.log(200) * 4.8; led.material.emissiveIntensity = s.on ? 2 : 0; }; },
    els: (n, s) => s.on ? [{ k: 'V', a: n[0], b: n[1], v: s.v * s.sc, r: .1, main: 1 }, { k: 'R', a: n[1], b: 0, r: 1e-6 }] : [{ k: 'R', a: n[0], b: n[1], r: OPEN, main: 1 }, { k: 'R', a: n[1], b: 0, r: 1e-6 }],
    post: (s, vd, i) => { s.read = s.on ? `${vd.toFixed(1)}V ${(-i).toFixed(2)}A` : 'OFF'; } },
  lamp: { name: 'لامپ رشته‌ای ۱۲V / ۵W (تنگستن)', cat: 0, icon: '💡', terms: [[-2.5, 2.15, -.7], [-2.5, 2.15, .7]],
    info: 'رشته‌ی تنگستن: R∝T^1.2 (سرد ≈۲Ω، گرم ≈۲۸٫۸Ω → جریان راه‌اندازی). تابش طبق استفان-بولتزمن (∝T⁴). روی ولتاژ بالا می‌سوزد.',
    init: () => ({ T: 300, B: 0 }),
    build(g) {
      g.add(box(2.4, 2, 2.4, 0xf3f1ea, -2, 1, 0), cylx(.75, .6, 0x222222, -.75, 1.3, 0), cylx(.6, 1.5, 0xc9a24a, -.2, 1.3, 0, { metalness: .9, roughness: .3 }));
      for (let k = 0; k < 4; k++) { const r = mesh(new THREE.TorusGeometry(.6, .07, 8, 24), 0xb08a38, -.8 + k * .3, 1.3, 0, { metalness: .9 }); r.rotation.y = Math.PI / 2; g.add(r); }
      g.add(cylx(.13, 1.65, 0xdfefff, 1.375, 1.3, 0, { transparent: true, opacity: .6 }), tube([[2.2, 1.3, 0], [2.8, 1.3, -.45], [3.2, 1.3, -.65]], .03, 0x999999), tube([[2.2, 1.3, 0], [2.8, 1.3, .45], [3.2, 1.3, .65]], .03, 0x999999));
      const prof = [[.58, 0], [.62, .4], [.8, .9], [1.15, 1.5], [1.45, 2.2], [1.55, 2.9], [1.4, 3.6], [1.0, 4.1], [.4, 4.35], [0, 4.4]].map(q => new THREE.Vector2(...q));
      const gm = new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: .22, roughness: .05, metalness: 0, side: THREE.DoubleSide, depthWrite: false, emissive: 0xff9933, emissiveIntensity: 0 });
      const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), gm); glass.rotation.z = -Math.PI / 2; glass.position.set(.55, 1.3, 0); g.add(glass);
      const pts = [], N = 240; for (let i = 0; i <= N; i++) { const t = i / N, a = t * 40 * Math.PI; pts.push(new THREE.Vector3(3.2 + .09 * Math.cos(a), 1.3 + .09 * Math.sin(a), -.65 + 1.3 * t)); }
      const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 480, .022, 5), new THREE.MeshStandardMaterial({ color: 0x555555, metalness: .8, roughness: .4 })); g.add(coil);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: 0xffaa55, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.set(3.2, 1.8, 0); halo.raycast = () => { }; g.add(halo);
      const L = new THREE.PointLight(0xffaa55, 0, 26); L.position.set(3.2, 3.2, 0); g.add(L);
      return s => { const k = s.burnt ? 0 : Math.pow(s.T / 2800, 4), c = bbColor(s.T);
        coil.material.emissive.copy(c); coil.material.emissiveIntensity = Math.min(3, k * 3.2); coil.material.color.set(s.burnt ? 0x222222 : 0x555555);
        halo.material.opacity = Math.min(1, k * .9); halo.material.color.copy(c); halo.scale.setScalar(2 + 4 * Math.min(1.3, k));
        L.intensity = k * 45; L.color.copy(c); gm.emissiveIntensity = k * .5; gm.color.set(s.burnt ? 0x887766 : 0xe8f4ff); gm.opacity = s.burnt ? .5 : .22; }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: n[1], r: s.burnt ? OPEN : 28.8 * Math.pow(s.T / 2800, 1.2), main: 1 }],
    post(s, vd, i, dt) { const P = Math.abs(vd * i), rad = T => 5 * (T ** 4 - 300 ** 4) / (2800 ** 4 - 300 ** 4);
      s.T = Math.max(300, s.T + (P - rad(s.T)) / .0008 * dt); s.B = s.T > 700 ? Math.pow(s.T / 2800, 4) : 0; if (s.T > 3500) s.burnt = true; } },
  led: { name: 'لامپ LED قرمز ۵mm', cat: 0, icon: '🔴', terms: [[-.8, .2, 0], [.8, .2, 0]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'],
    info: 'مدل شاکلی (Vf≈2V) + مدل حرارتی پیوند. پای چپ آند (+). بدون مقاومت محدودکننده می‌سوزد؛ قطبیت معکوس روشن نمی‌شود.',
    init: () => ({ B: 0, T: 25 }),
    build(g) {
      g.add(cyl(.6, .1, 0xcc2222, 0, .45, 0), tube([[-.25, .45, 0], [-.25, .2, 0], [-.8, .2, 0]], .05, 0xd0d0d0), tube([[.25, .45, 0], [.25, .2, 0], [.8, .2, 0]], .05, 0xd0d0d0), cyl(.07, .55, 0xaaaaaa, -.2, .85, 0), cyl(.12, .3, 0xaaaaaa, .2, .8, 0));
      const em = new THREE.MeshStandardMaterial({ color: 0xff2222, transparent: true, opacity: .75, emissive: 0xff0000, emissiveIntensity: 0, roughness: .1 });
      const b = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .6, 24), em); b.position.y = .8; const d = new THREE.Mesh(new THREE.SphereGeometry(.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), em); d.position.y = 1.1; g.add(b, d);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(), color: 0xff3322, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.y = 1.1; halo.raycast = () => { }; g.add(halo);
      const L = new THREE.PointLight(0xff3322, 0, 12); L.position.y = 1.6; g.add(L);
      return s => { em.emissiveIntensity = s.burnt ? 0 : s.B * 1.8; em.color.set(s.burnt ? 0x222222 : 0xff2222); em.opacity = s.burnt ? .95 : .75; halo.material.opacity = s.burnt ? 0 : Math.min(1, s.B * .7); halo.scale.setScalar(1.5 + s.B * 1.5); L.intensity = s.burnt ? 0 : s.B * 6; }; },
    els: (n, s) => s.burnt ? [{ k: 'R', a: n[0], b: n[1], r: OPEN, main: 1 }] : [{ k: 'D', a: n[0], b: n[1], main: 1 }],
    post(s, vd, i, dt) { s.B = Math.min(1.4, Math.max(0, (i / .02) / (1 + i / .08))); s.T += (Math.max(0, vd * i) - (s.T - TA) / 400) / .002 * dt; if (s.T > 160) s.burnt = true; s.rev = vd < -.5; } },
  res: { name: 'مقاومت کربنی ¼W', cat: 0, icon: '▭', terms: [[-1.5, .45, 0], [1.5, .45, 0]], info: 'لمس = تغییر مقدار (۱۰۰/۲۲۰/۴۷۰/۱۰۰۰Ω) با نوار رنگی واقعی. توان بیش از ۰٫۲۵W دمایش را بالا می‌برد و می‌سوزد.',
    init: () => ({ i: 2, T: 25 }),
    build(g) {
      const body = cylx(.27, 1.2, 0xd9c8a0, 0, .45, 0, { roughness: .8 }); g.add(body, cylx(.34, .3, 0xd9c8a0, -.6, .45, 0, { roughness: .8 }), cylx(.34, .3, 0xd9c8a0, .6, .45, 0, { roughness: .8 }), cylx(.05, .75, 0xbfc3c8, -1.12, .45, 0, { metalness: .9 }), cylx(.05, .75, 0xbfc3c8, 1.12, .45, 0, { metalness: .9 }));
      const bands = [-.45, -.22, .01, .4].map(x => { const b = cylx(.3, .1, 0, x, .45, 0); g.add(b); return b; });
      return s => { const bd = BANDS[s.i]; [BC[bd[0]], BC[bd[1]], BC[bd[2]], 0xd4af37].forEach((c, k) => bands[k].material.color.set(c));
        const h = cl((s.T - 25) / 325); body.material.color.set(s.burnt ? 0x1a1410 : 0xd9c8a0).lerp(new THREE.Color(0x2a1a10), s.burnt ? 0 : h * .8); body.material.emissive.setRGB(cl((s.T - 200) / 200) * .8, cl((s.T - 250) / 300) * .2, 0); }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: n[1], r: s.burnt ? OPEN : RES[s.i], main: 1 }], tap: s => { s.i = (s.i + 1) % 4; },
    post(s, vd, i, dt) { s.T += (vd * i - (s.T - TA) / 400) / .05 * dt * TS; if (s.T > 350) s.burnt = true; } },
  sw1: { name: 'کلید یک‌پل', cat: 0, icon: '🔲', terms: [[-1.8, .5, 0], [1.8, .5, 0]], info: 'لمس = تغییر وضعیت (انیمیشن راکر). بسته: ۵mΩ، باز: مدار باز.',
    init: () => ({ on: false, va: .22 }),
    build(g) { g.add(box(3, .5, 2.8, 0xf5f5f0, 0, .25, 0), box(2.2, .1, 2, 0xe8e8e0, 0, .55, 0), box(.8, .4, .9, 0xb87333, -1.8, .25, 0, { metalness: .8 }), box(.8, .4, .9, 0xb87333, 1.8, .25, 0, { metalness: .8 })); const rk = rocker(g); return s => { s.va += ((s.on ? -.25 : .25) - s.va) * .35; rk.rotation.z = s.va; }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: n[1], r: s.on ? CLOSED : OPEN, main: 1 }], tap: s => { s.on = !s.on; } },
  sw2: { name: 'کلید تبدیل (SPDT)', cat: 0, icon: '🔀', terms: [[-1.8, .5, 0], [1.8, .5, -.9], [1.8, .5, .9]], info: 'ترمینال چپ مشترک است؛ لمس = اتصال به ترمینال بالا یا پایین.',
    init: () => ({ pos: 0, va: .22 }),
    build(g) { g.add(box(3, .5, 2.8, 0xf2f6ff, 0, .25, 0), box(2.2, .1, 2, 0xdfe6f5, 0, .55, 0), box(.8, .4, .9, 0xb87333, -1.8, .25, 0, { metalness: .8 }), box(.8, .4, .7, 0xb87333, 1.8, .25, -.9, { metalness: .8 }), box(.8, .4, .7, 0xb87333, 1.8, .25, .9, { metalness: .8 })); const rk = rocker(g); return s => { s.va += ((s.pos ? -.25 : .25) - s.va) * .35; rk.rotation.z = s.va; }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: s.pos ? n[2] : n[1], r: CLOSED, main: 1 }, { k: 'R', a: n[0], b: s.pos ? n[1] : n[2], r: OPEN }], tap: s => { s.pos ^= 1; } },
  tblock: { name: 'ترمینال ۴تایی پیچی', cat: 0, icon: '▦', terms: [[-1.5, .95, 0], [-.5, .95, 0], [.5, .95, 0], [1.5, .95, 0]], info: 'هر چهار پیچ داخلی با شینه‌ی مسی به هم متصل‌اند.',
    build(g) { g.add(box(4.4, .8, 1.6, 0x8f959c, 0, .4, 0), box(3.4, .1, .5, 0xc9a24a, 0, .82, 0, { metalness: .9 })); [-1, 0, 1].forEach(x => g.add(box(.08, .9, 1.6, 0x6b7179, x, .45, 0))); return () => { }; },
    els: n => [1, 2, 3].map(j => ({ k: 'R', a: n[0], b: n[j], r: .001 })) },
  ammeter: { name: 'آمپرمتر دیجیتال (۰٫۰۱Ω)', cat: 1, icon: '🅐', terms: [[-2.1, .9, 0], [2.1, .9, 0]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'], info: 'باید سری بسته شود. اگر موازی بسته شود تقریباً اتصال کوتاه است!',
    init: () => ({ read: '0.000A' }), build(g) { g.add(box(3.6, 1.1, 2.6, 0xd8a400, 0, .55, 0), box(2.7, .1, 1.2, 0x15181c, 0, 1.12, -.4), cyl(.45, .25, 0x1c1c1f, 0, 1.22, .75)); txt(g, 'A', .7, .6, 1.2, 1.11, .75, '#d8a400', '#111'); const d = screen(g, 2.5, 1, 0, 1.19, -.4, 30); return s => d(s.read); },
    els: n => [{ k: 'R', a: n[0], b: n[1], r: .01, main: 1 }], post: (s, vd, i) => { s.read = i.toFixed(3) + 'A'; } },
  voltmeter: { name: 'ولت‌متر دیجیتال (۱۰MΩ)', cat: 1, icon: '🅥', terms: [[-2.1, .9, 0], [2.1, .9, 0]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'], info: 'باید موازی بسته شود. اتصال معکوس ولتاژ منفی نشان می‌دهد.',
    init: () => ({ read: '0.00V' }), build(g) { g.add(box(3.6, 1.1, 2.6, 0x2f9e5b, 0, .55, 0), box(2.7, .1, 1.2, 0x15181c, 0, 1.12, -.4), cyl(.45, .25, 0x1c1c1f, 0, 1.22, .75)); txt(g, 'V', .7, .6, 1.2, 1.11, .75, '#2f9e5b', '#111'); const d = screen(g, 2.5, 1, 0, 1.19, -.4, 30); return s => d(s.read); },
    els: n => [{ k: 'R', a: n[0], b: n[1], r: 1e7, main: 1 }], post: (s, vd) => { s.read = vd.toFixed(2) + 'V'; } },
  fuse: { name: 'فیوز شیشه‌ای ۳A (سریع)', cat: 2, icon: '🧪', terms: [[-1.9, .95, 0], [1.9, .95, 0]], info: 'سیم ذوب‌شونده با مدل حرارتی: دما = توان − اتلاف. در ۲×جریان نامی چند ثانیه، در ۱۰× کسری از ثانیه می‌سوزد. لمس = تعویض.',
    init: () => ({ T: 25, blown: false }),
    build(g) {
      g.add(box(5, .3, 1.6, 0x2b2b2b, 0, .15, 0), box(.7, .5, 1.2, 0xb87333, -1.9, .5, 0, { metalness: .8 }), box(.7, .5, 1.2, 0xb87333, 1.9, .5, 0, { metalness: .8 }));
      const gl = cylx(.42, 3, 0xdff3ff, 0, .95, 0, { transparent: true, opacity: .35, roughness: .05 }); g.add(gl, cylx(.46, .5, 0xb8b8b8, -1.3, .95, 0, { metalness: .9 }), cylx(.46, .5, 0xb8b8b8, 1.3, .95, 0, { metalness: .9 }));
      const wm = M(0xd0d0d0, { metalness: .9 }), bar = (l, x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, l, 6), wm); m.rotation.z = Math.PI / 2; m.position.set(x, .95, 0); g.add(m); return m; };
      const w1 = bar(2.2, 0), s1 = bar(.45, -.9), s2 = bar(.45, .9);
      return s => { w1.visible = !s.blown; s1.visible = s2.visible = s.blown; gl.material.color.set(s.blown ? 0x5d4e3c : 0xdff3ff); gl.material.opacity = s.blown ? .7 : .35; wm.emissive.setRGB(cl((s.T - 120) / 110), cl((s.T - 120) / 220) * .5, 0); }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: n[1], r: s.blown ? OPEN : .04 * (1 + .0015 * (s.T - 25)), main: 1 }], tap: s => { s.blown = false; s.T = 25; },
    post(s, vd, i, dt) { if (s.blown) { s.T = Math.max(TA, s.T - 50 * dt); return; } s.T += (i * i * .04 - .0028 * (s.T - TA)) / .02 * dt; if (s.T > 230) s.blown = true; } },
  mcb: { name: 'کلید مینیاتوری B6 تک‌پل', cat: 2, icon: '🔌', terms: [[-1.9, 1.2, 0], [1.9, 1.2, 0]], info: 'حرارتی (دوفلز، τ≈۲۶s): θ=(I/In)²، قطع در θ>۲٫۱. مغناطیسی: فوری بالای ۵×In (۳۰A). لمس = وصل/قطع/ریست.',
    init: () => ({ on: false, tr: false, th: 0, va: .45 }),
    build(g) { g.add(box(3, 2.2, 1.9, 0xe9e9ee, 0, 1.1, 0), box(2.4, .05, 1.5, 0xcfd2d8, 0, 2.22, 0), box(.9, .8, 1.4, 0xaab0b8, -1.95, .6, 0, { metalness: .6 }), box(.9, .8, 1.4, 0xaab0b8, 1.95, .6, 0, { metalness: .6 }));
      txt(g, 'B6 6A', 1.4, .5, .6, 2.26, .5, '#e9e9ee', '#222', 80);
      const lv = new THREE.Group(); lv.position.set(0, 2.3, -.1); lv.add(box(.7, .9, .5, 0x1c1c1f, 0, .4, 0)); g.add(lv);
      const ind = M(0x22aa44, { emissiveIntensity: .6 }), im = new THREE.Mesh(new THREE.BoxGeometry(.5, .06, .35), ind); im.position.set(-.9, 2.27, .5); g.add(im);
      return s => { s.va += ((s.tr ? 0 : s.on ? -.45 : .45) - s.va) * .3; lv.rotation.z = s.va; const c = s.tr ? 0xff2222 : s.on ? 0xdd2222 : 0x22aa44; ind.color.set(c); ind.emissive.set(c); }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: n[1], r: s.on && !s.tr ? .01 : OPEN, main: 1 }],
    tap: s => { if (s.tr) { s.tr = false; s.th = 0; } else s.on = !s.on; },
    post(s, vd, i, dt) { s.th += ((i / 6) ** 2 - s.th) / (s.on ? 26 : 60) * dt; if (s.on && (Math.abs(i) > 30 || s.th > 2.1)) { s.tr = true; s.on = false; } } },
  batt: { name: 'باتری قلمی AA ۱٫۵V', cat: 3, icon: '🔋', terms: [[3.1, .8, 0], [-3.1, .8, 0]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'],
    info: '۱٫۵V، Rint≈۰٫۲Ω (اتصال کوتاه ≈۷٫۵A)، ظرفیت ۲٫۵Ah با افت ولتاژ تخلیه. گرمای I²R با ظرفیت گرمایی ۱۸J/K؛ بالای ۹۵°C می‌ترکد.',
    init: () => ({ q: 0, T: 25 }),
    build(g) { const blk = cylx(.8, 3.4, 0x161616, .8, .8, 0); g.add(cylx(.8, 1.6, 0xc87533, -1.7, .8, 0, { metalness: .7 }), blk, cylx(.3, .4, 0xd0d0d0, 2.7, .8, 0, { metalness: .8 })); txt(g, 'AA 1.5V +', 3, 1.1, .8, 1.62, 0, '#161616', '#e6b800', 54);
      return s => { blk.material.emissive.setRGB(cl((s.T - 40) / 120) * .6, 0, 0); blk.material.color.set(s.burnt ? 0x444444 : 0x161616); }; },
    els: (n, s) => [{ k: 'V', a: n[0], b: n[1], v: s.burnt ? 0 : 1.5 * (1 - .35 * Math.pow(s.q / 2.5, 2)), r: s.burnt ? OPEN : .2, main: 1 }],
    post(s, vd, i, dt) { s.q += Math.abs(i) * dt / 3600; s.T += (i * i * .2 - .023 * (s.T - TA)) / 18 * dt * TS; if (s.T > 95) s.burnt = true; } },
  motor: { name: 'موتور DC با آرمیچر ۶V', cat: 3, icon: '⚙️', terms: [[-3.1, 1.55, 0], [3.1, 1.55, 0]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'],
    info: 'آهنربای دائم + آرمیچر ۳قطبی + کموتاتور و جاروبک. V=IR+Keω، گشتاور=Kt·I، R با دما تغییر می‌کند. قفل شدن روتور یا ولتاژ زیاد سیم‌پیچ را می‌سوزاند.',
    init: () => ({ w: 0, T: 25, vth: 0 }),
    build(g) {
      g.add(box(7, .4, 5.2, 0x3b4a5c, 0, .2, 0), box(.7, 1, 2.6, 0xcc2222, -1.95, .9, 0), box(.7, 1, 2.6, 0x2255cc, 1.95, .9, 0), box(4.6, .9, .4, 0x9aa3ad, 0, .85, -1.9), box(4.6, .9, .4, 0x9aa3ad, 0, .85, 1.9));
      const rotor = new THREE.Group(), cm = M(0xd2691e, { metalness: .6 }); g.add(rotor); rotor.add(cyl(.15, 2.2, 0xaaaaaa, 0, 1.1, 0));
      for (let k = 0; k < 3; k++) { const b = new THREE.Group(); b.rotation.y = k * Math.PI / 3; b.add(box(2.6, .7, .5, 0x8e98a3, 0, .9, 0)); for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.8, .9, .85), cm); c.position.set(sx * .85, .9, 0); c.castShadow = true; b.add(c); } rotor.add(b); }
      rotor.add(cyl(.38, .5, 0xc58a3d, 0, 1.55, 0, { metalness: .8 })); for (let k = 0; k < 3; k++) { const s = box(.9, .52, .06, 0x222222, 0, 1.55, 0); s.rotation.y = k * Math.PI / 3; rotor.add(s); }
      g.add(box(.5, .3, .4, 0x222222, -.65, 1.55, 0), box(.5, .3, .4, 0x222222, .65, 1.55, 0), box(2.5, .1, .35, 0xb87333, -1.85, 1.6, 0, { metalness: .8 }), box(2.5, .1, .35, 0xb87333, 1.85, 1.6, 0, { metalness: .8 }));
      const d = screen(g, 3, .9, 0, .42, 2.1, 28);
      return s => { s.vth += cl(s.w / 60, -.6, .6); rotor.rotation.y = s.vth; cm.color.set(s.burnt ? 0x2a1a10 : 0xd2691e); cm.emissive.setRGB(cl((s.T - 100) / 120) * .7, 0, 0); d(Math.round(s.w * 9.549) + ' rpm'); }; },
    els: (n, s) => s.burnt ? [{ k: 'R', a: n[0], b: n[1], r: OPEN, main: 1 }] : [{ k: 'V', a: n[0], b: n[1], v: .0064 * s.w, r: 2 * (1 + .00393 * (s.T - 25)), main: 1 }],
    post(s, vd, i, dt) { if (s.burnt) { s.w *= Math.exp(-dt / .5); s.T = Math.max(TA, s.T - 5 * dt * TS); return; }
      s.w += (.0064 * i - 1e-7 * s.w - 3e-4 * Math.tanh(s.w / 30)) / 1e-6 * dt;
      s.T += (i * i * 2 * (1 + .00393 * (s.T - 25)) - (s.T - TA) / 8) / 10 * dt * TS; if (s.T > 200 || Math.abs(s.w) > 1500) s.burnt = true; } },
};

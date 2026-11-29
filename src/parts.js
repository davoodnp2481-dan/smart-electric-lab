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

function rbox(w, d, h, r, c, x = 0, y = 0, z = 0, o) {
  const s = new THREE.Shape(), x0 = -w / 2, y0 = -d / 2; r = Math.min(r, w / 2 - .01, d / 2 - .01);
  s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.absarc(x0 + w - r, y0 + r, r, -Math.PI / 2, 0); s.lineTo(x0 + w, y0 + d - r); s.absarc(x0 + w - r, y0 + d - r, r, 0, Math.PI / 2);
  s.lineTo(x0 + r, y0 + d); s.absarc(x0 + r, y0 + d - r, r, Math.PI / 2, Math.PI); s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5);
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 10 }); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, M(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}
// رنگ‌آمیزی روی سطح بالای قطعه (برچسب‌ها و نوشته‌ها). fn(ctx, X, Z, k): X/Z مختصات واحد→پیکسل
function paint(g, W, D, x, y, z, fn, pw = 512) {
  const ph = Math.round(pw * D / W), cv = document.createElement('canvas'); cv.width = pw; cv.height = ph; const c = cv.getContext('2d'), k = pw / W;
  fn(c, u => (u + W / 2) * k, v => (v + D / 2) * k, k); const t = new THREE.CanvasTexture(cv); t.anisotropy = 4;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: t, transparent: true })); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); g.add(p); return p;
}
const cuTex = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#b8631f'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 2) { x.fillStyle = `rgba(${60 + Math.random() * 80},${20 + Math.random() * 30},0,.55)`; x.fillRect(0, i, 64, 1); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 4); return t; };
function arcMag(rIn, rOut, cen, half, len, c, o) {
  const s = new THREE.Shape(); s.absarc(0, 0, rOut, cen - half, cen + half, false); s.absarc(0, 0, rIn, cen + half, cen - half, true); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 20 }); geo.rotateY(Math.PI / 2); geo.translate(-len / 2, 0, 0);
  const m = new THREE.Mesh(geo, M(c, o)); m.castShadow = m.receiveShadow = true; return m;
}
const plate = g => g.add(rbox(5.4, 5.4, .5, .45, 0xefeee8, 0, 0, 0, { roughness: .4 }), rbox(4.6, 4.6, .14, .32, 0xf7f6f1, 0, .52, 0, { roughness: .3 }));
const pad = (g, x, z) => g.add(box(.9, .5, .9, 0xb87333, x, .25, z, { metalness: .85, roughness: .35 }));
const rk = (g, x, w) => { const r = new THREE.Group(); r.position.set(x, .7, 0); r.add(rbox(w, 3.4, .3, .25, 0xffffff, 0, 0, 0, { roughness: .3 })); g.add(r); return r; };
const DM = ['OFF', 'V~', 'V=', 'Ω', '))', 'A'], DA = [-130, -80, -30, 20, 70, 120];
const fmtR = R => R < 1e3 ? [R.toFixed(1), 'Ω'] : R < 1e6 ? [(R / 1e3).toFixed(2), 'kΩ'] : [(R / 1e6).toFixed(2), 'MΩ'];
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
      g.add(rbox(2.4, 2.6, 2, .3, 0xf3f1ea, -2, 0, 0, { roughness: .35 }), cylx(.8, .5, 0x222222, -.85, 1.3, 0), cylx(.55, 1.5, 0xb8bcc2, -.25, 1.3, 0, { metalness: .95, roughness: .3 }), cylx(.45, .1, 0x111111, .5, 1.3, 0), cylx(.2, .16, 0xc9a24a, .58, 1.3, 0, { metalness: .9 }));
      const th = []; for (let i = 0; i <= 90; i++) { const t = i / 90, a = t * 8 * Math.PI; th.push(new THREE.Vector3(-.95 + t * 1.4, 1.3 + .58 * Math.cos(a), .58 * Math.sin(a))); }
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(th), 180, .07, 6), 0xc4c8ce, 0, 0, 0, { metalness: .95, roughness: .28 }));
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
  sw1: { name: 'کلید یک‌پل', cat: 0, icon: '🔲', terms: [[-3.35, .55, 0], [3.35, .55, 0]], info: 'لمس راکر = وصل/قطع. بسته: ۵mΩ، باز: مدار باز.',
    init: () => ({ on: false, va: .13 }), build(g) { plate(g); pad(g, -3.35, 0); pad(g, 3.35, 0); const r = rk(g, 0, 3.2); return s => { s.va += ((s.on ? -.13 : .13) - s.va) * .35; r.rotation.z = s.va; }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: n[1], r: s.on ? CLOSED : OPEN, main: 1 }], tap: s => { s.on = !s.on; } },
  sw1x2: { name: 'کلید دوپل', cat: 0, icon: '◫', terms: [[-3.35, .55, 0], [3.35, .55, -1], [3.35, .55, 1]], info: 'ورودی مشترک (چپ). راکر چپ → خروجی بالا، راکر راست → خروجی پایین؛ هر راکر مستقل است.',
    init: () => ({ a: false, b: false, va: .13, vb: .13 }), build(g) { plate(g); pad(g, -3.35, 0); pad(g, 3.35, -1); pad(g, 3.35, 1); const r1 = rk(g, -1.2, 1.9), r2 = rk(g, 1.2, 1.9); return s => { s.va += ((s.a ? -.13 : .13) - s.va) * .35; s.vb += ((s.b ? -.13 : .13) - s.vb) * .35; r1.rotation.z = s.va; r2.rotation.z = s.vb; }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: n[1], r: s.a ? CLOSED : OPEN, main: 1 }, { k: 'R', a: n[0], b: n[2], r: s.b ? CLOSED : OPEN }], tap: (s, l) => { if (l && l.x > 0) s.b = !s.b; else s.a = !s.a; } },
  sw2: { name: 'کلید تبدیل', cat: 0, icon: '🔀', terms: [[-3.35, .55, 0], [3.35, .55, -1], [3.35, .55, 1]], info: 'ترمینال چپ مشترک است؛ لمس = اتصال به ترمینال بالا یا پایین. دو کلید تبدیل = روشنایی دوطرفه.',
    init: () => ({ pos: 0, va: .13 }), build(g) { plate(g); pad(g, -3.35, 0); pad(g, 3.35, -1); pad(g, 3.35, 1); const r = rk(g, 0, 3.2); return s => { s.va += ((s.pos ? -.13 : .13) - s.va) * .35; r.rotation.z = s.va; }; },
    els: (n, s) => [{ k: 'R', a: n[0], b: s.pos ? n[2] : n[1], r: CLOSED, main: 1 }, { k: 'R', a: n[0], b: s.pos ? n[1] : n[2], r: OPEN }], tap: s => { s.pos ^= 1; } },
  sw4: { name: 'کلید صلیبی', cat: 0, icon: '✚', terms: [[-3.35, .55, -1], [-3.35, .55, 1], [3.35, .55, -1], [3.35, .55, 1]], info: 'چهار ترمینال: حالت مستقیم (۱-۳ و ۲-۴) یا ضربدری (۱-۴ و ۲-۳). بین دو کلید تبدیل قرار می‌گیرد.',
    init: () => ({ x: false, va: .13 }), build(g) { plate(g); [-1, 1].forEach(z => { pad(g, -3.35, z); pad(g, 3.35, z); }); const r = rk(g, 0, 3.2); return s => { s.va += ((s.x ? -.13 : .13) - s.va) * .35; r.rotation.z = s.va; }; },
    els: (n, s) => s.x ? [{ k: 'R', a: n[0], b: n[3], r: CLOSED, main: 1 }, { k: 'R', a: n[1], b: n[2], r: CLOSED }] : [{ k: 'R', a: n[0], b: n[2], r: CLOSED, main: 1 }, { k: 'R', a: n[1], b: n[3], r: CLOSED }], tap: s => { s.x = !s.x; } },
  schuko: { name: 'پریز برق شوکو (ارت‌دار)', cat: 0, icon: '🔌', terms: [[3.4, .7, -1.3], [3.4, .7, 0], [3.4, .7, 1.3]], tc: [0x7a4a22, 0x1f5fd6, 0x2e9a3e], tl: ['L', 'N', 'E'], tlc: ['#7a4a22', '#1f5fd6', '#2e9a3e'],
    info: 'پیچ‌های کنار پریز: L فاز، N نول، E ارت. دوشاخه را روی پریز رها کنید تا جا بیفتد و L/N/E وصل شوند.',
    build(g) { plate(g); g.add(new THREE.Mesh(new THREE.TorusGeometry(1.6, .14, 12, 40), M(0xf3f2ec, { roughness: .35 })), box(1.1, .5, 3.6, 0xb87333, 3.3, .25, 0, { metalness: .85, roughness: .35 }));
      g.children[g.children.length - 2].rotation.x = Math.PI / 2; g.children[g.children.length - 2].position.y = .74;
      g.add(cyl(1.5, .04, 0xe6e5df, 0, .7, 0)); [-.75, .75].forEach(x => { g.add(cyl(.28, .03, 0x0d0d0d, x, .79, 0)); g.add(cyl(.34, .02, 0x9a9a9a, x, .76, 0, { metalness: .9 })); });
      [-1.5, 1.5].forEach(z => g.add(box(1.1, .08, .2, 0xc9a24a, 0, .8, z, { metalness: .9, roughness: .3 }), box(.5, .3, .08, 0xc9a24a, 0, .85, z * .9, { metalness: .9 })));
      g.add(cyl(.2, .05, 0xb0b0b0, 0, .82, 0, { metalness: .9 })); return () => { }; },
    els: () => [] },
  plug: { name: 'دوشاخه شوکو با کابل', cat: 0, icon: '🔗', terms: [[5.3, .95, -.9], [5.3, .95, 0], [5.3, .95, .9]], tc: [0x7a4a22, 0x1f5fd6, 0x2e9a3e], tl: ['L', 'N', 'E'], tlc: ['#7a4a22', '#1f5fd6', '#2e9a3e'],
    info: 'روی پریز رها کنید تا جا بیفتد (پین‌ها وارد سوراخ‌ها می‌شوند). سه سر کابل: L قهوه‌ای، N آبی، E سبز-زرد.',
    init: () => ({ sock: null }),
    build(g) { g.add(rbox(3.6, 3.6, 1.5, .6, 0xdedcd6, 0, 1.1, 0, { roughness: .4 }), box(.12, .9, 1.0, 0xb8bcc2, -1.85, 1.9, 0, { metalness: .9 }), box(.12, .9, 1.0, 0xb8bcc2, 1.85, 1.9, 0, { metalness: .9 }), box(1.4, 1.0, 1.2, 0xcfcdc7, 1.9, 1.9, 0));
      [-.75, .75].forEach(x => g.add(cyl(.26, 1.1, 0xc4c8ce, x, .55, 0, { metalness: .95, roughness: .25 })));
      g.add(tube([[2.4, 1.9, 0], [3.4, 1.7, 0], [4.4, .9, 0], [5.0, .6, 0]], .32, 0x1a1a1c), box(1.2, .9, 2.6, 0x33363a, 5.3, .45, 0)); return () => { }; },
    els: () => [] },
  dmm: { name: 'مولتی‌متر دیجیتال', cat: 1, icon: '📟', terms: [[1.6, 1.95, 2.95], [.4, 1.95, 2.95], [-1.4, 1.95, 2.95]], tc: [0xdd2222, 0x1a1a1a, 0xdd2222], tl: ['V', '−', 'A'],
    info: 'لمس بدنه = تغییر دایال: OFF ← V~ ← V= ← Ω ← پیوستگی ← A. جک قرمز راست VΩ، مشکی COM، چپ 10A. ولت‌متر موازی، آمپرمتر سری، اهم‌متر فقط روی مدار بی‌برق. V~ روی منبع DC صفر می‌دهد.',
    init: () => ({ mode: 0, rr: 1000, read: '', unit: '', beep: false, va: DA[0] }),
    build(g) {
      g.add(rbox(4.6, 8, 1.3, .8, 0xf2b705, 0, 0, 0, { roughness: .6 }), rbox(4.1, 7.5, .4, .55, 0x2b2d31, 0, 1.3, 0, { roughness: .5 }), rbox(1, .55, .2, .2, 0x4a4d52, -1.15, 1.7, -.9), rbox(1, .55, .2, .2, 0x4a4d52, .05, 1.7, -.9), rbox(.9, .55, .2, .2, 0xf2b705, 1.25, 1.7, -.9));
      txt(g, 'HOLD', .95, .3, -1.15, 1.97, -.9, '#4a4d52', '#fff', 60); txt(g, 'RANGE', .95, .3, .05, 1.97, -.9, '#4a4d52', '#fff', 56);
      paint(g, 4.1, 7.5, 0, 1.76, 0, (c, X, Z) => { c.fillStyle = '#e8e8e8'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('DIGITAL MULTIMETER', X(0), Z(-3.4));
        c.font = 'bold 30px sans-serif'; ['OFF', 'V~', 'V=', 'Ω', '•)))', 'A'].forEach((t, k) => { const a = DA[k] * Math.PI / 180; c.fillText(t, X(1.9 * Math.sin(a)), Z(.95 - 1.9 * Math.cos(a)) + 10); });
        c.font = 'bold 26px sans-serif'; c.fillText('10A', X(-1.4), Z(2.35)); c.fillText('COM', X(.4), Z(2.35)); c.fillText('VΩ', X(1.6), Z(2.35)); c.strokeStyle = '#e8e8e8'; c.lineWidth = 3; c.strokeRect(X(-2), Z(2.1), X(2) - X(-2), Z(3.55) - Z(2.1)); });
      const dial = new THREE.Group(); dial.position.set(0, 1.76, .95); dial.add(cyl(1.1, .5, 0x16171a, 0, .25, 0, { metalness: .3, roughness: .4 }), box(.28, .12, 1.0, 0xf4f4f4, 0, .55, -.5));
      for (let k = 0; k < 24; k++) { const b = box(.14, .4, .22, 0x0e0e10, 0, .25, 0); b.position.set(1.12 * Math.sin(k * Math.PI / 12), .25, 1.12 * Math.cos(k * Math.PI / 12)); b.rotation.y = k * Math.PI / 12; dial.add(b); } g.add(dial);
      g.add(box(3.4, .06, 1.9, 0x0f1208, 0, 1.78, -2.4)); const lc = document.createElement('canvas'); lc.width = 320; lc.height = 170; const lt = new THREE.CanvasTexture(lc);
      const lp = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.7), new THREE.MeshBasicMaterial({ map: lt })); lp.rotation.x = -Math.PI / 2; lp.position.set(0, 1.83, -2.4); g.add(lp); let last = '';
      return s => { s.va += (DA[s.mode] - s.va) * .3; dial.rotation.y = -s.va * Math.PI / 180; const key = s.mode + '|' + s.read + s.unit + s.beep; if (key === last) return; last = key; const c = lc.getContext('2d');
        c.fillStyle = s.mode ? '#bccfa5' : '#a9ba96'; c.fillRect(0, 0, 320, 170); if (!s.mode) { lt.needsUpdate = true; return; }
        c.fillStyle = '#10150c'; c.font = 'bold 30px sans-serif'; c.textAlign = 'left'; c.fillText(DM[s.mode] === 'V~' ? 'AC' : DM[s.mode] === 'V=' || DM[s.mode] === 'A' ? 'DC' : '', 14, 38); if (s.beep) c.fillText('•)))', 14, 150);
        c.font = 'bold 92px monospace'; c.textAlign = 'right'; c.fillText(s.read || '0', 250, 112); c.font = 'bold 40px sans-serif'; c.textAlign = 'left'; c.fillText(s.unit, 256, 112); lt.needsUpdate = true; }; },
    els: (n, s) => { const m = DM[s.mode]; if (m === 'OFF') return [{ k: 'R', a: n[0], b: n[1], r: OPEN, main: 1 }]; if (m === 'V~' || m === 'V=') return [{ k: 'R', a: n[0], b: n[1], r: 1e7, main: 1 }];
      if (m === 'A') return [{ k: 'R', a: n[2], b: n[1], r: .01, main: 1 }]; return [{ k: 'V', a: n[0], b: n[1], v: .5, r: s.rr, main: 1 }]; },
    tap: s => { s.mode = (s.mode + 1) % 6; s.beep = false; s.read = ''; s.unit = ''; },
    post(s, vd, i) { const m = DM[s.mode]; if (m === 'OFF') return; if (m === 'V=') { s.read = vd.toFixed(2); s.unit = 'V'; } else if (m === 'V~') { s.read = '0.00'; s.unit = 'V'; } else if (m === 'A') { s.read = i.toFixed(3); s.unit = 'A'; }
      else { const OL = vd >= .4999, Rx = OL ? Infinity : Math.max(0, s.rr * vd / (.5 - vd)); s.rr = OL ? 1e7 : Math.max(10, Math.min(1e7, Rx || 10)); s.beep = m === '))' && Rx < 50; if (OL) { s.read = 'OL'; s.unit = 'Ω'; } else if (m === '))') { s.read = Rx.toFixed(1); s.unit = 'Ω'; } else { [s.read, s.unit] = fmtR(Rx); } } } },
  rcd: { name: 'کلید محافظ جان RCD دوپل ۴۰A / ۳۰mA', cat: 2, icon: '🛡️', terms: [[-.8, 1.4, -2.85], [.8, 1.4, -2.85], [-.8, 1.4, 2.85], [.8, 1.4, 2.85]], tc: [0x7a4a22, 0x1f5fd6, 0x7a4a22, 0x1f5fd6], tl: ['L', 'N', 'L', 'N'], tlc: ['#7a4a22', '#1f5fd6', '#7a4a22', '#1f5fd6'],
    info: 'ورودی L/N بالا، خروجی L/N پایین. اگر اختلاف جریان رفت و برگشت (نشتی به زمین) ≥۳۰mA شود قطع می‌کند (۰٫۳s؛ ≥۱۵۰mA ← ۰٫۰۴s). دکمه آبی T = تست. لمس اهرم = وصل/قطع/ریست.',
    init: () => ({ on: false, tr: false, t: 0, res: 0, va: .35 }),
    build(g) { g.add(rbox(3.6, 6.4, 1.2, .4, 0xe9e9ea, 0, 0, 0, { roughness: .45 }), box(.05, .06, 5.6, 0x9a9aa0, 0, 1.3, 0), rbox(.95, .8, .22, .14, 0x2a62d6, -.85, 1.25, -1.35, { roughness: .35 }));
      paint(g, 3.6, 6.4, 0, 1.3, 0, (c, X, Z) => { c.fillStyle = '#fff'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.fillText('T', X(-.85), Z(-1.35) + 12); c.fillStyle = '#222'; c.font = 'bold 20px sans-serif'; c.fillText('TEST', X(-.85), Z(-.75));
        c.font = 'bold 48px sans-serif'; c.fillText('40A', X(-.85), Z(.9)); c.font = 'bold 22px sans-serif'; c.fillText('IΔn 30mA', X(-.85), Z(1.5)); c.fillText('2P', X(-.85), Z(2.0)); c.strokeStyle = '#222'; c.lineWidth = 2; c.strokeRect(X(-1.3), Z(2.3), 50, 26); });
      const lv = new THREE.Group(); lv.position.set(.85, 1.25, .5); lv.add(rbox(1.2, 1.9, .55, .22, 0x1f55c8, 0, 0, 0, { roughness: .35 })); txt(lv, 'I·ON', .9, .4, 0, .62, .55, '#1f55c8', '#fff', 64); g.add(lv);
      return s => { s.va += ((s.tr ? 0 : s.on ? -.3 : .3) - s.va) * .3; lv.rotation.x = s.va; }; },
    els: (n, s) => { const c = s.on && !s.tr; return [{ k: 'R', a: n[0], b: n[2], r: c ? .01 : OPEN, main: 1, tag: 'L' }, { k: 'R', a: n[1], b: n[3], r: c ? .01 : OPEN, tag: 'N' }]; },
    tap: (s, l) => { if (l && l.x < 0 && l.z < -.4) { if (s.on) { s.tr = true; s.on = false; } } else if (s.tr) { s.tr = false; s.t = 0; } else s.on = !s.on; },
    post(s, vd, i, dt, cur) { cur = cur || {}; const r = Math.abs((cur.L || 0) + (cur.N || 0)); s.res = r; if (s.on && r >= .03) { s.t += dt; if (s.t >= (r > .15 ? .04 : .3)) { s.tr = true; s.on = false; } } else s.t = 0; } },
  earth: { name: 'شینه ارت (زمین)', cat: 2, icon: '⏚', terms: [-2.5, -1.5, -.5, .5, 1.5, 2.5].map(x => [x, .95, 0]), tc: Array(6).fill(0x2e9a3e), info: 'همه‌ی پیچ‌ها به زمین (گره مرجع منبع) وصل‌اند. نشتی به آن را RCD تشخیص می‌دهد.',
    build(g) { g.add(box(7, .8, 1.6, 0x2e9a3e, 0, .4, 0), box(7.02, .14, 1.62, 0xe8d20f, 0, .45, 0), box(6.2, .1, .5, 0xc9a24a, 0, .82, 0, { metalness: .9, roughness: .3 })); return () => { }; },
    els: n => n.map(q => ({ k: 'R', a: q, b: 0, r: 1e-4, tag: 'g' })) },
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
  motor: { name: 'موتور DC با آرمیچر ۶V', cat: 3, icon: '⚙️', terms: [[2.9, .8, 1.9], [2.9, .8, -1.9]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'],
    info: 'آرمیچر لایه‌لایه با سیم‌پیچ مسی و کموتاتور ۱۶تکه، جاروبک زغالی و آهنربای دائم. V=IR+Keω، گشتاور Kt·I، R با دما تغییر می‌کند. قفل شدن روتور یا ولتاژ زیاد سیم‌پیچ را می‌سوزاند.',
    init: () => ({ w: 0, T: 25, vth: 0 }),
    build(g) {
      const AY = 2.3, cu = cuTex(), cm = M(0xc86a2a, { map: cu, metalness: .7, roughness: .5 });
      g.add(rbox(9.4, 5, .5, .25, 0x3a424c, 0, 0, 0, { metalness: .5, roughness: .5 }));
      for (const sx of [-1, 1]) { g.add(rbox(.5, 3.8, 3.8, .3, 0x4b5460, sx * 3.6, .3, 0, { metalness: .6, roughness: .45 }), cylx(.45, .8, 0xcfd3d8, sx * 3.9, AY, 0, { metalness: 1, roughness: .25 })); }
      const rotor = new THREE.Group(); rotor.position.y = AY; g.add(rotor);
      rotor.add(cylx(.14, 8.4, 0xc8ccd0, 0, 0, 0, { metalness: 1, roughness: .2 }), cylx(1.12, 2.4, 0x9a4f1e, 0, 0, 0, { map: cu, metalness: .6, roughness: .55 }));
      for (let k = 0; k < 12; k++) { const t = new THREE.Group(); t.rotation.x = k * Math.PI / 6; t.add(box(2.4, .34, .5, 0x8d949b, 0, 1.2, 0, { metalness: .9, roughness: .4 })); rotor.add(t); }
      for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), cm); w.scale.set(.7, 1.2, 1.2); w.position.x = sx * 1.55; w.castShadow = true; rotor.add(w); }
      rotor.add(cylx(.58, .95, 0x222222, 2.45, 0, 0)); for (let k = 0; k < 16; k++) { const t = new THREE.Group(); t.rotation.x = k * Math.PI / 8; t.add(box(.95, .3, .2, 0xc58a3d, 2.45, .64, 0, { metalness: .95, roughness: .3 })); rotor.add(t); }
      rotor.add(cylx(.95, .12, 0x2c2f33, -2.6, 0, 0));
      const am = (ri, ro, cen, c, o) => { const m = arcMag(ri, ro, cen, .95, 2.8, c, o); m.position.set(0, AY, 0); return m; };
      g.add(am(1.5, 1.95, 0, 0xcc2222, { roughness: .5 }), am(1.5, 1.95, Math.PI, 0x2255cc, { roughness: .5 }), am(1.95, 2.12, 0, 0x9aa3ad, { metalness: .9, roughness: .35 }), am(1.95, 2.12, Math.PI, 0x9aa3ad, { metalness: .9, roughness: .35 }));
      for (const s of [-1, 1]) g.add(box(.9, .6, .6, 0x1b1b1b, 2.45, AY, s * 1.0), box(.9, .9, .5, 0x555a60, 2.45, AY, s * 1.55, { metalness: .5 }), tube([[2.45, AY, s * 1.5], [2.7, 1.6, s * 1.75], [2.9, .9, s * 1.9]], .08, 0xb87333));
      const d = screen(g, 3, .8, -1.2, .55, 2.1, 26);
      return s => { s.vth += cl(s.w / 60, -.6, .6); rotor.rotation.x = s.vth; cm.color.set(s.burnt ? 0x3a2a20 : 0xc86a2a); cm.emissive.setRGB(cl((s.T - 100) / 120) * .7, 0, 0); d(Math.round(s.w * 9.549) + ' rpm'); }; },
    els: (n, s) => s.burnt ? [{ k: 'R', a: n[0], b: n[1], r: OPEN, main: 1 }] : [{ k: 'V', a: n[0], b: n[1], v: .0064 * s.w, r: 2 * (1 + .00393 * (s.T - 25)), main: 1 }],
    post(s, vd, i, dt) { if (s.burnt) { s.w *= Math.exp(-dt / .5); s.T = Math.max(TA, s.T - 5 * dt * TS); return; }
      s.w += (.0064 * i - 1e-7 * s.w - 3e-4 * Math.tanh(s.w / 30)) / 1e-6 * dt;
      s.T += (i * i * 2 * (1 + .00393 * (s.T - 25)) - (s.T - TA) / 8) / 10 * dt * TS; if (s.T > 200 || Math.abs(s.w) > 1500) s.burnt = true; } },
};

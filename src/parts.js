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
const cylx = (r, l, c, x, y, z, o) => { const m = cyl(r, l, c, x, y, z, o); m.rotation.z = Math.PI / 2; return m; };
let _glow; const GLOW = () => { if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return _glow = new THREE.CanvasTexture(c); };
// رنگ جسم سیاه (تقریبی) بر حسب دمای رشته
const bbColor = T => { const t = Math.max(0, Math.min(1, (T - 800) / 2000)); return new THREE.Color(1, .12 + .83 * Math.pow(t, 1.3), .85 * Math.pow(t, 2.6)); };
const tube = (pts, r, c) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), 12, r, 6), c, 0, 0, 0, { metalness: .8 });
const OPEN = 1e9, CLOSED = .005;
const RES = [100, 220, 470, 1000];
export const CATS = ['برق ساختمان', 'ابزار اندازه‌گیری', 'حفاظتی', 'کارگاه اختراع'];
export const DEFS = {
  src: { name: 'منبع تغذیه DC (محدود به ۲۰A، Rint=0.3Ω)', cat: -1, terms: [[2.6, 2.8, 2.2], [3.8, 2.8, 2.2]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'],
    info: 'روی بدنه لمس کنید تا ولتاژ ۶/۱۲/۲۴ ولت تغییر کند. ترمینال راست = منفی (زمین مرجع).',
    init: () => ({ v: 12, on: false, sc: 1, read: '' }),
    build(g) { g.add(box(8, 2.4, 5.4, 0xcfd3d8, 0, 1.2, 0)); g.add(box(8.1, .3, 5.5, 0x8a929c, 0, 2.5, 0)); const d = screen(g, 4, 1.3, -1.6, 2.66, 0, 24); return s => d(s.read || (s.on ? '...' : 'OFF')); },
    els: (n, s) => s.on ? [{ k: 'V', a: n[0], b: n[1], v: s.v * s.sc, r: .3, main: 1 }, { k: 'R', a: n[1], b: 0, r: 1e-6 }]
      : [{ k: 'R', a: n[0], b: n[1], r: OPEN, main: 1 }, { k: 'R', a: n[1], b: 0, r: 1e-6 }],
    tap: s => { s.v = s.v === 12 ? 24 : s.v === 24 ? 6 : 12; },
    post: (s, vd, i) => { s.read = s.on ? `${vd.toFixed(1)}V ${(-i).toFixed(2)}A` : 'OFF'; } },
  lamp: { name: 'لامپ رشته‌ای ۱۲V / ۵W (تنگستن)', cat: 0, icon: '💡', terms: [[-2.5, 2.15, -.7], [-2.5, 2.15, .7]],
    info: 'سرپیچ + لامپ خوابیده. رشته‌ی تنگستن: R∝T^1.2 (سرد ≈۲Ω، گرم ≈۲۸٫۸Ω)، تابش طبق استفان-بولتزمن (∝T⁴). روی ۲۴V می‌سوزد.',
    init: () => ({ T: 300, B: 0 }),
    build(g) {
      g.add(box(2.4, 2, 2.4, 0xf3f1ea, -2, 1, 0)); g.add(cylx(.75, .6, 0x222222, -.75, 1.3, 0));
      g.add(cylx(.6, 1.5, 0xc9a24a, -.2, 1.3, 0, { metalness: .9, roughness: .3 }));
      for (let k = 0; k < 4; k++) { const r = mesh(new THREE.TorusGeometry(.6, .07, 8, 24), 0xb08a38, -.8 + k * .3, 1.3, 0, { metalness: .9 }); r.rotation.y = Math.PI / 2; g.add(r); }
      g.add(cylx(.13, 1.65, 0xdfefff, 1.375, 1.3, 0, { transparent: true, opacity: .6 }));
      g.add(tube([[2.2, 1.3, 0], [2.8, 1.3, -.45], [3.2, 1.3, -.65]], .03, 0x999999), tube([[2.2, 1.3, 0], [2.8, 1.3, .45], [3.2, 1.3, .65]], .03, 0x999999));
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
  batt: { name: 'باتری قلمی AA ۱٫۵V', cat: 3, icon: '🔋', terms: [[3.1, .8, 0], [-3.1, .8, 0]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'],
    info: 'ولتاژ ۱٫۵V، مقاومت داخلی ≈۰٫۲Ω (جریان اتصال کوتاه ≈۷٫۵A)، ظرفیت ۲٫۵Ah. با سری کردن ولتاژها جمع می‌شود.',
    init: () => ({ q: 0 }),
    build(g) { g.add(cylx(.8, 1.6, 0xc87533, -1.7, .8, 0, { metalness: .7 }), cylx(.8, 3.4, 0x161616, .8, .8, 0), cylx(.3, .4, 0xd0d0d0, 2.7, .8, 0, { metalness: .8 }));
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const x = cv.getContext('2d'); x.fillStyle = '#161616'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#e6b800'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.fillText('AA 1.5V +', 128, 66);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) })); pl.rotation.x = -Math.PI / 2; pl.position.set(.8, 1.62, 0); g.add(pl); return () => { }; },
    els: (n, s) => [{ k: 'V', a: n[0], b: n[1], v: 1.5 * (1 - .35 * Math.pow(s.q / 2.5, 2)), r: .2, main: 1 }],
    post(s, vd, i, dt) { s.q += Math.abs(i) * dt / 3600; } },
  motor: { name: 'موتور DC با آرمیچر ۶V', cat: 3, icon: '⚙️', terms: [[-3.1, 1.55, 0], [3.1, 1.55, 0]], tc: [0xdd2222, 0x1a1a1a], tl: ['+', '−'],
    info: 'آهنربای دائم + آرمیچر ۳قطبی + کموتاتور و جاروبک. مدل: V=IR+Keω، گشتاور Kt·I. جریان معکوس = چرخش معکوس. قفل شدن روتور سیم‌پیچ را می‌سوزاند.',
    init: () => ({ w: 0, heat: 0, vth: 0 }),
    build(g) {
      g.add(box(7, .4, 5.2, 0x3b4a5c, 0, .2, 0), box(.7, 1, 2.6, 0xcc2222, -1.95, .9, 0), box(.7, 1, 2.6, 0x2255cc, 1.95, .9, 0), box(4.6, .9, .4, 0x9aa3ad, 0, .85, -1.9), box(4.6, .9, .4, 0x9aa3ad, 0, .85, 1.9));
      const rotor = new THREE.Group(), cm = M(0xd2691e, { metalness: .6 }); g.add(rotor); const coils = [];
      rotor.add(cyl(.15, 2.2, 0xaaaaaa, 0, 1.1, 0));
      for (let k = 0; k < 3; k++) { const b = new THREE.Group(); b.rotation.y = k * Math.PI / 3; b.add(box(2.6, .7, .5, 0x8e98a3, 0, .9, 0)); for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.8, .9, .85), cm); c.position.set(sx * .85, .9, 0); c.castShadow = true; b.add(c); } rotor.add(b); }
      rotor.add(cyl(.38, .5, 0xc58a3d, 0, 1.55, 0, { metalness: .8 })); for (let k = 0; k < 3; k++) { const s = box(.9, .52, .06, 0x222222, 0, 1.55, 0); s.rotation.y = k * Math.PI / 3; rotor.add(s); }
      g.add(box(.5, .3, .4, 0x222222, -.65, 1.55, 0), box(.5, .3, .4, 0x222222, .65, 1.55, 0), box(2.5, .1, .35, 0xb87333, -1.85, 1.6, 0, { metalness: .8 }), box(2.5, .1, .35, 0xb87333, 1.85, 1.6, 0, { metalness: .8 }));
      const d = screen(g, 3, .9, 0, .42, 2.1, 28);
      return s => { s.vth += Math.max(-.6, Math.min(.6, s.w / 60)); rotor.rotation.y = s.vth; cm.color.set(s.burnt ? 0x2a1a10 : 0xd2691e); d(Math.round(s.w * 9.549) + ' rpm'); }; },
    els: (n, s) => s.burnt ? [{ k: 'R', a: n[0], b: n[1], r: OPEN, main: 1 }] : [{ k: 'V', a: n[0], b: n[1], v: .0064 * s.w, r: 2, main: 1 }],
    post(s, vd, i, dt) { if (s.burnt) { s.w *= Math.exp(-dt / .5); return; }
      s.w += (.0064 * i - 1e-7 * s.w - 3e-4 * Math.tanh(s.w / 30)) / 1e-6 * dt; s.heat = Math.max(0, s.heat + (i * i * 2 - 6) * dt); if (s.heat > 40) s.burnt = true; } },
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

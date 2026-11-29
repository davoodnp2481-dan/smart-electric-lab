import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { solveCircuit } from './engine.js';
import { DEFS, CATS, TS, bbColor } from './parts.js';
const $ = id => document.getElementById(id), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const cv = $('c'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x232a38);
const cam = new THREE.PerspectiveCamera(45, 1, .1, 300);
const ctl = new OrbitControls(cam, cv);
Object.assign(ctl, { enablePan: false, enableDamping: true, dampingFactor: .12, rotateSpeed: .7, minPolarAngle: .25, maxPolarAngle: 1.38 });
ctl.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
scene.add(new THREE.HemisphereLight(0xfff2dd, 0x443322, .35));
import('three/addons/environments/RoomEnvironment.js').then(mod => { const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new mod.RoomEnvironment(), .04).texture; }).catch(() => { });
const sun = new THREE.DirectionalLight(0xffeedd, 1.1); sun.position.set(-10, 24, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, far: 80 }); scene.add(sun);
const wc = document.createElement('canvas'); wc.width = wc.height = 512; const x = wc.getContext('2d'); x.fillStyle = '#8a5a30'; x.fillRect(0, 0, 512, 512);
for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(${40 + Math.random() * 40},${20 + Math.random() * 20},10,${.15 + Math.random() * .25})`; x.lineWidth = 1 + Math.random() * 3; const y = Math.random() * 512; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(170, y + Math.random() * 14 - 7, 340, y + Math.random() * 14 - 7, 512, y); x.stroke(); }
const wt = new THREE.CanvasTexture(wc); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(3, 2);
const bench = new THREE.Mesh(new THREE.BoxGeometry(30, .6, 18), new THREE.MeshStandardMaterial({ map: wt, roughness: .7 })); bench.position.y = -.3; bench.receiveShadow = true; scene.add(bench);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x1c212c, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -6; floor.receiveShadow = true; scene.add(floor);
function fit() { const t = Math.tan(cam.fov * Math.PI / 360), D = Math.max(9.3 / t, 15.3 / (t * cam.aspect)) * 1.2, ph = .95; cam.position.set(0, D * Math.cos(ph), D * Math.sin(ph)); ctl.target.set(0, 0, 0); ctl.minDistance = 7; ctl.maxDistance = D * 1.5; ctl.update(); }
let fitted = false;
function resize() { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); if (!fitted) { fit(); fitted = true; } } addEventListener('resize', resize); resize();

let parts = [], wires = [], hist = [], sel = null, pend = null, running = false, score = 0, mi = 0, pid = 0, wcolor = 0xd62020, warea = 1.5;
const tv = (p, i) => new THREE.Vector3(...p.def.terms[i]);
const tp = e => { e.p.g.updateMatrixWorld(true); return e.p.g.localToWorld(tv(e.p, e.i)); };
function label(txt, col) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = col; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 27, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.fillText(txt, 32, 47); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.set(.9, .9, 1); s.renderOrder = 5; s.raycast = () => { }; return s; }
function addPart(type, x, z, fixed) {
  const d = DEFS[type], g = new THREE.Group(); g.position.set(x, 0, z);
  const upd = d.build(g) || (() => { });
  const p = { id: pid++, type, def: d, g, s: d.init ? d.init() : {}, upd, fixed: !!fixed, vd: 0, i: 0 }; g.userData.part = p;
  d.terms.forEach((t, i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .35, 16), new THREE.MeshStandardMaterial({ color: d.tc ? d.tc[i] : 0xc9a24a, metalness: .6, roughness: .35 })); m.position.set(...t); m.userData.term = { p, i }; m.castShadow = true; g.add(m);
    const sl = new THREE.Mesh(new THREE.BoxGeometry(.7, .06, .1), new THREE.MeshStandardMaterial({ color: 0x222222 })); sl.position.set(t[0], t[1] + .2, t[2]); sl.rotation.y = .5; sl.userData.term = m.userData.term; g.add(sl);
    if (d.tl) { const s = label(d.tl[i], d.tlc ? d.tlc[i] : (d.tc[i] === 0xdd2222 ? '#c42222' : '#111')); s.position.set(t[0], t[1] + .95, t[2]); g.add(s); }
  });
  scene.add(g); parts.push(p); return p;
}
function mkWire(w) {
  if (w.mesh) { scene.remove(w.mesh); w.mesh.geometry.dispose(); }
  const a = tp(w.a), b = tp(w.b), mid = a.clone().add(b).multiplyScalar(.5), d = a.distanceTo(b); mid.y += .7 + d * .15; w.L = d * .2 + .3; w.mid = mid;
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().setY(a.y + .5), mid, b.clone().setY(b.y + .5), b]), 40, .07 + .035 * Math.sqrt(w.area), 8);
  w.mat = w.mat || new THREE.MeshStandardMaterial({ color: w.color, roughness: .6, emissive: 0 });
  w.mesh = new THREE.Mesh(geo, w.mat); w.mesh.userData.wire = w; w.mesh.castShadow = true; w.mesh.visible = !w.broken; scene.add(w.mesh); if (w.blob) w.blob.position.copy(mid);
}
function delWire(w) { scene.remove(w.mesh); if (w.blob) scene.remove(w.blob); wires = wires.filter(q => q !== w); }
function delPart(p) { wires.filter(w => w.a.p === p || w.b.p === p).forEach(delWire); scene.remove(p.g); parts = parts.filter(q => q !== p); if (sel === p) select(null); }
const src = addPart('src', -9, -3, true);
// ---- جعبه تجهیزات (کشویی) ----
let tab = 0;
function renderBox() {
  $('tabs').innerHTML = CATS.map((c, i) => `<button class="${i === tab ? 'on' : ''}" data-t="${i}">${c}</button>`).join('');
  $('list').innerHTML = Object.entries(DEFS).filter(([, d]) => d.cat === tab).map(([k, d]) => `<button data-k="${k}"><b>${d.icon}</b><span>${d.name.split(' (')[0]}</span></button>`).join('');
  $('tabs').querySelectorAll('button').forEach(b => b.onclick = () => { tab = +b.dataset.t; renderBox(); });
  $('list').querySelectorAll('button').forEach(b => b.onclick = () => { const p = addPart(b.dataset.k, -3 + Math.random() * 15, -5 + Math.random() * 10); hist.push({ p }); select(p); $('drawer').classList.remove('open'); });
}
renderBox();
$('bTools').onclick = () => $('drawer').classList.toggle('open');
$('vSl').oninput = e => { src.s.v = +e.target.value; $('vLb').textContent = src.s.v.toFixed(1); };
$('lSl').oninput = e => { src.s.lim = +e.target.value; $('lLb').textContent = src.s.lim; };
function select(p) {
  sel = p; if (!p) { $('info').style.display = 'none'; return; }
  $('info').style.display = 'block';
  $('info').innerHTML = `<b>${p.def.name}</b><br>${p.def.info || ''}<br><span id="live"></span><br>${p.fixed ? '' : '<button id="rot">⟳ چرخش</button> <button id="del">🗑 حذف قطعه</button>'}`;
  if (!p.fixed) { $('rot').onclick = () => { p.g.rotation.y += Math.PI / 2; wires.filter(w => w.a.p === p || w.b.p === p).forEach(mkWire); }; $('del').onclick = () => delPart(p); }
}
// ---- تعامل: کشیدن قطعه، لمس ترمینال، چرخش دوربین با کشیدن فضای خالی ----
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let drag = null;
const pick = ev => { const r = cv.getBoundingClientRect(); ptr.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam); };
const partOf = o => { while (o) { if (o.userData.part) return o.userData.part; o = o.parent; } };
function hlTerm(e, on) { const m = e.p.g.children.find(c => c.userData.term && c.userData.term.i === e.i && c.geometry.type === 'CylinderGeometry'); if (m) m.material.emissive.set(on ? 0x00ff88 : 0); }
function termTap(e) {
  if (!pend) { pend = e; hlTerm(e, true); }
  else if (pend.p === e.p && pend.i === e.i) { hlTerm(pend, false); pend = null; }
  else { let c = wcolor; for (const t of [pend, e]) if (t.p === src) c = t.i ? 0x3a3a3a : 0xd62020; const w = { a: pend, b: e, color: c, area: warea, T: 25 }; mkWire(w); wires.push(w); hist.push({ w }); hlTerm(pend, false); pend = null; }
}
addEventListener('pointerdown', ev => {
  if (ev.target !== cv) return; pick(ev);
  const h = ray.intersectObjects(scene.children, true).find(q => q.object.userData.term || q.object.userData.wire || partOf(q.object));
  if (!h) { ctl.enabled = true; if (pend) { hlTerm(pend, false); pend = null; } return; }
  ctl.enabled = false; const o = h.object;
  if (o.userData.wire) { delWire(o.userData.wire); return; }
  const p = partOf(o); select(p); const pt = new THREE.Vector3(); ray.ray.intersectPlane(plane, pt);
  drag = { p, local: p.g.worldToLocal(h.point.clone()), term: o.userData.term || null, off: p.g.position.clone().sub(pt), sx: ev.clientX, sy: ev.clientY, moved: false };
}, true);
addEventListener('pointermove', ev => {
  if (!drag) return; if (Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) > 6) drag.moved = true;
  if (!drag.moved || drag.p.fixed) return; if (drag.p.type === 'plug') drag.p.s.sock = null; pick(ev); const pt = new THREE.Vector3();
  if (ray.ray.intersectPlane(plane, pt)) { const q = pt.add(drag.off); drag.p.g.position.set(cl(q.x, -14, 14), 0, cl(q.z, -8, 8)); wires.filter(w => w.a.p === drag.p || w.b.p === drag.p).forEach(mkWire); }
});
addEventListener('pointerup', () => {
  if (drag && !drag.moved) { if (drag.term) termTap(drag.term); else if (drag.p.def.tap) drag.p.def.tap(drag.p.s, drag.local); }
  if (drag && drag.moved && drag.p.type === 'plug') { const pl = drag.p, sk = parts.filter(q => q.type === 'schuko').map(q => [q, Math.hypot(q.g.position.x - pl.g.position.x, q.g.position.z - pl.g.position.z)]).sort((a, b) => a[1] - b[1])[0];
    if (sk && sk[1] < 3) { pl.g.position.set(sk[0].g.position.x, -.2, sk[0].g.position.z); pl.g.rotation.y = sk[0].g.rotation.y + Math.PI; pl.s.sock = sk[0]; } else pl.s.sock = null; wires.filter(w => w.a.p === pl || w.b.p === pl).forEach(mkWire); }
  drag = null; ctl.enabled = true; });
// ---- شبیه‌سازی (گام‌های ۱۰ms) ----
function wireVis(w) {
  const T = w.T; w.mat.color.set(w.bare ? 0xb87333 : w.color); if (!w.bare) w.mat.color.lerp(new THREE.Color(0x2a1d10), cl((T - 90) / 70));
  if (T > 450) w.mat.emissive.copy(bbColor(T + 273)).multiplyScalar(cl((T - 450) / 650)); else w.mat.emissive.setRGB(cl((T - 50) / 400) * .25, 0, 0);
  if (w.broken) { w.mesh.visible = false; if (!w.blob) { w.blob = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff6a00 })); w.blob.position.copy(w.mid); scene.add(w.blob); } w.blob.material.color.setRGB(1, cl((T - 300) / 800) * .5, 0).multiplyScalar(cl((T - 200) / 500) + .15); }
}
function tick(dt, last) {
  let n = 1; parts.forEach(p => p.n = p.def.terms.map(() => n++));
  const build = () => { const els = []; parts.forEach(p => p.def.els(p.n, p.s).forEach(e => { e._p = p; els.push(e); })); parts.forEach(p => { if (p.type === 'plug' && p.s.sock && parts.includes(p.s.sock)) [0, 1, 2].forEach(k => els.push({ k: 'R', a: p.n[k], b: p.s.sock.n[k], r: .003 })); });
    wires.forEach(w => els.push({ k: 'R', a: w.a.p.n[w.a.i], b: w.b.p.n[w.b.i], r: w.broken ? 1e9 : Math.max(1e-4, .0175 * w.L / w.area * (1 + .00393 * (w.T - 20))), _w: w })); return els; };
  src.s.on = running; src.s.sc = 1;
  let els = build(), sol = solveCircuit(n, els);
  const d = -sol.I[els.findIndex(e => e._p === src && e.main)]; if (d > src.s.lim) { src.s.sc = src.s.lim / d; els = build(); sol = solveCircuit(n, els); }
  els.forEach((e, k) => { if (e.main) { e._p.vd = sol.V[e.a] - sol.V[e.b]; e._p.i = sol.I[k]; } });
  parts.forEach(p => p.cur = {}); els.forEach((e, k) => { if (e.tag) { const c = e._p.cur; c[e.tag] = e.tag === 'g' ? (c.g || 0) + Math.abs(sol.I[k]) : sol.I[k]; } });
  els.forEach(e => { if (e.main && e._p.def.post) e._p.def.post(e._p.s, e._p.vd, e._p.i, dt, e._p.cur); });
  els.forEach((e, k) => { const w = e._w; if (!w) return; const I = sol.I[k], A = w.area * 1e-6, Cw = 1.3 * 8960 * A * w.L * 385, S = Math.PI * (2 * Math.sqrt(A / Math.PI) + .002) * w.L;
    const loss = 10 * S * (w.T - 25) + .5 * 5.67e-8 * S * ((w.T + 273) ** 4 - 298 ** 4); w.T += (I * I * e.r - loss) / Cw * dt * TS; if (w.T > 160) w.bare = true; if (w.T > 1085) w.broken = true; });
  if (!last) return;
  const del = running ? Math.max(0, -src.i) : 0, msgs = [];
  if (running && del < 1e-4) msgs.push('⚠ مدار باز است یا مسیر برگشت جریان وجود ندارد.');
  if (running && del >= src.s.lim * .75) msgs.push('⛔ اتصال کوتاه / اضافه‌بار شدید: منبع در حد جریان کار می‌کند.');
  parts.forEach(p => {
    if (p.s.burnt) msgs.push(`🔥 ${p.def.name.split(' ')[0]} سوخت/از کار افتاد (حد حرارتی یا مکانیکی).`);
    if (p.type === 'led' && p.s.rev) msgs.push('⚠ قطبیت LED معکوس است.');
    if (p.type === 'fuse' && p.s.blown) msgs.push('⚠ فیوز سوخته؛ برای تعویض لمس کنید.');
    if (p.type === 'mcb' && p.s.tr) msgs.push('⚠ کلید مینیاتوری عمل کرد؛ لمس = ریست.');
    if (p.type === 'batt' && !p.s.burnt && p.s.T > 60) msgs.push(`🌡 باتری داغ است (${p.s.T.toFixed(0)}°C) — خطر ترکیدن.`);
    if (p.type === 'res' && !p.s.burnt && p.s.T > 120) msgs.push(`🌡 مقاومت بیش از توان مجاز داغ است (${p.s.T.toFixed(0)}°C).`);
    if (p.type === 'motor' && !p.s.burnt && Math.abs(p.i) > 1.5 && Math.abs(p.s.w) < 20) msgs.push(`⚠ روتور قفل است؛ سیم‌پیچ ${p.s.T.toFixed(0)}°C.`);
    if (p.type === 'ammeter' && Math.abs(p.i) > 5) msgs.push('⚠ آمپرمتر موازی بسته شده است؛ باید سری شود.');
  });
  const leak = parts.filter(p => p.type === 'earth').reduce((a, p) => a + (p.cur.g || 0), 0); if (running && leak > .01) msgs.push(`⚡ نشتی ${(leak * 1000).toFixed(0)}mA به زمین — بدون محافظ جان خطر برق‌گرفتگی است.`);
  parts.forEach(p => { if (p.type === 'rcd' && p.s.tr) msgs.push('⚠ RCD عمل کرد (جریان باقیمانده ≥ ۳۰mA)؛ لمس اهرم = ریست.'); });
  const mt = Math.max(25, ...wires.map(w => w.T));
  if (mt > 60 && mt <= 105) msgs.push(`🌡 سیم گرم شده (${mt.toFixed(0)}°C).`);
  if (mt > 105) msgs.push(`🔥 سیم بسیار داغ (${mt.toFixed(0)}°C): روکش PVC نرم می‌شود.`);
  if (wires.some(w => w.bare)) msgs.push('🔥 روکش یک سیم ذوب شد و مس لخت شد.');
  if (wires.some(w => w.broken)) msgs.push('⛔ یک سیم ذوب شد و مدار قطع شد (دمای ذوب مس ۱۰۸۵°C).');
  wires.forEach(wireVis);
  $('hV').textContent = (running ? src.vd : 0).toFixed(1) + ' V'; $('hI').textContent = del.toFixed(2) + ' A';
  $('hR').textContent = del > 1e-4 ? (src.vd / del).toFixed(1) + ' Ω' : '∞ Ω'; $('hP').textContent = (src.vd * del).toFixed(2) + ' W';
  $('msg').innerHTML = [...new Set(msgs)].join('<br>'); parts.forEach(p => p.upd(p.s));
  if (sel && $('live')) { const s = sel.s; $('live').textContent = `V = ${sel.vd.toFixed(3)} V ، I = ${sel.i.toFixed(4)} A ، P = ${(sel.vd * sel.i).toFixed(3)} W` + (s.T !== undefined ? (sel.type === 'lamp' ? ` ، T = ${s.T.toFixed(0)} K` : ` ، T = ${s.T.toFixed(0)} °C`) : ''); }
  lastMsgs = [...new Set(msgs)];
}
function step(dt) { const n = Math.max(1, Math.ceil(dt / .01)); for (let k = 0; k < n; k++) tick(dt / n, k === n - 1); }
let lastMsgs = [];
// ---- مأموریت‌ها ----
const L = () => parts.filter(p => p.type === 'lamp'), lit = () => L().filter(p => p.s.B > .05 && !p.s.burnt), has = t => parts.some(p => p.type === t);
const MS = [
  ['یک مدار ساده بسازید که با فشردن کلید، لامپ روشن شود.', () => lit().length >= 1 && has('sw1')],
  ['دو لامپ را موازی روشن کنید.', () => lit().length >= 2 && L().every(p => Math.abs(p.vd - src.s.v) < .8)],
  ['دو لامپ را سری ببندید (ولتاژ هر کدام ≈ نصف).', () => lit().length >= 2 && L().every(p => Math.abs(p.vd - src.s.v / 2) < 1.2)],
  ['فیوز را در مسیر قرار دهید و لامپ را روشن کنید.', () => lit().length >= 1 && parts.some(p => p.type === 'fuse' && Math.abs(p.i) > .05)],
  ['جریان لامپ را با آمپرمتر (سری) اندازه بگیرید.', () => lit().length >= 1 && parts.some(p => p.type === 'ammeter' && Math.abs(p.i) > .05 && Math.abs(p.i) < 5)],
  ['ولتاژ دو سر لامپ را با ولت‌متر (موازی) اندازه بگیرید.', () => lit().length >= 1 && parts.some(p => p.type === 'voltmeter' && p.vd > 1)],
  ['موتور را فقط با باتری قلمی (AA) به چرخش درآورید.', () => parts.some(p => p.type === 'motor' && Math.abs(p.s.w) > 50)],
  ['LED را با مقاومت مناسب و قطبیت درست روشن کنید.', () => parts.some(p => p.type === 'led' && p.s.B > .3 && !p.s.burnt)],
];
function missions() { const m = MS[mi]; $('mission').innerHTML = m ? `<b>🎯 مأموریت ${mi + 1}/${MS.length}:</b><br>${m[0]}` : '<b>🏆 همه مأموریت‌ها تمام شد!</b>'; $('score').textContent = '🏆 امتیاز: ' + score; }
missions(); let mt = 0;
// ---- دکمه‌ها ----
const ov = $('rep'); ov.onclick = () => ov.style.display = 'none';
const setRun = r => { running = r; $('bStart').classList.toggle('on', r); $('bStop').classList.toggle('on', !r); }; setRun(false);
$('bStart').onclick = () => setRun(true); $('bStop').onclick = () => setRun(false);
$('bReset').onclick = () => { parts.forEach(p => { if (p.def.init) { const keep = p.type === 'src' ? { v: p.s.v, lim: p.s.lim } : {}; p.s = Object.assign(p.def.init(), keep); } }); wires.forEach(w => { w.T = 25; w.bare = w.broken = false; w.mesh.visible = true; if (w.blob) { scene.remove(w.blob); w.blob = null; } }); setRun(false); };
$('bClear').onclick = () => [...wires].forEach(delWire);
$('bUndo').onclick = () => { const h = hist.pop(); if (!h) return; if (h.w) delWire(h.w); else delPart(h.p); };
$('bCam').onclick = fit;
$('bRep').onclick = () => { $('drawer').classList.remove('open'); ov.style.display = 'block'; ov.innerHTML = `<h3>گزارش مدار</h3>` + parts.map(p => `${p.def.name.split(' (')[0]}: V=${p.vd.toFixed(2)} I=${p.i.toFixed(3)}` + (p.s.T !== undefined && p.type !== 'lamp' ? ` T=${p.s.T.toFixed(0)}°C` : '')).join('<br>') + `<br>دمای سیم‌ها: ` + (wires.map(w => w.T.toFixed(0) + '°C').join('، ') || '—') + `<h3>خطاها و هشدارها</h3>` + (lastMsgs.join('<br>') || 'خطایی شناسایی نشد.') + `<br><small>(لمس برای بستن) — شبیه‌ساز آموزشی است؛ تضمین ایمنی تجهیزات واقعی نیست.</small>`; };
$('bHelp').onclick = () => { $('drawer').classList.remove('open'); ov.style.display = 'block'; ov.innerHTML = `<h3>راهنما</h3>۱. «🧰 تجهیزات» را بزنید، قطعه را انتخاب کنید و روی میز بکشید.<br>۲. روی یک ترمینال لمس کنید، سپس ترمینال دیگر: سیم ساخته می‌شود. لمس سیم = حذف.<br>۳. کلید/فیوز/مینیاتوری/مقاومت را با لمس تغییر دهید.<br>۴. ولتاژ و حد جریان منبع را در «تجهیزات ← منبع تغذیه» تنظیم کنید. ترمینال سیاه منبع = منفی.<br>۵. «شروع» منبع را روشن و «توقف» خاموش می‌کند.<br>۶. فضای خالی را بکشید تا دوربین بچرخد؛ دو انگشت = زوم.<br>۷. گرمای سیم، مقاومت، باتری و موتور برای نمایش ${TS} برابر سریع‌تر از واقعیت شبیه‌سازی می‌شود.<br><small>(لمس برای بستن)</small>`; };
document.querySelectorAll('.col').forEach(b => b.onclick = () => { wcolor = +b.dataset.c; document.querySelectorAll('.col').forEach(q => q.classList.remove('on')); b.classList.add('on'); });
$('bArea').onclick = () => { warea = warea === .5 ? 1.5 : warea === 1.5 ? 2.5 : .5; $('bArea').textContent = 'سطح مقطع: ' + warea + ' mm²'; };
let t0 = performance.now();
function loop() { requestAnimationFrame(loop); const t = performance.now(), dt = Math.min(.05, (t - t0) / 1000); t0 = t; step(dt); mt += dt; if (mt > .5) { mt = 0; if (MS[mi] && MS[mi][1]()) { score += 100; mi++; missions(); } } ctl.update(); R.render(scene, cam); }
loop();

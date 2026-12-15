// Chedraui (Boulevard Alfinio Flores Beltrán) modelado a mano a partir de fotos de calle (feb 2024).
// Polígonos reales de OpenStreetMap (D.modelos.chedraui): edificio, cine, terreno, estacionamientos y parada.
// Solo nombres en texto simple: sin logotipos de las marcas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export async function crearChedraui(S, D) {
  const M = D.modelos?.chedraui; if (!M?.edificio) return { colisiones: [] };
  try { await document.fonts.load('800 160px Montserrat'); } catch (e) {}
  const G = new THREE.Group(); G.name = 'chedraui'; S.add(G);
  const col = [];  // colisiones {p, h} en metros
  const V2 = (x, z) => new THREE.Vector2(x, z);
  const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const capa = (m, n) => { m.polygonOffset = true; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -n * 6; return m; };
  const plano = (pts, y) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => V2(x, -z)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
  const extruye = (pts, h, y0 = 0) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => V2(x, -z))), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g; };
  const dentro = (x, z, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) r = !r; } return r; };
  // caja girada: centro (x,z), ancho a lo largo de u, fondo a lo largo de n, de y0 a y0+h
  const caja = (x, z, ang, w, d, h, y0, mat, choca = false) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y0 + h / 2, z); m.rotation.y = -ang; G.add(m);
    if (choca) { const ux = Math.cos(ang), uz = Math.sin(ang), nx = -uz, nz = ux, p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + ux * a * w / 2 + nx * b * d / 2, z + uz * a * w / 2 + nz * b * d / 2]); col.push({ p, h: y0 + h }); } return m; };
  // texto en un plano (canvas → textura), de dos caras si hace falta
  const letrero = (txt, w, h, { fondo = null, color = '#fff', borde = null, fuente = 800, sub = null, subColor = null } = {}) => {
    const cv = document.createElement('canvas'), k = 64; cv.width = Math.round(w * k); cv.height = Math.round(h * k); const c = cv.getContext('2d');
    if (fondo) { c.fillStyle = fondo; c.fillRect(0, 0, cv.width, cv.height); }
    if (borde) { c.strokeStyle = borde; c.lineWidth = cv.height * .08; c.strokeRect(0, 0, cv.width, cv.height); }
    const fs = cv.height * (sub ? .5 : .68); c.font = `${fuente} ${fs}px Montserrat, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    let s = fs; while (c.measureText(txt).width > cv.width * .9 && s > 8) { s *= .95; c.font = `${fuente} ${s}px Montserrat, Arial, sans-serif`; }
    c.fillStyle = color; c.fillText(txt, cv.width / 2, cv.height * (sub ? .4 : .53));
    if (sub) { c.font = `italic 700 ${cv.height * .2}px Montserrat, Arial, sans-serif`; c.fillStyle = subColor || color; c.fillText(sub, cv.width / 2, cv.height * .76); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tx, transparent: !fondo, side: THREE.DoubleSide }));
  };

  // ---------- marco del edificio: fachada = lado que da al bulevar ----------
  const E = M.edificio.slice(0, -1); const cen = E.reduce((a, p) => [a[0] + p[0] / E.length, a[1] + p[1] / E.length], [0, 0]);
  const alf = D.calles.filter((c) => /Alfinio/.test(c.n || '')).flatMap((c) => c.p);
  const dAlf = (x, z) => Math.min(...alf.map((q) => Math.hypot(q[0] - x, q[1] - z)));
  let fi = 0, fd = 1e9; for (let i = 0; i < E.length; i++) { const a = E[i], b = E[(i + 1) % E.length], d = dAlf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (d < fd) { fd = d; fi = i; } }
  const A = E[fi], B = E[(fi + 1) % E.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L]; let n = [-u[1], u[0]];
  const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; if ((cen[0] - mid[0]) * n[0] + (cen[1] - mid[1]) * n[1] > 0) n = [-n[0], -n[1]]; // n apunta hacia afuera (al estacionamiento)
  const ang = Math.atan2(u[1], u[0]);
  const P = (a, b) => [mid[0] + u[0] * a + n[0] * b, mid[1] + u[1] * a + n[1] * b]; // a = a lo largo de la fachada, b = hacia el bulevar

  // ---------- terreno: asfalto, rayas de cajones ----------
  const asf = capa(lam('#3B3E42'), 9);
  const pisos = [M.lote, ...(M.estacionamientos || [])].filter(Boolean).map((p) => plano(p, .02));
  G.add(new THREE.Mesh(mergeGeometries(pisos.map((g) => g.toNonIndexed())), asf));
  const rayas = [];
  for (const b0 of [10, 24, 38, 52, 66]) for (let a = -L / 2 + 4; a < L / 2 - 2; a += 2.7) {
    const [x, z] = P(a, b0 + 2.5); if (![M.lote, ...(M.estacionamientos || [])].some((p) => p && dentro(x, z, p))) continue;
    const g = new THREE.PlaneGeometry(.12, 5).rotateX(-Math.PI / 2); g.rotateY(-ang); g.translate(x, .03, z); rayas.push(g); }
  if (rayas.length) G.add(new THREE.Mesh(mergeGeometries(rayas), capa(new THREE.MeshBasicMaterial({ color: '#D9DCDF' }), 10)));

  // ---------- edificio principal ----------
  const muro = lam('#CFCAC0'), techoM = lam('#B9B5AC');
  G.add(new THREE.Mesh(extruye(E, 9), muro)); col.push({ p: E, h: 9 });
  G.add(new THREE.Mesh(extruye(E, .25, 9), techoM));
  // equipos de aire en el techo
  for (let i = 0; i < 14; i++) { const [x, z] = P(-L / 2 + 8 + (i % 7) * (L - 16) / 6, -14 - Math.floor(i / 7) * 22); caja(x, z, ang, 3.2, 2.2, 1.6, 9.25, lam('#A9ADB1')); }
  // franja de vidrio y puertas en planta baja
  const vidrio = lam('#2C3A48', { emissive: '#0d1620' });
  caja(...P(-6, .35), ang, 60, .5, 3.6, 0, vidrio);
  // fachada alta gris con letras grandes
  const panel = lam('#C9CED3');
  caja(...P(-4, .9), ang, 74, 1.2, 4.6, 8.6, panel);
  caja(...P(-4, 1.6), ang, 74, .3, .35, 8.6, lam('#6E757C'));
  const tit = letrero('CHEDRAUI', 44, 4.2, { color: '#55606B', fuente: 800 }); tit.position.set(...[P(-4, 1.56)[0], 10.9, P(-4, 1.56)[1]]); tit.rotation.y = -ang + Math.PI; G.add(tit);
  { const [x, z] = P(-4, 1.56); tit.position.set(x, 10.9, z); tit.lookAt(x + n[0], 10.9, z + n[1]); }
  // bloque naranja de la entrada principal
  const naranja = lam('#D9622B');
  caja(...P(34, 3.2), ang, 13, 6.4, 14.5, 0, naranja, true);
  caja(...P(34, 6.5), ang, 13.4, .3, 1.1, 13.4, lam('#B84A1C'));
  caja(...P(34, 6.45), ang, 6, .3, 4.2, 0, vidrio);
  { const r = letrero('BIENVENIDO', 9, 1.6, { color: '#ffffff', fuente: 700 }); const [x, z] = P(34, 6.5); r.position.set(x, 6.2, z); r.lookAt(x + n[0], 6.2, z + n[1]); G.add(r); }
  // marquesina de la entrada
  caja(...P(34, 9), ang, 16, 5, .5, 4.4, lam('#E9ECEF'));
  for (const s of [-1, 1]) caja(...P(34 + s * 7.2, 11), ang, .4, .4, 4.4, 0, lam('#8A8F95'), true);

  // ---------- cine (azul con franja blanca) ----------
  if (M.cine) { const C = M.cine.slice(0, -1);
    G.add(new THREE.Mesh(extruye(C, 11), lam('#1F4E9C'))); G.add(new THREE.Mesh(extruye(C, 1.3, 11), lam('#F1F3F5'))); col.push({ p: C, h: 12.3 });
    let ci = 0, cd = 1e9; for (let i = 0; i < C.length; i++) { const a = C[i], b = C[(i + 1) % C.length], d = dAlf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (d < cd) { cd = d; ci = i; } }
    const a = C[ci], b = C[(ci + 1) % C.length], cc = C.reduce((s, p) => [s[0] + p[0] / C.length, s[1] + p[1] / C.length], [0, 0]);
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const nl = Math.hypot(nx, nz); nx /= nl; nz /= nl; if ((cc[0] - mx) * nx + (cc[1] - mz) * nz > 0) { nx = -nx; nz = -nz; }
    const t = letrero('CINÉPOLIS', 16, 3, { color: '#ffffff' }); t.position.set(mx + nx * .1, 8, mz + nz * .1); t.lookAt(mx + nx, 8, mz + nz); G.add(t); }
  // parada de autobuses
  if (M.parada) { const Pp = M.parada.slice(0, -1); G.add(new THREE.Mesh(extruye(Pp, .35, 3.4), lam('#D7DADD'))); G.add(new THREE.Mesh(extruye(Pp, 3.4), lam('#C2B9A6', { transparent: true, opacity: .25 }))); }

  // ---------- pasillo techado en el estacionamiento ----------
  { const b0 = 17; caja(...P(-6, b0), ang, 78, 4.2, .35, 4.3, lam('#C3C7CB'));
    for (let a = -44; a <= 32; a += 8) for (const s of [-1.7, 1.7]) caja(...P(a, b0 + s), ang, .22, .22, 4.3, 0, lam('#8A8F95')); }
  // camellones con árboles (tronco encalado, como en las fotos)
  const tronco = lam('#EDEBE6'), copa = lam('#4F7A3A', { flatShading: true }), copa2 = lam('#5E8A45', { flatShading: true });
  const arbol = (x, z, r) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(.16, .22, 2.6, 8), tronco); t.position.set(x, 1.3, z); G.add(t);
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), Math.random() < .5 ? copa : copa2); c.position.set(x, 2.6 + r * .7, z); c.scale.y = .75; G.add(c); col.push({ p: [[x - .3, z - .3], [x + .3, z - .3], [x + .3, z + .3], [x - .3, z + .3]], h: 2.6 }); };
  for (let a = -42; a <= 30; a += 12) { const [x, z] = P(a, 31); arbol(x, z, 2.3); }
  // torres de luz del estacionamiento
  const torre = lam('#B9BDC1'), foco = new THREE.MeshBasicMaterial({ color: '#FFF6D8' });
  for (const [a, b] of [[-36, 45], [0, 45], [30, 45], [-36, 72], [0, 72], [30, 72]]) { const [x, z] = P(a, b); if (!(M.lote && dentro(x, z, M.lote)) && !(M.estacionamientos || []).some((p) => dentro(x, z, p))) continue;
    caja(x, z, ang, .5, .5, 15, 0, torre, true); caja(x, z, ang, 2.6, .5, .5, 15, torre); for (const s of [-1, 1]) caja(x + u[0] * s, z + u[1] * s, ang, .7, .7, .3, 14.75, foco); }

  // ---------- anuncio alto del bulevar (texto simple, sin logo) ----------
  const pin = D.pines.find((p) => /chedraui/i.test(p.n));
  if (pin) { const x = pin.x, z = pin.z; caja(x, z, ang, 1.4, 1.4, 24, 0, lam('#E6E8EA'), true);
    const marco = caja(x, z, ang, 10.6, 1.1, 5.6, 23, lam('#1F4E9C'));
    for (const s of [-1, 1]) { const t = letrero('CHEDRAUI', 9.8, 4.8, { fondo: '#ffffff', color: '#D7332A', sub: 'cuesta menos', subColor: '#D7332A' }); t.position.set(x + n[0] * s * .57, 25.8, z + n[1] * s * .57); t.lookAt(t.position.x + n[0] * s, 25.8, t.position.z + n[1] * s); G.add(t); } }
  // anuncio azul delgado junto a la entrada norte
  { const [x, z] = P(-L / 2 - 6, 70); caja(x, z, ang, .9, .5, 13, 0, lam('#25469A'), true); caja(x, z, ang, 1.6, .9, 4, 9, lam('#25469A')); caja(x, z, ang, 2.4, 1.4, .3, 6, lam('#1B1F24')); }

  // ---------- barda amarilla con ENTRADA (lado norte del terreno) ----------
  { const [x0, z0] = P(-L / 2 - 10, 78), dir = [-n[0], -n[1]], largo = 80, bang = Math.atan2(dir[1], dir[0]);
    const cx = x0 + dir[0] * largo / 2, cz = z0 + dir[1] * largo / 2; caja(cx, cz, bang, largo, .35, 2.6, 0, lam('#E2C463'), true); caja(cx, cz, bang, largo, .45, .25, 2.6, lam('#F2EEE2'));
    for (let k = 0; k < largo; k += 4) caja(x0 + dir[0] * k, z0 + dir[1] * k, bang, .35, .5, 2.8, 0, lam('#D4B24E'));
    const e = letrero('← ENTRADA', 3, .9, { fondo: '#1E7A3C', color: '#ffffff', borde: '#ffffff' }); e.position.set(x0 + dir[0] * 4 + n[0] * 2.5, 1.2, z0 + dir[1] * 4 + n[1] * 2.5); e.lookAt(e.position.x + n[0], 1.2, e.position.z + n[1]); G.add(e);
    // dos espectaculares sobre la barda
    for (const [k, c1, c2] of [[22, '#C62828', '#1B1F24'], [46, '#1E3A8A', '#E5E7EB']]) { const x = x0 + dir[0] * k - n[0] * 2, z = z0 + dir[1] * k - n[1] * 2;
      caja(x, z, bang, .5, .5, 9, 0, lam('#5F6368'), true); const b = letrero('ANUNCIO', 11, 4.4, { fondo: c1, color: c2, fuente: 900 }); b.position.set(x, 10.6, z); b.lookAt(x + n[0], 10.6, z + n[1]); G.add(b); } }

  // ---------- taxis formados frente al bulevar ----------
  const carro = (x, z, a, base) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -a; G.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(4.3, .7, 1.75), lam('#F4F4F2')); b.position.y = .62; g.add(b);
    const r = new THREE.Mesh(new THREE.BoxGeometry(4.32, .32, 1.77), lam(base)); r.position.y = .45; g.add(r);
    const c = new THREE.Mesh(new THREE.BoxGeometry(2.2, .55, 1.6), lam('#2C3640')); c.position.set(-.2, 1.24, 0); g.add(c);
    const ct = new THREE.Mesh(new THREE.BoxGeometry(2.1, .08, 1.62), lam(base)); ct.position.set(-.2, 1.54, 0); g.add(ct);
    for (const [wx, wz] of [[1.35, .85], [1.35, -.85], [-1.35, .85], [-1.35, -.85]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, .24, 14).rotateX(Math.PI / 2), lam('#1A1A1A')); w.position.set(wx, .33, wz); g.add(w); }
    col.push({ p: [[-2.2, -.9], [2.2, -.9], [2.2, .9], [-2.2, .9]].map(([p, q]) => [x + Math.cos(a) * p - Math.sin(a) * q, z + Math.sin(a) * p + Math.cos(a) * q]), h: 1.6 }); };
  for (let k = 0; k < 7; k++) { const [x, z] = P(-20 + k * 3.1, 92); carro(x, z, ang + Math.PI / 2, '#C8202F'); }

  // ---------- postes de luz con cables sobre el bulevar ----------
  { const ruta = D.calles.filter((c) => /Alfinio/.test(c.n || '')).map((c) => c.p).sort((a, b) => b.length - a.length)[0] || [];
    const tops = []; let acc = 0;
    for (let i = 0; i < ruta.length - 1; i++) { const [x1, z1] = ruta[i], [x2, z2] = ruta[i + 1], l = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / l, uz = (z2 - z1) / l;
      for (let s = (32 - acc % 32) % 32; s < l; s += 32) { const x = x1 + ux * s, z = z1 + uz * s; if (Math.hypot(x - mid[0], z - mid[1]) > 260) continue;
        const px = x + uz * 9.5, pz = z - ux * 9.5, pa = Math.atan2(uz, ux);
        caja(px, pz, pa, .35, .35, 11, 0, lam('#B5B1A8'), true); caja(px, pz, pa + Math.PI / 2, 2.6, .18, .18, 10.2, lam('#8C8C8C'));
        tops.push(new THREE.Vector3(px, 10.4, pz)); }
      acc += l; }
    const lin = []; for (let i = 0; i < tops.length - 1; i++) if (tops[i].distanceTo(tops[i + 1]) < 45) for (const o of [-1, 0, 1]) { const a = tops[i].clone(), b = tops[i + 1].clone(); a.y += o * .25; b.y += o * .25; lin.push(a, b); }
    if (lin.length) G.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lin), new THREE.LineBasicMaterial({ color: '#202326' }))); }

  // punto de aparición: en el estacionamiento, frente a la entrada naranja, mirando al edificio
  const ap = P(37, 21);
  return { grupo: G, colisiones: col, centro: { x: mid[0] + n[0] * 30, z: mid[1] + n[1] * 30 }, aparecer: { x: ap[0], z: ap[1], r: Math.atan2(-n[0], -n[1]) } };
}

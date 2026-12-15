// Boulevard Alfinio Flores Beltrán: del cruce con el Libramiento (origen) hasta Chedraui.
// Hecho a partir de fotos de calle (feb 2024): comercios de colores de 1 y 2 pisos, lonas, cortinas,
// banqueta con guarnición amarilla, postes con cables, torre de farmacia, espectaculares,
// y el cruce con SEMÁFOROS que funcionan, letrero verde de destinos y el súper de la esquina.
// Los nombres van en texto simple, sin logotipos.
import * as THREE from 'three';

export function crearBulevar(S, D) {
  const B = D.modelos?.bulevar; if (!B?.eje) return { colisiones: [], anima: () => {} };
  const G = new THREE.Group(); G.name = 'bulevar'; S.add(G);
  const col = [];
  let semilla = 7; const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const elige = (a) => a[Math.floor(rnd() * a.length)];
  const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const capa = (m, n) => { m.polygonOffset = true; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -n * 6; return m; };
  const cacheM = new Map(); const M = (c) => { if (!cacheM.has(c)) cacheM.set(c, lam(c)); return cacheM.get(c); };
  const caja = (x, z, ang, w, d, h, y0, mat, choca = false) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof mat === 'string' ? M(mat) : mat); m.position.set(x, y0 + h / 2, z); m.rotation.y = -ang; G.add(m);
    if (choca) { const ux = Math.cos(ang), uz = Math.sin(ang), nx = -uz, nz = ux; col.push({ p: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + ux * a * w / 2 + nx * b * d / 2, z + uz * a * w / 2 + nz * b * d / 2]), h: y0 + h }); } return m; };
  const texto = (lineas, w, h, { fondo = null, color = '#fff', borde = null, fuente = 800, italica = false, vertical = false } = {}) => {
    const cv = document.createElement('canvas'), k = 48; cv.width = Math.max(8, Math.round(w * k)); cv.height = Math.max(8, Math.round(h * k)); const c = cv.getContext('2d');
    if (fondo) { c.fillStyle = fondo; c.fillRect(0, 0, cv.width, cv.height); }
    if (borde) { c.strokeStyle = borde; c.lineWidth = Math.min(cv.width, cv.height) * .06; c.strokeRect(0, 0, cv.width, cv.height); }
    c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (vertical) { const L = [...lineas[0]], fs = Math.min(cv.width * .8, cv.height / L.length * .95); c.font = `${fuente} ${fs}px Montserrat, Arial, sans-serif`; L.forEach((ch, i) => c.fillText(ch, cv.width / 2, (i + .5) * cv.height / L.length)); }
    else { const n = lineas.length; let fs = cv.height / n * .66; const f = () => `${italica ? 'italic ' : ''}${fuente} ${fs}px Montserrat, Arial, sans-serif`; c.font = f();
      const mw = Math.max(...lineas.map((l) => c.measureText(l).width)); if (mw > cv.width * .92) { fs *= cv.width * .92 / mw; c.font = f(); }
      lineas.forEach((l, i) => c.fillText(l, cv.width / 2, (i + .54) * cv.height / n)); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tx, transparent: !fondo, side: THREE.DoubleSide }));
  };
  const pon = (m, x, y, z, fx, fz) => { m.position.set(x, y, z); m.lookAt(x + fx, y, z + fz); G.add(m); return m; };
  const dentroP = (x, z, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) r = !r; } return r; };

  // ---------- qué ya está ocupado: calles, edificios reales y el terreno de Chedraui ----------
  const ANCHO = { primary: 14, primary_link: 9, secondary: 12, tertiary: 10, tertiary_link: 8, unclassified: 8, residential: 7.5, living_street: 6, service: 5 };
  const segs = []; for (const c of D.calles) { const hw = (ANCHO[c.c] || 5) / 2; for (let i = 0; i < c.p.length - 1; i++) { const [x1, z1] = c.p[i], [x2, z2] = c.p[i + 1]; if (Math.min(Math.hypot(x1, z1), Math.hypot(x2, z2)) < 500) segs.push([x1, z1, x2, z2, hw]); } }
  const dSeg = (x, z, [x1, z1, x2, z2]) => { const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2)); return Math.hypot(x - x1 - dx * t, z - z1 - dz * t); };
  const enCalle = (x, z, m = .6) => segs.some((s) => dSeg(x, z, s) < s[4] + m);
  const ch = D.modelos?.chedraui || {};
  const ocupados = [ch.lote, ch.edificio, ch.cine, ch.parada, ...(ch.estacionamientos || []), ...D.edificios.filter((b) => Math.hypot(b.p[0][0], b.p[0][1]) < 520).map((b) => b.p)].filter(Boolean);
  const ocupado = (x, z) => ocupados.some((p) => dentroP(x, z, p));
  const libre = (esq) => esq.every(([x, z]) => !enCalle(x, z) && !ocupado(x, z));

  // ---------- brazos del cruce (origen) ----------
  const J = [.35, .15], nrm = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
  const brazos = [
    { id: 'sur', eje: B.eje, hw: B.ancho / 2, hasta: 1e9 },                                  // hacia Chedraui (fotos)
    { id: 'norte', eje: [J, [-22.8, -40.3], [-44, -78]], hw: 6, hasta: 60 },                 // Alfinio hacia el centro
    { id: 'este', eje: [J, [122, -56.6]], hw: 11, hasta: 60 },                                // Libramiento (dos sentidos)
    { id: 'oeste', eje: [J, [-175, 78]], hw: 11, hasta: 60 },
  ];
  for (const b of brazos) { const [x, z] = b.eje[1]; b.d = nrm(x - J[0], z - J[1]); }
  const bN = brazos.find((b) => b.id === 'norte'), bE = brazos.find((b) => b.id === 'este');
  // lado del Libramiento-este que mira al norte: ahí va el súper
  const nE = [-bE.d[1], bE.d[0]], ladoSuper = (nE[0] * bN.d[0] + nE[1] * bN.d[1]) > 0 ? 1 : -1;

  // ---------- comercios ----------
  const COLORES = ['#E07A3A', '#E98BB0', '#73C356', '#3F7FD6', '#F1EFEA', '#F2C94C', '#C8C3B8', '#93D3E3', '#D9473F', '#F0A35E', '#E8E3D3', '#B7D96B'];
  const GIROS = ['FARMACIA', 'FERRETERÍA', 'RECARGAS', 'AZULEJOS Y MÁRMOLES', 'NOVEDADES', 'CHICHARRONES', 'FRUTAS Y LEGUMBRES', 'ANUNCIOS', 'PINTURAS',
    'HERRERÍA', 'ALIMENTOS', 'TORTILLERÍA', 'PAPELERÍA', 'DESECHABLES', 'DINERO INMEDIATO', 'CONSULTORIO', 'TALLER', 'ABARROTES', 'LONCHERÍA', 'ESTÉTICA',
    'REFACCIONES', 'MATERIALES', 'TACOS', 'POLLOS ASADOS', 'CERRAJERÍA', 'MUEBLES', 'ÓPTICA', 'CELULARES', 'ZAPATERÍA', 'JUGOS Y LICUADOS'];
  const LONAS = ['#2E6FD0', '#D93636', '#E9E9E9', '#F2B33D', '#3BA55C', '#7A4FC9'];
  const vidrio = lam('#25313B', { emissive: '#0b1218' });
  function comercio(x, z, ang, w, d, fx, fz) { // fx,fz = hacia la calle
    const pisos = rnd() < .45 ? 2 : 1, h = pisos === 2 ? 6.6 + rnd() * .6 : 3.5 + rnd() * .6, color = elige(COLORES);
    caja(x, z, ang, w, d, h, 0, color, true);
    const fx0 = x + fx * (d / 2 + .02), fz0 = z + fz * (d / 2 + .02);
    // planta baja: cortina metálica o vitrina
    if (rnd() < .5) caja(fx0, fz0, ang, w * .78, .12, 2.6, .15, rnd() < .5 ? '#9AA0A6' : '#C9A227');
    else caja(fx0, fz0, ang, w * .8, .12, 2.5, .2, vidrio);
    // letrero del giro
    const g = elige(GIROS), fondo = elige(['#ffffff', '#FFF3C4', '#1E3A8A', '#C62828', '#2E7D32', '#F57C00']), letra = fondo === '#ffffff' || fondo === '#FFF3C4' ? elige(['#C62828', '#1E3A8A', '#2E7D32', '#111']) : '#ffffff';
    pon(texto([g], w * .92, 1.05, { fondo, color: letra, fuente: 900, italica: rnd() < .3 }), fx0 + fx * .1, 3.25, fz0 + fz * .1, fx, fz);
    // lona inclinada (a veces)
    if (rnd() < .55) { const l = new THREE.Mesh(new THREE.BoxGeometry(w * .95, .06, 2.2), M(elige(LONAS))); l.position.set(fx0 + fx * 1.05, 2.85, fz0 + fz * 1.05); l.rotation.order = 'YXZ'; l.rotation.y = -ang; l.rotation.x = -.28 * (fx * Math.sin(ang) * -1 + fz * Math.cos(ang) >= 0 ? 1 : -1); G.add(l); }
    // segundo piso: ventanas y barandal
    if (pisos === 2) { for (let k = -1; k <= 1; k += 2) caja(fx0 + Math.cos(ang) * k * w * .22, fz0 + Math.sin(ang) * k * w * .22, ang, w * .28, .1, 1.3, 4.4, '#33414D');
      if (rnd() < .5) caja(fx0 + fx * .6, fz0 + fz * .6, ang, w * .9, 1.2, .12, 3.9, '#D5D1C8'); }
    // tinaco negro en la azotea
    if (rnd() < .45) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 1.3, 12), M('#1C1C1C')); t.position.set(x - fx * d * .25, h + .65, z - fz * d * .25); G.add(t); }
  }
  // recorre un eje (polilínea) y llena ambos lados con comercios
  function fila(b, lado) {
    const e = b.eje, set = b.hw + 2.6; let acc = 0;
    for (let i = 0; i < e.length - 1; i++) {
      const [x1, z1] = e[i], [x2, z2] = e[i + 1], L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L, nx = -uz * lado, nz = ux * lado, ang = Math.atan2(uz, ux);
      let s = acc === 0 ? 14 : 1.5;
      while (s < L - 2 && acc + s < b.hasta) {
        const w = 6 + rnd() * 6, d = 10 + rnd() * 4, cx = x1 + ux * (s + w / 2) + nx * (set + d / 2), cz = z1 + uz * (s + w / 2) + nz * (set + d / 2);
        const esq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => [cx + ux * a * w / 2 + nx * c * d / 2, cz + uz * a * w / 2 + nz * c * d / 2]);
        if (b.id === 'este' && lado === ladoSuper) break;           // ahí va el súper
        if (Math.hypot(cx - J[0], cz - J[1]) > 12 && libre(esq)) {
          if (rnd() < .07) { s += w + .5; continue; }                // lote baldío
          comercio(cx, cz, ang, w, d, -nx, -nz);
        }
        s += w + .15 + rnd() * .5;
      }
      acc += L;
    }
  }
  for (const b of brazos) for (const lado of [1, -1]) fila(b, lado);

  // ---------- banqueta con guarnición amarilla a los dos lados del bulevar ----------
  const ban = lam('#B9B5AC'), gua = lam('#E3C04A');
  for (let i = 0; i < B.eje.length - 1; i++) { const [x1, z1] = B.eje[i], [x2, z2] = B.eje[i + 1], L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L, ang = Math.atan2(uz, ux);
    for (const lado of [1, -1]) { const nx = -uz * lado, nz = ux * lado, o = B.ancho / 2 + 1.3, mx = (x1 + x2) / 2 + nx * o, mz = (z1 + z2) / 2 + nz * o;
      if (ocupado(mx, mz)) continue;
      caja(mx, mz, ang, L, 2.6, .16, 0, ban); caja(mx - nx * 1.25, mz - nz * 1.25, ang, L, .2, .2, 0, gua); } }
  // raya central amarilla
  { const r = []; for (let i = 0; i < B.eje.length - 1; i++) { const [x1, z1] = B.eje[i], [x2, z2] = B.eje[i + 1], L = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(z2 - z1, x2 - x1);
      for (let s = 2; s < L; s += 6) { const g = new THREE.PlaneGeometry(3, .15).rotateX(-Math.PI / 2); g.rotateY(-ang); g.translate(x1 + (x2 - x1) * s / L, .05, z1 + (z2 - z1) * s / L); r.push(g); } }
    for (const g of r) G.add(new THREE.Mesh(g, capa(new THREE.MeshBasicMaterial({ color: '#E8C547' }), 11))); }

  // ---------- postes de luz y cables (lado contrario a Chedraui, en todo el tramo) ----------
  { const tops = []; let acc = 0;
    for (let i = 0; i < B.eje.length - 1; i++) { const [x1, z1] = B.eje[i], [x2, z2] = B.eje[i + 1], L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L;
      for (let s = (30 - acc % 30) % 30; s < L; s += 30) { if (acc + s < 20) continue; const px = x1 + ux * s - uz * -(B.ancho / 2 + .8), pz = z1 + uz * s + ux * -(B.ancho / 2 + .8), pa = Math.atan2(uz, ux);
        caja(px, pz, pa, .32, .32, 10.5, 0, '#B5B1A8', true); caja(px, pz, pa + Math.PI / 2, 2.4, .16, .16, 9.7, '#8C8C8C'); tops.push(new THREE.Vector3(px, 9.9, pz)); }
      acc += L; }
    const lin = []; for (let i = 0; i < tops.length - 1; i++) for (const o of [-.3, 0, .3, .6]) { const a = tops[i].clone(), b = tops[i + 1].clone(); a.y += o; b.y += o; lin.push(a, b); }
    if (lin.length) G.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lin), new THREE.LineBasicMaterial({ color: '#1E2124' }))); }

  // ---------- torre de la farmacia (como en las fotos, ~70 m antes del cruce) ----------
  { const e = B.eje; let acc = 0, px = 0, pz = 0, fx = 0, fz = 0;
    for (let i = 0; i < e.length - 1; i++) { const [x1, z1] = e[i], [x2, z2] = e[i + 1], L = Math.hypot(x2 - x1, z2 - z1); if (acc + L >= 72) { const t = (72 - acc) / L, ux = (x2 - x1) / L, uz = (z2 - z1) / L; const lado = -1;
        px = x1 + (x2 - x1) * t - uz * lado * (B.ancho / 2 + 4); pz = z1 + (z2 - z1) * t + ux * lado * (B.ancho / 2 + 4); fx = ux; fz = uz; break; } acc += L; }
    const ang = Math.atan2(fz, fx);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) caja(px + a * .7, pz + b * .7, 0, .12, .12, 22, 0, '#7D8288', true);
    for (let y = 2; y < 22; y += 2.2) caja(px, pz, 0, 1.6, 1.6, .08, y, '#7D8288');
    const v = texto(['FARMACIA'], 1.6, 10, { fondo: '#ffffff', color: '#1E3A8A', vertical: true, fuente: 900 });
    pon(v, px + fx * .9, 13, pz + fz * .9, -fx, -fz); const v2 = v.clone(); pon(v2, px - fx * .9, 13, pz - fz * .9, fx, fz);
    const disco = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, .35, 28).rotateX(Math.PI / 2), M('#F4F4F4')); disco.position.set(px, 23.6, pz); disco.rotation.y = -ang + Math.PI / 2; G.add(disco); }

  // ---------- espectaculares sobre azoteas ----------
  const ESPEC = [['¡ENTREGA INMEDIATA!', '#C62828', '#ffffff'], ['SEMINUEVOS', '#1E3A8A', '#F2C94C'], ['DE VENTA AQUÍ', '#2E7D32', '#ffffff'], ['DISPONIBLE', '#1E40AF', '#ffffff']];
  { const e = B.eje; let acc = 0, k = 0;
    for (let i = 0; i < e.length - 1 && k < ESPEC.length; i++) { const [x1, z1] = e[i], [x2, z2] = e[i + 1], L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L;
      for (let s = 0; s < L && k < ESPEC.length; s += 1) { if ((acc + s) < 110 + k * 55) continue; const lado = k % 2 ? 1 : -1, o = B.ancho / 2 + 9, x = x1 + ux * s - uz * lado * o, z = z1 + uz * s + ux * lado * o;
        if (ocupado(x, z)) { k++; continue; }
        caja(x, z, 0, .45, .45, 12, 0, '#5F6368', true); const [t, f, c] = ESPEC[k]; const m = texto([t], 11, 4.2, { fondo: f, color: c, fuente: 900, italica: true }); pon(m, x, 12.5, z, uz * lado, -ux * lado); k++; }
      acc += L; } }

  // ---------- EL CRUCE: semáforos, letrero verde, cebras ----------
  const luces = []; // {mats:[r,a,v], fase}
  const fRojo = new THREE.MeshBasicMaterial({ color: '#3a0d0d' }), fAmb = new THREE.MeshBasicMaterial({ color: '#3a2a08' }), fVer = new THREE.MeshBasicMaterial({ color: '#0b2a14' });
  const ON = { r: '#FF3B30', a: '#FFC400', v: '#2EE06A' }, OFF = { r: '#3a0d0d', a: '#3a2a08', v: '#0b2a14' };
  function semaforo(b, fase, letrero) {
    const n = [-b.d[1], b.d[0]], dist = 13, lat = b.hw + 1.6;
    const px = J[0] + b.d[0] * dist + n[0] * lat, pz = J[1] + b.d[1] * dist + n[1] * lat, ang = Math.atan2(b.d[1], b.d[0]);
    caja(px, pz, ang, .4, .4, 7.2, 0, '#5B6066', true);
    const brazo = b.hw + 1.4; const bx = px - n[0] * brazo / 2, bz = pz - n[1] * brazo / 2; caja(bx, bz, ang + Math.PI / 2, brazo, .22, .22, 6.8, '#5B6066');
    for (const k of [.45, .9]) { const lx = px - n[0] * brazo * k, lz = pz - n[1] * brazo * k; // dos cabezas sobre los carriles
      caja(lx, lz, ang, .5, .55, 1.7, 5.0, '#1B1E21'); const mats = ['r', 'a', 'v'].map((c) => new THREE.MeshBasicMaterial({ color: OFF[c] }));
      mats.forEach((m, i) => { const s = new THREE.Mesh(new THREE.CircleGeometry(.19, 16), m); pon(s, lx + b.d[0] * .3, 6.35 - i * .52, lz + b.d[1] * .3, b.d[0], b.d[1]); });
      luces.push({ mats, fase }); }
    // semáforo peatonal/bajo en el poste
    caja(px, pz, ang, .45, .5, 1.5, 2.6, '#1B1E21'); { const mats = ['r', 'a', 'v'].map((c) => new THREE.MeshBasicMaterial({ color: OFF[c] }));
      mats.forEach((m, i) => { const s = new THREE.Mesh(new THREE.CircleGeometry(.16, 16), m); pon(s, px + b.d[0] * .27, 3.8 - i * .45, pz + b.d[1] * .27, b.d[0], b.d[1]); }); luces.push({ mats, fase }); }
    if (letrero) { const L = texto(letrero, 6.2, 2.6, { fondo: '#1E6B3A', color: '#ffffff', borde: '#ffffff', fuente: 800 }); pon(L, px - n[0] * (brazo + 2.2), 7.9, pz - n[1] * (brazo + 2.2), b.d[0], b.d[1]);
      caja(px - n[0] * (brazo + 1), pz - n[1] * (brazo + 1), ang + Math.PI / 2, 4.6, .15, .15, 7.0, '#5B6066'); }
  }
  for (const b of brazos) semaforo(b, b.id === 'sur' || b.id === 'norte' ? 0 : 1,
    b.id === 'sur' ? ['↑ CENTRO', '↑ COSTA ESMERALDA', '← MISANTLA   TLAPACOYAN →'] : b.id === 'oeste' ? ['↑ MISANTLA', '→ CENTRO'] : b.id === 'este' ? ['↑ TLAPACOYAN', '← CENTRO'] : null);
  // cebras en cada brazo
  { const geos = []; for (const b of brazos) { const n = [-b.d[1], b.d[0]], dist = 10.5, ang = Math.atan2(b.d[1], b.d[0]);
      for (let o = -b.hw + .6; o < b.hw - .3; o += 1.1) { const g = new THREE.PlaneGeometry(3.2, .55).rotateX(-Math.PI / 2); g.rotateY(-ang); g.translate(J[0] + b.d[0] * dist + n[0] * o, .05, J[1] + b.d[1] * dist + n[1] * o); geos.push(g); } }
    const m = capa(new THREE.MeshBasicMaterial({ color: '#EDEDED' }), 12); for (const g of geos) G.add(new THREE.Mesh(g, m)); }

  // ---------- el súper de la esquina (verde, con su torre de anuncio) ----------
  { const d = bE.d, n = [nE[0] * ladoSuper, nE[1] * ladoSuper], ang = Math.atan2(d[1], d[0]), largo = 44, fondo = 24, s0 = 15, set = bE.hw + 9;
    const cx = J[0] + d[0] * (s0 + largo / 2) + n[0] * (set + fondo / 2), cz = J[1] + d[1] * (s0 + largo / 2) + n[1] * (set + fondo / 2);
    caja(cx, cz, ang, largo, fondo, 7.2, 0, '#D8D4CA', true);
    const fx = cx - n[0] * (fondo / 2 + .05), fz = cz - n[1] * (fondo / 2 + .05);
    caja(fx, fz, ang, largo, .3, 2.2, 5.2, '#9BCB3C'); for (const y of [5.35, 5.9, 6.45]) caja(fx - n[0] * .2, fz - n[1] * .2, ang, largo, .12, .14, y, '#6FA82B');
    pon(texto(['SUPER 2000'], 22, 2.4, { color: '#2E8B2E', fuente: 900 }), fx - n[0] * .35, 6.1, fz - n[1] * .35, -n[0], -n[1]);
    caja(fx, fz, ang, largo * .8, .2, 2.8, .2, vidrio);
    // estacionamiento al frente y guarnición amarilla
    caja(cx - n[0] * (fondo / 2 + 4.5), cz - n[1] * (fondo / 2 + 4.5), ang, largo, 9, .05, 0, '#8E8A82');
    caja(cx - n[0] * (fondo / 2 + 9), cz - n[1] * (fondo / 2 + 9), ang, largo, .25, .22, 0, gua);
    // torre de anuncio en la esquina
    const tx = J[0] + d[0] * (s0 - 2) + n[0] * (set + 4), tz = J[1] + d[1] * (s0 - 2) + n[1] * (set + 4);
    caja(tx, tz, ang, 1.2, 1.2, 9, 0, '#C9C4BA', true); caja(tx, tz, ang, 5, 1, 11, 9, '#F7F7F2', true);
    pon(texto(['SUPER', '2000', 'OFERTAS'], 4.8, 10.5, { fondo: '#F7F7F2', color: '#2E8B2E', fuente: 900 }), tx - n[0] * .55, 14.5, tz - n[1] * .55, -n[0], -n[1]);
    pon(texto(['SUPER', '2000', 'OFERTAS'], 4.8, 10.5, { fondo: '#F7F7F2', color: '#2E8B2E', fuente: 900 }), tx - d[0] * 2.55, 14.5, tz - d[1] * 2.55, -d[0], -d[1]); }

  // ---------- ciclo de los semáforos: verde 10 s, ámbar 2.5 s, rojo (mientras el otro va) ----------
  const CIC = 25, VERDE = 10, AMB = 2.5;
  function anima(ms) { const t = (ms / 1000) % CIC;
    for (const l of luces) { const tt = (t - l.fase * CIC / 2 + CIC) % CIC, est = tt < VERDE ? 'v' : tt < VERDE + AMB ? 'a' : 'r';
      l.mats[0].color.set(est === 'r' ? ON.r : OFF.r); l.mats[1].color.set(est === 'a' ? ON.a : OFF.a); l.mats[2].color.set(est === 'v' ? ON.v : OFF.v); } }
  anima(0);
  return { grupo: G, colisiones: col, anima };
}

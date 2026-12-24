// CONSTRUIR (acto 3 de la historia): QWERTY arma cosas con planos, pieza por pieza, usando los materiales
// que obtiene al DESCOMPONER. BIT nombra cada pieza mientras sube. Lo construido es parte de la ciudad:
// se puede romper, descomponer y reconstruir como todo lo demás.
import * as THREE from 'three';
import { materializable, disolvente } from './materializar.js';
import { MITAD, envC, cerca as cercaW } from './ciudad.js';

export const MATS = [
  { id: 'concreto', n: 'CONCRETO', c: '#c9d2dc' },
  { id: 'acero', n: 'ACERO', c: '#7fdcff' },
  { id: 'vidrio', n: 'VIDRIO', c: '#b98cff' },
  { id: 'circuitos', n: 'CIRCUITOS', c: '#4dffa0' },
];
// lo que te da cada cosa al descomponerla
const RINDE = {
  EDIFICIO: o => ({ concreto: 3 + Math.round(o.h / 4), acero: 2 + Math.round(o.h / 8), vidrio: 1 + Math.round(o.h / 8) }),
  CASA: () => ({ concreto: 6, vidrio: 2, acero: 1 }),
  AUTO: () => ({ acero: 3, vidrio: 1, circuitos: 1 }),
  POSTE: () => ({ acero: 1, circuitos: 1 }),
  'ÁRBOL': () => ({ circuitos: 1 }),
  'GRÚA': () => ({ acero: 8, concreto: 2 }),
  TANQUE: () => ({ acero: 3 }),
  CHIMENEA: () => ({ concreto: 3, acero: 1 }),
  DRON: () => ({ circuitos: 2, acero: 1 }),
  PORTAL: () => ({ circuitos: 2 }),
};

// ---------- materiales de lo que construye QWERTY (holograma sólido con orillas cian) ----------
const M = {
  concreto: new THREE.MeshStandardMaterial({ color: '#273240', roughness: .8, metalness: .15 }),
  acero: new THREE.MeshStandardMaterial({ color: '#1b222c', roughness: .35, metalness: .85 }),
  vidrio: new THREE.MeshStandardMaterial({ color: '#7fdcff', roughness: .05, metalness: .3, transparent: true, opacity: .28, depthWrite: false }),
  hoja: new THREE.MeshStandardMaterial({ color: '#0c3b26', roughness: .7, emissive: '#1f8a55', emissiveIntensity: .35 }),
  llanta: new THREE.MeshStandardMaterial({ color: '#0b0d10', roughness: .9 }),
  luz: new THREE.MeshBasicMaterial({ color: '#dff6ff' }),
  rojo: new THREE.MeshStandardMaterial({ color: '#5a1014', roughness: .5, metalness: .4, emissive: '#d11c1c', emissiveIntensity: .25 }),
  portal: new THREE.MeshBasicMaterial({ color: '#7fdcff', transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
};
const caja = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const cil = (r1, r2, h, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const g = new THREE.CylinderGeometry(r1, r2, h, 14); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };

// Planos: cada pieza = [nombre real, [[geometría, material], ...]]
export const PLANOS = [
  { id: 'POSTE', n: 'POSTE DE LUZ', tipo: 'POSTE', w: .8, d: .8, h: 6.3, costo: { acero: 2, circuitos: 1 }, piezas: () => [
    ['Base', [[cil(.28, .32, .3, 0, .15), 'concreto']]],
    ['Fuste', [[cil(.08, .11, 5.7, 0, 3.15), 'acero']]],
    ['Brazo', [[caja(1.3, .09, .09, .6, 5.95), 'acero']]],
    ['Luminaria', [[caja(.55, .16, .32, 1.2, 5.85), 'luz']]],
  ] },
  { id: 'ÁRBOL', n: 'ÁRBOL DIGITAL', tipo: 'ÁRBOL', w: 3.2, d: 3.2, h: 6.2, costo: { circuitos: 2 }, piezas: () => [
    ['Raíz', [[cil(.9, 1.1, .2, 0, .1), 'concreto']]],
    ['Tronco', [[cil(.16, .27, 3.2, 0, 1.7), 'acero']]],
    ['Copa', [[(() => { const g = new THREE.IcosahedronGeometry(1.6, 1); g.translate(0, 4.5, 0); return g; })(), 'hoja']]],
  ] },
  { id: 'AUTO', n: 'AUTO', tipo: 'AUTO', w: 2.1, d: 4.4, h: 1.6, costo: { acero: 5, vidrio: 2, circuitos: 2 }, piezas: () => [
    ['Chasis', [[caja(1.7, .18, 4, 0, .38), 'acero']]],
    ['Motor', [[caja(.9, .5, .8, 0, .72, 1.35), 'rojo']]],
    ['Ejes', [[cil(.06, .06, 1.9, 0, .36, 1.35, 0, Math.PI / 2), 'acero'], [cil(.06, .06, 1.9, 0, .36, -1.35, 0, Math.PI / 2), 'acero']]],
    ['Llantas', [[-1, 1].flatMap(s => [1.35, -1.35].map(z => [cil(.36, .36, .26, s * .92, .36, z, 0, Math.PI / 2), 'llanta']))].flat()],
    ['Carrocería', [[caja(1.9, .5, 4.2, 0, .78), 'rojo'], [caja(1.7, .08, 2, 0, 1.52, -.3), 'rojo']]],
    ['Cristales', [[caja(1.72, .46, 1.95, 0, 1.25, -.3), 'vidrio']]],
  ] },
  // muros = cajas de choque en coordenadas del plano [x, z, mitadAncho, mitadFondo, techo, base?]; la puerta queda libre
  { id: 'CASA', n: 'CASA', tipo: 'CASA', w: 8, d: 8, h: 4, costo: { concreto: 8, vidrio: 2, acero: 1 }, interior: true,
    muros: [[0, -3.88, 4, .15, 3.3], [-3.88, 0, .15, 4, 3.3], [3.88, 0, .15, 4, 3.3], [-1.375, 3.88, 2.625, .15, 3.3], [3.175, 3.88, .825, .15, 3.3], [0, 0, 4.3, 4.3, 3.6, 3.3]],
    piezas: () => [
    ['Cimentación', [[caja(8.4, .3, 8.4, 0, .15), 'concreto']]],
    ['Muros', [[caja(8, 3, .25, 0, 1.8, -3.88), 'concreto', 'muro'], [caja(.25, 3, 7.5, 3.88, 1.8), 'concreto', 'muro'], [caja(.25, 3, 7.5, -3.88, 1.8), 'concreto', 'muro'],
      [caja(5.25, 3, .25, -1.375, 1.8, 3.88), 'concreto', 'muro'], [caja(1.65, 3, .25, 3.175, 1.8, 3.88), 'concreto', 'muro'], [caja(1.1, .9, .25, 1.8, 2.85, 3.88), 'concreto', 'muro']]],
    ['Ventanas', [[caja(2, 1.2, .3, -2, 2, 3.9), 'vidrio'], [caja(2, 1.2, .3, 2.2, 2, -3.9), 'vidrio'], [caja(.3, 1.2, 2, 3.9, 2), 'vidrio']]],
    ['Puerta', [[caja(.08, 2.1, 1.05, 1.27, 1.35, 4.45), 'acero']]],
    ['Losa', [[caja(8.6, .3, 8.6, 0, 3.45), 'concreto', 'techo'], [caja(8.6, .5, .15, 0, 3.85, 4.25), 'concreto', 'techo']]],
  ] },
  { id: 'EDIFICIO', n: 'EDIFICIO DE 10 PISOS', tipo: 'EDIFICIO', w: 10, d: 10, h: 31, costo: { concreto: 24, acero: 12, vidrio: 8 }, interior: true,
    muros: [[0, -4.85, 4.9, .15, 30.3], [-4.85, 0, .15, 4.9, 30.3], [4.85, 0, .15, 4.9, 30.3], [-2.9, 4.85, 1.95, .15, 30.3], [2.9, 4.85, 1.95, .15, 30.3], [0, 4.85, 1, .15, 30.3, 3.1], [0, 0, .3, .3, 30.3],
      ...Array.from({ length: 9 }, (_, i) => [0, 0, 4.75, 4.75, 3.45 + i * 3, 3.15 + i * 3]), [0, 0, 5.2, 5.2, 30.8, 30.3]],
    piezas: () => [
    ['Cimentación', [[caja(11, .6, 11, 0, .3), 'concreto']]],
    ['Columnas', [-4.4, 0, 4.4].flatMap(x => [-4.4, 0, 4.4].filter(z => !(x === 0 && z === 4.4)).map(z => [caja(.6, 30, .6, x, 15.6, z), 'concreto']))],
    ['Losas', Array.from({ length: 9 }, (_, i) => [caja(9.6, .3, 9.6, 0, 3.3 + i * 3), 'concreto', 'techo'])],
    ['Fachada de vidrio', [[caja(9.6, 29.4, .1, 0, 15.6, -4.85), 'vidrio', 'muro'], [caja(.1, 29.4, 9.6, 4.85, 15.6), 'vidrio', 'muro'], [caja(.1, 29.4, 9.6, -4.85, 15.6), 'vidrio', 'muro'],
      [caja(3.8, 29.4, .1, -2.9, 15.6, 4.85), 'vidrio', 'muro'], [caja(3.8, 29.4, .1, 2.9, 15.6, 4.85), 'vidrio', 'muro'], [caja(2, 27.2, .1, 0, 16.7, 4.85), 'vidrio', 'muro'], [caja(2.2, .3, .3, 0, 3.15, 4.9), 'acero']]],
    ['Azotea', [[caja(10.4, .5, 10.4, 0, 30.55), 'acero', 'techo'], [cil(.05, .08, 3, 3, 32.3, 3), 'acero', 'techo'], [caja(.3, .3, .3, 3, 33.9, 3), 'luz', 'techo']]],
  ] },
  // PORTAL: se ponen en pareja; entras por uno y sales por el otro (cada pareja tiene su color)
  { id: 'PORTAL', n: 'PORTAL', tipo: 'PORTAL', w: 3.4, d: 1.2, h: 4, azotea: true, pared: true, acostable: true, costo: { circuitos: 2, acero: 1 }, piezas: (acostado) => acostado ? [
    // acostado: como un hoyo en el piso o en la azotea; te dejas caer dentro
    ['Base', [[caja(3.6, .08, 3.6, 0, .04), 'concreto']]],
    ['Anillo', [[(() => { const g = new THREE.TorusGeometry(1.5, .13, 12, 48); g.rotateX(Math.PI / 2); g.translate(0, .2, 0); return g; })(), 'acero']]],
    ['Núcleo de energía', [[(() => { const g = new THREE.CircleGeometry(1.38, 48); g.rotateX(-Math.PI / 2); g.translate(0, .18, 0); return g; })(), 'portal', 'portal']]],
  ] : [
    ['Base', [[caja(3.4, .2, 1.2, 0, .1), 'concreto']]],
    ['Anillo', [[(() => { const g = new THREE.TorusGeometry(1.5, .13, 12, 48); g.translate(0, 1.95, 0); return g; })(), 'acero']]],
    ['Núcleo de energía', [[(() => { const g = new THREE.CircleGeometry(1.38, 48); g.translate(0, 1.95, 0); return g; })(), 'portal', 'portal']]],
  ] },
  // la pluma, el contrapeso, la cabina y el cable giran juntos (sub-grupo «giro»); cable y gancho los mueve el operador
  { id: 'GRÚA', n: 'GRÚA TORRE', tipo: 'GRÚA', w: 3, d: 3, h: 40, costo: { acero: 16, concreto: 4 }, muros: [[0, 0, 1.6, 1.6, 1], [0, 0, .7, .7, 37]],
    gira: ['Pluma', 'Contrapeso', 'Cabina', 'Cable'], piezas: () => [
    ['Base de concreto', [[caja(3.2, 1, 3.2, 0, .5), 'concreto']]],
    ['Torre', [[caja(1.4, 36, 1.4, 0, 19), 'rojo']]],
    ['Pluma', [[caja(20, .9, .9, 7, 37.5), 'rojo']]],
    ['Contrapeso', [[caja(2.2, 1.6, 1.6, -4.5, 36.6), 'concreto'], [caja(5, .7, .7, -2.5, 37.5), 'rojo']]],
    ['Cabina', [[caja(1.6, 1.4, 1.6, 1.2, 36.2), 'vidrio']]],
    ['Cable', [[cil(.04, .04, 1, 0, -.5), 'acero', 'cable'], [caja(.9, .5, .9, 0, -.25), 'luz', 'gancho']]],
  ] },
];
const CLAVE = 'qwerty-materiales-v1';
const INICIO = { concreto: 10, acero: 6, vidrio: 3, circuitos: 4 }; // BIT te regala lo justo para tu primera casa

export function crearConstruir({ laboratorio = false, S, cam, ciudad, sonido, jugador, libre, aviso, flota, MOVIL, alPieza, alConstruido, alUsar, alPortal, alPortalSolo, alConstruir }) {
  // ---------- inventario ----------
  let inv = { ...INICIO };
  try { const g = JSON.parse(localStorage.getItem(CLAVE) || 'null'); if (g) inv = Object.assign({ concreto: 0, acero: 0, vidrio: 0, circuitos: 0 }, g); } catch (e) {}
  if (laboratorio) inv = Object.fromEntries(MATS.map(m => [m.id, 999]));
  const guarda = () => { if (laboratorio) return; try { localStorage.setItem(CLAVE, JSON.stringify(inv)); } catch (e) {} };
  const alcanza = pl => Object.entries(pl.costo).every(([k, n]) => inv[k] >= n);

  const hMats = document.createElement('div'); hMats.id = 'mats';
  document.getElementById('marcador')?.appendChild(hMats);
  function pintaMats(brilla) {
    hMats.innerHTML = MATS.map(m => `<span class="${brilla && brilla[m.id] ? 'sube' : ''}" style="--c:${m.c}"><i></i>${inv[m.id]}<em>${m.n}</em></span>`).join('');
    pintaPlanos();
  }
  function gana(tipo, o) {
    const f = RINDE[tipo]; if (!f) return null;
    const r = f(o || {}); let txt = [];
    for (const [k, n] of Object.entries(r)) { inv[k] += n; txt.push(`+${n} ${MATS.find(m => m.id === k).n}`); }
    guarda(); pintaMats(r);
    if (o && flota) flota(txt.join('  '), o.x, (o.base || 0) + Math.min(o.h || 2, 12) + 1, o.z, '#ffd60a');
    return r;
  }

  // ---------- catálogo de planos ----------
  let sel = 3; // empieza en CASA
  const hPlanos = document.createElement('div'); hPlanos.id = 'planos';
  document.body.appendChild(hPlanos);
  function pintaPlanos() {
    hPlanos.innerHTML = `<div class="tit">PLANOS <span>${MOVIL ? 'TOCA UNO' : 'Z · X CAMBIAR · C GIRAR / VOLTEAR · V ACOSTAR PORTAL'}</span></div><div class="fila">` + (MOVIL ? (PLANOS[sel].acostable && acostado ? `<button class="girar${bocaAbajo ? ' on' : ''}" data-girar="1"><b>↕</b><small>VOLTEAR</small></button>` : '<button class="girar" data-girar="1"><b>↻</b><small>GIRAR</small></button>') + (PLANOS[sel].acostable ? `<button class="girar${acostado ? ' on' : ''}" data-acostar="1"><b>${acostado ? '⤒' : '⤓'}</b><small>${acostado ? 'PARAR' : 'ACOSTAR'}</small></button>` : '') : '') + PLANOS.map((pl, i) =>
      `<button data-i="${i}" class="${i === sel ? 'on' : ''} ${alcanza(pl) ? '' : 'falta'}"><b>${pl.id}</b><small>${Object.entries(pl.costo).map(([k, n]) => `<i style="--c:${MATS.find(m => m.id === k).c}" class="${inv[k] >= n ? '' : 'no'}">${n}</i>`).join('')}</small></button>`).join('') + '</div>';
  }
  hPlanos.addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); e.stopPropagation(); if (!b) return; e.preventDefault();
    if (b.dataset.girar) { girar(); return; }
    if (b.dataset.acostar) { acostar(); return; }
    elegir(+b.dataset.i);
  });
  // girar: 90° más cada vez (en un muro el portal siempre mira hacia afuera)
  let giroExtra = 0;
  function girar() {
    // portal acostado: girar = voltearlo (boca arriba ↔ boca abajo) para ponerlos cara a cara
    if (PLANOS[sel].acostable && acostado) { bocaAbajo = !bocaAbajo; sonido.punto?.(3); aviso(bocaAbajo ? '↕ BOCA ABAJO' : '↕ BOCA ARRIBA'); pintaPlanos(); return; }
    giroExtra = (giroExtra + 1) % 4; sonido.punto?.(3); aviso(`↻ GIRADO ${giroExtra * 90}°`);
  }
  // acostar: el portal queda plano (en el piso o en una azotea) para dejarte caer dentro
  let acostado = false, bocaAbajo = false;
  function acostar() {
    if (!PLANOS[sel].acostable) { aviso('📐 SOLO EL PORTAL SE PUEDE ACOSTAR'); return; }
    acostado = !acostado; sonido.punto?.(4); aviso(acostado ? '⤓ PORTAL ACOSTADO' : '⤒ PORTAL PARADO'); armaFantasma(); pintaPlanos();
  }
  function elegir(i) {
    sel = (i + PLANOS.length) % PLANOS.length; pintaPlanos(); sonido.punto?.(2);
    const pl = PLANOS[sel]; if (!alcanza(pl)) aviso(`📐 ${pl.n} · TE FALTA MATERIAL`); else aviso(`📐 ${pl.n}`);
    armaFantasma();
  }

  // ---------- fantasma (vista previa en el piso) ----------
  const fant = new THREE.Group(); fant.visible = false; S.add(fant);
  const fantM = new THREE.LineBasicMaterial({ color: '#ffd60a', transparent: true, opacity: .9 });
  const fantC = new THREE.MeshBasicMaterial({ color: '#ffd60a', transparent: true, opacity: .1, depthWrite: false });
  function armaFantasma() {
    fant.clear(); const pl = PLANOS[sel];
    for (const [, partes] of pl.piezas(pl.acostable && acostado)) for (const [g, , rol] of partes) { if (rol === 'cable' || rol === 'gancho') continue; fant.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), fantM)); g.dispose?.(); }
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(pl.w + .6, pl.d + .6), fantC); piso.rotation.x = -Math.PI / 2; piso.position.y = .05; fant.add(piso);
  }
  armaFantasma();
  const ray = new THREE.Raycaster(), v3p = new THREE.Vector3(), dir = new THREE.Vector3(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  let lugar = null; // { x, z, y, rot, ok, motivo }
  function apunta(activo) {
    fant.visible = false; lugar = null; const P = jugador();
    if (!activo) return;
    cam.getWorldDirection(dir); ray.set(cam.position, dir);
    const pl = PLANOS[sel];
    // los planos de azotea (PORTAL) se pueden poner encima de un edificio: gana la azotea que veas primero
    let azotea = null;
    if (pl.azotea) {
      let mejor = 1e9;
      for (const c of ciudad.cajas) {
        if (c.off || c.techo < 2 || c.hw < 1.6 || c.hd < 1.6) continue;
        const k = (c.techo - ray.ray.origin.y) / ray.ray.direction.y; if (!(k > 0) || k >= mejor) continue;
        const x = ray.ray.origin.x + ray.ray.direction.x * k, z = ray.ray.origin.z + ray.ray.direction.z * k;
        if (Math.abs(x - c.x) < c.hw && Math.abs(z - c.z) < c.hd) { mejor = k; azotea = c; hit.set(x, c.techo, z); }
      }
      if (azotea && ray.ray.intersectPlane(plano, v3p) && ray.ray.origin.distanceTo(v3p) < mejor) azotea = null; // el piso está antes
    }
    // los planos de muro (PORTAL) se pegan a la pared de un edificio si la ves antes que el piso o la azotea
    let pared = null, nx = 0, nz = 0, hy = 0;
    const plano0 = pl.acostable && acostado;
    if (pl.pared) {
      const o = ray.ray.origin, v = ray.ray.direction;
      let mejor = azotea ? ray.ray.origin.distanceTo(hit) : (ray.ray.intersectPlane(plano, v3p) ? o.distanceTo(v3p) : 1e9);
      for (const c of ciudad.cajas) {
        if (c.off || c.techo < 3 || c.hw < 1.6 && c.hd < 1.6) continue;
        for (const [ax, s] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) {
          const cara = (ax === 'x' ? c.x + s * c.hw : c.z + s * c.hd), od = ax === 'x' ? o.x : o.z, vd = ax === 'x' ? v.x : v.z;
          if (vd * s >= 0) continue; // solo las caras que te miran
          const k = (cara - od) / vd; if (!(k > 0) || k >= mejor) continue;
          const px = o.x + v.x * k, py = o.y + v.y * k, pz = o.z + v.z * k;
          const dentro = ax === 'x' ? Math.abs(pz - c.z) < c.hd : Math.abs(px - c.x) < c.hw;
          if (!dentro || py < (c.base || 0) || py > c.techo) continue;
          mejor = k; pared = c; nx = ax === 'x' ? s : 0; nz = ax === 'z' ? s : 0; hy = py; hit.set(px, py, pz);
        }
      }
      if (pared) azotea = null;
    }
    if (!azotea && !pared && !ray.ray.intersectPlane(plano, hit)) return;
    const d = Math.hypot(hit.x - P.x, hit.z - P.z);
    if (d > 70 && !azotea && !pared) hit.set(P.x + (hit.x - P.x) / d * 70, 0, P.z + (hit.z - P.z) / d * 70);
    let x = Math.round(hit.x * 2) / 2, z = Math.round(hit.z * 2) / 2, y, rot, muroCorto = false;
    if (pared) {
      // pegado al muro, mirando hacia afuera; a lo largo del muro queda completo dentro de la pared
      const mitad = plano0 ? 1.8 : pl.w / 2, sale = plano0 ? 1.85 : pl.d / 2 + .05, lado = nx ? pared.hd : pared.hw; muroCorto = lado < mitad;
      if (nx) { x = pared.x + nx * (pared.hw + sale); z = Math.min(pared.z + lado - mitad, Math.max(pared.z - lado + mitad, hit.z)); }
      else { z = pared.z + nz * (pared.hd + sale); x = Math.min(pared.x + lado - mitad, Math.max(pared.x - lado + mitad, hit.x)); }
      rot = Math.atan2(nx, nz);
      const suelo = ciudad.piso(x, z);
      if (plano0) { y = Math.max(suelo, Math.min(pared.techo - .3, hy)); if (y < suelo + .6) y = suelo; } // acostado: repisa a la altura donde apuntes
      else { y = Math.max(suelo, Math.min(pared.techo - pl.h, hy - pl.h / 2)); if (y < suelo + .6) y = suelo; } // cerca del piso: se para en la calle
    } else {
      // de frente a ti (en pasos de 90°) + lo que hayas girado
      rot = Math.round(Math.atan2(P.x - x, P.z - z) / (Math.PI / 2)) * Math.PI / 2 + giroExtra * Math.PI / 2;
      y = azotea ? azotea.techo : ciudad.piso(x, z);
    }
    // acostado: si hay otro portal acostado arriba o abajo, se alinea con él (para caer justo dentro)
    let alineado = false;
    if (plano0) {
      const otro = hechos.find(h => h.tipo === 'PORTAL' && h.acostado && !h.roto && Math.hypot(h.x - x, h.z - z) < 6 && Math.abs(h.base - y) > 2.5);
      if (otro) { alineado = true; if (pared) { if (nx) z = otro.z; else x = otro.x; } else { x = otro.x; z = otro.z; } }
    }
    if (azotea && !alineado) { // en la azotea: si te pasas de la orilla, se recorre hacia dentro
      const g = Math.abs(Math.sin(rot)) > .5, ax = plano0 ? 1.8 : (g ? pl.d : pl.w) / 2, az = plano0 ? 1.8 : (g ? pl.w : pl.d) / 2;
      if (azotea.hw >= ax && azotea.hd >= az) { x = Math.min(azotea.x + azotea.hw - ax, Math.max(azotea.x - azotea.hw + ax, x)); z = Math.min(azotea.z + azotea.hd - az, Math.max(azotea.z - azotea.hd + az, z)); }
    }
    const gira = Math.abs(Math.sin(rot)) > .5; let hw = (gira ? pl.d : pl.w) / 2, hd = (gira ? pl.w : pl.d) / 2;
    if (plano0) hw = hd = 1.8;
    let ok = true, motivo = '';
    if (muroCorto) { ok = false; motivo = 'EL MURO ES MUY ANGOSTO'; }
    else if (d > 160) { ok = false; motivo = 'MUY LEJOS'; }
    else if (azotea && (Math.abs(x - azotea.x) + hw > azotea.hw + .1 || Math.abs(z - azotea.z) + hd > azotea.hd + .1)) { ok = false; motivo = 'NO CABE EN LA AZOTEA'; }
    else if (ciudad.cajas.some(c => !c.off && c !== azotea && c !== pared && c.techo > y + .3 && !(c.base && c.base > y + 4) && Math.abs(x - c.x) < hw + c.hw + (alineado ? -.05 : .3) && Math.abs(z - c.z) < hd + c.hd + (alineado ? -.05 : .3))) { ok = false; motivo = 'NO CABE AQUÍ'; }
    else if (hechos.some(h => !h.roto && h !== cargando && Math.abs(x - h.x) < hw + (h.w || 0) / 2 + .3 && Math.abs(z - h.z) < hd + (h.d || 0) / 2 + .3
      && y < h.base + (h.h || 0) - .1 && h.base < y + (plano0 ? .4 : pl.h) - .1)) { ok = false; motivo = 'YA HAY ALGO AQUÍ'; } // solo si chocan también en altura (azotea, muro y calle son lugares distintos)
    else if (Math.abs(P.x - x) < hw + .8 && Math.abs(P.z - z) < hd + .8 && Math.abs(P.y - y) < 3) { ok = false; motivo = 'MUY CERCA DE TI'; }
    else if (!alcanza(pl)) { ok = false; motivo = 'TE FALTA MATERIAL'; }
    const abajo = plano0 && bocaAbajo;
    lugar = { x, z, y, rot, hw, hd, ok, motivo, d: Math.hypot(x - P.x, z - P.z), pared, acostado: plano0, bocaAbajo: abajo, alineado };
    fant.visible = true; fant.position.set(x, y + (abajo ? .4 : 0), z); fant.rotation.set(abajo ? Math.PI : 0, rot, 0);
    const col = ok ? '#ffd60a' : '#ff4a4a'; fantM.color.set(col); fantC.color.set(col);
    fantM.opacity = .55 + Math.sin(performance.now() / 160) * .3;
  }
  function info(tecla) {
    const pl = PLANOS[sel];
    if (!lugar) return pl.pared ? '<span>APUNTA AL PISO O A UN MURO</span>' : '<span>APUNTA AL PISO</span>';
    if (!lugar.ok) return `${pl.n}<br><span style="color:#ff6a6a">${lugar.motivo}</span>`;
    return `${pl.n}${lugar.acostado ? (lugar.bocaAbajo ? ' · BOCA ABAJO' : ' · BOCA ARRIBA') : ''}${lugar.pared ? ' · EN EL MURO' : ''}${lugar.alineado ? ' · ALINEADO' : ''} · ${lugar.d.toFixed(0)} m<br><span>${tecla} = CONSTRUIR</span>`;
  }

  // ---------- construir ----------
  const hechos = [];
  const aMundo = (o, x, z) => { const c = Math.cos(o.rotY), s = Math.sin(o.rotY); return [o.x + x * c + z * s, o.z - x * s + z * c]; };
  const aLocal = (o, x, z) => { const dx = x - o.x, dz = z - o.z, c = Math.cos(o.rotY), s = Math.sin(o.rotY); return [dx * c - dz * s, dx * s + dz * c]; };
  function ponCajas(o) {
    for (const c of o.cajas || []) { const i = ciudad.cajas.indexOf(c); if (i >= 0) ciudad.cajas.splice(i, 1); }
    o.cajas = (o.pl.muros || []).map(([x, z, hw, hd, techo, base]) => {
      const [wx, wz] = aMundo(o, x, z), gira = Math.abs(Math.sin(o.rotY)) > .5, a = gira ? hd : hw, b = gira ? hw : hd;
      const c = { x: wx, z: wz, w: a + .45, d: b + .45, hw: a, hd: b, techo: o.base + techo, construida: true, dueno: o };
      if (base) c.base = o.base + base;
      ciudad.cajas.push(c); return c;
    });
  }
  function construir(t) {
    if (!lugar) return false;
    const pl = PLANOS[sel];
    if (!lugar.ok) { aviso(`📐 ${lugar.motivo}`); sonido.efecto?.('bip'); return false; }
    if (!laboratorio) for (const [k, n] of Object.entries(pl.costo)) inv[k] -= n;
    guarda(); pintaMats();
    // la «receta» de lo construido: con ella los demás jugadores de la sala levantan lo mismo
    const L = lugar, spec = { id: Math.random().toString(36).slice(2, 10), p: pl.id, x: +envC(L.x).toFixed(2), y: +L.y.toFixed(2), z: +envC(L.z).toFixed(2), rot: +L.rot.toFixed(4), hw: L.hw, hd: L.hd, acostado: !!L.acostado, bocaAbajo: !!L.bocaAbajo, pared: !!L.pared };
    levantar(spec, 'yo');
    alConstruir?.(spec);
    return true;
  }
  // levanta una construcción a partir de su receta (tuya o de otro jugador: dueno = su id)
  function levantar(spec, dueno) {
    const pl = PLANOS.find(p => p.id === spec.p); if (!pl) return null;
    const lugar = spec, remoto = dueno !== 'yo';
    const g = new THREE.Group(); g.position.set(lugar.x, lugar.y + (lugar.bocaAbajo ? .4 : 0), lugar.z); g.rotation.set(lugar.bocaAbajo ? Math.PI : 0, lugar.rot, 0); S.add(g);
    const giro = new THREE.Group(); g.add(giro);
    const piezas = pl.piezas(lugar.acostado).map(([nombre, partes]) => {
      const meshes = partes.map(([geo, m, rol]) => {
        const mat = disolvente(M[m], m === 'rojo' ? '#ff6a6a' : '#7fdcff');
        const mesh = new THREE.Mesh(geo, mat); mesh.visible = false; (pl.gira?.includes(nombre) ? giro : g).add(mesh);
        const ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: '#7fdcff', transparent: true, opacity: 0 })); mesh.add(ed);
        geo.computeBoundingBox(); const cy = (geo.boundingBox.min.y + geo.boundingBox.max.y) / 2;
        return { mesh, mat, ed, rol, cy, opa: mat.opacity };
      });
      return { nombre, meshes };
    });
    const n = piezas.length; let ultPieza = -1;
    const o = materializable({ tipo: pl.tipo, x: lugar.x, z: lugar.z, base: lugar.y, w: lugar.hw * 2, d: lugar.hd * 2, h: lugar.acostado ? .4 : pl.h, porSeg: 1.5, crecer: (u) => {
      g.visible = u > .001;
      const k = u * n;
      piezas.forEach((p, i) => {
        const pu = Math.min(1, Math.max(0, (k - i) * 1.15));
        for (const m of p.meshes) {
          m.mesh.visible = pu > .001 && !(o.corte != null && m.rol === 'techo' && m.cy > o.corte); m.mat.userData.uProg.value = pu < 1 ? pu * 1.02 : 1.02;
          m.ed.material.opacity = pu < 1 ? .9 : .5;
        }
      });
      if (o.armando) {
        const i = Math.min(n - 1, Math.floor(k));
        if (i !== ultPieza && u < 1) { ultPieza = i; if (!remoto) { alPieza?.(piezas[i].nombre, i, n, o); sonido.punto?.(2 + i); } }
        if (u >= 1) { o.armando = false; o.dur = 1.2 + pl.h / 55; if (!remoto) alConstruido?.(pl, o); }
      }
    } });
    Object.assign(o, { armando: true, dur: Math.max(3, n * 1.1), construido: true, pl, g, giro, piezas, rotY: lugar.rot, gw: pl.w / 2, gd: pl.d / 2, nid: spec.id, spec, dueno, remoto });
    // adentro de una casa o edificio no te rompes contra él (solo cuenta por fuera)
    if (pl.interior) o.hueco = (x, z) => { const [lx, lz] = aLocal(o, x, z); return Math.abs(lx) < o.gw - .4 && Math.abs(lz) < o.gd - .4; };
    if (pl.id === 'GRÚA') { o.giroY = 0; o.carro = 14; o.largo = 21; acomodaGrua(o); }
    if (pl.id === 'PORTAL') { o.pared = lugar.pared; o.acostado = lugar.acostado; o.bocaAbajo = lugar.bocaAbajo; o.radio = 1e5; /* siempre encendido: la ciudad no lo apaga aunque esté lejos */ o.hueco = () => true; enlaza(o); } // no se rompe al cruzarlo: solo con DESCOMPONER
    ciudad.objetos.push(o);
    ponCajas(o);
    hechos.push(o);
    if (!remoto) sonido.efecto?.('reconst');
    return o;
  }

  // ---------- USAR lo construido: manejar el auto, operar la grúa ----------
  const v3 = new THREE.Vector3();
  let usando = null, cargando = null; const cayendo = [];
  const pieza = (o, rol) => o.piezas.flatMap(p => p.meshes).find(m => m.rol === rol);
  function acomodaGrua(o) {
    o.giro.rotation.y = o.giroY;
    const cable = pieza(o, 'cable'), gancho = pieza(o, 'gancho');
    cable.mesh.position.set(o.carro, 37, 0); cable.mesh.scale.y = o.largo;
    gancho.mesh.position.set(o.carro, 37 - o.largo, 0);
  }
  function puntaGancho(o) { o.g.updateMatrixWorld(true); return o.giro.localToWorld(v3.set(o.carro, 37 - o.largo - .5, 0)).clone(); }
  // piso debajo de un punto (azoteas o losas que estén abajo, nunca un techo más alto)
  function sueloBajo(x, z, y, m = 0) { let s = ciudad.piso(x, z); for (const c of ciudad.cajas) if (!c.off && c.techo <= y + .3 && Math.abs(x - c.x) < c.hw + m && Math.abs(z - c.z) < c.hd + m) s = Math.max(s, c.techo); return s; }
  const MOVIBLE = { AUTO: 1, POSTE: 1, 'ÁRBOL': 1, PORTAL: 1 };
  const vivo = o => o && !o.roto && o.u >= 1 && !o.armando;
  function cerca() {
    const P = jugador(); let mejor = null, md = 1e9;
    for (const o of hechos) {
      if (!vivo(o) || o === cargando || (o.tipo !== 'AUTO' && o.tipo !== 'GRÚA')) continue;
      const d = Math.hypot(o.x - P.x, o.z - P.z) - (o.tipo === 'GRÚA' ? 1.5 : 0);
      if (d < 4.2 && Math.abs(P.y - o.base) < 3 && d < md) { md = d; mejor = o; }
    }
    return mejor;
  }
  // botón / letrero de USAR (en celular se toca; en computadora es la tecla G)
  const hUsar = document.createElement('button'); hUsar.id = 'usar'; document.body.appendChild(hUsar);
  const hGuia = document.createElement('div'); hGuia.id = 'usarGuia'; document.body.appendChild(hGuia);
  hUsar.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); usar(); });
  let txtUsar = '', txtGuia = '';
  function pintaUsar(cual) {
    let t = '', gu = '';
    if (usando?.tipo === 'AUTO') { t = MOVIL ? '🚪 BAJAR' : 'G · BAJAR DEL AUTO'; gu = MOVIL ? 'JOYSTICK = MANEJAR' : 'W/S ACELERAR · A/D GIRAR · SHIFT TURBO'; }
    else if (usando?.tipo === 'GRÚA') { t = MOVIL ? '🚪 BAJAR' : 'G · BAJAR DE LA GRÚA'; gu = MOVIL ? `JOYSTICK = GIRAR Y MOVER · SALTAR/CAER = GANCHO · PODER = ${cargando ? 'SOLTAR' : 'AGARRAR'}` : `A/D GIRAR · W/S CARRO · ESPACIO/Q GANCHO · E = ${cargando ? 'SOLTAR' : 'AGARRAR'}`; }
    else if (cual) { t = cual.tipo === 'AUTO' ? (MOVIL ? '🚗 MANEJAR' : 'G · MANEJAR') : (MOVIL ? '🏗 OPERAR GRÚA' : 'G · OPERAR GRÚA'); }
    if (t !== txtUsar) { txtUsar = t; hUsar.textContent = t; hUsar.classList.toggle('ve', !!t); }
    if (gu !== txtGuia) { txtGuia = gu; hGuia.textContent = gu; hGuia.classList.toggle('ve', !!gu); }
  }
  function usar() {
    const P = jugador();
    if (usando) { // bajar
      const o = usando; usando = null; o.intocable = false; o.vel = 0;
      const lados = o.tipo === 'AUTO' ? [[-2.2, 0], [2.2, 0], [0, -3.4], [0, 3.4]] : [[0, 3], [3, 0], [0, -3], [-3, 0]];
      let sitio = [o.x, o.z];
      for (const [lx, lz] of lados) { const [x, z] = aMundo(o, lx, lz); if (libre(x, z)) { sitio = [x, z]; break; } }
      alUsar?.(null, { x: sitio[0], y: ciudad.pisoEn(sitio[0], sitio[1], o.base + 1), z: sitio[1] });
      sonido.efecto?.('bip'); return;
    }
    const o = cerca(); if (!o) return;
    usando = o; o.intocable = true; o.vel = 0;
    alUsar?.(o); sonido.efecto?.('reconst');
  }
  // cada cuadro, mientras usas algo: devuelve dónde va tu cámara (asiento del auto o el gancho de la grúa)
  function control(dt, t, ix, iz, sube, baja, turbo) {
    const o = usando; if (!o) return null;
    if (!vivo(o)) { usar(); return null; }
    if (o.tipo === 'AUTO') {
      const max = turbo ? 38 : 22, acel = iz > 0 ? 16 : iz < 0 ? (o.vel > 1 ? 30 : 10) : 0;
      if (iz) o.vel += Math.sign(iz) * acel * dt * Math.min(1, Math.abs(iz) * 1.4); else o.vel -= Math.sign(o.vel) * Math.min(Math.abs(o.vel), 7 * dt);
      o.vel = Math.max(-8, Math.min(max, o.vel)); if (!turbo && o.vel > 22) o.vel -= 20 * dt;
      o.rotY -= ix * dt * 1.9 * Math.min(1, Math.abs(o.vel) / 5) * Math.sign(o.vel || 1);
      const s = Math.sin(o.rotY), c = Math.cos(o.rotY), nx = o.x + s * o.vel * dt, nz = o.z + c * o.vel * dt, fr = Math.sign(o.vel || 1) * 2.3;
      if (libre(nx + s * fr, nz + c * fr) && libre(nx, nz)) { o.x = nx; o.z = nz; }
      else { if (Math.abs(o.vel) > 10) { sonido.choque?.(2); aviso('💥 ¡CHOQUE!'); } o.vel *= -.25; }
      // a buena velocidad el auto arrolla lo pequeño (postes, árboles, gente…)
      if (Math.abs(o.vel) > 12 && ciudad.romper(o.x + s * fr, o.z + c * fr, o.base + .3, 1.3, t, 1.4, Math.abs(o.vel) > 26 ? 2 : 1)) sonido.destruye?.(.4);
      o.base = ciudad.piso(o.x, o.z);
      o.g.position.set(o.x, o.base, o.z); o.g.rotation.y = o.rotY;
      return { x: o.x, y: o.base + .7, z: o.z, rumbo: o.rotY, vel: o.vel, lejos: 3 };
    }
    // GRÚA: A/D gira la pluma, W/S mueve el carro, ESPACIO sube el gancho, Q lo baja
    o.giroY -= ix * dt * .9; o.carro = Math.max(3, Math.min(16.5, o.carro + iz * dt * 5));
    o.largo = Math.max(1.5, Math.min(36, o.largo + ((baja ? 1 : 0) - (sube ? 1 : 0)) * dt * 8));
    const p = puntaGancho(o), carga = cargando ? cargando.h + .1 : 0, suelo = sueloBajo(p.x, p.z, p.y - carga, cargando ? 1 : 0) + carga;
    if (p.y < suelo + .3) { o.largo -= (suelo + .3 - p.y); }
    acomodaGrua(o);
    const q = puntaGancho(o);
    if (cargando) { cargando.x = q.x; cargando.z = q.z; cargando.base = q.y - cargando.h - .1; cargando.g.position.set(q.x, cargando.base, q.z); cargando.g.rotation.y = cargando.rotY; }
    return { x: q.x, y: Math.max(q.y - 1.5, ciudad.piso(q.x, q.z)), z: q.z, rumbo: o.rotY + o.giroY + Math.PI / 2, vel: 0, lejos: 16 };
  }
  // E / PODER mientras usas algo: en la grúa agarra o suelta; siempre se come la tecla para no disparar poderes
  function accion() {
    if (!usando) return false;
    if (usando.tipo !== 'GRÚA') return true;
    if (cargando) { cayendo.push(cargando); cargando.vy = 0; cargando.intocable = false; aviso(`🏗 SOLTASTE ${cargando.tipo}`); cargando = null; sonido.efecto?.('bip'); return true; }
    const q = puntaGancho(usando); let mejor = null, md = 3.5;
    for (const o of hechos) {
      if (!vivo(o) || !MOVIBLE[o.tipo] || o === usando) continue;
      const d = Math.hypot(o.x - q.x, o.z - q.z), dy = q.y - (o.base + o.h);
      if (d < md && dy > -1.5 && dy < 4) { md = d; mejor = o; }
    }
    if (mejor) { cargando = mejor; mejor.pared = null; mejor.intocable = true; const i = cayendo.indexOf(mejor); if (i >= 0) cayendo.splice(i, 1); aviso(`🏗 AGARRASTE ${mejor.tipo}`); sonido.efecto?.('reconst'); }
    else aviso(MOVIL ? '🏗 BAJA EL GANCHO HASTA ALGO QUE CONSTRUISTE' : '🏗 BAJA EL GANCHO (Q) SOBRE ALGO QUE CONSTRUISTE');
    return true;
  }

  // ---------- PORTALES ----------
  const COL_PORTAL = ['#38d6ff', '#ffb020', '#c38bff', '#4dffa0']; let parejas = 0, salida = null;
  const nucleo = o => pieza(o, 'portal');
  function pintaPortal(o) {
    const m = nucleo(o); if (!m) return;
    m.mat.color.set(o.pareja ? o.color : '#5b6b7c'); m.ed.material.color.set(o.pareja ? o.color : '#7fdcff');
  }
  function enlaza(o) {
    const solo = hechos.find(h => h !== o && h.tipo === 'PORTAL' && !h.roto && !h.pareja && h.dueno === o.dueno); // cada jugador une sus propios portales
    if (solo) { o.pareja = solo; solo.pareja = o; o.color = solo.color = COL_PORTAL[parejas++ % COL_PORTAL.length]; pintaPortal(solo); }
    pintaPortal(o);
    if (!solo && !o.remoto) alPortalSolo?.(o);
  }
  function desenlaza(o) { const q = o.pareja; o.pareja = null; if (q) { q.pareja = null; pintaPortal(q); } }
  let previo = null;
  function portales(dt, P, activo) {
    const ahora = performance.now() / 1000;
    for (const o of hechos) {
      if (o.tipo !== 'PORTAL') continue;
      if (o.pared && o.pared.off) o.pared = null; // se cayó el edificio: el portal cae
      if (o.u >= 1 && !o.pared && o !== cargando && !cayendo.includes(o) && sueloBajo(o.x, o.z, o.base) < o.base - .3) { o.vy = 0; cayendo.push(o); } // se cayó el edificio de abajo
      const m = nucleo(o); if (m && o.u >= 1) m.mat.opacity = o.pareja ? .5 + Math.sin(ahora * 4 + o.x) * .15 : .18;
    }
    if (salida && Math.hypot(P.x - salida.x, P.z - salida.z) > 2.6) salida = null; // ya te alejaste del portal por el que saliste
    const prev = previo; previo = { x: P.x, y: P.y, z: P.z };
    if (!activo || usando) return;
    for (const o of hechos) {
      if (o.tipo !== 'PORTAL' || o === salida || o === cargando || !vivo(o) || !vivo(o.pareja)) continue;
      if (o.bocaAbajo) {
        // boca abajo: entras de cabeza, saltando hacia él desde abajo
        const r = Math.hypot(P.x - o.x, P.z - o.z), cab = P.y + 1.8;
        const sube = prev && prev.y + 1.8 < o.base && cab >= o.base && Math.hypot(prev.x - o.x, prev.z - o.z) < 1.6;
        if (!(r < 1.35 && cab > o.base - .2 && P.y < o.base + .4) && !sube) continue;
      } else if (o.acostado) {
        // acostado: entras al pisarlo o al caer dentro (aunque caigas muy rápido)
        const r = Math.hypot(P.x - o.x, P.z - o.z), tope = o.base + 1.2;
        const cae = prev && prev.y > tope && P.y <= tope && Math.hypot(prev.x - o.x, prev.z - o.z) < 1.6;
        if (!(r < 1.35 && P.y > o.base - .6 && P.y < tope) && !cae) continue;
      } else {
      if (P.y < o.base - .5 || P.y > o.base + 3.2) continue;
      const [lx, lz] = aLocal(o, P.x, P.z);
      let dentro = Math.abs(lx) < 1.25 && Math.abs(lz) < .5;
      // corriendo rápido (o con pocos cuadros por segundo) puedes saltarte el portal en un cuadro: revisa si lo atravesaste
      if (!dentro && prev && Math.abs(lz) < 8) {
        const [px, pz] = aLocal(o, prev.x, prev.z);
        if (Math.sign(pz) !== Math.sign(lz) && Math.abs(pz) < 8) { const k = pz / (pz - lz), cx = px + (lx - px) * k; dentro = Math.abs(cx) < 1.25; }
      }
      if (!dentro) continue;
      }
      // sales por el frente del otro portal, mirando hacia afuera
      const d = o.pareja; let x = d.x, z = d.z;
      let yS;
      let caida = false;
      if (d.bocaAbajo) { x = d.x; z = d.z; yS = d.base - 2.1; caida = true; } // sales por abajo, cayendo (con dos cara a cara: caída infinita)
      else if (d.acostado) { x = d.x; z = d.z; yS = d.base + .5; } // sales parado encima del otro portal
      else if (d.pared) { [x, z] = aMundo(d, 0, 2.2); yS = Math.max(ciudad.pisoEn(x, z, d.base + 1), d.base); }
      else { for (const lejos of [2.2, 3.2, 1.6, 4.4]) { [x, z] = aMundo(d, 0, lejos); if (Math.abs(ciudad.pisoEn(x, z, d.base + 1) - d.base) < .6 && (d.base > .5 || libre(x, z))) break; } yS = ciudad.pisoEn(x, z, d.base + 1); }
      salida = d; sonido.efecto?.('reconst');
      alPortal?.({ x, y: yS, z, caida }, d.acostado ? null : d.rotY, o, d);
      return;
    }
  }

  // ---------- cada cuadro ----------
  function update(dt, P, activo) {
    portales(dt, P, activo);
    pintaUsar(activo && !usando ? cerca() : null);
    if (!activo) { hUsar.classList.remove('ve'); hGuia.classList.remove('ve'); txtUsar = txtGuia = ''; }
    // lo que soltó la grúa cae
    for (let i = cayendo.length - 1; i >= 0; i--) {
      const o = cayendo[i]; if (o.roto) { cayendo.splice(i, 1); continue; }
      const piso = sueloBajo(o.x, o.z, o.base);
      o.vy -= 22 * dt; o.base += o.vy * dt;
      if (o.base <= piso) { o.base = piso; if (o.vy < -12) { sonido.aterriza?.(.5); ciudad.fx.lanzar(o.x, o.base, o.z, 0, 0, 0, false, true); } cayendo.splice(i, 1); }
      o.g.position.y = o.base;
    }
    for (let i = hechos.length - 1; i >= 0; i--) {
      const o = hechos[i];
      // lo que construiste y se rompe ya no vuelve: desaparece de la ciudad
      if (o.roto && o.u <= 0) {
        if (o === cargando) cargando = null; if (o === usando) usar(); if (o.tipo === 'PORTAL') desenlaza(o);
        S.remove(o.g); o.g.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); });
        for (const c of o.cajas || []) { const k = ciudad.cajas.indexOf(c); if (k >= 0) ciudad.cajas.splice(k, 1); }
        const k = ciudad.objetos.indexOf(o); if (k >= 0) ciudad.objetos.splice(k, 1);
        hechos.splice(i, 1); continue;
      }
      // mundo sin orillas: se dibuja en la copia más cercana a ti
      if (o !== usando) { o.g.position.x = cercaW(o.x, P.x); o.g.position.z = cercaW(o.z, P.z); }
      // adentro de una casa o edificio: se quitan los techos de arriba y los muros se ven transparentes
      if (o.pl.interior) {
        const dentro = !o.roto && o.hueco(P.x, P.z) && P.y < o.base + o.h;
        const corte = dentro ? P.y + 2.4 : null;
        if (corte !== o.corte) {
          if ((corte == null) !== (o.corte == null)) for (const p of o.piezas) for (const m of p.meshes) if (m.rol === 'muro') { m.mat.transparent = !!dentro || m.opa < 1; m.mat.opacity = dentro ? .18 : m.opa; m.mat.depthWrite = !dentro && m.opa >= 1; m.mat.needsUpdate = true; }
          o.corte = corte;
        }
      }
    }
  }

  pintaMats();
  return {
    gana, apunta, info, construir, elegir, usar, control, accion, update,
    // multijugador: levantar lo que construyó otro jugador · mis construcciones vivas (para quien entra después)
    remoto: (spec, dueno, ya) => { if (!spec || hechos.some(o => o.nid === spec.id)) return; const o = levantar(spec, dueno); if (o && ya) { o.armando = false; o.dur = 1.2 + o.pl.h / 55; } }, // ya = existía antes de que entraras: aparece rápido, sin armarse pieza por pieza
    mias: () => hechos.filter(o => o.dueno === 'yo' && !o.roto).map(o => o.spec),
    siguiente: () => elegir(sel + 1), anterior: () => elegir(sel - 1), girar, acostar,
    desplazar(dx, dz) { // mundo sin orillas: lo que manejas o cargas da la vuelta contigo
      if (previo) { previo.x += dx; previo.z += dz; }
      for (const o of [usando, cargando]) if (o) { o.x += dx; o.z += dz; o.g.position.x += dx; o.g.position.z += dz; }
    },
    portalEn: (x, z, y) => hechos.some(o => o.tipo === 'PORTAL' && o.acostado && !o.bocaAbajo && o !== salida && vivo(o) && vivo(o.pareja) && Math.hypot(x - o.x, z - o.z) < 1.35 && Math.abs(o.base - y) < .7),
    mostrar(on) { hPlanos.classList.toggle('ve', on); if (!on) fant.visible = false; },
    get inv() { return inv; }, get plano() { return PLANOS[sel]; }, get hechos() { return hechos; }, get usando() { return usando; }, get cargando() { return cargando; },
  };
}

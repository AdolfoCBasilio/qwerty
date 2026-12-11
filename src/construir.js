// CONSTRUIR (acto 3 de la historia): QWERTY arma cosas con planos, pieza por pieza, usando los materiales
// que obtiene al DESCOMPONER. BIT nombra cada pieza mientras sube. Lo construido es parte de la ciudad:
// se puede romper, descomponer y reconstruir como todo lo demás.
import * as THREE from 'three';
import { materializable, disolvente } from './materializar.js';
import { MITAD } from './ciudad.js';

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
  { id: 'CASA', n: 'CASA', tipo: 'CASA', w: 8, d: 8, h: 4, costo: { concreto: 8, vidrio: 2, acero: 1 }, caja: true, piezas: () => [
    ['Cimentación', [[caja(8.4, .3, 8.4, 0, .15), 'concreto']]],
    ['Muros', [[caja(8, 3, .25, 0, 1.8, 3.88), 'concreto'], [caja(8, 3, .25, 0, 1.8, -3.88), 'concreto'], [caja(.25, 3, 7.5, 3.88, 1.8), 'concreto'], [caja(.25, 3, 7.5, -3.88, 1.8), 'concreto']]],
    ['Ventanas', [[caja(2, 1.2, .3, -2, 2, 3.9), 'vidrio'], [caja(2, 1.2, .3, 2.2, 2, -3.9), 'vidrio'], [caja(.3, 1.2, 2, 3.9, 2), 'vidrio']]],
    ['Puerta', [[caja(1.1, 2.1, .3, 1.8, 1.35, 3.92), 'acero']]],
    ['Losa', [[caja(8.6, .3, 8.6, 0, 3.45), 'concreto'], [caja(8.6, .5, .15, 0, 3.85, 4.25), 'concreto']]],
  ] },
  { id: 'EDIFICIO', n: 'EDIFICIO DE 10 PISOS', tipo: 'EDIFICIO', w: 10, d: 10, h: 31, costo: { concreto: 24, acero: 12, vidrio: 8 }, caja: true, piezas: () => [
    ['Cimentación', [[caja(11, .6, 11, 0, .3), 'concreto']]],
    ['Columnas', [-4.4, 0, 4.4].flatMap(x => [-4.4, 0, 4.4].map(z => [caja(.6, 30, .6, x, 15.6, z), 'concreto']))],
    ['Losas', Array.from({ length: 10 }, (_, i) => [caja(10, .3, 10, 0, 3.3 + i * 3), 'concreto'])],
    ['Fachada de vidrio', [[caja(9.6, 29.4, .1, 0, 15.6, 4.85), 'vidrio'], [caja(9.6, 29.4, .1, 0, 15.6, -4.85), 'vidrio'], [caja(.1, 29.4, 9.6, 4.85, 15.6), 'vidrio'], [caja(.1, 29.4, 9.6, -4.85, 15.6), 'vidrio']]],
    ['Azotea', [[caja(10.4, .5, 10.4, 0, 30.55), 'acero'], [cil(.05, .08, 3, 3, 32.3, 3), 'acero'], [caja(.3, .3, .3, 3, 33.9, 3), 'luz']]],
  ] },
  { id: 'GRÚA', n: 'GRÚA TORRE', tipo: 'GRÚA', w: 3, d: 3, h: 40, costo: { acero: 16, concreto: 4 }, piezas: () => [
    ['Base de concreto', [[caja(3.2, 1, 3.2, 0, .5), 'concreto']]],
    ['Torre', [[caja(1.4, 36, 1.4, 0, 19), 'rojo']]],
    ['Pluma', [[caja(20, .9, .9, 7, 37.5), 'rojo']]],
    ['Contrapeso', [[caja(2.2, 1.6, 1.6, -4.5, 36.6), 'concreto'], [caja(5, .7, .7, -2.5, 37.5), 'rojo']]],
    ['Cabina', [[caja(1.6, 1.4, 1.6, 1.2, 36.2), 'vidrio']]],
    ['Cable', [[cil(.03, .03, 22, 14, 26.5), 'acero'], [caja(.8, .5, .8, 14, 15.3), 'acero']]],
  ] },
];
const CLAVE = 'qwerty-materiales-v1';
const INICIO = { concreto: 10, acero: 6, vidrio: 3, circuitos: 4 }; // BIT te regala lo justo para tu primera casa

export function crearConstruir({ S, cam, ciudad, sonido, jugador, aviso, flota, MOVIL, alPieza, alConstruido }) {
  // ---------- inventario ----------
  let inv = { ...INICIO };
  try { const g = JSON.parse(localStorage.getItem(CLAVE) || 'null'); if (g) inv = Object.assign({ concreto: 0, acero: 0, vidrio: 0, circuitos: 0 }, g); } catch (e) {}
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(inv)); } catch (e) {} };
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
    hPlanos.innerHTML = `<div class="tit">PLANOS <span>${MOVIL ? 'TOCA UNO' : 'Z · X CAMBIAR'}</span></div><div class="fila">` + PLANOS.map((pl, i) =>
      `<button data-i="${i}" class="${i === sel ? 'on' : ''} ${alcanza(pl) ? '' : 'falta'}"><b>${pl.id}</b><small>${Object.entries(pl.costo).map(([k, n]) => `<i style="--c:${MATS.find(m => m.id === k).c}" class="${inv[k] >= n ? '' : 'no'}">${n}</i>`).join('')}</small></button>`).join('') + '</div>';
  }
  hPlanos.addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); e.stopPropagation(); if (!b) return; e.preventDefault();
    elegir(+b.dataset.i);
  });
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
    for (const [, partes] of pl.piezas()) for (const [g] of partes) { fant.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), fantM)); g.dispose?.(); }
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(pl.w + .6, pl.d + .6), fantC); piso.rotation.x = -Math.PI / 2; piso.position.y = .05; fant.add(piso);
  }
  armaFantasma();
  const ray = new THREE.Raycaster(), dir = new THREE.Vector3(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  let lugar = null; // { x, z, y, rot, ok, motivo }
  function apunta(activo) {
    fant.visible = false; lugar = null; const P = jugador();
    if (!activo) return;
    cam.getWorldDirection(dir); ray.set(cam.position, dir);
    if (!ray.ray.intersectPlane(plano, hit)) return;
    const pl = PLANOS[sel], d = Math.hypot(hit.x - P.x, hit.z - P.z);
    if (d > 70) hit.set(P.x + (hit.x - P.x) / d * 70, 0, P.z + (hit.z - P.z) / d * 70);
    const x = Math.round(hit.x * 2) / 2, z = Math.round(hit.z * 2) / 2;
    // de frente a ti (en pasos de 90°)
    const rot = Math.round(Math.atan2(P.x - x, P.z - z) / (Math.PI / 2)) * Math.PI / 2;
    const gira = Math.abs(Math.sin(rot)) > .5, hw = (gira ? pl.d : pl.w) / 2, hd = (gira ? pl.w : pl.d) / 2;
    const y = ciudad.piso(x, z);
    let ok = true, motivo = '';
    if (Math.abs(x) > MITAD + 40 || Math.abs(z) > MITAD + 40) { ok = false; motivo = 'FUERA DE LA CIUDAD'; }
    else if (ciudad.cajas.some(c => !c.off && Math.abs(x - c.x) < hw + c.hw + .3 && Math.abs(z - c.z) < hd + c.hd + .3)) { ok = false; motivo = 'NO CABE AQUÍ'; }
    else if (Math.abs(P.x - x) < hw + .8 && Math.abs(P.z - z) < hd + .8) { ok = false; motivo = 'MUY CERCA DE TI'; }
    else if (!alcanza(pl)) { ok = false; motivo = 'TE FALTA MATERIAL'; }
    lugar = { x, z, y, rot, hw, hd, ok, motivo, d: Math.hypot(x - P.x, z - P.z) };
    fant.visible = true; fant.position.set(x, y, z); fant.rotation.y = rot;
    const col = ok ? '#ffd60a' : '#ff4a4a'; fantM.color.set(col); fantC.color.set(col);
    fantM.opacity = .55 + Math.sin(performance.now() / 160) * .3;
  }
  function info(tecla) {
    const pl = PLANOS[sel];
    if (!lugar) return '<span>APUNTA AL PISO</span>';
    if (!lugar.ok) return `${pl.n}<br><span style="color:#ff6a6a">${lugar.motivo}</span>`;
    return `${pl.n} · ${lugar.d.toFixed(0)} m<br><span>${tecla} = CONSTRUIR</span>`;
  }

  // ---------- construir ----------
  const hechos = [];
  function construir(t) {
    if (!lugar) return false;
    const pl = PLANOS[sel];
    if (!lugar.ok) { aviso(`📐 ${lugar.motivo}`); sonido.efecto?.('bip'); return false; }
    for (const [k, n] of Object.entries(pl.costo)) inv[k] -= n;
    guarda(); pintaMats();
    const g = new THREE.Group(); g.position.set(lugar.x, lugar.y, lugar.z); g.rotation.y = lugar.rot; S.add(g);
    const piezas = pl.piezas().map(([nombre, partes]) => {
      const meshes = partes.map(([geo, m]) => {
        const mat = disolvente(M[m], m === 'rojo' ? '#ff6a6a' : '#7fdcff');
        const mesh = new THREE.Mesh(geo, mat); mesh.visible = false; g.add(mesh);
        const ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: '#7fdcff', transparent: true, opacity: 0 })); ed.visible = false; g.add(ed);
        return { mesh, mat, ed };
      });
      return { nombre, meshes };
    });
    const n = piezas.length; let ultPieza = -1;
    const o = materializable({ tipo: pl.tipo, x: lugar.x, z: lugar.z, base: lugar.y, w: lugar.hw * 2, d: lugar.hd * 2, h: pl.h, porSeg: 1.5, crecer: (u) => {
      g.visible = u > .001;
      const k = u * n;
      piezas.forEach((p, i) => {
        const pu = Math.min(1, Math.max(0, (k - i) * 1.15));
        for (const m of p.meshes) {
          m.mesh.visible = pu > .001; m.mat.userData.uProg.value = pu < 1 ? pu * 1.02 : 1.02;
          m.ed.visible = pu > .001; m.ed.material.opacity = pu < 1 ? .9 : .5;
        }
      });
      if (o.armando) {
        const i = Math.min(n - 1, Math.floor(k));
        if (i !== ultPieza && u < 1) { ultPieza = i; alPieza?.(piezas[i].nombre, i, n, o); sonido.punto?.(2 + i); }
        if (u >= 1) { o.armando = false; o.dur = 1.2 + pl.h / 55; alConstruido?.(pl, o); }
      }
    } });
    o.armando = true; o.dur = Math.max(3, n * 1.1); o.construido = true;
    ciudad.objetos.push(o);
    if (pl.caja) { const c = { x: lugar.x, z: lugar.z, w: lugar.hw + .45, d: lugar.hd + .45, hw: lugar.hw, hd: lugar.hd, techo: lugar.y + pl.h }; ciudad.cajas.push(c); o.caja = c; }
    hechos.push(o);
    sonido.efecto?.('reconst');
    return true;
  }

  pintaMats();
  return {
    gana, apunta, info, construir, elegir,
    siguiente: () => elegir(sel + 1), anterior: () => elegir(sel - 1),
    mostrar(on) { hPlanos.classList.toggle('ve', on); if (!on) fant.visible = false; },
    get inv() { return inv; }, get plano() { return PLANOS[sel]; }, get hechos() { return hechos; },
  };
}

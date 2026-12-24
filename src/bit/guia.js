// BIT, la mascota oficial de El Ingeniero Basilio, como guía dentro de QWERTY.
// Usa el modelo 3D v2 oficial tal cual (bit3d-oficial.js, copiado de marca/bit-oficial/bit-3d/assets) — no se rediseña.
// Ese archivo está hecho para Three.js r147; aquí solo se adapta el manejo de color a r170 (mismo diseño, mismos colores).
import * as THREE from 'three';
import { FRASES } from './frases.js';

export async function cargarModelo() {
  class Color extends THREE.Color { convertSRGBToLinear() { return this; } } // r170 ya convierte el color al crearlo
  class CanvasTexture extends THREE.CanvasTexture { constructor(...a) { super(...a); this.colorSpace = THREE.SRGBColorSpace; } }
  window.THREE = Object.assign({}, THREE, { Color, CanvasTexture, sRGBEncoding: 3001 });
  await import('./bit3d-oficial.js');
  return window.makeBitOficial3D;
}

// prioridad: 2 = urgente (policía, golpes) · 1 = importante (misiones, tutorial) · 0 = comentario
const PRIO = { combo2: 0, combo4: 0, combo6: 0, quieto: 0, derriba: 0, derriba_robot: 0, reconstruir: 0, clones: 0, teleport: 0, portal: 0, gigante: 0, bomba: 0, duro: 0, duro5: 0, embestida: 0,
  golpe: 2, dorado: 2, vida_baja: 2, estrella1: 2, estrella2: 2, estrella3: 2, atomico: 2 };
const prio = g => g.startsWith('apr_') ? 0 : PRIO[g] ?? 1;

export function crearBit({ S, cam, sonido, MOVIL }) {
  const raiz = new THREE.Group(); raiz.visible = false; S.add(raiz);
  let modelo = null;
  // brillo: el modelo es para video; en el juego (con resplandor) se atenúan sus luces para que no deslumbre
  // luces por dentro (núcleo, circuitos, anillos) muy tenues; casco y carcasa mate y más oscuros para que no deslumbren
  const LUZ = .15, EMISIVO = .1, CASCO = .45, atenuados = [];
  function atenuar() {
    for (const [m, k] of atenuados) { const h = m.color.getHex(); if (h !== m.userData.atenuado) { m.color.multiplyScalar(k); m.userData.atenuado = m.color.getHex(); } }
  }
  cargarModelo().then(f => {
    modelo = f({ emocion: 'saludando' }); modelo.scale.setScalar(.38); raiz.add(modelo);
    const vistos = new Set();
    modelo.traverse(o => { for (const m of [].concat(o.material || [])) { if (vistos.has(m)) continue; vistos.add(m);
      if (m.emissiveIntensity !== undefined) {
        m.emissiveIntensity *= EMISIVO; m.envMapIntensity = .15;
        if (m.clearcoat !== undefined) { m.clearcoat = Math.min(m.clearcoat, .15); m.roughness = Math.max(m.roughness, .6); }
        if (!m.emissiveMap && !m.map) atenuados.push([m, CASCO]); // casco blanco, franja roja y carcasa
      } else if (o.geometry && /Torus|Sphere/.test(o.geometry.type)) { /* aros y núcleo: brillan con toda su luz */ }
      else if (m.color && !m.isShaderMaterial) atenuados.push([m, LUZ]); } });
    atenuar();
  })
    .catch(err => console.warn('BIT no cargó', err));

  // globo de texto
  const globo = document.createElement('div'); globo.id = 'bitGlobo'; document.body.appendChild(globo);
  // por defecto BIT solo habla en momentos clave (misiones, peligro, poderes nuevos, construir); «platicador» comenta todo
  let platicador = false;
  try { platicador = localStorage.getItem('qwerty-bit2') === 'platicador'; } catch (e) {}
  const aprendido = new Set(); let golpeT = -99;

  let emo = 'saludando', emoT = 0, hablaT = 0, ultimo = -99, ultPrio = 0, t = 0, quietoT = 0, cuadro = 0, visible = false;
  const ultFrase = {};
  function decir(grupo, x, forzar) {
    const G = FRASES[grupo]; if (!G) return false;
    const p = prio(grupo);
    // lo que aprende al descomponer: solo la primera vez de cada cosa; los golpes, máximo uno cada 15 s
    if (!platicador && grupo.startsWith('apr_')) { if (aprendido.has(grupo)) return false; }
    else if (!platicador && p === 0) return false;
    if (!platicador && grupo === 'golpe') { if (t - golpeT < 15) return false; golpeT = t; }
    // no interrumpe algo más importante; los comentarios esperan 9 s entre sí
    if (hablaT > 0 && p < ultPrio && !forzar) return false;
    const espera = p === 2 ? 1.5 : p === 1 ? 2.5 : grupo.startsWith('apr_') ? 4 : 9; // aprender (el pilar de la marca) sale más seguido
    if (t - ultimo < espera && !forzar && !(p > ultPrio)) return false;
    const lista = G[1]; let i = Math.floor(Math.random() * lista.length);
    if (lista.length > 1 && i === ultFrase[grupo]) i = (i + 1) % lista.length;
    ultFrase[grupo] = i; if (grupo.startsWith('apr_')) aprendido.add(grupo);
    const txt = lista[i].replace('{x}', x ?? '');
    globo.textContent = txt; globo.className = 've p' + p;
    emo = G[0]; emoT = hablaT = 2.2 + txt.length * .055; ultimo = t; ultPrio = p; quietoT = 0;
    sonido.bip?.(Math.min(4, 1 + Math.floor(txt.length / 10)));
    return true;
  }

  // posición: flota a tu derecha, a la altura del hombro; se aparta si apuntas
  const pos = new THREE.Vector3(), meta = new THREE.Vector3(), der = new THREE.Vector3(), v = new THREE.Vector3();
  let colocado = false, estrPrev = 0, gigPrev = false, escPrev = false, huboPolicia = false;
  function update(dt, e) {
    t += dt;
    visible = e.jugando && !e.pausa; raiz.visible = visible && !!modelo;
    if (!visible) { globo.classList.remove('ve'); return; }

    // reacciona solo a lo que cambia
    if (e.estrellas > estrPrev) { decir('estrella' + e.estrellas); huboPolicia = true; }
    if (e.estrellas === 0 && estrPrev > 0 && huboPolicia) { decir('escapaste'); huboPolicia = false; }
    estrPrev = e.estrellas;
    if (e.escondido && !escPrev) decir('escondido', null, true); escPrev = e.escondido;
    if (e.gigante && !gigPrev) decir('gigante'); gigPrev = e.gigante;
    if ((quietoT += dt) > 28 && e.estrellas === 0) decir('quieto');

    // a dónde va
    der.setFromMatrixColumn(cam.matrixWorld, 0); der.y = 0; der.normalize();
    const k = e.esc, lado = e.apuntando ? -2.5 : 1.25;
    meta.set(e.P.x, e.P.y, e.P.z).addScaledVector(der, lado * k);
    meta.y += (e.escondido ? 1.2 : e.apuntando ? .7 : 1.75) * k + Math.sin(t * 1.3) * .08 * k;
    if (!colocado || pos.distanceTo(meta) > 25 * k) { pos.copy(meta); colocado = true; }
    pos.lerp(meta, 1 - Math.exp(-dt * 5));
    raiz.position.copy(pos); raiz.scale.setScalar((1 + (k - 1) * .35) * (e.escondido ? .8 : 1)); // de gigante BIT crece poco (si no, tapa la pantalla)
    // mira hacia el frente, igual que el personaje (gira suave)
    let dr = e.rumbo - raiz.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); raiz.rotation.set(0, raiz.rotation.y + dr * (1 - Math.exp(-dt * 6)), 0);

    // emoción: la de la frase mientras dura; si no, según lo que pasa
    if ((emoT -= dt) <= 0) emo = e.escondido ? 'durmiendo' : e.estrellas >= 3 ? 'preocupado' : e.estrellas > 0 ? 'curioso' : e.vel > 15 ? 'emocionado' : 'curioso';
    hablaT -= dt;
    if (modelo) {
      // el modelo dibuja sus circuitos en cada llamada: en celular o calidad baja se anima a menos cuadros
      const cada = e.calidad >= 2 ? 3 : MOVIL || e.calidad >= 1 ? 2 : 1;
      if (++cuadro % cada === 0) { modelo.userData.set(emo, t, hablaT > 0 ? { boca: .5 + .5 * Math.sin(t * 22) } : undefined); atenuar(); }
    }

    // globo sobre la cabeza
    if (hablaT > 0 && MOVIL) { globo.style.opacity = Math.min(1, hablaT * 3); globo.style.transform = ''; }
    else if (hablaT > 0) {
      v.copy(pos); v.y += 1.05 * k; v.project(cam);
      if (v.z > 1) globo.style.opacity = 0;
      else {
        const x = (v.x * .5 + .5) * innerWidth, y = (-v.y * .5 + .5) * innerHeight;
        const m = MOVIL ? 90 : 140;
        globo.style.opacity = Math.min(1, hablaT * 3);
        globo.style.transform = `translate(${Math.min(innerWidth - m, Math.max(m, x))}px, ${Math.max(70, y)}px) translate(-50%, -100%)`;
      }
    } else globo.classList.remove('ve');
  }

  // texto libre (BIT nombra las piezas mientras construyes)
  function decirTexto(txt, emocion = 'explicando', p = 1) {
    globo.textContent = txt; globo.className = 've p' + p;
    emo = emocion; emoT = hablaT = 1.1 + txt.length * .05; ultimo = t; ultPrio = p; quietoT = 0;
    sonido.bip?.(1);
  }
  function alternar() { platicador = !platicador; try { localStorage.setItem('qwerty-bit2', platicador ? 'platicador' : 'callado'); } catch (e) {} return platicador; }
  return { decir, decirTexto, update, alternar, get platicador() { return platicador; }, raiz };
}

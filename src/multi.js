// MULTIJUGADOR · salas por enlace (?sala=X7K2) con Supabase Realtime (broadcast + presence).
// Fase 1: ves a los demás moverse (posición, saltos, caídas, gigante) como hologramas de otro color con su nombre.
// Fase 2: lo que alguien construye (portales incluidos) y lo que rompe aparece igual para todos; quien entra tarde recibe lo ya construido.
// Gasto bajo: cada jugador manda su estado 8 veces por segundo y solo si se movió (o cada 2 s para seguir «vivo»).
import * as THREE from 'three';
import { crearHolograma } from './holograma.js';
import { SUPABASE_URL, SUPABASE_KEY } from './multi-config.js';
import { cerca } from './ciudad.js';

const COLORES = ['#ffb020', '#4dffa0', '#c38bff', '#ff7ad9', '#b6ff3b', '#ffe14d', '#ff8a3d'];
const HZ = 8, VIVO = 2, ADIOS = 6; // envíos por segundo · latido cuando estás quieto · segundos sin noticias = se fue
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Fase 3: el anfitrión (el de id más bajo que esté jugando) mueve los autos y la gente para todos.
export function crearMulti({ S, aviso, alConstruir, alRomper, mias, ciudad }) {
  const N_AUTOS = 24, N_PERSONAS = 30, TRAF_HZ = 4; // en sala todos con el tráfico del celular, 4 avisos por segundo
  const configurado = !!(SUPABASE_URL && SUPABASE_KEY);
  const limpia = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  let sala = limpia(new URLSearchParams(location.search).get('sala'));
  const id = Math.random().toString(36).slice(2, 10);
  let nombre = localStorage.getItem('qwerty-nombre') || '';
  const otros = new Map();
  let canal = null, conectado = false, ultimo = 0, ultimoEstado = '', ultimoLatido = 0;
  const rotos = new Set(); let ultRotos = 0, ultTraf = 0, presentes = 1; // presentes: cuántos hay en la sala (jueguen o no) // lo que rompí y falta avisar (se manda en paquetes)

  // ---------- botón INVITAR (va en el marcador, debajo de los materiales) ----------
  const boton = document.createElement('button'); boton.id = 'invitar';
  document.getElementById('marcador')?.appendChild(boton);
  function pintaBoton() {
    const n = otros.size;
    boton.innerHTML = !sala ? '👥 INVITAR' : conectado ? `👥 SALA ${sala}${n ? ` · ${n + 1} JUGANDO` : ' · INVITAR'}` : `👥 SALA ${sala} · CONECTANDO…`;
    boton.classList.toggle('on', conectado);
  }
  pintaBoton();
  boton.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); invitar(); });

  async function invitar() {
    if (!configurado) { aviso('👥 MULTIJUGADOR: FALTA CONECTAR SUPABASE'); return; }
    if (!nombre) {
      nombre = (prompt('¿Cómo te llamas? (lo verán los demás)', '') || '').trim().slice(0, 14).toUpperCase() || 'JUGADOR ' + id.slice(0, 3).toUpperCase();
      localStorage.setItem('qwerty-nombre', nombre);
    }
    if (!sala) {
      sala = Array.from({ length: 5 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
      const u = new URL(location.href); u.searchParams.set('sala', sala); u.searchParams.delete('v'); history.replaceState(null, '', u);
      conectar();
    }
    const enlace = (() => { const u = new URL(location.href); u.search = '?sala=' + sala; return u.href; })();
    try {
      if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'QWERTY', text: '¡Juega conmigo en QWERTY!', url: enlace });
      else { await navigator.clipboard.writeText(enlace); aviso('🔗 ENLACE COPIADO · MÁNDALO A TUS AMIGOS'); }
    } catch (e) { aviso('🔗 ' + enlace); }
  }

  // ---------- conexión ----------
  async function conectar() {
    if (!configurado || !sala || canal) return;
    pintaBoton();
    try {
      const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
      const cli = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 40 } } });
      canal = cli.channel('qwerty-' + sala, { config: { broadcast: { self: false }, presence: { key: id } } });
      canal.on('broadcast', { event: 'p' }, ({ payload }) => recibir(payload));
      canal.on('broadcast', { event: 'c' }, ({ payload: p }) => { if (p?.i !== id) for (const s of p?.l || []) alConstruir?.(s, p.i, !!p.ya); });
      canal.on('broadcast', { event: 'r' }, ({ payload: p }) => { if (p?.i !== id) for (const k of p?.k || []) alRomper?.(k); });
      canal.on('broadcast', { event: 't' }, ({ payload: p }) => { if (p && p.i !== id && !soyAnfitrion()) ciudad?.traficoAplicar(p, tAhora); });
      canal.on('presence', { event: 'join' }, ({ key, newPresences }) => {
        if (key === id) return;
        aviso(`👋 ${newPresences?.[0]?.n || 'ALGUIEN'} ENTRÓ A LA SALA`);
        mandaConstrucciones(); // el que llega ve lo que ya construimos
        const k = ciudad?.rotosActuales() || []; // y lo que ya está roto
        for (let i = 0; i < k.length; i += 400) canal.send({ type: 'broadcast', event: 'r', payload: { i: id, k: k.slice(i, i + 400) } });
      });
      canal.on('presence', { event: 'sync' }, () => { presentes = Object.keys(canal.presenceState()).length; });
      canal.on('presence', { event: 'leave' }, ({ key }) => quitar(key, true));
      canal.subscribe(async st => {
        if (st === 'SUBSCRIBED') { conectado = true; ciudad?.limitarTrafico(N_AUTOS, N_PERSONAS); await canal.track({ n: nombre || 'JUGADOR' }); aviso(`🌐 SALA ${sala} · CONECTADO`); pintaBoton(); }
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') { conectado = false; pintaBoton(); }
      });
    } catch (e) { console.warn('multijugador', e); aviso('👥 NO SE PUDO CONECTAR'); canal = null; }
  }
  if (sala) conectar(); // entraste con un enlace de invitación
  function mandaConstrucciones() {
    const l = mias?.() || [];
    for (let i = 0; i < l.length; i += 40) canal?.send({ type: 'broadcast', event: 'c', payload: { i: id, l: l.slice(i, i + 40), ya: 1 } });
  }
  // lo que construyes o rompes se avisa a la sala
  function construyo(spec) { if (conectado) canal.send({ type: 'broadcast', event: 'c', payload: { i: id, l: [spec] } }); }
  function rompio(k) { if (conectado) rotos.add(k); }
  // anfitrión del tráfico: el de id más bajo entre los que están jugando ahora (si se va o se duerme, toma el siguiente)
  let yoJuego = false, tAhora = 0;
  function soyAnfitrion() {
    if (!yoJuego) return false;
    const ahora = performance.now() / 1000;
    for (const [k, o] of otros) if (k < id && ahora - o.visto < 5) return false; // 5 s: que no brinque de un jugador a otro
    return true;
  }

  // ---------- los demás ----------
  function colorDe(k) { let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) | 0; return COLORES[Math.abs(h) % COLORES.length]; }
  function etiqueta(texto, color) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d');
    x.font = '900 52px Montserrat, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const w = Math.min(500, x.measureText(texto).width + 48);
    x.fillStyle = 'rgba(5,8,13,.78)'; x.beginPath(); x.roundRect(256 - w / 2, 10, w, 76, 22); x.fill();
    x.strokeStyle = color; x.lineWidth = 5; x.stroke(); x.fillStyle = '#fff'; x.fillText(texto, 256, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(2.6, .49, 1); s.renderOrder = 10; return s;
  }
  function nuevo(k, n) {
    const col = colorDe(k), h = crearHolograma(S, { sinLuz: otros.size >= 3 }); /* con su propia luz que ilumina la calle (hasta 3: en celular cada luz cuesta) */ h.tono(new THREE.Color(col), .6); h.aparecer(0);
    const nom = etiqueta(n || 'JUGADOR', col); S.add(nom);
    // su haz de luz: columna + anillo donde apunta, caja del objetivo y un rayo desde su mano
    const aditivo = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    const haz = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 30, 16, 1, true), new THREE.MeshBasicMaterial({ ...aditivo, opacity: .25 }));
    const anillo = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 48), new THREE.MeshBasicMaterial({ ...aditivo, opacity: .9 })); anillo.rotation.x = -Math.PI / 2;
    const caja = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ transparent: true, opacity: .9 }));
    const rayo = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1, 8, 1, true), new THREE.MeshBasicMaterial({ ...aditivo, opacity: .7 }));
    for (const m of [haz, anillo, caja, rayo]) { m.visible = false; S.add(m); }
    const o = { haz, anillo, caja, rayo, apunta: null, h, nom, n, col, u: 0, x: 0, y: 0, z: 0, r: 0, tx: 0, ty: 0, tz: 0, tr: 0, v: 0, c: 0, a: 0, vy: 0, al: 0, e: 1, visto: performance.now() / 1000, primero: true };
    otros.set(k, o); pintaBoton(); return o;
  }
  function quitar(k, avisar) {
    const o = otros.get(k); if (!o) return;
    S.remove(o.h.raiz); S.remove(o.nom); o.nom.material.map.dispose(); o.nom.material.dispose();
    for (const m of [o.haz, o.anillo, o.caja, o.rayo]) { S.remove(m); m.geometry.dispose(); m.material.dispose(); }
    otros.delete(k); pintaBoton(); if (avisar) aviso(`👋 ${o.n || 'ALGUIEN'} SALIÓ`);
  }
  function recibir(p) {
    if (!p || p.i === id) return;
    const o = otros.get(p.i) || nuevo(p.i, p.n);
    if (p.n && p.n !== o.n) { S.remove(o.nom); o.nom = etiqueta(p.n, o.col); S.add(o.nom); o.n = p.n; }
    Object.assign(o, { tx: p.x, ty: p.y, tz: p.z, tr: p.r, v: p.v, c: p.c, a: p.a, vy: p.vy, al: p.al, e: p.e || 1, apunta: p.h || null, visto: performance.now() / 1000 });
    if (o.primero || Math.hypot(o.tx - o.x, o.tz - o.z) > 25) { o.x = o.tx; o.y = o.ty; o.z = o.tz; o.r = o.tr; o.primero = false; } // portal o teletransporte: salta directo
  }

  // ---------- cada cuadro ----------
  const mano = new THREE.Vector3(), fin = new THREE.Vector3(), arriba = new THREE.Vector3(0, 1, 0);
  function update(t, dt, yo) {
    const ahora = performance.now() / 1000; yoJuego = yo.jugando; tAhora = t;
    // el anfitrión manda el tráfico
    if (conectado && (otros.size || presentes > 1) && soyAnfitrion() && ahora - ultTraf > 1 / TRAF_HZ && ciudad) {
      ultTraf = ahora; canal.send({ type: 'broadcast', event: 't', payload: { i: id, ...ciudad.traficoEstado() } });
    }
    if (ciudad) ciudad.vida.otros = [...otros.values()].map(o => ({ x: o.x, z: o.z }));
    // mandar mi estado (pocos mensajes: 8 por segundo y solo si cambió)
    if (conectado && yo.jugando && ahora - ultimo > 1 / HZ) {
      const est = { i: id, n: nombre, x: +yo.x.toFixed(2), y: +yo.y.toFixed(2), z: +yo.z.toFixed(2), r: +yo.r.toFixed(2), v: +yo.v.toFixed(1), c: yo.c ? 1 : 0, a: yo.a ? 1 : 0, vy: +yo.vy.toFixed(1), al: +yo.al.toFixed(1), e: +yo.e.toFixed(2), h: yo.h || 0 };
      const firma = JSON.stringify({ ...est, n: 0 });
      if (firma !== ultimoEstado || ahora - ultimoLatido > VIVO) {
        ultimo = ahora; ultimoEstado = firma; ultimoLatido = ahora;
        canal.send({ type: 'broadcast', event: 'p', payload: est });
      }
    }
    // lo roto se manda en paquetes cada 0.2 s (una bomba rompe cientos de cosas: van juntas)
    if (conectado && rotos.size && ahora - ultRotos > .2) {
      ultRotos = ahora; const k = [...rotos].slice(0, 400); for (const x of k) rotos.delete(x);
      canal.send({ type: 'broadcast', event: 'r', payload: { i: id, k } });
    }
    // mover a los demás suavemente hacia su última posición
    for (const [k, o] of otros) {
      if (ahora - o.visto > ADIOS) { quitar(k, true); continue; }
      const f = Math.min(1, dt * 10);
      o.x += (o.tx - o.x) * f; o.y += (o.ty - o.y) * f; o.z += (o.tz - o.z) * f;
      let d = o.tr - o.r; d = Math.atan2(Math.sin(d), Math.cos(d)); o.r += d * f;
      o.u = Math.min(1, o.u + dt * 1.5); o.h.aparecer(o.u);
      const vx = cerca(o.x, yo.x), vz = cerca(o.z, yo.z); // mundo sin orillas: en la copia más cercana a ti
      o.h.raiz.position.set(vx, o.y, vz); o.h.raiz.rotation.y = o.r; o.h.raiz.scale.setScalar(o.e);
      o.h.update(t, dt, o.v / o.e, !!o.c, { turbo: !!o.c, aire: !!o.a, vy: o.vy, alto: o.al, aterriza: 0, planea: !!o.a && o.vy < -6 });
      o.nom.position.set(vx, o.y + 2.35 * o.e, vz);
      // su haz de luz
      const a = o.apunta; o.haz.visible = o.anillo.visible = o.caja.visible = o.rayo.visible = false;
      if (a) {
        let px, py, pz;
        if (a.length === 5) { // columna de luz + anillo en el piso
          const [c, x0, y, z0, R] = a, x = cerca(x0, yo.x), z = cerca(z0, yo.z), late = 1 + Math.sin(t * 8) * .06;
          o.anillo.visible = o.haz.visible = true; o.anillo.material.color.set(c); o.haz.material.color.set(c);
          o.anillo.position.set(x, y + .08, z); o.anillo.scale.setScalar(R * late);
          o.haz.position.set(x, y + 15, z); o.haz.scale.set(R * .6, 1, R * .6); px = x; py = y; pz = z;
        } else { // caja alrededor de lo que va a descomponer
          const [c, x0, b, z0, w, hh, d] = a, x = cerca(x0, yo.x), z = cerca(z0, yo.z); o.caja.visible = true; o.caja.material.color.set(c);
          o.caja.position.set(x, b + hh / 2, z); o.caja.scale.set(w * 1.04, hh * 1.04, d * 1.04); px = x; py = b + hh / 2; pz = z;
        }
        // rayo desde su pecho hasta donde apunta
        mano.set(vx, o.y + 1.3 * o.e, vz); fin.set(px, py, pz); const L = mano.distanceTo(fin);
        if (L > .5) { o.rayo.visible = true; o.rayo.material.color.set(a[0]); o.rayo.position.copy(mano).lerp(fin, .5); o.rayo.scale.set(1, L, 1); o.rayo.quaternion.setFromUnitVectors(arriba, fin.sub(mano).normalize()); }
      }
    }
  }
  return { update, invitar, construyo, rompio, get otrosPos() { return [...otros.values()]; }, get sala() { return sala; }, get conectado() { return conectado; }, get jugadores() { return otros.size + 1; } };
}

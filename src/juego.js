// QWERTY — capa de JUEGO: puntaje y combos, misiones, progreso guardado, poderes que se desbloquean,
// pantalla de resultados, tutorial jugable de la primera vez y pistas según lo que pasa.
import * as THREE from 'three';

const CLAVE = 'qwerty-progreso-v1';
// poderes (índices de MODOS): 0 DESCOMPONER · 1 RECONSTRUIR · 2 TELETRANSPORTE · 3 GIGANTE · 4 DUPLICAR
// cuántas misiones cumplidas necesitas para cada uno (0 = desde el inicio)
export const DESBLOQUEO = [0, 1, 3, 0, 5, 0];

const MISIONES = [
  { id: 'rompe', txt: 'Rompe 20 cosas', meta: 20, seg: 90, pts: 300, val: (c, b) => c.objetos - b.objetos },
  { id: 'drones', txt: 'Derriba 3 drones', meta: 3, seg: 150, pts: 600, val: (c, b) => c.drones - b.drones },
  { id: 'combo', txt: 'Haz un combo ×4', meta: 4, seg: 75, pts: 400, val: (c) => c.multAct },
  { id: 'edificios', txt: 'Derriba 2 edificios', meta: 2, seg: 120, pts: 500, val: (c, b) => c.edificios - b.edificios },
  { id: 'escondete', txt: 'Con ★ o más, escóndete en un refugio', meta: 1, seg: 100, pts: 400, val: (c, e) => (e.estrellas > 0 || c.estrPrev > 0) && e.escondido ? 1 : 0, usaEstado: true },
  { id: 'escapa', txt: 'Llega a ★★★ y escapa sin que te atrapen', meta: 1, seg: 180, pts: 1200, val: (c, b, m) => m.llego3 && c.estrellas === 0 ? 1 : 0 },
  { id: 'azotea', txt: 'Llega a la azotea marcada', meta: 1, seg: 35, pts: 700, req: 2, val: (c, b, m) => m.enAzotea ? 1 : 0 },
  { id: 'reconst', txt: 'Reconstruye 5 cosas', meta: 5, seg: 100, pts: 400, req: 1, val: (c, b) => c.reconst - b.reconst },
  { id: 'bomba', txt: 'Carga la bomba a nivel 3 y detónala', meta: 1, seg: 120, pts: 500, val: (c, b) => c.bombaMax3 - b.bombaMax3 },
  { id: 'construye', txt: 'Construye 2 cosas', meta: 2, seg: 150, pts: 500, val: (c, b) => c.construidos - b.construidos },
  { id: 'casa', txt: 'Construye una casa', meta: 1, seg: 180, pts: 600, val: (c, b) => c.casas - b.casas },
  { id: 'gigante', txt: 'Hazte gigante y rompe 15 cosas', meta: 15, seg: 90, pts: 500, req: 3, val: (c, b, m) => m.rotoGigante },
];

export function crearJuego({ laboratorio = false, S, cam, ciudad, sonido, aviso, MOVIL, MODOS, alDesbloquear }) {
  const $ = id => document.getElementById(id);
  const hMision = $('mision'), hMisT = $('misT'), hMisP = $('misP'), hMisR = $('misR'), hMisB = $('misB');
  const hCombo = $('combo'), hComboN = $('comboN'), hComboB = $('comboB'), hPuntos = $('puntos'), hPista = $('pista');
  const hRes = $('resultados'), hTuto = $('tuto'), hTutoI = $('tutoI'), hTutoT = $('tutoT'), hTutoS = $('tutoS'), hTutoP = $('tutoP');
  const flot = $('flotantes'), hMarc = $('marcador'), hHud = document.querySelector('.hud');
  let colocaT = 0; // el marcador va justo debajo del panel de datos, mida lo que mida

  // ---------- progreso guardado ----------
  let prog = { record: 0, misiones: 0, hechas: {}, tutorial: false, mejor3: 0, partidas: 0 };
  try { Object.assign(prog, JSON.parse(localStorage.getItem(CLAVE) || '{}')); } catch (e) {}
  const guarda = () => { if (laboratorio) return; try { localStorage.setItem(CLAVE, JSON.stringify(prog)); } catch (e) {} };
  const libre = i => laboratorio || prog.misiones >= DESBLOQUEO[i];

  // ---------- partida actual ----------
  const C = { construidos: 0, casas: 0, puntos: 0, objetos: 0, edificios: 0, drones: 0, reconst: 0, bombaMax3: 0, combo: 0, multAct: 1, maxMult: 1, t3: 0, misiones: 0, estrellas: 0, estrPrev: 0, inicio: 0 };
  let comboT = 0, pausa = false, alOtraVez = null, dice = () => {}; // dice(grupo, dato): BIT comenta

  // ---------- números flotantes ----------
  const v = new THREE.Vector3();
  const pool = Array.from({ length: 14 }, () => { const d = document.createElement('div'); d.className = 'flot'; flot.appendChild(d); return { d, vida: 0, x: 0, y: 0, z: 0 }; });
  let pk = 0;
  function flota(txt, x, y, z, color) {
    const f = pool[pk = (pk + 1) % pool.length]; f.d.textContent = txt; f.d.style.color = color; f.vida = 1; f.x = x; f.y = y; f.z = z;
    f.d.classList.remove('ve'); void f.d.offsetWidth; f.d.classList.add('ve');
  }
  function mueveFlotantes(dt) {
    for (const f of pool) {
      if (f.vida <= 0) continue; f.vida -= dt * .9; f.y += dt * 1.6;
      v.set(f.x, f.y, f.z).project(cam);
      if (v.z > 1 || f.vida <= 0) { f.d.style.opacity = 0; continue; }
      f.d.style.opacity = Math.min(1, f.vida * 2.5);
      f.d.style.transform = `translate(${(v.x * .5 + .5) * innerWidth}px, ${(-v.y * .5 + .5) * innerHeight}px) translate(-50%,-50%)`;
    }
  }
  const COL_MULT = ['#ffffff', '#ffffff', '#7FDCFF', '#4dffa0', '#ffe14d', '#ff8a2b', '#ff3a3a'];
  function suma(base, x, y, z) {
    const p = base * C.multAct; C.puntos += p;
    flota('+' + p, x, y, z, COL_MULT[Math.min(6, C.multAct)]);
    hPuntos.textContent = C.puntos.toLocaleString('es-MX');
    hPuntos.classList.remove('sube'); void hPuntos.offsetWidth; hPuntos.classList.add('sube');
  }
  function golpeCombo() {
    C.combo++; comboT = 2.6;
    const m = Math.min(6, 1 + Math.floor(C.combo / 3));
    if (m > C.multAct && (m === 2 || m === 4 || m === 6)) dice('combo' + m);
    if (m > C.multAct) { hCombo.classList.remove('salta'); void hCombo.offsetWidth; hCombo.classList.add('salta'); }
    C.multAct = m; C.maxMult = Math.max(C.maxMult, m);
    sonido.punto?.(C.combo);
  }

  // ---------- baliza (azotea de la misión y refugio del tutorial) ----------
  const baliza = new THREE.Group(); baliza.visible = false; S.add(baliza);
  const balM = new THREE.MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const haz = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 140, 20, 1, true), balM); haz.position.y = 70; baliza.add(haz);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(2.6, .18, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffe14d' })); aro.rotation.x = Math.PI / 2; baliza.add(aro);
  function ponBaliza(x, y, z, color) { baliza.position.set(x, y, z); baliza.visible = true; balM.color.set(color); aro.material.color.set(color); }

  // ---------- misiones ----------
  let M = null, mT = 0, mBase = null, mExtra = null, espera = 4, ultId = null;
  function eligeMision(e) {
    const ok = MISIONES.filter(m => (m.req === undefined || libre(m.req)) && m.id !== ultId);
    // primero las que nunca has cumplido
    const nuevas = ok.filter(m => !prog.hechas[m.id]);
    const lista = nuevas.length ? nuevas : ok;
    M = lista[Math.floor(Math.random() * lista.length)]; ultId = M.id; mT = M.seg; mBase = { ...C }; mExtra = { llego3: false, enAzotea: false, rotoGigante: 0, objAntes: C.objetos };
    if (M.id === 'azotea') {
      // un edificio alto a 40–110 m de ti
      const cand = ciudad.edificios.filter(b => !b.obj.roto && b.h > 14 && b.zona !== 'obra').map(b => ({ b, d: Math.hypot(b.x - e.P.x, b.z - e.P.z) })).filter(o => o.d > 40 && o.d < 110);
      const o = cand[Math.floor(Math.random() * cand.length)];
      if (!o) { return eligeMision(e); }
      mExtra.azotea = o.b; ponBaliza(o.b.x, o.b.h + .3, o.b.z, '#ffe14d');
    } else baliza.visible = false;
    hMision.classList.add('ve'); hMision.classList.remove('ok', 'mal'); hMisT.textContent = M.txt;
    if (!MOVIL) aviso('🎯 MISIÓN · ' + M.txt.toUpperCase()); // en celular ya la dicen BIT y la línea de misión
    setTimeout(() => { if (M) dice(M.id === 'azotea' ? 'azotea' : 'mision', M.txt.toLowerCase()); }, 900);
  }
  function terminaMision(ok, e) {
    hMision.classList.add(ok ? 'ok' : 'mal'); baliza.visible = false;
    sonido.mision?.(ok);
    if (ok) {
      C.misiones++; prog.misiones++; prog.hechas[M.id] = (prog.hechas[M.id] || 0) + 1;
      const antes = C.multAct; C.multAct = 1; suma(M.pts, e.P.x, e.P.y + 2.6, e.P.z); C.multAct = antes;
      aviso(`✅ MISIÓN CUMPLIDA · +${M.pts}`); dice('mision_ok');
      MODOS.forEach((m, i) => { if (prog.misiones === DESBLOQUEO[i] && DESBLOQUEO[i] > 0) setTimeout(() => { aviso(`🔓 PODER NUEVO · ${m.id}`); dice('desbloquea', m.id.charAt(0) + m.id.slice(1).toLowerCase()); sonido.desbloquea?.(); alDesbloquear?.(i); }, 1400); });
      guarda();
    } else { aviso('⌛ SE ACABÓ EL TIEMPO'); dice('mision_mal'); }
    M = null; espera = 5;
  }
  function actualizaMision(dt, e) {
    if (!M) { if ((espera -= dt) <= 0) eligeMision(e); return; }
    mT -= dt;
    if (e.estrellas === 3) mExtra.llego3 = true;
    if (M.id === 'azotea' && mExtra.azotea) { const b = mExtra.azotea; mExtra.enAzotea = Math.abs(e.P.x - b.x) < b.w / 2 + .3 && Math.abs(e.P.z - b.z) < b.d / 2 + .3 && e.P.y > b.h - .5; if (b.obj.roto) { terminaMision(false, e); return; } }
    if (M.id === 'gigante' && e.gigante) mExtra.rotoGigante += Math.max(0, C.objetos - mExtra.objAntes); mExtra.objAntes = C.objetos;
    const val = M.usaEstado ? M.val(C, e) : M.val(C, mBase, mExtra);
    hMisP.textContent = M.meta > 1 ? `${Math.min(val, M.meta)}/${M.meta}` : '';
    const s = Math.max(0, Math.ceil(mT)); hMisR.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    hMisR.classList.toggle('poco', mT < 10);
    hMisB.style.width = `${Math.max(0, mT / M.seg) * 100}%`;
    if (val >= M.meta) terminaMision(true, e); else if (mT <= 0) terminaMision(false, e);
  }

  // ---------- tutorial de la primera vez ----------
  const PASOS = [
    { i: '🕹', t: 'CAMINA', s: MOVIL ? 'Usa el joystick de la izquierda' : 'Usa W A S D', ok: e => e.recorrido > 8 },
    { i: '⚡', t: 'CORRE', s: MOVIL ? 'Empuja el joystick hasta la orilla' : 'Mantén SHIFT mientras caminas', ok: e => e.vel > 15 },
    { i: '💥', t: 'ROMPE ALGO', s: 'Corre contra un poste, un árbol o una persona', ok: e => C.objetos > tutoBase },
    { i: '⟳', t: 'CAMBIA DE PODER', s: MOVIL ? 'Toca ⟳, o mantén y arrastra' : 'Tecla 4, o mantén TAB y elige con el mouse', ok: e => e.poder !== tutoPoder },
    { i: '✦', t: 'USA EL PODER', s: MOVIL ? 'Toca el botón PODER' : 'Clic izquierdo', ok: e => e.usoPoder },
    { i: '🚪', t: 'ESCÓNDETE', s: 'Entra a la puerta verde marcada con luz', ok: e => e.escondido },
  ];
  let paso = laboratorio || prog.tutorial ? -1 : 0, tutoBase = 0, tutoPoder = -1, pasoT = 0;
  function muestraPaso(e) {
    const p = PASOS[paso]; hTutoI.textContent = p.i; hTutoT.textContent = p.t; hTutoS.textContent = p.s;
    hTutoP.innerHTML = PASOS.map((_, k) => `<i class="${k < paso ? 'ok' : k === paso ? 'on' : ''}"></i>`).join('');
    hTuto.classList.remove('salta'); void hTuto.offsetWidth; hTuto.classList.add('ve', 'salta');
    tutoBase = C.objetos; tutoPoder = e.poder; pasoT = 0;
    setTimeout(() => dice(['tuto_camina', 'tuto_corre', 'tuto_rompe', 'tuto_poder', 'tuto_usa', 'tuto_esconde'][paso]), paso ? 500 : 1600);
  }
  function terminaTuto(saltado) {
    paso = -1; prog.tutorial = true; guarda(); hTuto.classList.remove('ve'); baliza.visible = false;
    if (!saltado) { sonido.mision?.(true); aviso('✅ ¡LISTO! CUMPLE MISIONES PARA GANAR PODERES'); dice('tuto_fin'); }
    espera = 3;
  }
  $('tutoSaltar').addEventListener('click', () => terminaTuto(true));
  function actualizaTuto(dt, e) {
    if (paso === 0 && !hTuto.classList.contains('ve')) muestraPaso(e);
    const p = PASOS[paso]; pasoT += dt;
    if (p.t === 'ESCÓNDETE') { // baliza verde en el refugio más cercano
      let mejor = null, dm = 1e9; for (const f of ciudad.refugios) { if (!f.vivo) continue; const d = Math.hypot(f.x - e.P.x, f.z - e.P.z); if (d < dm) { dm = d; mejor = f; } }
      if (mejor) ponBaliza(mejor.x, .3, mejor.z, '#4dffa0');
    }
    if (pasoT > .4 && p.ok(e)) {
      sonido.punto?.(4);
      if (++paso >= PASOS.length) terminaTuto(false); else muestraPaso(e);
    }
  }

  // ---------- pistas según lo que pasa ----------
  const cd = {}; let pistaT = 0;
  function pista(id, txt, espera) {
    const ahora = performance.now(); if (ahora < (cd[id] || 0) || pistaT > 0) return;
    cd[id] = ahora + espera * 1000; dice({ bomba: 'bomba_lista', vida: 'vida_baja', energia: 'sin_energia' }[id]); hPista.textContent = txt; hPista.classList.add('ve'); pistaT = 3.2;
  }
  function actualizaPistas(dt, e) {
    if ((pistaT -= dt) <= 0) hPista.classList.remove('ve');
    if (paso >= 0) return;
    if (e.estrellas > 0 && !e.escondido) for (const f of ciudad.refugios) if (f.vivo && Math.hypot(f.x - e.P.x, f.z - e.P.z) < 14) { pista('ref', '🚪 REFUGIO CERCA · ENTRA PARA ESCONDERTE', 25); break; }
    if (e.nivel >= 2) pista('bomba', MOVIL ? '💥 BOMBA LISTA · TOCA BOMBA' : '💥 BOMBA LISTA · TECLA R', 70);
    if (e.vida < 35 && e.estrellas > 0) pista('vida', '❤ POCA VIDA · ESCÓNDETE O DERRIBA AL QUE TE DISPARA', 30);
    if (e.estrellas === 0 && e.energia < 15) pista('energia', '⚡ SIN ENERGÍA · SE RECARGA SOLA SI NO USAS PODERES', 40);
  }

  // ---------- resultados ----------
  function fin(e) {
    pausa = true; prog.partidas++;
    const nuevo = C.puntos > prog.record; if (nuevo) prog.record = C.puntos;
    prog.mejor3 = Math.max(prog.mejor3, C.t3); guarda();
    const seg = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    $('resPts').textContent = C.puntos.toLocaleString('es-MX');
    $('resRec').textContent = nuevo ? '★ NUEVO RÉCORD' : 'RÉCORD ' + prog.record.toLocaleString('es-MX');
    $('resRec').classList.toggle('nuevo', nuevo);
    $('resDatos').innerHTML = [['COSAS ROTAS', C.objetos], ['DRONES DERRIBADOS', C.drones], ['COMBO MÁXIMO', '×' + C.maxMult], ['TIEMPO CON ★★★', seg(C.t3)], ['MISIONES', C.misiones], ['TIEMPO JUGADO', seg(e.t - C.inicio)]]
      .map(([n, x]) => `<div><b>${x}</b><span>${n}</span></div>`).join('');
    const sig = !laboratorio && DESBLOQUEO.map((n, i) => ({ n, i })).filter(o => o.n > prog.misiones).sort((a, b) => a.n - b.n)[0];
    $('resSig').textContent = sig ? `🔒 ${MODOS[sig.i].id} se desbloquea con ${sig.n} ${sig.n === 1 ? 'misión' : 'misiones'} (llevas ${prog.misiones})` : '🔓 Tienes todos los poderes';
    hRes.classList.add('ve'); document.exitPointerLock?.();
  }
  $('otraVez').addEventListener('click', () => {
    hRes.classList.remove('ve'); pausa = false;
    Object.assign(C, { puntos: 0, combo: 0, multAct: 1, maxMult: 1, t3: 0, misiones: 0 }); hPuntos.textContent = '0';
    if (M) { M = null; hMision.classList.remove('ve'); baliza.visible = false; } espera = 3;
    alOtraVez?.(); setTimeout(() => dice('regreso'), 1200);
  });

  function update(t, dt, e) {
    if ((colocaT -= dt) <= 0 && hHud) { colocaT = 1; const b = hHud.getBoundingClientRect().bottom; if (b > 0) hMarc.style.top = (b + 8) + 'px'; }
    if (!C.inicio) C.inicio = t;
    C.estrPrev = C.estrellas; C.estrellas = e.estrellas;
    if (e.estrellas === 3 && !pausa) C.t3 += dt;
    if (comboT > 0 && (comboT -= dt) <= 0) { C.combo = 0; C.multAct = 1; }
    hCombo.classList.toggle('ve', C.multAct > 1);
    hComboN.textContent = '×' + C.multAct; hComboN.style.color = COL_MULT[C.multAct]; hComboB.style.width = `${Math.max(0, comboT / 2.6) * 100}%`;
    mueveFlotantes(dt);
    aro.rotation.z += dt * 2; haz.material.opacity = .25 + Math.sin(t * 4) * .1;
    if (laboratorio || pausa || !e.jugando) return;
    if (paso >= 0) actualizaTuto(dt, e); else actualizaMision(dt, e);
    actualizaPistas(dt, e);
  }

  return {
    update, fin, libre, flota,
    get pausa() { return pausa; }, get tutorial() { return paso >= 0; }, get progreso() { return prog; },
    set alOtraVez(f) { alOtraVez = f; }, set dice(f) { dice = f; },
    evento(tipo, x, P) {
      if (pausa) return;
      if (tipo === 'rompe') { // x = { pts, n (cosas), e (edificios) }
        C.objetos += x.n; C.edificios += x.e;
        golpeCombo(); suma(x.pts * 10, P.x, P.y + 2.4, P.z);
      } else if (tipo === 'derriba') { // x = la unidad derribada
        C.drones++; golpeCombo(); suma(x.tipo === 'VIGILANTE' ? 500 : x.tipo === 'ROBOT' ? 120 : 60, x.x, x.y + 1, x.z);
      } else if (tipo === 'reconst') { C.reconst += x; if (x > 0) suma(x * 5, P.x, P.y + 2.4, P.z); }
      else if (tipo === 'bomba') { if (x >= 3) C.bombaMax3++; }
      else if (tipo === 'construye') { C.construidos++; if (x.id === 'CASA') C.casas++; suma(Math.round(40 + x.h * 8), x.o.x, x.o.base + x.h + 1, x.o.z); } // x = { id, h, o }
    },
  };
}

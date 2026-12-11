// Sonido sintetizado de QWERTY (sin archivos): zumbido de la ciudad, pasos digitales,
// «whoosh» al correr, tono al materializarse algo, salto y aterrizaje.
export function crearSonido() {
  let A = null, master, whooshG, whooshF, humG, motor = [], mudo = false;
  const ruido = (seg) => { const b = A.createBuffer(1, A.sampleRate * seg, A.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };

  function iniciar() {
    if (A) { A.resume(); return; }
    A = new (window.AudioContext || window.webkitAudioContext)();
    master = A.createGain(); master.gain.value = .8; master.connect(A.destination);
    // zumbido de la ciudad: dos tonos graves que laten + ruido filtrado muy suave
    humG = A.createGain(); humG.gain.value = 0; humG.connect(master);
    humG.gain.linearRampToValueAtTime(.06, A.currentTime + 2.5);
    for (const [f, g] of [[55, .55], [82.4, .3], [110.3, .15]]) {
      const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
      const gg = A.createGain(); gg.gain.value = g;
      const lfo = A.createOscillator(); lfo.frequency.value = .13 + f / 900; const lg = A.createGain(); lg.gain.value = g * .4; lfo.connect(lg); lg.connect(gg.gain); lfo.start();
      o.connect(lp); lp.connect(gg); gg.connect(humG); o.start();
    }
    const n = A.createBufferSource(); n.buffer = ruido(3); n.loop = true;
    const bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = .6;
    const ng = A.createGain(); ng.gain.value = .12; n.connect(bp); bp.connect(ng); ng.connect(humG); n.start();
    // al correr: zumbido de energía suave (como motor de moto de luz) que sube de tono con la velocidad
    whooshF = A.createBiquadFilter(); whooshF.type = 'lowpass'; whooshF.frequency.value = 500; whooshF.Q.value = 2;
    whooshG = A.createGain(); whooshG.gain.value = 0; whooshF.connect(whooshG); whooshG.connect(master);
    motor = [];
    for (const [k, tipo, g] of [[1, 'triangle', .6], [1.006, 'triangle', .45], [2, 'sine', .25]]) {
      const o = A.createOscillator(); o.type = tipo; o.frequency.value = 70 * k; const gg = A.createGain(); gg.gain.value = g;
      o.connect(gg); gg.connect(whooshF); o.start(); motor.push({ o, k });
    }
  }

  function tono(f, dur, vol, tipo = 'sine', f2 = f, retraso = 0) {
    if (!A || mudo) return;
    const t = A.currentTime + retraso, o = A.createOscillator(), g = A.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function golpeRuido(dur, vol, frec) {
    if (!A || mudo) return;
    const t = A.currentTime, s = A.createBufferSource(); s.buffer = ruido(dur + .05);
    const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(frec, t); f.frequency.exponentialRampToValueAtTime(60, t + dur);
    const g = A.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }

  let pie = 0, ultConstruye = 0;
  return {
    iniciar,
    alternar() { mudo = !mudo; if (master) master.gain.value = mudo ? 0 : .8; return mudo; },
    // pasos digitales: dos tonos cortos que alternan (izquierdo / derecho)
    paso(corre) { pie ^= 1; if (corre) return; tono(440 + pie * 70, .07, .04, 'triangle', 260); golpeRuido(.05, .035, 1400); },
    velocidad(v, enAire) { // v en m/s
      if (!A) return; const k = Math.max(0, Math.min(1, (v - 5) / 19)); const t = A.currentTime;
      whooshG.gain.setTargetAtTime(mudo ? 0 : k * .07, t, .2);
      whooshF.frequency.setTargetAtTime(380 + k * 900, t, .2);
      for (const m of motor) m.o.frequency.setTargetAtTime((70 + k * 120) * m.k, t, .25);
    },
    // tono de materialización: arpegio corto de cristal, más grave para lo más alto
    construye(h, dist) {
      if (!A || mudo) return; const ahora = A.currentTime; if (ahora - ultConstruye < .09) return; ultConstruye = ahora;
      const vol = .05 * Math.max(.15, 1 - dist / 95); const base = 1320 - Math.min(700, h * 9);
      tono(base, .5, vol, 'sine'); tono(base * 1.5, .45, vol * .6, 'sine', base * 1.5, .06); tono(base * 2, .35, vol * .4, 'sine', base * 2, .12);
    },
    salto() { tono(300, .22, .07, 'sine', 820); },
    aterriza(fuerza) { tono(120, .35 + fuerza * .3, .12 + fuerza * .2, 'sine', 40); golpeRuido(.25 + fuerza * .3, .1 + fuerza * .25, 900); if (fuerza > .5) tono(1600, .6, .03, 'sine', 400, .02); },
    // destrucción: estruendo grave + cristales que se rompen
    destruye(f) {
      if (!A || mudo) return; const ahora = A.currentTime; if (ahora - (this._ud || 0) < .12) return; this._ud = ahora;
      golpeRuido(.5 + f * .6, .18 + f * .25, 2600); tono(90, .6 + f * .5, .14 + f * .14, 'sine', 30);
      for (let i = 0; i < 4 + f * 4; i++) tono(1800 + Math.random() * 2200, .18 + Math.random() * .2, .025, 'triangle', 900 + Math.random() * 600, Math.random() * .25);
    },
    hum(nivel) { if (humG && A) humG.gain.setTargetAtTime(mudo ? 0 : nivel, A.currentTime, .5); },
  };
}

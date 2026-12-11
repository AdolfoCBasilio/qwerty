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
    // sonidos de los poderes nuevos
    // BIT habla: bips cortos de robot (no es voz)
    bip(n = 2) { for (let i = 0; i < n; i++) { const f = 780 + Math.random() * 760; tono(f, .055, .045, 'square', f * (Math.random() < .5 ? .8 : 1.25), i * .075); } },
    efecto(n) {
      if (n === 'tele') { tono(300, .35, .09, 'sawtooth', 1800); tono(900, .25, .06, 'sine', 2400, .12); golpeRuido(.2, .05, 3000); }
      else if (n === 'reconst') { [523, 659, 784, 1047].forEach((f, i) => tono(f, .22, .07, 'triangle', f, i * .07)); }
      else if (n === 'gigante') { tono(70, .9, .16, 'sawtooth', 160); tono(140, .7, .08, 'square', 60, .1); golpeRuido(.5, .1, 300); }
      else if (n === 'chico') { tono(160, .5, .1, 'sawtooth', 600); }
      else if (n === 'duplicar') { [700, 880, 1050].forEach((f, i) => tono(f, .12, .07, 'square', f * 1.5, i * .09)); }
      else if (n === 'laser') { tono(1400, .16, .06, 'sawtooth', 220); golpeRuido(.08, .04, 5000); }
      else if (n === 'sirena') { for (let i = 0; i < 4; i++) tono(i % 2 ? 960 : 720, .22, .05, 'square', i % 2 ? 720 : 960, i * .22); }
      else if (n === 'dron') { golpeRuido(.4, .12, 900); tono(500, .3, .06, 'square', 80); }
      else if (n === 'golpe') { tono(180, .2, .1, 'sawtooth', 60); golpeRuido(.12, .08, 1200); }
      else if (n === 'vigilante') { tono(48, 2.2, .14, 'sawtooth', 62); tono(96, 2.2, .05, 'square', 90, .2); }
      else if (n === 'rayo') { tono(90, .6, .2, 'sawtooth', 40); golpeRuido(.6, .16, 600); tono(1800, .3, .05, 'sine', 300); }
      else if (n === 'bip') tono(1250, .06, .05, 'square', 1250);
      else if (n === 'bip2') tono(1900, .05, .07, 'square', 1900);
      else if (n === 'claxon') { tono(415, .28, .05, 'square', 415); tono(523, .28, .04, 'square', 523); }
      else if (n === 'pisada') { tono(55, .35, .2, 'sine', 35); golpeRuido(.25, .12, 220); }
    },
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
    // explosión graduada (f 0…1) y nuclear
    explosion(f) {
      if (!A || mudo) return;
      golpeRuido(.4 + f * 1.8, .16 + f * .4, 1600 + f * 3000); tono(120 - f * 70, .5 + f * 1.8, .16 + f * .3, 'sine', 28);
      if (f > .3) for (let i = 0; i < 3 + f * 6; i++) tono(1500 + Math.random() * 2500, .2 + Math.random() * .3, .02 + f * .015, 'triangle', 700, Math.random() * .4);
    },
    nuclear() {
      if (!A || mudo) return;
      const t = A.currentTime;
      golpeRuido(1.4, .7, 7000);                                   // estallido
      const s = A.createBufferSource(); s.buffer = ruido(10);       // retumbo largo
      const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(70, t + 9);
      const g = A.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.75, t + .25); g.gain.exponentialRampToValueAtTime(.0001, t + 10);
      s.connect(f); f.connect(g); g.connect(master); s.start(t);
      tono(60, 7, .45, 'sine', 22); tono(42, 9, .35, 'sine', 18, .3); tono(90, 3, .2, 'sawtooth', 30, .05);
    },
    // poder DESCOMPONER
    mira(on) { if (!A || mudo) return; tono(on ? 880 : 440, .12, .08, 'sine', 600); tono(on ? 1320 : 660, .1, .05, 'sine', 900, .06); },
    carga(f) {
      if (!A || mudo) return;
      const t = A.currentTime, o = A.createOscillator(), g = A.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(1400 + f * 600, t + .6);
      const fl = A.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.setValueAtTime(400, t); fl.frequency.exponentialRampToValueAtTime(3000, t + .6); fl.Q.value = 4;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .5); g.gain.linearRampToValueAtTime(0, t + .62);
      o.connect(fl); fl.connect(g); g.connect(master); o.start(t); o.stop(t + .65);
      tono(80, .6, .12, 'sine', 30);
    },
    descompone(f) {
      if (!A || mudo) return;
      golpeRuido(.9 + f * .8, .22 + f * .2, 6000);
      for (let i = 0; i < 10; i++) tono(1800 + Math.random() * 4000, .25 + Math.random() * .6, .025, 'sine', 1200, Math.random() * .7);
      tono(55, 1 + f, .25, 'sine', 25);
    },
    // choque contra algo que no rompiste: cada dureza suena distinto (más grave y metálico mientras más duro)
    choque(dureza) {
      if (!A || mudo) return; const ahora = A.currentTime; if (ahora - (this._uc || 0) < .15) return; this._uc = ahora;
      const f = [0, 900, 620, 420, 280, 180][Math.min(5, dureza)] || 300;
      tono(f, .35 + dureza * .08, .07, 'triangle', f * .7); tono(f * 2.76, .25, .025, 'sine', f * 2.6); golpeRuido(.12, .06, 800 + dureza * 300);
    },
    // puntos, combo y misiones
    punto(combo) { tono(880 + Math.min(8, combo) * 90, .08, .035, 'square', 1300 + Math.min(8, combo) * 120); },
    mision(ok) { (ok ? [523, 659, 784, 1047, 1319] : [440, 349, 262]).forEach((f, i) => tono(f, ok ? .2 : .32, .07, ok ? 'triangle' : 'sawtooth', f, i * (ok ? .08 : .14))); },
    desbloquea() { [392, 523, 659, 784, 1047, 1568].forEach((f, i) => tono(f, .35, .07, 'triangle', f, i * .09)); golpeRuido(.6, .05, 5000); },
    // música de persecución: sube de intensidad con las estrellas (0 = silencio, 1 bombo, 2 + platillos, 3 + bajo y más rápido)
    ritmo(n) {
      if (!A || mudo) return; const bpm = [0, 104, 120, 140][n] || 0;
      if (!bpm) { this._rp = 0; return; }
      const paso = 60 / bpm / 2, ahora = A.currentTime;
      if (!this._rp || this._rp < ahora) this._rp = ahora + .05;
      while (this._rp < ahora + .2) {
        const t0 = this._rp - ahora, i = (this._ri = ((this._ri || 0) + 1) % 16);
        if (i % 4 === 0) tono(110, .22, .16, 'sine', 42, t0);                               // bombo
        if (n >= 2 && i % 2 === 1) tono(7000, .03, .012, 'square', 6000, t0);               // platillo
        if (n >= 2 && i % 8 === 4) tono(220, .12, .04, 'square', 180, t0);                   // golpe de caja
        if (n >= 3) tono([55, 55, 65.4, 55, 73.4, 55, 65.4, 49][i % 8] * 2, paso * .9, .05, 'sawtooth', [55, 55, 65.4, 55, 73.4, 55, 65.4, 49][i % 8] * 2, t0); // bajo
        this._rp += paso;
      }
    },
    hum(nivel) { if (humG && A) humG.gain.setTargetAtTime(mudo ? 0 : nivel, A.currentTime, .5); },
  };
}

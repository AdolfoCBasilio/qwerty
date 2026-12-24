// Logo Q-bit de la pantalla de inicio: se materializa con cubitos digitales, igual que la ciudad.
// 1) cubitos de luz llegan volando desde afuera y se encienden en su lugar al azar
// 2) un barrido de escaneo pasa y el logo queda nítido (dibujo vectorial)
// 3) en reposo: brillo que respira y de vez en cuando unos cubitos parpadean
const cv = document.getElementById('logoQ');
if (cv && location.pathname!=='/mundomagico' && !/[?&](guia|central|aventura|ciudad|magia)(&|$)/.test(location.search)) {
  const c = cv.getContext('2d');
  const BLANCO = '#F5F8FB', ROJO = '#D11C1C', CIAN = '#7FDCFF';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let S = 0, dpr = 1, celdas = [], t0 = 0, vivo = true;

  // el dibujo del Q-bit (mismas medidas que el logo: caja de 120)
  function qbit(ctx, s, tinta = BLANCO) {
    const k = s / 120, o = s / 2 - 58.3 * k;
    ctx.lineWidth = 13 * k; ctx.strokeStyle = tinta; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(o + 58 * k, o + 58 * k, 28 * k, 20 * Math.PI / 180, 70 * Math.PI / 180, true); ctx.stroke();
    ctx.fillStyle = ROJO; ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(o + 73 * k, o + 73 * k, 20 * k, 20 * k, 3 * k); else ctx.rect(o + 73 * k, o + 73 * k, 20 * k, 20 * k);
    ctx.fill();
  }

  // divide el logo en cubitos: cada uno sabe su color y cuándo llega
  function preparar() {
    const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
    S = Math.max(1, Math.round(r.width * dpr)); cv.width = cv.height = S;
    const m = document.createElement('canvas'); m.width = m.height = S; const mc = m.getContext('2d'); qbit(mc, S);
    const px = mc.getImageData(0, 0, S, S).data, paso = Math.max(3, Math.round(S / 36));
    celdas = [];
    for (let y = 0; y < S; y += paso) for (let x = 0; x < S; x += paso) {
      const i = ((y + (paso >> 1)) * S + (x + (paso >> 1))) * 4;
      if (px[i + 3] < 120) continue;
      const rojo = px[i] > 150 && px[i + 1] < 90;
      const a = Math.random() * Math.PI * 2, d = S * (.35 + Math.random() * .6);
      celdas.push({ x, y, p: paso, rojo, llega: .15 + Math.random() * 1.15, ox: Math.cos(a) * d, oy: Math.sin(a) * d - S * .15, parpadeo: 0 });
    }
  }

  const sale = u => 1 - Math.pow(1 - u, 3);
  function cuadro(ahora) {
    if (!vivo) return;
    const t = (ahora - t0) / 1000;
    c.clearRect(0, 0, S, S);
    const ARMADO = 1.85, NITIDO = 2.25;
    // 1) cubitos en vuelo y encendiéndose
    if (t < NITIDO + .2) {
      for (const q of celdas) {
        const u = (t - (q.llega - .45)) / .45;  // vuelo de .45 s antes de llegar
        if (u < 0) continue;
        if (u < 1) {                           // volando: punto de luz con estela
          const e = sale(u), x = q.x + q.ox * (1 - e), y = q.y + q.oy * (1 - e), s = q.p * .55;
          c.globalAlpha = .35 + .65 * u; c.fillStyle = CIAN; c.fillRect(x + q.p / 2 - s / 2, y + q.p / 2 - s / 2, s, s);
          c.globalAlpha = .18 * u; c.fillRect(x + q.p / 2 - s / 4 + q.ox * .08, y + q.p / 2 - s / 4 + q.oy * .08, s / 2, s / 2);
          continue;
        }
        const k = Math.min(1, (t - q.llega) / .3);  // recién llegado: destello y se asienta
        const pop = 1 + (1 - k) * .35, s = (q.p - 1) * pop, off = (q.p - s) / 2;
        c.globalAlpha = t > ARMADO ? Math.max(0, 1 - (t - ARMADO) / (NITIDO - ARMADO)) : 1;
        c.fillStyle = k < 1 ? (k < .4 ? '#ffffff' : CIAN) : (q.rojo ? ROJO : BLANCO);
        c.fillRect(q.x + off, q.y + off, s, s);
      }
      c.globalAlpha = 1;
    }
    // 2) el logo nítido aparece encima con un barrido de escaneo
    if (t > ARMADO) {
      const k = Math.min(1, (t - ARMADO) / (NITIDO - ARMADO));
      c.save(); c.globalAlpha = k;
      const respira = .5 + .5 * Math.sin(t * 2.2);
      c.shadowColor = 'rgba(127,220,255,.55)'; c.shadowBlur = (8 + respira * 14) * dpr;
      qbit(c, S); c.restore();
      const bx = (t - ARMADO) / .6;  // barrido diagonal
      if (bx < 1.3) { const g = c.createLinearGradient(S * (bx - .3), 0, S * bx, S); g.addColorStop(0, 'rgba(127,220,255,0)'); g.addColorStop(.5, 'rgba(127,220,255,.45)'); g.addColorStop(1, 'rgba(127,220,255,0)');
        c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(0, 0, S, S); c.restore(); }
      // 3) en reposo: unos cubitos parpadean de vez en cuando
      if (t > NITIDO + .5) {
        if (Math.random() < .03) for (let n = 0; n < 6; n++) { const q = celdas[Math.floor(Math.random() * celdas.length)]; if (q) q.parpadeo = 1; }
        for (const q of celdas) if (q.parpadeo > 0) {
          c.globalAlpha = q.parpadeo; c.fillStyle = CIAN; c.fillRect(q.x, q.y, q.p - 1, q.p - 1); q.parpadeo -= .06;
        }
        c.globalAlpha = 1;
      }
    }
    requestAnimationFrame(cuadro);
  }

  function iniciar() {
    preparar();
    if (quieto) { c.clearRect(0, 0, S, S); qbit(c, S); return; }
    t0 = performance.now(); requestAnimationFrame(cuadro);
  }
  // espera a que la página tenga tamaño (y vuelve a armarlo si cambia mucho)
  requestAnimationFrame(iniciar);
  let ancho = 0; addEventListener('resize', () => { const w = cv.getBoundingClientRect().width; if (Math.abs(w - ancho) > 20) { ancho = w; preparar(); } });
  // al empezar a jugar, se detiene para no gastar batería
  document.getElementById('jugar')?.addEventListener('click', () => setTimeout(() => { vivo = false; }, 800));
}

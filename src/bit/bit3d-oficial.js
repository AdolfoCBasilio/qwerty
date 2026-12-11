// BIT 3D v2 OFICIAL (2026-12-09): cuerpo grafito con tinte de la emoción (modo 'suave'), 30 % transparente, con circuitos vivos y núcleo de luz por dentro.
// Por defecto ya sale así. { vidrio: 0, modo: null } = como la v1.
// BIT · Basilio Edition en 3D (Three.js r147). Mismo diseño que marca/bit-oficial/bit-basilio-REFERENCIA-ORIGINAL.html:
// cada pieza sale de las coordenadas del SVG (X = (sx-180)/100, Y = (270-sy)/100). La cara y el núcleo se pintan con
// los MISMOS trazos del SVG (Path2D), así los ojos, la boca y el iB son idénticos al 2D.
(function () {
  const T = THREE;
  const X = (sx) => (sx - 180) / 100, Y = (sy) => (270 - sy) / 100;
  const ESTADOS = [['curioso', '#38bdf8'], ['feliz', '#4ade80'], ['idea', '#b78aff'], ['emocionado', '#b78aff'], ['dudas', '#22d3ee'], ['preocupado', '#fbbf24'], ['asustado', '#ff5252'], ['panico', '#ff3030'], ['aliviado', '#4ade80'], ['saludando', '#38bdf8'], ['hablando', '#38bdf8'], ['explicando', '#38bdf8'], ['protegiendo', '#4ade80'], ['pensando', '#b78aff'], ['celebrando', '#fbbf24'], ['durmiendo', '#64748b']];
  window.BIT_ESTADOS_3D = ESTADOS;
  function ojo(x, m) {
    if ([1, 3, 8, 9, 14].includes(m)) return `M${x - 11} 134Q${x} 105 ${x + 11} 134L${x + 5} 134Q${x} 119 ${x - 5} 134Z`;
    if (m === 15) return `M${x - 10} 128Q${x} 134 ${x + 10} 128V132Q${x} 138 ${x - 10} 132Z`;
    if (m === 5) return `M${x - 10} 118L${x + 10} 110V132Q${x} 145 ${x - 10} 132Z`;
    const w = [6, 7].includes(m) ? 14 : 10;
    return `M${x} 107Q${x - w} 107 ${x - w} 118V130Q${x - w} 141 ${x} 141Q${x + w} 141 ${x + w} 130V118Q${x + w} 107 ${x} 107Z`;
  }
  const boca = (m) => [6, 7, 15].includes(m) ? 'M180 145A6 7 0 1 0 180 159A6 7 0 1 0 180 145' : m === 5 ? 'M170 155Q180 145 190 155' : [4, 13].includes(m) ? 'M173 152H187' : 'M170 147Q180 157 190 147';
  const SIMB = { 2: '✦', 3: '✦', 4: '?', 5: '…', 6: '!', 7: '!!', 13: '…', 14: '✦', 15: 'zZ' };
  const lin = (h) => new T.Color(h).convertSRGBToLinear();
  const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };

  // Rostro: rectángulo del visor del SVG (x 114–246, y 84–165) a 6 px por unidad
  const K = 6, VX = 114, VY = 84, VW = 132, VH = 81;
  function rostro(m, c, emis, ojosY, bocaY) {
    return canvasTex(VW * K, VH * K, (x) => {
      x.scale(K, K); x.translate(-VX, -VY);
      if (!emis) {
        const g = x.createLinearGradient(VX, VY, VX + VW * .4, VY + VH); g.addColorStop(0, '#263a50'); g.addColorStop(1, '#050a12');
        x.fillStyle = g; x.fillRect(VX, VY, VW, VH);
        x.strokeStyle = 'rgba(155,182,206,.3)'; x.lineWidth = 5; x.lineCap = 'round'; x.stroke(new Path2D('M127 113Q127 96 151 95'));
      } else { x.fillStyle = '#000'; x.fillRect(VX, VY, VW, VH); }
      x.save(); x.translate(0, 124); x.scale(1, ojosY == null ? 1 : ojosY); x.translate(0, -124);
      x.fillStyle = '#f4ffff'; x.fill(new Path2D(ojo(140, m))); x.fill(new Path2D(ojo(220, m))); x.restore();
      x.save(); x.translate(0, 149); x.scale(1, bocaY || 1); x.translate(0, -149);
      x.strokeStyle = c; x.lineWidth = 3.5; x.lineCap = 'round'; x.stroke(new Path2D(boca(m))); x.restore();
      x.globalAlpha = .6; x.lineWidth = 3; x.stroke(new Path2D('M126 146H140M220 146H234')); x.globalAlpha = 1;
    });
  }
  // Pecho: placa, núcleo iB, soportes de luz y brillo (x 134–226, y 176–262)
  const PX = 134, PY = 176, PW = 92, PH = 86;
  function pecho(c, emis) {
    return canvasTex(PW * K, PH * K, (x) => {
      x.scale(K, K); x.translate(-PX, -PY);
      if (!emis) {
        x.strokeStyle = '#7892aa'; x.lineWidth = 4; x.lineCap = 'round'; x.stroke(new Path2D('M145 202Q149 182 168 181'));
        const pl = new Path2D('M148 208Q180 190 212 208V232Q180 258 148 232Z'); x.fillStyle = '#101b2a'; x.fill(pl); x.strokeStyle = '#40536a'; x.lineWidth = 1.4; x.stroke(pl);
      }
      x.strokeStyle = c; x.lineWidth = 2.5; x.lineCap = 'butt'; x.stroke(new Path2D('M139 220H151V236M221 220H209V236'));
      const nu = new Path2D(); nu.roundRect(161, 202, 38, 38, 10);
      if (!emis) { x.fillStyle = '#080f19'; x.fill(nu); }
      x.strokeStyle = '#d11c1c'; x.lineWidth = 2; x.stroke(nu);
      x.fillStyle = '#fff'; x.fillRect(169, 217, 4, 15);
      x.fill(new Path2D('M178 210H187Q193 210 193 216Q193 220 189 221Q195 222 195 227Q195 233 187 233H178ZM182 214V219H187Q189 219 189 216Q189 214 187 214ZM182 223V229H187Q191 229 191 226Q191 223 187 223Z'), 'evenodd');
      x.fillStyle = '#d11c1c'; x.fillRect(169, 209, 5, 5);
    });
  }
  // Superelipsoide (cabeza redondeada y algo cuadrada, como el SVG)
  function superelipsoide(a, b, c, p) {
    const g = new T.SphereGeometry(1, 96, 64), v = g.attributes.position;
    for (let i = 0; i < v.count; i++) { const f = (n, r) => r * Math.sign(n) * Math.abs(n) ** p; v.setXYZ(i, f(v.getX(i), a), f(v.getY(i), b), f(v.getZ(i), c)); }
    g.computeVertexNormals(); return g;
  }
  // Calcomanía pegada a una superficie: plano subdividido cuya z sigue la superficie
  function calco(x0, y0, w, h, zDe) {
    const g = new T.PlaneGeometry(w, h, 64, 64), v = g.attributes.position;
    for (let i = 0; i < v.count; i++) { const px = v.getX(i) + x0 + w / 2, py = v.getY(i) + y0 - h / 2; v.setXYZ(i, px, py, zDe(px, py)); }
    g.computeVertexNormals(); return g;
  }
  function borde(color, k) {
    return new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { c: { value: new T.Color(color) }, k: { value: k } },
      vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); n = normalize(normalMatrix*normal); v = normalize(-p.xyz); gl_Position = projectionMatrix*p; }',
      fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 n; varying vec3 v; void main(){ float f = pow(1.-abs(dot(n,v)), 3.2); gl_FragColor = vec4(c*f*k, 1.); }' });
  }
  const brilloTex = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });

  window.makeBitOficial3D = function (opt) {
    opt = Object.assign({ modo: 'suave', vidrio: .3 }, opt || {});
    const R = new T.Group(), cuerpo = new T.Group(); R.add(cuerpo);
    const grafito = new T.MeshPhysicalMaterial({ color: lin('#2b3c50'), roughness: .34, metalness: .25, clearcoat: .7, clearcoatRoughness: .25 });
    const blanco = new T.MeshPhysicalMaterial({ color: lin('#dde4ec'), roughness: .26, clearcoat: 1, clearcoatRoughness: .1 });
    const rojo = new T.MeshPhysicalMaterial({ color: lin('#d11c1c'), roughness: .3, clearcoat: .8 });
    const contorno = borde('#c6d4e2', .55);
    const con = (geo, mat, padre) => { const m = new T.Mesh(geo, mat); (padre || cuerpo).add(m); const o = new T.Mesh(geo, contorno); o.renderOrder = 5; m.add(o); return m; };

    // cuerpo: torno con el perfil del SVG (M180 168 C218 168 232 192 226 223 Q219 262 180 266)
    const perfil = [];
    const cub = (t, a, b, c2, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c2 + t ** 3 * d;
    for (let i = 0; i <= 20; i++) { const t = i / 20; perfil.push([cub(t, 180, 218, 232, 226), cub(t, 168, 168, 192, 223)]); }
    for (let i = 1; i <= 16; i++) { const t = i / 16; perfil.push([(1 - t) ** 2 * 226 + 2 * (1 - t) * t * 219 + t * t * 180, (1 - t) ** 2 * 223 + 2 * (1 - t) * t * 262 + t * t * 266]); }
    const pts = perfil.reverse().map(([sx, sy]) => new T.Vector2(Math.max(0.0001, X(sx)), Y(sy)));
    if (opt.vidrio) { Object.assign(grafito, { transparent: true, opacity: 1 - opt.vidrio, roughness: .15, metalness: .1, clearcoat: 1, clearcoatRoughness: .05, depthWrite: false }); }
    const torso = con(new T.LatheGeometry(pts, 96), grafito); torso.scale.z = .82;
    const nucleos = [];
    if (opt.vidrio) {
      const nuc = (r, y, z, op) => { const g = new T.Group(); g.position.set(0, y, z); cuerpo.add(g);
        const esf = new T.Mesh(new T.SphereGeometry(r, 32, 24), new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: op })); g.add(esf);
        for (let k = 0; k < 3; k++) { const an = new T.Mesh(new T.TorusGeometry(r * 1.3, .007, 8, 64), new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: op * .9 })); an.rotation.set(k * 1.05, k * .6, 0); g.add(an); nucleos.push(an); }
        nucleos.push(esf); return g; };
      nuc(.15, Y(220), -.08, .9); nuc(.11, Y(108), -.2, .7);
    }
    const radioEn = (yy) => { let r = 0; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if ((yy - a.y) * (yy - b.y) <= 0) { const t = (yy - a.y) / (b.y - a.y || 1); r = Math.max(r, a.x + (b.x - a.x) * t); } } return r; };
    const zPecho = (px, py) => { const r = radioEn(py); return r > Math.abs(px) ? .82 * Math.sqrt(r * r - px * px) + .006 : 0; };
    const pechoG = calco(X(PX), Y(PY), PW / 100, PH / 100, zPecho);
    const pechoM = new T.Mesh(pechoG, new T.MeshPhysicalMaterial({ transparent: true, roughness: .2, clearcoat: 1, emissive: 0xffffff, emissiveIntensity: 1.3, depthWrite: false }));
    pechoM.renderOrder = 2; cuerpo.add(pechoM);

    // cabeza: x 102–258, y 32–178 (centro y 105); profundidad .66
    const HA = .78, HB = .73, HC = .66, HP = .72, HYc = Y(105);
    const cab = new T.Group(); cuerpo.add(cab);
    const circuitos = [];
    if (opt.vidrio) {
      const rnd = ((a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t2 = Math.imul(a ^ a >>> 15, 1 | a); t2 = t2 + Math.imul(t2 ^ t2 >>> 7, 61 | t2) ^ t2; return ((t2 ^ t2 >>> 14) >>> 0) / 4294967296; })(7);
      const W = 1024, Hh = 512, pistas = [], chips = [];
      const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1], [.707, .707], [-.707, .707], [.707, -.707], [-.707, -.707]];
      for (let k = 0; k < 46; k++) { let x0 = rnd() * W, y0 = 40 + rnd() * (Hh - 80); const ps = [[x0, y0]]; let d = Math.floor(rnd() * 4);
        for (let j = 0, n = 3 + Math.floor(rnd() * 4); j < n; j++) { const L = 30 + rnd() * 110; if (j) d = rnd() < .5 ? d : (rnd() < .5 ? Math.floor(rnd() * 4) : 4 + Math.floor(rnd() * 4));
          x0 = Math.min(W - 6, Math.max(6, x0 + dirs[d][0] * L)); y0 = Math.min(Hh - 30, Math.max(30, y0 + dirs[d][1] * L)); ps.push([x0, y0]); }
        let tot = 0; const acc = [0]; for (let j = 1; j < ps.length; j++) { tot += Math.hypot(ps[j][0] - ps[j - 1][0], ps[j][1] - ps[j - 1][1]); acc.push(tot); }
        pistas.push({ ps, acc, tot, vel: 90 + rnd() * 140, fase: rnd() * 10 }); }
      for (let k = 0; k < 7; k++) chips.push([60 + rnd() * (W - 160), 80 + rnd() * (Hh - 200), 40 + rnd() * 40, 26 + rnd() * 26]);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const cx = cv.getContext('2d');
      const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 8;
      const enPunto = (pt, dd) => { for (let j = 1; j < pt.ps.length; j++) if (dd <= pt.acc[j]) { const u = (dd - pt.acc[j - 1]) / (pt.acc[j] - pt.acc[j - 1] || 1); return [pt.ps[j - 1][0] + (pt.ps[j][0] - pt.ps[j - 1][0]) * u, pt.ps[j - 1][1] + (pt.ps[j][1] - pt.ps[j - 1][1]) * u]; } return pt.ps[pt.ps.length - 1]; };
      const dibujar = (t, c) => {
        cx.clearRect(0, 0, W, Hh); cx.lineCap = 'round'; cx.lineJoin = 'round';
        cx.strokeStyle = c; cx.globalAlpha = .85; cx.lineWidth = 4.5;
        pistas.forEach((pt) => { cx.beginPath(); pt.ps.forEach(([a, b], j) => j ? cx.lineTo(a, b) : cx.moveTo(a, b)); cx.stroke();
          cx.fillStyle = c; [pt.ps[0], pt.ps[pt.ps.length - 1]].forEach(([a, b]) => { cx.beginPath(); cx.arc(a, b, 7, 0, 7); cx.fill(); }); });
        chips.forEach(([a, b, w, h], i) => { cx.globalAlpha = .95; cx.lineWidth = 3.5; cx.strokeRect(a, b, w, h);
          for (let q2 = 6; q2 < w - 3; q2 += 9) { cx.beginPath(); cx.moveTo(a + q2, b); cx.lineTo(a + q2, b - 8); cx.moveTo(a + q2, b + h); cx.lineTo(a + q2, b + h + 8); cx.stroke(); }
          cx.globalAlpha = .35 + .45 * (.5 + .5 * Math.sin(t * 3 + i * 1.7)); cx.fillStyle = c; cx.fillRect(a + 4, b + 4, w - 8, h - 8); });
        cx.globalAlpha = 1; cx.lineWidth = 7;
        pistas.forEach((pt) => { const ciclo = pt.tot * 1.7, d0 = ((t * pt.vel + pt.fase * 97) % ciclo + ciclo) % ciclo; if (d0 > pt.tot) return;
          const cola = 46; cx.strokeStyle = '#ffffff'; cx.beginPath(); for (let k = 0; k <= 8; k++) { const [a, b] = enPunto(pt, Math.max(0, d0 - cola * k / 8)); k ? cx.lineTo(a, b) : cx.moveTo(a, b); } cx.globalAlpha = .9; cx.stroke();
          const [a, b] = enPunto(pt, d0); cx.globalAlpha = 1; cx.fillStyle = '#ffffff'; cx.beginPath(); cx.arc(a, b, 8, 0, 7); cx.fill(); cx.fillStyle = c; cx.globalAlpha = .6; cx.beginPath(); cx.arc(a, b, 20, 0, 7); cx.fill(); });
        cx.globalAlpha = 1; tex.needsUpdate = true; };
      const matC = new T.MeshBasicMaterial({ map: tex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, opacity: 1 });
      // pecho: copia del torso al 84 %, centrada en el cuerpo
      const yc = Y(217), gT = new T.LatheGeometry(pts, 96); gT.translate(0, -yc, 0); gT.scale(.84, .86, .84 * .82); gT.translate(0, yc, 0);
      const mT = new T.Mesh(gT, matC); mT.renderOrder = -1; cuerpo.add(mT);
      // cabeza: superelipsoide al 84 %
      const mH = new T.Mesh(superelipsoide(HA * .84, HB * .84, HC * .84, HP), matC); mH.position.y = HYc; mH.renderOrder = -1; cab.add(mH);
      circuitos.push(dibujar);
    }
    con(superelipsoide(HA, HB, HC, HP), grafito, cab).position.y = HYc;
    const q = 2 / HP, zCara = (px, py) => { const s = 1 - Math.abs(px / HA) ** q - Math.abs((py - HYc) / HB) ** q; return s > 0 ? HC * s ** (1 / q) + .008 : 0; };
    const visorG = calco(X(VX), Y(VY), VW / 100, VH / 100, zCara);
    // máscara redondeada del visor (rx 38)
    const mascara = canvasTex(VW * 4, VH * 4, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, VW * 4, VH * 4); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(0, 0, VW * 4, VH * 4, 38 * 4); x.fill(); });
    const visor = new T.Mesh(visorG, new T.MeshPhysicalMaterial({ roughness: .08, clearcoat: 1, clearcoatRoughness: .04, emissive: 0xffffff, emissiveIntensity: 1.6, alphaMap: mascara, transparent: true }));
    visor.renderOrder = 2; cab.add(visor);
    const marco = new T.Mesh(calco(X(VX) - .012, Y(VY) + .012, VW / 100 + .024, VH / 100 + .024, (px, py) => zCara(px, py) - .002),
      new T.MeshBasicMaterial({ color: lin('#50657c'), alphaMap: canvasTex(VW * 4, VH * 4, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, VW * 4, VH * 4); x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.roundRect(4, 4, VW * 4 - 8, VH * 4 - 8, 38 * 4); x.stroke(); }), transparent: true }));
    marco.renderOrder = 1; cab.add(marco);
    // orejas (x 91–115 y 245–269, y 99–141)
    [-1, 1].forEach((s) => { const o = con(new T.CapsuleGeometry(.12, .18, 12, 24), grafito, cab); o.position.set(s * .79, Y(120), 0); o.scale.z = 1.3; });

    // casco: domo (y 17–84), ancho 156, cresta, franja roja y ala
    const casco = new T.Group(); casco.position.y = Y(84); cab.add(casco);
    // el casco sigue la misma forma de la cabeza (superelipsoide) para cubrirla por completo
    const CA = HA + .045, CB = .69, CC = HC + .06;
    const capa = (geo, a, b, c) => { const v = geo.attributes.position; for (let i = 0; i < v.count; i++) { const f = (n, r, e) => r * Math.sign(n) * Math.abs(n) ** e; v.setXYZ(i, f(v.getX(i), a, HP), f(v.getY(i), b, .9), f(v.getZ(i), c, HP)); } geo.computeVertexNormals(); return geo; };
    con(capa(new T.SphereGeometry(1, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2), CA, CB, CC), blanco, casco);
    // cresta: franja que se angosta hacia arriba (trapecio del SVG), de frente a atrás
    [Math.PI / 2, Math.PI * 1.5].forEach((ph) => { con(capa(new T.SphereGeometry(1, 24, 48, ph - .19, .38, 0, Math.PI / 2), CA + .04, CB + .05, CC + .04), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .12, clearcoat: 1, emissive: 0xffffff, emissiveIntensity: .12 }), casco); });
    // contorno gris de la cresta (#b7c4d4 en el SVG) para que se lea de frente
    const pto = (phi, th2, a, b, c) => { const n = [-Math.cos(phi) * Math.sin(th2), Math.cos(th2), Math.sin(phi) * Math.sin(th2)]; const f = (v, r, e) => r * Math.sign(v) * Math.abs(v) ** e; return new T.Vector3(f(n[0], a, HP), f(n[1], b, .9), f(n[2], c, HP)); };
    const gris = new T.MeshBasicMaterial({ color: lin('#9aa9bb') });
    [Math.PI / 2 - .19, Math.PI / 2 + .19, Math.PI * 1.5 - .19, Math.PI * 1.5 + .19].forEach((phi) => {
      const ps = []; for (let i = 0; i <= 40; i++) ps.push(pto(phi, .02 + i / 40 * (Math.PI / 2 - .02), CA + .041, CB + .051, CC + .041));
      casco.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ps), 60, .007, 6), gris));
    });
    // franja roja (y 67–76 del SVG): una rebanada de la misma forma
    const th = (yy) => Math.acos(Math.min(1, Math.max(-1, Math.sign(yy) * Math.abs(yy / CB) ** (1 / .9))));
    const y1 = Y(67) - Y(84), y2 = Y(76) - Y(84);
    casco.add(new T.Mesh(capa(new T.SphereGeometry(1, 96, 6, 0, Math.PI * 2, th(y1), th(y2) - th(y1)), CA + .05, CB + .055, CC + .05), rojo));
    // ala del casco (x 94–266, y 79–92): tubo redondo siguiendo la misma forma
    const ruta = []; for (let i = 0; i < 160; i++) { const a = i / 160 * Math.PI * 2, c2 = Math.cos(a), s2 = Math.sin(a); ruta.push(new T.Vector3((CA + .005) * Math.sign(c2) * Math.abs(c2) ** HP, -.01, (CC + .005) * Math.sign(s2) * Math.abs(s2) ** HP)); }
    con(new T.TubeGeometry(new T.CatmullRomCurve3(ruta, true), 200, .062, 20, true), blanco, casco);
    const base = new T.Shape(); ruta.forEach((v, i) => i ? base.lineTo(v.x, v.z) : base.moveTo(v.x, v.z));
    const tapa = new T.Mesh(new T.ShapeGeometry(base, 4), blanco); tapa.rotation.x = Math.PI / 2; tapa.position.y = -.01; casco.add(tapa);

    // manos flotantes (ellipse 20×22 en x 105 y 255, y 214) con sonrisa de luz
    const manos = [-1, 1].map((s) => {
      const g = new T.Group(); g.position.set(s * .75, Y(214), .05); cuerpo.add(g);
      const h = con(new T.SphereGeometry(1, 48, 32), grafito, g); h.scale.set(.2, .22, .18);
      const son = new T.Mesh(new T.TorusGeometry(.085, .011, 8, 32, Math.PI * .75), new T.MeshBasicMaterial({ color: 0xffffff }));
      son.rotation.z = Math.PI * 1.125; son.position.set(0, -.01, .172); g.add(son); g.userData.son = son; return g;
    });

    // anillos de levitación (y 280, 297, 308)
    const anillos = new T.Group(); R.add(anillos);
    const anM = [[42, 280, .022, 1], [26, 297, .016, .65], [11, 308, .01, .35]].map(([rx, sy, tb, op]) => {
      const a = new T.Mesh(new T.TorusGeometry(rx / 100, tb, 12, 96), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op }));
      a.rotation.x = Math.PI / 2; a.position.y = Y(sy); a.userData.op = op; anillos.add(a); return a;
    });
    const halo = new T.Sprite(new T.SpriteMaterial({ map: brilloTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55 }));
    halo.scale.set(1.3, .45, 1); halo.position.y = Y(286); anillos.add(halo);
    const sombra = new T.Sprite(new T.SpriteMaterial({ map: brilloTex, color: 0x000000, transparent: true, opacity: .55, depthWrite: false }));
    sombra.scale.set(1.3, .22, 1); sombra.position.y = Y(322); R.add(sombra);

    // escudo y símbolo
    const escudo = new T.LineSegments(new T.EdgesGeometry(new T.CylinderGeometry(1.25, 1.25, .02, 6)), new T.LineDashedMaterial({ color: 0xffffff, dashSize: .1, gapSize: .05 }));
    escudo.rotation.x = Math.PI / 2; escudo.rotation.y = Math.PI / 6; escudo.position.set(0, Y(148), .95); escudo.computeLineDistances(); escudo.scale.set(1, 1, 1.06); cuerpo.add(escudo);
    const escudoF = new T.Mesh(new T.CircleGeometry(1.25, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .06, depthWrite: false })); escudoF.rotation.z = Math.PI / 2; escudoF.position.copy(escudo.position); cuerpo.add(escudoF);
    const simbolo = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false })); simbolo.position.set(X(275), Y(48), .2); simbolo.scale.set(.42, .42, 1); cuerpo.add(simbolo);

    let actual = -1, cAct = null;
    const pintar = (m, c, oy, by) => {
      visor.material.map && visor.material.map.dispose(); visor.material.emissiveMap && visor.material.emissiveMap.dispose();
      visor.material.map = rostro(m, c, false, oy, by); visor.material.emissiveMap = rostro(m, c, true, oy, by); visor.material.needsUpdate = true;
    };
    function set(emocion, t, extra) {
      extra = extra || {};
      const m = typeof emocion === 'number' ? emocion : ESTADOS.findIndex((e) => e[0] === emocion);
      const c = extra.color || ESTADOS[m][1];
      const cyc = (p) => (1 - Math.cos(2 * Math.PI * t / p)) / 2;
      const alt = (p) => { const u = ((t % (2 * p)) + 2 * p) % (2 * p) / p; return (1 - Math.cos(Math.PI * (u <= 1 ? u : 2 - u))) / 2; };
      const pb = ((t % 4.6) + 4.6) % 4.6 / 4.6, oy = m === 15 ? 1 : (pb > .46 && pb < .5 ? (pb < .48 ? 1 - (pb - .46) / .02 * .93 : .07 + (pb - .48) / .02 * .93) : 1);
      const by = (m === 10 || m === 11) ? 1 + 1.3 * alt(.22) : (extra.boca != null ? 1 + 1.3 * extra.boca : 1);
      if (m !== actual || c !== cAct || oy !== 1 || by !== 1 || extra.forzar) {
        pintar(m, c, oy, by);
        pechoM.material.map = pecho(c, false); pechoM.material.emissiveMap = pecho(c, true); pechoM.material.needsUpdate = true;
        const col = lin(c);
        if (opt.modo) { const base = new T.Color(opt.modo === 'pastel' ? '#e9eef4' : '#2b3c50'), em = new T.Color(c);
          const k = opt.modo === 'pastel' ? .42 : .38; const mezcla = base.clone().lerp(em, k); if (opt.modo === 'suave') mezcla.multiplyScalar(.95);
          grafito.color.copy(mezcla.convertSRGBToLinear()); }
        nucleos.forEach((n) => n.material.color.copy(col));
        manos.forEach((g) => g.userData.son.material.color.copy(col)); anM.forEach((a) => a.material.color.copy(col)); halo.material.color.copy(col);
        escudo.material.color.copy(col); escudoF.material.color.copy(col);
        if (SIMB[m]) { simbolo.material.map = canvasTex(128, 128, (x) => { x.font = 'bold 96px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(SIMB[m], 64, 70); }); simbolo.material.needsUpdate = true; }
        actual = m; cAct = c;
      }
      nucleos.forEach((n, i) => { n.rotation.y = i * .6 + t * 1.1; });
      circuitos.forEach((f) => f(t, extra.color || c));
      simbolo.visible = !!SIMB[m]; escudo.visible = escudoF.visible = m === 12;
      // levitación o temblor
      if (m === 6 || m === 7) { const k = alt(.15); cuerpo.position.set((-3 + 6 * k) / 100, (5 + 5 * k) / 100, 0); }
      else cuerpo.position.set(0, .12 * cyc(3), 0);
      anillos.position.y = cuerpo.position.y; anM.forEach((a) => a.material.opacity = a.userData.op * (1 - .5 * cyc(1.8)));
      // manos
      const animo = [11, 1, 3, 14].includes(m);
      manos.forEach((g, i) => {
        const s = i ? 1 : -1, off = i ? 1.1 : 0; let dx = 0, dy = 0, dz = 0;
        if (i && (m === 13 || m === 4)) { dx = -.1; dy = .98; dz = .3; }
        else if (i && m === 9) { const k = alt(.6); dx = .1 * k; dy = .48 + .22 * k; }
        else if (animo) dy = .3 * alt(.65);
        else dy = .07 * cyc(2.2);
        g.position.set(s * .75 + dx, Y(214) + dy, .05 + dz);
      });
    }
    set(opt.emocion || 'curioso', 0);
    R.userData.set = set;
    return R;
  };
})();

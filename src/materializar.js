// Materialización digital de QWERTY: todo lo que aparece en el mundo se arma con partículas
// que vuelan a su lugar (y se desarma soltándolas). Un solo sistema de partículas para todo.
import * as THREE from 'three';

export function crearParticulas(scene, MAX = 7000) {
  const pos = new Float32Array(MAX * 3).fill(-9999), col = new Float32Array(MAX * 3);
  const A = new Float32Array(MAX * 3), B = new Float32Array(MAX * 3), C = new Float32Array(MAX * 3);
  const t0 = new Float32Array(MAX).fill(-1), dur = new Float32Array(MAX), modo = new Uint8Array(MAX);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // punto redondo con brillo (no cuadros)
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.85)'); gr.addColorStop(.6, 'rgba(255,255,255,.15)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: .6, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pts.frustumCulled = false; scene.add(pts);
  let k = 0, ahora = 0;
  const cA = new THREE.Color('#7fdcff'), cR = new THREE.Color('#ff5050'), cW = new THREE.Color('#ffffff');

  // modo 0: llega (de afuera hacia su lugar) · modo 1: se va (de su lugar hacia afuera)
  function lanzar(x, y, z, sx, sy, sz, rojo, sale) {
    if (api.cerca) { x = api.cerca(x, 'x'); z = api.cerca(z, 'z'); } // mundo sin orillas: en la copia más cercana al jugador
    if (api.calidad < 1 && Math.random() > api.calidad) return; // calidad automática: menos partículas en equipos lentos
    const i = k; k = (k + 1) % MAX;
    const ang = Math.random() * 6.283, r = 5 + Math.random() * 14, up = (Math.random() - .3) * 10;
    const fx = x + Math.cos(ang) * r, fy = Math.max(.2, y + up), fz = z + Math.sin(ang) * r;
    if (!sale) { A.set([fx, fy, fz], i * 3); B.set([x, y, z], i * 3); } else { A.set([x, y, z], i * 3); B.set([fx, fy + 6, fz], i * 3); }
    // punto de control: curva suave (como enjambre que se acomoda)
    C.set([(A[i * 3] + B[i * 3]) / 2 + (Math.random() - .5) * 6, Math.max(A[i * 3 + 1], B[i * 3 + 1]) + 2 + Math.random() * 4, (A[i * 3 + 2] + B[i * 3 + 2]) / 2 + (Math.random() - .5) * 6], i * 3);
    t0[i] = ahora; dur[i] = .55 + Math.random() * .55; modo[i] = sale ? 1 : 0;
    const c = Math.random() < .18 ? cW : (rojo ? cR : cA); col.set([c.r, c.g, c.b], i * 3);
  }

  function update(t) {
    ahora = t;
    for (let i = 0; i < MAX; i++) {
      if (t0[i] < 0) continue;
      let u = (t - t0[i]) / dur[i];
      if (u >= 1) { t0[i] = -1; pos[i * 3 + 1] = -9999; continue; }
      const e = modo[i] === 0 ? u * u * (3 - 2 * u) : 1 - (1 - u) * (1 - u);
      const a = (1 - e) * (1 - e), b = 2 * (1 - e) * e, c = e * e;
      for (let q = 0; q < 3; q++) pos[i * 3 + q] = a * A[i * 3 + q] + b * C[i * 3 + q] + c * B[i * 3 + q];
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  const api = { lanzar, update, calidad: 1 };
  return api;
}

// Objeto que se materializa: crece de abajo hacia arriba. Primero el alambre (líneas), luego las caras,
// con un marco de escaneo en la orilla que sube, y partículas que llegan justo a esa orilla.
export function materializable({ tipo, x, z, base = 0, w, d, h, rojo = false, crecer, partes, edges, marco, porSeg = 1 }) {
  return { tipo, x, z, base, w, d, h, rojo, crecer, partes, edges, marco, porSeg, u: 0, acum: 0, dur: 1.2 + h / 55 };
}

export function animar(o, meta, dt, fx) {
  const antes = o.u;
  if (meta > o.u) o.u = Math.min(1, o.u + dt / o.dur); else if (meta < o.u) o.u = Math.max(0, o.u - dt * (o.prisa || 1) / (o.dur * .7));
  const u = o.u, cambiando = u !== antes;
  o.crecer(u);
  // partículas en la orilla que se está construyendo
  if (cambiando && u > 0 && u < 1) {
    const sale = u < antes;
    o.acum += dt * Math.min(520, 80 + (o.w + o.d) * o.h * 1.2) * o.porSeg;
    while (o.acum >= 1) {
      const y = o.base + Math.random() * o.h; // a cualquier altura: todo se materializa a la vez, no de abajo hacia arriba
      o.acum -= 1;
      // un punto al azar sobre el contorno, en la altura de la orilla
      const p = Math.random() * 2 * (o.w + o.d); let px, pz;
      if (p < o.w) { px = -o.w / 2 + p; pz = -o.d / 2; } else if (p < o.w + o.d) { px = o.w / 2; pz = -o.d / 2 + (p - o.w); }
      else if (p < 2 * o.w + o.d) { px = o.w / 2 - (p - o.w - o.d); pz = o.d / 2; } else { px = -o.w / 2; pz = o.d / 2 - (p - 2 * o.w - o.d); }
      fx.lanzar(o.x + px, y, o.z + pz, 0, 0, 0, o.rojo, sale);
    }
  }
}

// Material que aparece por cubitos digitales al azar (no como cortina): cada cubito de ~60 cm
// se enciende cuando el progreso pasa su número aleatorio, con un brillo en los que acaban de llegar.
export function disolvente(base, color = '#7fdcff', cubito = .62) {
  const m = base.clone();
  const uProg = { value: 0 }, uCol = { value: new THREE.Color(color) }, uEsc = { value: 1 / cubito };
  m.userData.uProg = uProg;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uProg = uProg; sh.uniforms.uCol = uCol; sh.uniforms.uEsc = uEsc;
    sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform float uProg; uniform vec3 uCol; uniform float uEsc; varying vec3 vWp;\nfloat hashQ(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\n'
      + sh.fragmentShader
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat celda = hashQ(floor(vWp * uEsc + 0.013));\nif (celda > uProg) discard;\nfloat recien = (1.0 - smoothstep(0.0, 0.14, uProg - celda)) * step(uProg, 0.999);')
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb += recien * uCol * 2.2;');
  };
  m.customProgramCacheKey = () => 'qwerty-disuelve';
  return m;
}

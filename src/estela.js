import * as THREE from 'three';

export function crearEstela(S, P) {
  // estela de luz al correr (como la pared de luz de una moto): roja, al 70 %, con pared + banda ancha
  const EST = { max: 160, vida: 1.4, pts: [] };
  const estelaG = new THREE.BufferGeometry();
  estelaG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EST.max * 2 * 3), 3));
  estelaG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(EST.max * 2 * 4), 4));
  { const idx = []; for (let i = 0; i < EST.max - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } estelaG.setIndex(idx); }
  const estela = new THREE.Mesh(estelaG, new THREE.MeshBasicMaterial({ color: '#ff2a2a', vertexColors: true, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false }));
  estela.frustumCulled = false; S.add(estela);
  const bandaG = new THREE.BufferGeometry();
  bandaG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EST.max * 2 * 3), 3));
  bandaG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(EST.max * 2 * 4), 4));
  bandaG.setIndex(estelaG.getIndex());
  const banda = new THREE.Mesh(bandaG, estela.material); banda.frustumCulled = false; S.add(banda);
  return function actualizaEstela(corriendo, t) {
    const pts = EST.pts, ult = pts[0];
    if (corriendo && (!ult || Math.hypot(P.x - ult.x, P.z - ult.z, P.y - ult.y) > .35)) { pts.unshift({ x: P.x, y: P.y, z: P.z, t }); if (pts.length > EST.max) pts.pop(); }
    while (pts.length && t - pts[pts.length - 1].t > EST.vida) pts.pop();
    const pos = estelaG.attributes.position.array, col = estelaG.attributes.color.array, n = pts.length;
    const bp = bandaG.attributes.position.array, bc = bandaG.attributes.color.array, AN = .32; // media anchura de la banda
    for (let i = 0; i < n; i++) {
      const q = i === 0 ? { x: P.x, y: P.y, z: P.z, t } : pts[i];
      const a = Math.max(0, 1 - (t - pts[i].t) / EST.vida) * (1 - i / EST.max);
      pos.set([q.x, q.y + .1, q.z, q.x, q.y + 1.25, q.z], i * 6);
      col.set([1, 1, 1, a, 1, 1, 1, a * .45], i * 8);
      // dirección del camino en este punto → perpendicular para la banda
      const o = pts[Math.min(n - 1, i + 1)], dx = q.x - o.x, dz = q.z - o.z, L = Math.hypot(dx, dz) || 1, px = -dz / L * AN, pz = dx / L * AN;
      bp.set([q.x + px, q.y + .7, q.z + pz, q.x - px, q.y + .7, q.z - pz], i * 6);
      bc.set([1, 1, 1, a * .8, 1, 1, 1, a * .8], i * 8);
    }
    estelaG.attributes.position.needsUpdate = estelaG.attributes.color.needsUpdate = true;
    bandaG.attributes.position.needsUpdate = bandaG.attributes.color.needsUpdate = true;
    estelaG.setDrawRange(0, Math.max(0, n - 1) * 6); bandaG.setDrawRange(0, Math.max(0, n - 1) * 6);
  };
}

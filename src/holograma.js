// Holograma «TÚ» (como el de la gasolinera): cuerpo azul translúcido + malla de alambre + anillo en el piso.
import * as THREE from 'three';
import { disolvente } from './materializar.js';

export function crearHolograma(scene, { sinLuz = false, opacidad = .2 } = {}) {
  const raiz = new THREE.Group(); scene.add(raiz);
  const cuerpo = new THREE.Group(); raiz.add(cuerpo);

  const holo = disolvente(new THREE.MeshStandardMaterial({ color: '#5fd4ff', emissive: '#1aa9ff', emissiveIntensity: .15, transparent: true, opacity: .3, roughness: .2, metalness: .1, depthWrite: false, side: THREE.DoubleSide }), '#bff0ff', .12);
  const wire = disolvente(new THREE.MeshBasicMaterial({ color: '#bff0ff', wireframe: true, transparent: true, opacity: .06 }), '#bff0ff', .12);
  holo.userData.uProg.value = wire.userData.uProg.value = 1.02;

  function pieza(geo, padre, y = 0) {
    const g = new THREE.Group(); padre.add(g); g.position.y = y;
    const m = new THREE.Mesh(geo, holo); const w = new THREE.Mesh(geo, wire); g.add(m, w); return { g, m };
  }
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);

  // cadera a 1.0 m del suelo
  const cadera = new THREE.Group(); cadera.position.y = 1.0; cuerpo.add(cadera);
  const torso = pieza(cap(.2, .42), cadera, .38);
  const cabeza = pieza(new THREE.SphereGeometry(.15, 14, 12), cadera, .9);

  function extremidad(x, y, r, l1, l2, padre) {
    const hombro = new THREE.Group(); hombro.position.set(x, y, 0); padre.add(hombro);
    const sup = pieza(cap(r, l1), hombro); sup.m.position.y = sup.m.position.y; sup.g.children.forEach(c => c.position.y = -l1 / 2 - r * .5);
    const codo = new THREE.Group(); codo.position.y = -l1 - r; hombro.add(codo);
    const inf = pieza(cap(r * .85, l2), codo); inf.g.children.forEach(c => c.position.y = -l2 / 2 - r * .4);
    return { hombro, codo };
  }
  const brazoI = extremidad(-.29, .64, .065, .24, .24, cadera);
  const brazoD = extremidad(.29, .64, .065, .24, .24, cadera);
  const piernaI = extremidad(-.11, -.02, .085, .36, .38, cadera);
  const piernaD = extremidad(.11, -.02, .085, .36, .38, cadera);

  // anillo y etiqueta en el piso
  const anillo = new THREE.Mesh(new THREE.RingGeometry(.55, .62, 48), new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  anillo.rotation.x = -Math.PI / 2; anillo.position.y = .04; raiz.add(anillo);
  const pulso = anillo.clone(); pulso.material = anillo.material.clone(); raiz.add(pulso);

  // haz de escaneo que recorre el cuerpo
  const scan = new THREE.Mesh(new THREE.RingGeometry(.05, .42, 32), new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  scan.rotation.x = -Math.PI / 2; raiz.add(scan);

  // núcleo de luz en el pecho (como BIT): lo único que brilla del cuerpo, con un aro que gira
  const nucleoM = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false });
  const nucleo = new THREE.Mesh(new THREE.SphereGeometry(.065, 16, 12), nucleoM); nucleo.position.set(0, .12, .23); torso.g.add(nucleo);
  const aroN = new THREE.Mesh(new THREE.TorusGeometry(.11, .01, 8, 40), nucleoM); nucleo.add(aroN);

  // luz propia para que ilumine la calle a su alrededor
  const luz = new THREE.PointLight('#38bdf8', 2.5, 9, 1.6); luz.position.y = 1.4; if (!sinLuz) raiz.add(luz); // los clones no llevan luz (en celular cada luz cuesta mucho)

  let fase = 0, aireU = 0, planeaU = 0;
  function update(t, dt, vel, corriendo, sal = {}) {
    const v = Math.min(1, vel / 4);
    fase += dt * (sal.turbo ? 17 : corriendo ? 11 : 7.5) * (v > .05 ? 1 : 0);
    const a = Math.sin(fase) * .75 * v;
    piernaI.hombro.rotation.x = a; piernaD.hombro.rotation.x = -a;
    piernaI.codo.rotation.x = Math.max(0, -Math.sin(fase + .6)) * 1.1 * v;
    piernaD.codo.rotation.x = Math.max(0, Math.sin(fase + .6)) * 1.1 * v;
    brazoI.hombro.rotation.x = -a * .8; brazoD.hombro.rotation.x = a * .8;
    brazoI.codo.rotation.x = -.35 - .3 * v; brazoD.codo.rotation.x = -.35 - .3 * v;
    brazoI.hombro.rotation.z = -.08; brazoD.hombro.rotation.z = .08;
    cadera.position.y = 1.0 + Math.abs(Math.cos(fase)) * .06 * v + Math.sin(t * 2) * .01 - (sal.aterriza || 0) * .22;
    // pose en el aire: rodillas recogidas al subir, piernas abiertas al caer, brazos arriba
    aireU += ((sal.aire ? 1 : 0) - aireU) * Math.min(1, dt * 12);
    if (aireU > .01) {
      const subiendo = (sal.vy || 0) > 0 ? 1 : 0, k = aireU;
      piernaI.hombro.rotation.x = THREE.MathUtils.lerp(piernaI.hombro.rotation.x, -.9 * subiendo - .2, k);
      piernaD.hombro.rotation.x = THREE.MathUtils.lerp(piernaD.hombro.rotation.x, -.3 * subiendo + .35, k);
      piernaI.codo.rotation.x = THREE.MathUtils.lerp(piernaI.codo.rotation.x, 1.3 * subiendo + .3, k);
      piernaD.codo.rotation.x = THREE.MathUtils.lerp(piernaD.codo.rotation.x, .7 * subiendo + .2, k);
      brazoI.hombro.rotation.x = THREE.MathUtils.lerp(brazoI.hombro.rotation.x, -2.4 * subiendo - .4, k);
      brazoD.hombro.rotation.x = THREE.MathUtils.lerp(brazoD.hombro.rotation.x, -2.4 * subiendo - .4, k);
      brazoI.hombro.rotation.z = THREE.MathUtils.lerp(-.08, -.5, k); brazoD.hombro.rotation.z = THREE.MathUtils.lerp(.08, .5, k);
    }
    // planeando: brazos abiertos como alas, piernas juntas y un poco atrás
    planeaU += ((sal.planea ? 1 : 0) - planeaU) * Math.min(1, dt * 6);
    if (planeaU > .01) {
      const k = planeaU, L = THREE.MathUtils.lerp;
      brazoI.hombro.rotation.x = L(brazoI.hombro.rotation.x, 0, k); brazoD.hombro.rotation.x = L(brazoD.hombro.rotation.x, 0, k);
      brazoI.hombro.rotation.z = L(brazoI.hombro.rotation.z, -1.45 + Math.sin(t * 3) * .08, k); brazoD.hombro.rotation.z = L(brazoD.hombro.rotation.z, 1.45 - Math.sin(t * 3) * .08, k);
      brazoI.codo.rotation.x = L(brazoI.codo.rotation.x, 0, k); brazoD.codo.rotation.x = L(brazoD.codo.rotation.x, 0, k);
      piernaI.hombro.rotation.x = L(piernaI.hombro.rotation.x, .25, k); piernaD.hombro.rotation.x = L(piernaD.hombro.rotation.x, .3, k);
      piernaI.codo.rotation.x = L(piernaI.codo.rotation.x, .2, k); piernaD.codo.rotation.x = L(piernaD.codo.rotation.x, .25, k);
    }
    // el anillo y su pulso se quedan en el piso y se achican con la altura
    const alto = sal.alto || 0; anillo.position.y = .04 - alto; pulso.position.y = .04 - alto;
    anillo.scale.setScalar(Math.max(.35, 1 - alto * .18));
    torso.g.rotation.x = (sal.turbo ? .45 : corriendo ? .18 : .06) * v;
    cadera.rotation.y = Math.sin(fase) * .08 * v;
    // efectos holográficos
    holo.opacity = opacidad + Math.sin(t * 9) * .03 + (Math.random() < .015 ? -.15 : 0);
    const p = (t * .8) % 1; pulso.scale.setScalar(1 + p * 1.6); pulso.material.opacity = .6 * (1 - p);
    scan.position.y = ((t * .9) % 1) * 1.9 + .05;
    aroN.rotation.set(t * 1.7, t * 1.1, 0); nucleo.scale.setScalar(1 + Math.sin(t * 4) * .12);
  }

  // aparecer por cubitos (0 = invisible, 1 = completo)
  function aparecer(u) { const v = u < 1 ? u * 1.02 : 1.02; holo.userData.uProg.value = wire.userData.uProg.value = v; anillo.visible = pulso.visible = scan.visible = nucleo.visible = u > .5; luz.intensity = 1 * u; }
  // color del holograma según el nivel de destrucción (c = THREE.Color, brillo = intensidad extra)
  const blanco = new THREE.Color('#ffffff'), tmp = new THREE.Color();
  function tono(c, brillo = 0) {
    holo.color.copy(c).multiplyScalar(.4); holo.emissive.copy(c); holo.emissiveIntensity = .02 + brillo * .12; // más tenue: antes deslumbraba
    wire.color.copy(tmp.copy(c).lerp(blanco, .15)).multiplyScalar(.45);
    anillo.material.color.copy(c); pulso.material.color.copy(c); nucleoM.color.copy(c); scan.material.color.copy(tmp);
    luz.color.copy(c);
  }
  return { raiz, cuerpo, update, aparecer, tono };
}

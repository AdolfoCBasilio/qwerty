import * as T from 'three';

// Reflejo plano de la orilla, a resolución reducida. El agua se excluye del segundo pase.
export function crearAgua(scene) {
  const espejo = new T.PerspectiveCamera();
  const textura = new T.WebGLRenderTarget(512, 256);
  const uniforms = {
    reloj: { value: 0 }, nivel: { value: 0 }, reflejo: { value: textura.texture },
    proyeccion: { value: new T.Matrix4() }
  };
  const agua = new T.Mesh(new T.PlaneGeometry(120, 12), new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 mundo;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        mundo=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      uniform float reloj, nivel;
      uniform sampler2D reflejo;
      uniform mat4 proyeccion;
      varying vec3 mundo;
      void main(){
        vec2 p=mundo.xz;
        float a=sin(p.x*1.8+p.y*8.+reloj*1.8+sin(p.x*2.+reloj));
        float b=sin(p.x*3.-p.y*13.+reloj*1.2+cos(p.y*3.-reloj));
        float ola=(a+b)*.5;
        vec3 color=mix(vec3(.008,.13,.16),vec3(.012,.36,.39),smoothstep(-10.,2.,p.y));
        if(nivel<2.){
          color+=ola*.025+smoothstep(.93,1.,ola)*.32;
          if(nivel<.5){
            vec4 q=proyeccion*vec4(mundo,1.);
            vec2 uv=q.xy/q.w*.5+.5+vec2(a*.004,ola*.026);
            color=mix(color,texture2D(reflejo,uv).rgb,.34);
          }
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  }));
  agua.rotation.x = -Math.PI/2;
  agua.position.set(0,-1,-4);
  scene.add(agua);
  const destino = new T.Vector3();
  return (r, cam, t, nivel) => {
    uniforms.reloj.value = t;
    uniforms.nivel.value = nivel;
    if (nivel !== 0) return;
    espejo.copy(cam);
    espejo.position.y = -2 - cam.position.y;
    cam.getWorldDirection(destino);
    destino.y *= -1;
    espejo.lookAt(destino.add(espejo.position));
    espejo.updateMatrixWorld();
    uniforms.proyeccion.value.multiplyMatrices(espejo.projectionMatrix, espejo.matrixWorldInverse);
    agua.visible = false;
    r.setRenderTarget(textura);
    r.render(scene, espejo);
    r.setRenderTarget(null);
    agua.visible = true;
  };
}

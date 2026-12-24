import * as T from 'three';

// Dos crestas fuera del área transitable. La altura periódica cierra la silueta.
export function cordillera(scene){
  for(let capa=0;capa<2;capa++){
    const columnas=256,filas=10,vertices=[],indices=[],colores=[];
    const roca=new T.Color(capa?'#645f80':'#484957');
    const bosque=new T.Color('#193e40'),nieve=new T.Color('#e4d7c9');
    for(let i=0;i<columnas;i++){
      const a=i*Math.PI*2/columnas,b=a+capa*1.7;
      const cota=27+24*capa+10*Math.sin(5*b)+8*Math.cos(13*b)+5*Math.sin(31*b)+2*Math.cos(83*b);
      for(let j=0;j<=filas;j++){
        const f=j/filas,r=103/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))+capa*51+f*42+f*Math.sin(23*b)*8;
        const y=-11+(cota+11)*f+Math.sin(j*4+47*b)*2*f;
        vertices.push(r*Math.sin(a),y,r*Math.cos(a));
        const color=bosque.clone().lerp(roca,T.MathUtils.smoothstep(y,4,23))
          .lerp(nieve,T.MathUtils.smoothstep(y+5*Math.sin(42*b+j),43,59));
        colores.push(color.r,color.g,color.b);
        if(j<filas){
          const k=i*(filas+1)+j,l=(i+1)%columnas*(filas+1)+j;
          indices.push(k,k+1,l,l,k+1,l+1);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colores,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})));
  }
}

export function firmamento(ruido){
  return new T.Mesh(new T.SphereGeometry(305,40,24),new T.ShaderMaterial({
    uniforms:{dia:{value:1},tiempo:{value:0},ruido:{value:ruido},direccion:{value:new T.Vector3()}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 v;
      void main(){v=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;
      uniform sampler2D ruido;
      uniform float dia,tiempo;
      uniform vec3 direccion;
      void main(){
        vec3 d=normalize(v);
        float h=max(0.,d.y);
        float tarde=1.-smoothstep(.42,.94,dia);
        vec3 horizonte=mix(vec3(.96,.86,.77),vec3(1.,.55,.34),tarde);
        vec3 alto=mix(vec3(.18,.43,.73),vec3(.25,.19,.46),tarde);
        vec3 cielo=mix(horizonte,alto,smoothstep(-.12,.68,h));
        vec2 uv=d.xz/(.16+h)*.32+vec2(tiempo*.002,0.);
        float masa=texture2D(ruido,uv).r*.75+texture2D(ruido,uv*2.6).r*.25;
        float nubes=smoothstep(.48,.63,masa)*smoothstep(0.,.16,h);
        cielo=mix(cielo,mix(vec3(.96,.95,.96),vec3(1.,.73,.57),tarde),nubes*.74);
        float luz=max(0.,dot(d,direccion));
        cielo+=vec3(1.,.76,.43)*(.32*pow(luz,14.)+pow(luz,680.));
        vec3 noche=mix(vec3(.17,.17,.32),vec3(.016,.026,.10),smoothstep(0.,.6,h));
        gl_FragColor=vec4(mix(noche+nubes*.06,cielo,smoothstep(.02,.52,dia)),1.);
      }`
  }));
}

// Halos y luz de suelo compartidos por los faroles del patio.
export function faroles(scene){
  const n=64,datos=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const r=Math.hypot(i%n-31.5,Math.floor(i/n)-31.5)/32;
    datos.fill(255,i*4,i*4+3);
    datos[i*4+3]=255*Math.max(0,1-r)**2;
  }
  const mapa=new T.DataTexture(datos,n,n);
  mapa.magFilter=T.LinearFilter;mapa.needsUpdate=true;
  const opciones={map:mapa,color:0xffa148,transparent:true,depthWrite:false,blending:T.AdditiveBlending};
  const halo=new T.SpriteMaterial(opciones);
  const suelo=new T.MeshBasicMaterial(opciones);
  const plano=new T.PlaneGeometry(10,10).rotateX(-Math.PI/2);
  for(const x of [-6,6])for(const z of [4,17,23]){
    const luz=new T.Sprite(halo);
    luz.position.set(x,2.43,z);luz.scale.setScalar(3.2);
    const mancha=new T.Mesh(plano,suelo);
    mancha.position.set(x,.021,z);
    scene.add(luz,mancha);
  }
  return dia=>{halo.opacity=.85-.42*dia;suelo.opacity=.74-.51*dia;};
}

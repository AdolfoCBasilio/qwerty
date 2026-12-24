import * as T from 'three';

// Escoba de rama torcida con cerdas sueltas. +Z es el frente del vuelo.
export function crearEscoba(){
  const raiz=new T.Group();
  const curva=new T.CatmullRomCurve3([[0,.02,-.72],[.012,0,-.4],[-.01,-.012,0],[.012,.0,.42],[-.004,.05,.8],[.006,.13,1.08],[0,.17,1.2]].map(q=>new T.Vector3(...q)));
  const palo=new T.TubeGeometry(curva,46,.026,9,false),p=palo.attributes.position,v=new T.Vector3();
  for(let i=0;i<p.count;i++){
    const f=Math.floor(i/10)/46,c=curva.getPointAt(Math.min(1,f));
    v.fromBufferAttribute(p,i).sub(c);
    const nudo=Math.exp(-(((f-.36)/.012)**2))+Math.exp(-(((f-.71)/.014)**2));
    v.multiplyScalar(1.12-.3*f+.32*nudo+.09*Math.sin(i%10*2.1+f*24));
    p.setXYZ(i,c.x+v.x,c.y+v.y,c.z+v.z);
  }
  palo.computeVertexNormals();
  const madera=new T.MeshStandardMaterial({color:'#4a2f1d',roughness:.62});
  raiz.add(new T.Mesh(palo,madera));
  // Cerdas: varas finas que salen atadas, se abren y vuelven a cerrar en la punta.
  let semilla=77;
  const azar=()=>(semilla=semilla*16807%2147483647)/2147483647;
  const pos=[],col=[],ind=[],a=new T.Vector3(),color=new T.Color();
  for(let i=0;i<230;i++){
    const ang=azar()*6.283,r=Math.sqrt(azar()),largo=.62+azar()*.34-.16*r,giro=(azar()-.5)*.6,ancho=.0045+azar()*.004;
    color.set(['#6b3f22','#8a5a30','#54301c','#a0703c'][i%4]).multiplyScalar(.34+.4*r);
    for(let j=0;j<=5;j++){
      const f=j/5,abre=.03+(.135*Math.sin(Math.min(1,f*1.25)*Math.PI*.62)-.03*f*f)*r,an=ang+giro*f;
      a.set(Math.cos(an)*abre,Math.sin(an)*abre-.03*f*f,-.55-largo*f);
      const w=ancho*(1-f*.75),b=pos.length/3;
      for(const [x,y] of [[-w,-w],[w,-w],[0,w*1.3]]){pos.push(a.x+x,a.y+y,a.z);const l=.55+.55*f;col.push(color.r*l,color.g*l,color.b*l);}
      if(j)for(let k=0;k<3;k++){const q=(k+1)%3;ind.push(b-3+k,b-3+q,b+k,b+k,b-3+q,b+q);}
    }
  }
  const cerdas=new T.BufferGeometry();
  cerdas.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  cerdas.setAttribute('color',new T.Float32BufferAttribute(col,3));
  cerdas.setIndex(ind);cerdas.computeVertexNormals();
  raiz.add(new T.Mesh(cerdas,new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide})));
  const laton=new T.MeshStandardMaterial({color:'#8d6a35',roughness:.35,metalness:.8});
  for(const [z,r] of [[-.53,.046],[-.6,.055],[-.72,.092]]){
    const aro=new T.Mesh(new T.TorusGeometry(r,.0095,7,22),laton);aro.position.set(0,.012,z);raiz.add(aro);
  }
  // Estribos de alambre donde descansan los pies.
  for(const s of [-1,1]){
    const e=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0,-.01,-.3],[s*.07,-.09,-.36],[s*.1,-.2,-.5],[s*.17,-.21,-.52]].map(q=>new T.Vector3(...q))),14,.007,6),laton);
    raiz.add(e);
  }
  raiz.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});
  return raiz;
}

// Brasas que se desprenden de las cerdas y quedan flotando detrás.
export function crearBrasas(escena,movil){
  const n=movil?70:150,pos=new Float32Array(n*3).fill(-99),vida=new Float32Array(n),vel=new Float32Array(n*3);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  geo.setAttribute('vida',new T.BufferAttribute(vida,1));
  const puntos=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,
    vertexShader:`attribute float vida;varying float v;
      void main(){v=vida;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp((14.+26.*vida)*projectionMatrix[1][1]/-q.z,1.5,16.);}`,
    fragmentShader:`varying float v;
      void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.2)*smoothstep(0.,.35,v);
        gl_FragColor=vec4(mix(vec3(.85,.09,.02),vec3(1.,.62,.2),v*v)*a*1.5,a);}`
  }));
  puntos.frustumCulled=false;escena.add(puntos);
  const cola=new T.Vector3(),previa=new T.Vector3();
  let sigue=0,deuda=0,activa=false;
  return (escoba,volando,rapidez,dt)=>{
    escoba.localToWorld(cola.set(0,0,-1.25));
    if(!volando||!activa)previa.copy(cola);
    activa=volando;
    deuda=volando?Math.min(12,deuda+dt*(10+rapidez*9)*(movil?.5:1)):0;
    while(deuda>=1){
      deuda--;
      const i=sigue=(sigue+1)%n,f=Math.random();
      for(let k=0;k<3;k++){
        const eje='xyz'[k];
        pos[i*3+k]=previa[eje]+(cola[eje]-previa[eje])*f+(Math.random()-.5)*.16;
        vel[i*3+k]=(Math.random()-.5)*.7-(k===1?.35:0);
      }
      vida[i]=.65+Math.random()*.35;
    }
    previa.copy(cola);
    for(let i=0;i<n;i++){
      if(vida[i]<=0)continue;
      vida[i]=Math.max(0,vida[i]-dt*1.15);
      for(let k=0;k<3;k++)pos[i*3+k]+=vel[i*3+k]*dt;
      if(!vida[i])pos[i*3+1]=-99;
    }
    geo.attributes.position.needsUpdate=geo.attributes.vida.needsUpdate=true;
  };
}

import * as T from 'three';

// Manto, capucha y manos en una malla compartida por los tres espectros.
function esculpir(){
  const xyz=[],rgb=[],caras=[],viento=[];
  const lana=new T.Color('#34364b'),borde=new T.Color('#545568');
  const hueso=new T.Color('#988e85'),vacio=new T.Color('#030209');
  function punto(x,y,z,color,luz,peso=0){
    xyz.push(x,y,z);
    rgb.push(color.r*luz,color.g*luz,color.b*luz);
    viento.push(peso);
  }
  function bandas(n,m,crear){
    const inicio=xyz.length/3;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      crear(i/n*Math.PI*2,j/m,i,j);
      if(i<n&&j<m){
        const a=inicio+j*(n+1)+i,b=a+n+1;
        caras.push(a,b,a+1,a+1,b,b+1);
      }
    }
  }
  const onda=(a,u)=>Math.sin(a*16+.55*Math.sin(a*5+u*3))+.46*Math.sin(a*29-u*2);
  // Los hombros nacen bajo la capucha y se abren en dos capas de distinta longitud.
  for(const exterior of [false,true]){
    bandas(144,19,(a,u,i)=>{
      const pliegue=onda(a,u),frente=Math.max(0,Math.cos(a));
      const ancho=.26+.62*(1-Math.exp(-u*11))+u*.23;
      const radio=ancho+pliegue*(.018+.061*u)+(exterior?.102:0);
      const rotura=.42*Math.sin(a*11)+.21*Math.sin(29*a)+.15*Math.cos(61*a);
      const caida=exterior?2.25-1.58*frente**4:3.23-.37*frente;
      const y=1.14-u*caida+rotura*u**4;
      punto(Math.sin(a)*radio,y,Math.cos(a)*radio*.62-.32*u*u,
        exterior?lana:borde,(exterior?.86:.32)*(.79+.39*pliegue)*(1-.48*u),u*u);
    });
  }
  // Capucha hueca con un labio doblado hacia el interior.
  const perfil=[[-.48,.02,.03],[-.37,.32,.32],[-.11,.43,.5],[.27,.44,.53],
    [.52,.391,.49],[.58,.34,.445],[.49,.29,.4],[.23,.24,.31],[.15,0,0]];
  bandas(48,perfil.length-1,(a,u,i,j)=>{
    const [z,w,h]=perfil[j],c=Math.cos(a),surco=1+.04*Math.cos(8*a+u);
    punto(w*Math.sin(a)*surco*(1-.14*c),1.33+h*c,z+.13*c+.09,
      j>=6?vacio:j===5?borde:lana,j>=6?.1:.83+.21*Math.cos(8*a+u));
  });
  for(const s of [-1,1]){
    bandas(32,12,(a,u)=>{
      const r=.19+.12*u+.032*Math.sin(7*a+u);
      punto(s*(.54+.65*u)+r*Math.sin(a),.91-1.23*u+.24*Math.sin(5*a)*u**5,
        .42*u+r*Math.cos(a),lana,.65+.32*Math.sin(7*a+u),u*.13);
    });
    function segmento(a,b,r){
      const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v);
      const eje=d.clone().normalize(),lado=new T.Vector3(0,0,1).cross(eje).normalize();
      const normal=eje.clone().cross(lado);
      bandas(7,1,(angulo,u)=>{
        const q=v.clone().addScaledVector(d,u);
        q.addScaledVector(lado,r*Math.sin(angulo)*(1-u*.27));
        q.addScaledVector(normal,r*Math.cos(angulo)*(1-u*.27));
        punto(q.x,q.y,q.z,hueso,.62+.23*Math.cos(angulo),.13);
      });
    }
    segmento([s*1.16,-.17,.42],[s*1.27,-.58,.53],.109);
    for(let i=-2;i<=2;i++){
      const x=s*(1.26+i*.042),y=-.78+.042*Math.abs(i);
      segmento([x,-.53,.53],[x+i*s*.032,y,.63],.028);
      segmento([x+i*s*.032,y,.63],[x+i*s*.024,y-.12,.74],.02);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setAttribute('peso',new T.Float32BufferAttribute(viento,1));
  geo.setIndex(caras);geo.computeVertexNormals();
  return geo;
}

export function crearEspectros(){
  const cuerpo=esculpir();
  return fase=>{
    const tiempo={value:fase},estela={value:0},deshace={value:0};
    const tela=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96,transparent:true});
    tela.forceSinglePass=true;
    tela.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{tiempo,estela,deshace});
      shader.vertexShader='attribute float peso; uniform float tiempo,estela; varying vec3 vTela;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vTela=position;
        float onda=sin(position.y*3.4+position.x*3.+tiempo*2.7);
        transformed.x+=peso*(.17*onda+.09*sin(tiempo*2.+position.z*6.));
        transformed.y+=peso*(.12*onda+.35*estela);
        transformed.z+=peso*(.28*sin(tiempo*2.1+position.x*4.)-estela*.86);
      `);
      // La luz lo consume: el manto se rompe en jirones con el borde encendido.
      shader.fragmentShader='uniform float deshace,tiempo; varying vec3 vTela;\n'+shader.fragmentShader.replace('#include <dithering_fragment>',`
        #include <dithering_fragment>
        if(deshace>0.){
          vec3 j=vTela*5.;
          float n=.5+.25*(sin(j.x*2.1+sin(j.y*1.7+tiempo))+sin(j.y*2.7+sin(j.z*2.3)))*.9+.12*sin(j.x*7.+j.z*9.)*sin(j.y*8.);
          float queda=n-deshace*1.35+.12;
          if(queda<0.)discard;
          float borde=1.-smoothstep(0.,.2,queda);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.45,.8,1.)+vec3(.55,.2,0.)*borde*borde,borde*min(1.,deshace*6.));
        }
      `);
    };
    const figura=new T.Mesh(cuerpo,tela);
    figura.name='Dementor';
    figura.rotation.order='YXZ';
    function animar(t,dt,p,sigue){
      tiempo.value=t+fase;
      estela.value+=((sigue?1:0)-estela.value)*(1-Math.exp(-4*dt));
      const a=tiempo.value,q=figura.position;
      const giro=sigue||q.distanceTo(p)<16?Math.atan2(p.x-q.x,p.z-q.z):a*.32;
      const delta=giro-figura.rotation.y;
      figura.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-5*dt));
      figura.rotation.x=.1+.19*estela.value+.035*Math.sin(a);
      figura.rotation.z=.065*Math.sin(a*1.31);
    }
    return {figura,tela,animar,deshace};
  };
}

import * as T from 'three';

// Texturas recortadas compartidas por todas las ramas de una especie.
function ramilla(pino){
  let semilla=pino?567:902;
  const azar=()=> (semilla=semilla*16807%2147483647)/2147483647;
  const lienzo=document.createElement('canvas');
  lienzo.width=lienzo.height=384;
  const ctx=lienzo.getContext('2d');
  function trazo(x,y,u,v,w,color){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
  trazo(192,384,192,23,4,'#615336');
  for(let i=0;i<26;i++){
    const s=i%2?1:-1,y=366-i*12;
    const largo=(.56+azar()*.44)*Math.min(161,y*.78);
    const caida=38+azar()*43;
    trazo(192,y,192+s*largo,y-caida,2,'#776b40');
    for(let j=0;j<16;j++){
      const u=(j+1)/16,x=192+s*largo*u,h=y-caida*u;
      const lado=j%2?1:-1;
      const tono=Math.floor(115+azar()*93+43*u);
      const color='rgb('+tono+','+tono+','+Math.floor(tono*.84)+')';
      if(pino){
        for(let k=0;k<5;k++)trazo(x,h,x+s*(6+azar()*23),h+lado*azar()*31-9,2.2,color);
      }else{
        const a=lado*(.42+azar()*.9);
        ctx.beginPath();
        ctx.ellipse(x+s*9,h+lado*8,10+azar()*9,4+azar()*5,s*a,0,Math.PI*2);
        ctx.fillStyle=color;ctx.fill();
      }
    }
  }
  const mapa=new T.CanvasTexture(lienzo);
  mapa.colorSpace=T.SRGBColorSpace;
  return mapa;
}

let hojas;
export function vestirCopa(lote){
  hojas??=ramilla(false);
  // La hoja guarda solo su luz; el color de otoño cambia de un árbol a otro.
  const c=lote.geometry.attributes.color;
  if(!lote.geometry.userData.gris){
    lote.geometry.userData.gris=true;
    for(let i=0;i<c.count;i++){const l=Math.min(1,(c.getX(i)*.3+c.getY(i)*.6+c.getZ(i)*.1)*2.1);c.setXYZ(i,l,l,l);}
    c.needsUpdate=true;
  }
  const tonos=lote.name==='CopaAbedul'?['#c08a2e','#a8792c','#8d8a3a','#b5662a']:['#a65a24','#6f7434','#b9772c','#85381d','#5f6a32'];
  const color=new T.Color();
  for(let i=0;i<lote.count;i++)lote.setColorAt(i,color.set(tonos[(i*7+3)%tonos.length]));
  lote.material.map=hojas;
  lote.material.alphaTest=.29;
  lote.castShadow=true;
}

// Ramas radiales inclinadas, con diferentes longitudes en cada piso.
export function crearPinos(){
  const posiciones=[],uv=[],indices=[],colores=[];
  const aguja=ramilla(true);
  const perfil=document.createElement('canvas');
  perfil.width=384;perfil.height=768;
  const ctx=perfil.getContext('2d');
  for(let i=0;i<180;i++){
    const t=i/180,lado=i%2?1:-1;
    const largo=(21+154*(1-t)**.77)*(.83+.17*Math.cos(i*9));
    ctx.save();
    ctx.translate(192,617-572*t);
    ctx.rotate(lado*(1.98-1.05*t+.19*Math.sin(i*13)));
    ctx.drawImage(aguja.image,-largo*.32,-largo,largo*.64,largo);
    ctx.restore();
  }
  const silueta=new T.CanvasTexture(perfil);
  silueta.colorSpace=T.SRGBColorSpace;
  const fondo=new T.MeshLambertMaterial({map:silueta,color:'#7d8a58',side:T.DoubleSide,alphaTest:.22});
  const vertical=new T.PlaneGeometry(.48,1).translate(0,.5,0);
  for(let i=0;i<54;i++){
    const t=i/54,a=i*2.4,u=Math.sin(a),v=Math.cos(a);
    const radio=(.028+.193*(1-t)**.8)*(.87+.15*Math.sin(i*13));
    const y=.25+t*.72,altura=.127-.164*t+.044*Math.cos(i*12);
    const k=posiciones.length/3;
    for(const [lado,fin] of [[-1,0],[1,0],[1,1],[-1,1]]){
      const ancho=lado*radio*.57;
      posiciones.push(u*radio*fin+v*ancho,y-altura*fin+ancho*.49,-v*radio*fin+u*ancho);
      uv.push((lado+1)/2,fin);
      const luz=.53+.31*t+.26*fin;
      colores.push(luz,luz,luz);
    }
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(posiciones,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(colores,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const map=aguja;
  const tonos=['#939f68','#aaa86c','#839562'].map(color=>new T.MeshLambertMaterial({
    color,map,vertexColors:true,side:T.DoubleSide,alphaTest:.16
  }));
  const plantar=(pieza,x,y,z,h,i)=>{
    const ancho=h*(.7+.16*Math.cos(i*3.7));
    for(let j=0;j<3;j++)pieza(vertical,fondo,x,y,z,ancho,h,ancho,0,i+j*Math.PI/3);
    pieza(geo,tonos[i%3],x,y,z,ancho,h,ancho,0,i*2.399);
  };
  plantar.silueta=silueta;
  return plantar;
}

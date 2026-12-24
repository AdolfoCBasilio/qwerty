import * as T from 'three';

// Aparejo en hiladas alternas, compartido por todos los muros y tejados.
export function mamposteria(color,teja=false){
  const n=256,datos=new Uint8Array(n*n*4);
  const filas=teja?16:8,ancho=teja?16:64,alto=n/filas;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const fila=Math.floor(y/alto),u=(x+ancho/2*(fila%2))%n;
    const columna=Math.floor(u/ancho),a=u%ancho,b=y%alto;
    const grano=(x*373+y*571+x*y*31)%17;
    const tono=188+(fila*37+columna*17+fila*columna*3)%46;
    const valor=a===0||b===0?100:b===1||a===1?252:tono+grano;
    const i=(y*n+x)*4;
    datos[i]=datos[i+1]=datos[i+2]=valor;datos[i+3]=255;
  }
  const map=new T.DataTexture(datos,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  const m=new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:teja?.045:.075,roughness:.86});
  // Ajustar la repetición a las dimensiones de cada instancia, sin estirar las hiladas.
  m.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 tam=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        if(abs(normal.y)>.9) vMapUv=uv*tam.xz/4.;
        else if(abs(normal.x)>.99) vMapUv=uv*tam.zy/4.;
        else vMapUv=uv*tam.xy/4.;
      #endif
      vBumpMapUv=vMapUv;
    `);
  };
  return m;
}

// Ruido periódico de varias escalas para evitar juntas al repetir las texturas.
export function ruidoNatural(){
  const n=256,datos=new Float32Array(n*n);
  let semilla=137;
  const azar=()=> (semilla=semilla*16807%2147483647)/2147483647;
  for(let lado=8;lado<=n;lado*=2){
    const m=Float32Array.from({length:lado*lado},azar);
    const tomar=(x,y)=>m[(y%lado)*lado+x%lado];
    const peso=.41*Math.pow(8/lado,.6);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x*lado/n,v=y*lado/n,a=Math.floor(u),b=Math.floor(v);
      const s=T.MathUtils.smoothstep(u-a,0,1),t=T.MathUtils.smoothstep(v-b,0,1);
      const f=j=>tomar(a,j)*(1-s)+tomar(a+1,j)*s;
      datos[y*n+x]+=peso*(f(b)*(1-t)+f(b+1)*t-.5);
    }
  }
  const mapa=new T.DataTexture(Uint8Array.from(datos,v=>255*T.MathUtils.clamp(.5+v,0,1)),n,n,T.RedFormat);
  mapa.wrapS=mapa.wrapT=T.RepeatWrapping;
  mapa.generateMipmaps=true;mapa.minFilter=T.LinearMipmapLinearFilter;
  mapa.magFilter=T.LinearFilter;mapa.needsUpdate=true;
  return mapa;
}

export function superficie(ruido,tipo,repeticion=1){
  const {data,width:n}=ruido.image;
  const pixels=new Uint8Array(n*n*4);
  for(let i=0;i<data.length;i++){
    const x=i%n,y=Math.floor(i/n),v=data[i]/255;
    const grano=data[(i*101)%data.length]/255;
    let tono=160+v*80+grano*35;
    if(tipo==='madera'){
      const veta=Math.sin(x*.49+v*6+Math.sin(y*.049)*2);
      tono= x%32===0?85:167+34*veta+v*53+grano*22;
    }else if(tipo==='prado')tono=115+v*146+grano*52;
    else if(Math.min(x,y,n-x-1,n-y-1)<2)tono*=.72;
    pixels.fill(Math.min(255,tono),4*i,4*i+3);pixels[4*i+3]=255;
  }
  const mapa=new T.DataTexture(pixels,n,n);
  mapa.wrapS=mapa.wrapT=T.RepeatWrapping;mapa.repeat.setScalar(repeticion);
  mapa.generateMipmaps=true;mapa.minFilter=T.LinearMipmapLinearFilter;
  mapa.magFilter=T.LinearFilter;mapa.anisotropy=4;mapa.needsUpdate=true;
  return mapa;
}

export function tapiz(){
  const lienzo=document.createElement('canvas');
  lienzo.width=lienzo.height=256;
  const ctx=lienzo.getContext('2d');
  ctx.fillStyle='#811d36';ctx.fillRect(0,0,256,256);
  ctx.fillStyle='#421833';
  for(const x of [6,216])ctx.fillRect(x,0,34,256);
  ctx.strokeStyle='#e9ad5e';ctx.lineWidth=2;
  for(const x of [4,9,38,44,212,218,247,252])ctx.strokeRect(x,-4,1,264);
  function rombo(x,y,r){
    ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);
    ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.closePath();ctx.stroke();
  }
  for(const x of [23,233])for(let y=16;y<256;y+=32)rombo(x,y,11);
  ctx.strokeStyle='#b74943';
  for(const y of [0,128,256]){
    rombo(128,y,64);rombo(128,y,58);rombo(128,y,28);
    for(const x of [64,192])rombo(x,y+64,14);
  }
  const mapa=new T.CanvasTexture(lienzo);
  mapa.colorSpace=T.SRGBColorSpace;mapa.wrapT=T.RepeatWrapping;
  mapa.repeat.y=7;mapa.anisotropy=4;
  return new T.MeshStandardMaterial({map:mapa,roughness:1});
}

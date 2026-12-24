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
  const m=new T.MeshStandardMaterial({color,map,roughness:.9});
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
    `);
  };
  return m;
}

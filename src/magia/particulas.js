import * as T from 'three';

// Una sola nube reutilizable para toda la magia: cada mota viaja sola en la tarjeta gráfica.
// Tipos: 0 mota, 1 estrella, 2 bruma, 3 pluma, 4 ceniza oscura.
export const mota=0,estrella=1,bruma=2,pluma=3,ceniza=4;
const paso=19;
export function crearParticulas(escena,movil){
  const n=movil?1800:4200,datos=new Float32Array(n*paso);
  const buffer=new T.InterleavedBuffer(datos,paso).setUsage(T.DynamicDrawUsage),geo=new T.BufferGeometry();
  [['position',3],['vel',3],['tinte',3],['vida',4],['fisica',3],['base',3]].reduce((o,[k,m])=>{
    geo.setAttribute(k,new T.InterleavedBufferAttribute(buffer,m,o));return o+m;
  },0);
  const uniforms={ahora:{value:0},alto:{value:800},arrastre:{value:new T.Vector3()}};
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:`
      attribute vec3 vel,tinte,fisica,base;attribute vec4 vida;
      uniform float ahora,alto;uniform vec3 arrastre;
      varying vec3 vTinte;varying vec3 vDatos;varying float vGiro;
      void main(){
        float e=ahora-vida.x,f=e/max(vida.y,.0001),tipo=mod(vida.w,10.);
        vTinte=tinte;vGiro=vida.x*37.+e*2.4;
        // Las que nunca se han usado tienen vida cero: se descartan antes de dividir.
        if(vida.y<=0.||e<0.||e>=vida.y){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
        float d=max(fisica.x,.001);
        vec3 q=position+vel*(1.-exp(-d*e))/d;
        q.y-=fisica.y*e*e*.5;
        // Remolino suave: cada mota deriva distinto.
        float s=vida.x*91.+position.x*7.;
        q+=fisica.z*min(1.,e*2.)*vec3(sin(e*2.3+s),.6*sin(e*1.7+s*1.7),cos(e*2.1+s*.7));
        if(vida.w>=10.)q+=arrastre-base;
        vec4 v=modelViewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*v;
        float crece=tipo==2.||tipo==4.?.45+.9*sqrt(f):1.-.55*f;
        gl_PointSize=min(260.,vida.z*(tipo<.5?1.5:1.)*crece*alto*projectionMatrix[1][1]*.5/max(.2,-v.z));
        float titila=tipo==1.?.55+.45*sin(e*19.+s):1.;
        vDatos=vec3(tipo,smoothstep(0.,.09,f)*pow(1.-f,tipo==2.?1.3:.55)*titila*smoothstep(.15,.9,-v.z),f);
      }`,
    fragmentShader:`
      varying vec3 vTinte;varying vec3 vDatos;varying float vGiro;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;float r=length(q),a,tapa,nucleo=0.;
        if(r>1.)discard;
        float t=vDatos.x;
        if(t<.5){a=exp(-r*r*3.4)*(1.-r)*1.15;nucleo=exp(-r*r*15.);tapa=.35;}
        else if(t<1.5){
          float x=abs(q.x),y=abs(q.y);
          a=(exp(-x*22.)*exp(-y*3.2)+exp(-y*22.)*exp(-x*3.2))*(1.-r)+exp(-r*r*18.)*.8;
          nucleo=exp(-r*r*50.);tapa=.3;
        }else if(t<2.5){a=.26*pow(1.-r,1.6);tapa=.7;}
        else if(t<3.5){
          float c=cos(vGiro),s=sin(vGiro);q=mat2(c,s,-s,c)*q;
          float ancho=.24*sqrt(max(0.,1.-q.y*q.y))*(1.+.35*q.y);
          a=smoothstep(ancho,ancho*.35,abs(q.x))*(.55+.45*sin(q.y*26.+abs(q.x)*40.))+.8*smoothstep(.045,.0,abs(q.x))*step(abs(q.y),.95);
          tapa=.85;
        }else{a=.62*pow(1.-r,1.2);tapa=1.;}
        a*=vDatos.y;
        gl_FragColor=vec4(mix(vTinte,vec3(1.),min(1.,nucleo*1.15))*a,a*tapa);
      }`});
  const nube=new T.Points(geo,mat);
  nube.frustumCulled=false;nube.renderOrder=6;nube.visible=false;
  const tam=new T.Vector2();
  nube.onBeforeRender=r=>{uniforms.alto.value=r.getDrawingBufferSize(tam).y;};
  escena.add(nube);
  let i=0,desde=-1,ultimo=0,cruza=false;
  // En movimiento, «sigue» ata la mota al vuelo del mago.
  function soltar(x,y,z,vx,vy,vz,c,vida,tamano,tipo=mota,{freno=1.4,peso=0,remolino=0,retardo=0,sigue=false}={}){
    const t=uniforms.ahora.value+retardo,a=uniforms.arrastre.value;
    if(desde<0)desde=i;
    datos.set([x,y,z,vx,vy,vz,c[0],c[1],c[2],t,vida,tamano,tipo+(sigue?10:0),freno,peso,remolino,a.x,a.y,a.z],i*paso);
    ultimo=Math.max(ultimo,t+vida);
    if(++i===n){i=0;cruza=true;}
  }
  function esfera(n,q,v,c,vida,tamano,tipo,opciones){
    for(let k=0;k<n;k++){
      const u=Math.random()*2-1,a=Math.random()*6.283,s=Math.sqrt(1-u*u),r=v*(.25+.75*Math.random());
      soltar(q.x,q.y,q.z,s*Math.cos(a)*r,u*r,s*Math.sin(a)*r,Array.isArray(c[0])?c[k%c.length]:c,vida*(.55+.45*Math.random()),tamano*(.5+Math.random()*.7),tipo,opciones);
    }
  }
  return {soltar,esfera,cuantas:k=>Math.max(1,Math.round(k*(movil?.45:1))),
    get ahora(){return uniforms.ahora.value;},arrastre:uniforms.arrastre.value,
    actualizar(dt){
      if(desde>=0){
        if(!cruza)buffer.addUpdateRange(desde*paso,(i-desde)*paso);
        buffer.needsUpdate=true;desde=-1;cruza=false;
      }
      uniforms.ahora.value+=dt;
      nube.visible=uniforms.ahora.value<ultimo;
    }};
}

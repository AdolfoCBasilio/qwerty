// La llegada al castillo. Vive en su propio hilo para moverse con fluidez aunque el juego se esté construyendo.
const {sin,cos,min,max,PI,floor,hypot}=Math,TAU=PI*2;
const lienzo=(w,h)=>{
  if(typeof document==='undefined')return new OffscreenCanvas(max(1,w|0),max(1,h|0));
  const c=document.createElement('canvas');c.width=max(1,w|0);c.height=max(1,h|0);return c;
};
const paso=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
function sorteo(s){s=s*7919+1;for(let i=0;i<9;i++)s=s*16807%2147483647;return (a=0,b=1)=>a+(b-a)*((s=s*16807%2147483647)/2147483647);}
// Mancha suave de luz, base de brillos, niebla y velas.
function mancha(color,lado=128,nucleo=0){
  const c=lienzo(lado,lado),x=c.getContext('2d'),r=lado/2,g=x.createRadialGradient(r,r,0,r,r,r);
  for(let i=0;i<=8;i++){const f=i/8;g.addColorStop(f,`rgba(${color},${(1-f)**2.4*(nucleo?1:.9)})`);}
  x.fillStyle=g;x.fillRect(0,0,lado,lado);
  if(nucleo){const h=x.createRadialGradient(r,r,0,r,r,r*nucleo);h.addColorStop(0,'rgba(255,250,232,1)');h.addColorStop(1,'rgba(255,240,205,0)');x.fillStyle=h;x.fillRect(0,0,lado,lado);}
  return c;
}
const imagen=async n=>createImageBitmap(await (await fetch(new URL('../../assets/magia/espera/'+n+'.webp',import.meta.url))).blob());

export function escena(canvas){
  const x=canvas.getContext('2d',{alpha:false});
  const oro=mancha('255,164,70'),chispa=mancha('255,196,110',64,.34),bruma=mancha('150,170,235',256),blanca=mancha('200,218,255',64,.3);
  let W=1,H=1,U=1,hz=0,cw=0,ch=0,cx=0,cy=0,ax=0,ay=0,luna=[0,0,0],barra=null,cielo,montes=[],vivo,halo;
  let castillo,cristales,ventanas=[],prendidas=[],siguiente=0,meta=.04,avance=0,inicio=0,previo=0,fin=0,llegada=0,avisar=null,quieto=false,vivo2=true,cupo=0;
  const motas=Array.from({length:70},(_,i)=>{const a=sorteo(i*91+7);a();return {x:a(),y:a(),v:a(.012,.04),t:a(0,9),r:a(.5,1.4)};});
  const velas=Array.from({length:18},(_,i)=>{const a=sorteo(i*57+13);a();const l=i%2?1:-1;return {x:l*a(.16,.62),y:a(-.04,.5),r:a(.55,1.15),t:a(0,9),d:a(.1,.75)};});
  const luceros=Array.from({length:46},(_,i)=>{const a=sorteo(i*33+5);a();return {x:a(),y:a()**1.3*.6,r:a(.5,1.5),t:a(0,9)};});

  function pintarCielo(){
    const a=sorteo(77);cielo=lienzo(W,H);const c=cielo.getContext('2d');
    let g=c.createLinearGradient(0,0,0,hz);
    g.addColorStop(0,'#070817');g.addColorStop(.42,'#141a44');g.addColorStop(.74,'#35346f');g.addColorStop(.92,'#7a5480');g.addColorStop(1,'#a8707c');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    // Polvo de estrellas en diagonal.
    c.globalCompositeOperation='lighter';
    for(let i=0;i<46;i++){const f=a(),r=a(.08,.24)*W;c.globalAlpha=a(.03,.09);c.drawImage(i%3?bruma:oro,f*W*1.1-r,(.62-f*.6+a(-.09,.09))*hz-r*.6,r*2,r*1.2);}
    for(let i=0;i<340;i++){
      const y=a()**1.25*hz*.86,s=a(.35,1.15)*U;c.globalAlpha=a(.25,.95)*(1-y/hz);
      c.fillStyle=i%5?'#dfe8ff':'#ffe3b5';c.beginPath();c.arc(a()*W,y,s,0,TAU);c.fill();
    }
    // Luna llena, detrás de las torres.
    const [lx,ly,r]=luna;
    c.globalAlpha=.5;c.drawImage(bruma,lx-r*5,ly-r*5,r*10,r*10);c.globalAlpha=.85;c.drawImage(blanca,lx-r*2.3,ly-r*2.3,r*4.6,r*4.6);
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
    g=c.createRadialGradient(lx-r*.3,ly-r*.35,r*.1,lx,ly,r);g.addColorStop(0,'#fffdf2');g.addColorStop(.7,'#eee6d4');g.addColorStop(1,'#cfc8cf');
    c.save();c.beginPath();c.arc(lx,ly,r,0,TAU);c.fillStyle=g;c.fill();c.clip();
    for(let i=0;i<15;i++){const f=a(0,TAU),q=a(0,.85)*r,s=a(.07,.32)*r;c.globalAlpha=a(.05,.13);c.fillStyle='#75708c';c.beginPath();c.ellipse(lx+cos(f)*q,ly+sin(f)*q,s,s*a(.7,1),f,0,TAU);c.fill();}
    c.restore();
    // Cordilleras: cada una más cercana y oscura.
    montes=[['#4b4577',.25,5],['#2b2c57',.17,11],['#151938',.1,23]].map(([color,alto,s],k)=>{
      const m=lienzo(W*1.2,hz),q=m.getContext('2d'),z=sorteo(s*101),f=Array.from({length:6},()=>z(0,TAU)),e=min(W,H*1.2);
      q.beginPath();q.moveTo(0,hz);
      for(let i=0;i<=W*1.2;i+=2){
        const u=i/e*(3+k);let y=0;
        for(let o=0;o<6;o++)y+=(1-Math.abs(sin(u*2**o*.7+f[o])))/2**o*.62;
        // El valle se abre para dejar ver el castillo.
        const valle=.45+.75*min(1,Math.abs(i/(W*1.2)-.5)*2.4);
        q.lineTo(i,hz-y*alto*hz*valle);
      }
      q.lineTo(W*1.2,hz);q.closePath();
      const d=q.createLinearGradient(0,hz*(1-alto*1.6),0,hz);d.addColorStop(0,color);d.addColorStop(1,['#8a6086','#4f4270','#262649'][k]);
      q.fillStyle=d;q.fill();return m;
    });
  }
  function acomodar(m){
    W=canvas.width=max(1,floor(m.w*m.dpr));H=canvas.height=max(1,floor(m.h*m.dpr));U=m.dpr;barra=m.barra?.map(v=>v*m.dpr);
    const vertical=H>W;
    hz=H*(vertical?.6:.68);ch=min(hz*(vertical?.8:.9),W*(vertical?1.24:.9)*1.05);cw=ch*1200/1261;
    cx=W/2-cw*.503;cy=hz-ch*.975;ax=W/2;ay=cy+ch*.915;
    const r=min(W,H)*(vertical?.15:.135);luna=[W/2+cw*.31,cy+ch*.2,r];
    pintarCielo();vivo=null;
  }
  function levantar(){
    vivo=lienzo(cw,ch);halo=lienzo(cw/3,ch/3);vivo.getContext('2d').drawImage(castillo,0,0,cw,ch);
    for(const v of ventanas.slice(0,siguiente))fijar(v);prendidas=[];
  }
  function cristal(c,v,f,ox,oy){
    const s=cw/1200;c.globalAlpha=f;
    c.drawImage(cristales,v[0],v[1],v[2],v[3],ox+v[0]*s,oy+v[1]*s,v[2]*s,v[3]*s);c.globalAlpha=1;
  }
  function resplandor(c,v,f,ox,oy,s){
    const w=v[2]*2.4+46,h=v[3]*1.9+46;c.globalAlpha=f*min(.5,.16+hypot(v[2],v[3])/420);
    c.drawImage(oro,ox+(v[0]+v[2]/2-w/2)*s,oy+(v[1]+v[3]/2-h/2)*s,w*s,h*s);c.globalAlpha=1;
  }
  function fijar(v){
    cristal(vivo.getContext('2d'),v,1,0,0);
    const h=halo.getContext('2d');h.globalCompositeOperation='lighter';resplandor(h,v,1,0,0,cw/3600);
  }
  function jinete(t){
    // Alguien cruza la luna en escoba.
    const f=((t+1.2)%9)/3.4;if(f>1)return;
    const [lx,ly,r]=luna,s=r*.17;x.save();x.translate(lx-r*2.6+f*r*5.2,ly+r*.3-sin(f*PI)*r*.45);x.rotate(-.12+f*.22);x.scale(s,s);x.globalAlpha=paso(0,.12,f)*(1-paso(.88,1,f));
    x.fillStyle=x.strokeStyle='#0c0f26';x.lineWidth=.11;x.lineCap='round';
    x.beginPath();x.moveTo(-1.15,.42);x.lineTo(1.5,.2);x.stroke();
    x.beginPath();x.moveTo(-1,.4);x.quadraticCurveTo(-1.6,.12,-2.15,.3);x.lineTo(-2.2,.74);x.quadraticCurveTo(-1.6,.74,-1,.4);x.fill();
    x.beginPath();x.moveTo(.42,-.62);x.quadraticCurveTo(-.2,-.6,-1.35,-.12+.1*sin(t*13));x.quadraticCurveTo(-.7,.12,-.35,.42);x.lineTo(.4,.34);x.closePath();x.fill();
    x.beginPath();x.arc(.44,-.82,.25,0,TAU);x.fill();
    x.lineWidth=.17;x.beginPath();x.moveTo(.35,-.42);x.lineTo(1,.2);x.stroke();
    x.restore();
  }
  function cuadro(ms){
    if(!vivo2)return;
    inicio||=ms;const t=(ms-inicio)/1000,dt=min(.05,(ms-previo)/1000);previo=ms;
    // El avance nunca se detiene del todo ni miente: se acerca a lo que de verdad ha cargado.
    if(!fin)meta=min(.96,meta+dt*.012);
    avance+=(meta-avance)*(1-Math.exp(-dt*(fin?9:3.2)));
    if(castillo&&!vivo)levantar();
    if(vivo){
      const hasta=fin&&avance>.985?ventanas.length:floor(ventanas.length*min(1,avance*1.03));
      // Se encienden de a poco, aunque la descarga llegue de golpe.
      cupo=min(fin?9:3,cupo+dt*(fin?260:62));
      while(siguiente<hasta&&cupo>=1){cupo--;prendidas.push([ventanas[siguiente++],t]);}
    }
    const s=fin?max(0,(ms-fin)/1000):0,ida=quieto?0:max(0,min(1,(s-.35)/1.15)),z=(1+.035*paso(0,9,t))*(1+7*ida**3.2),lejos=1+(z-1)*.16;
    x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';
    const camara=k=>x.setTransform(k,0,0,k,ax-ax*k,ay-ay*k);
    camara(lejos);x.drawImage(cielo,0,0);
    x.globalCompositeOperation='lighter';
    for(const e of luceros){x.globalAlpha=.25+.75*max(0,sin(t*1.7+e.t*3))**3;const r=e.r*3.4*U;x.drawImage(blanca,e.x*W-r,e.y*hz-r,r*2,r*2);}
    x.globalCompositeOperation='source-over';jinete(t);
    montes.forEach((m,i)=>{camara(1+(z-1)*(.2+i*.13));x.globalAlpha=1;x.drawImage(m,-W*.1+sin(t*.05)*W*.004*(i+1),0);});
    const niebla=(y,alto,f,n,v)=>{for(let i=0;i<n;i++){const u=((i/n+t*v*(1+i%3*.3))%1)*1.6-.3,w=W*.62;x.globalAlpha=f*(.6+.4*sin(t*.4+i*2));x.drawImage(bruma,u*W-w/2,y-alto/2,w,alto);}};
    camara(1+(z-1)*.7);niebla(hz-ch*.08,ch*.42,.34,7,.008);
    camara(z);
    if(vivo){
      const entra=paso(0,1.1,t);x.globalAlpha=entra;
      // Luz de la puerta por detrás del castillo.
      x.globalCompositeOperation='lighter';x.globalAlpha=entra*(.1+.3*avance);x.drawImage(oro,ax-cw*.75,ay-ch*.8,cw*1.5,ch*1.2);
      x.globalCompositeOperation='source-over';x.globalAlpha=entra;
      x.drawImage(vivo,cx,cy);
      x.globalCompositeOperation='lighter';x.globalAlpha=entra*(.86+.06*sin(t*2.1)+.04*sin(t*5.3));x.drawImage(halo,cx,cy,cw,ch);
      const e=cw/1200;
      prendidas=prendidas.filter(([v,ini])=>{
        const f=(t-ini)/.55;if(f>=1){fijar(v);cristal(x,v,1,cx,cy);return false;}
        if(f>0){const k=f*(1-.5*max(0,sin(f*22))*(1-f)),px=cx+(v[0]+v[2]/2)*e,py=cy+(v[1]+v[3]/2)*e,r=(16+min(60,v[3])*.55)*e*(1+f);cristal(x,v,k,cx,cy);resplandor(x,v,k+.3*(1-f),cx,cy,e);x.globalAlpha=(1-f)*.55;x.drawImage(chispa,px-r,py-r,r*2,r*2);}
        return true;
      });
      // El arco espera abierto, cada vez más encendido.
      const r=ch*(.05+.07*avance)*(1+.04*sin(t*3)),k=paso(.0,.5,s);
      x.globalAlpha=entra*min(1,.25+.6*avance+k);x.drawImage(oro,ax-r*2,ay-r*2.3,r*4,r*4.2);
      x.globalAlpha=entra*min(1,.15*avance+k*.9);x.drawImage(chispa,ax-r*1.1,ay-r*1.35,r*2.2,r*2.7);
      x.globalCompositeOperation='source-over';
    }
    // Lago: el castillo se refleja en franjas que ondulan.
    let g=x.createLinearGradient(0,hz,0,H);g.addColorStop(0,'#4a3f68');g.addColorStop(.12,'#232650');g.addColorStop(.6,'#0b0e26');g.addColorStop(1,'#060717');
    x.globalAlpha=1;x.fillStyle=g;x.fillRect(-W*.2,hz,W*1.4,H-hz+2);
    if(vivo){
      const alto=min((H-hz)*.95,ch*.55),n=floor(min(54,alto/(4*U))),fr=alto/n,fuente=ch*.975;
      for(let i=0;i<n;i++){
        const f=i/n,sy=fuente*(1-(i+1)/n),des=sin(t*1.9+i*.75)*(1+f*9)*U+sin(t*.9+i*.31)*f*7*U;
        x.globalAlpha=.62*(1-f)**1.25*paso(0,1.1,t);x.drawImage(vivo,0,sy,cw,fuente/n,cx+des,hz+i*fr,cw,fr+1);
        x.globalCompositeOperation='lighter';x.globalAlpha*=.95;x.drawImage(halo,0,sy/3,cw/3,max(1,fuente/n/3),cx+des,hz+i*fr,cw,fr+1);x.globalCompositeOperation='source-over';
      }
      x.globalCompositeOperation='lighter';
      for(let i=0;i<26;i++){const f=(i+.5)/26,w=cw*(.05+.13*f)*(1+.35*sin(t*2+i*1.7)),b=U*(1+2.4*f);x.globalAlpha=(.1+.34*avance)*(1-f);x.drawImage(oro,ax-w/2+sin(t*1.4+i)*8*U*f,hz+f*(H-hz)*.8-b,w,b*2.6);}
      x.globalCompositeOperation='source-over';
    }
    niebla(hz+H*.004,H*.13,.42,9,.013);
    // Velas que flotan sobre el lago.
    x.globalCompositeOperation='lighter';
    for(const v of velas){
      const f=paso(v.d,v.d+.12,avance+.06);if(!f)continue;
      const e=min(W,H*1.1),px=W/2+v.x*e*(1+(z-1)*.1),py=hz-v.y*hz*.72*f+sin(t*.8+v.t)*e*.007+H*.06,r=e*.024*v.r,p=.82+.18*sin(t*9+v.t*5)*sin(t*5.3+v.t);
      x.globalAlpha=f*.6*p;x.drawImage(oro,px-r*2.2,py-r*2.2,r*4.4,r*4.4);
      x.globalCompositeOperation='source-over';x.globalAlpha=f;x.fillStyle='#e9d9b4';x.fillRect(px-r*.09,py+r*.18,r*.18,r*.95);x.globalCompositeOperation='lighter';
      x.globalAlpha=f*p;x.drawImage(chispa,px-r*.42,py-r*.75,r*.84,r*1.3);
    }
    for(const m of motas){
      const y=1-((m.y+t*m.v)%1),r=m.r*2.7*U,k=sin(y*PI)*(.35+.65*sin(t*2.2+m.t)**2);
      x.globalAlpha=k*(.35+.65*avance);x.drawImage(chispa,(m.x+.018*sin(t*.6+m.t))*W-r,y*H-r,r*2,r*2);
    }
    x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';
    // Penumbra bajo el título para que siempre se lea.
    g=x.createLinearGradient(0,hz,0,H);g.addColorStop(0,'rgba(6,7,23,0)');g.addColorStop(.5,'rgba(6,7,23,.6)');g.addColorStop(1,'rgba(6,7,23,.82)');
    x.globalAlpha=1-paso(.2,.8,s);x.fillStyle=g;x.fillRect(0,hz,W,H-hz);
    if(barra){
      const [bx,by,bw]=barra,e=U*1.6,f=min(1,avance);
      x.globalAlpha*=paso(.3,1,t);x.fillStyle='rgba(255,226,170,.2)';x.fillRect(bx,by-e/2,bw,e);
      g=x.createLinearGradient(bx,0,bx+bw*f+1,0);g.addColorStop(0,'rgba(255,196,104,.25)');g.addColorStop(1,'#ffeec4');x.fillStyle=g;x.fillRect(bx,by-e/2,bw*f,e);
      x.globalCompositeOperation='lighter';const r=U*(13+2*sin(t*6));x.drawImage(chispa,bx+bw*f-r,by-r,r*2,r*2);x.drawImage(chispa,bx+bw*f-r*2.6,by-U*1.6,r*5.2,U*3.2);
      x.globalCompositeOperation='source-over';
    }
    if(ida){
      const r=hypot(W,H)*(.1+1.6*ida**2.2);x.globalCompositeOperation='lighter';x.globalAlpha=min(1,ida*1.3);x.drawImage(oro,ax-r,ay-r,r*2,r*2);
      x.globalCompositeOperation='source-over';x.globalAlpha=paso(.62,1,ida);x.fillStyle='#ffe9bd';x.fillRect(0,0,W,H);
    }
    if(fin&&avisar&&(quieto?s>.5:ida>=.8)){avisar();avisar=null;}
    requestAnimationFrame(cuadro);
  }
  return {
    async iniciar(m){
      quieto=m.quieto;acomodar(m);requestAnimationFrame(cuadro);
      [castillo,cristales,ventanas]=await Promise.all([imagen('castillo'),imagen('ventanas'),fetch(new URL('../../assets/magia/espera/ventanas.json',import.meta.url)).then(r=>r.json())]);
      siguiente=0;vivo=null;
    },
    acomodar,
    avance(v){meta=max(meta,min(.93,v));},
    terminar(fn){fin=performance.now();meta=1;avisar=fn;},
    apagar(){vivo2=false;}
  };
}

if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  let e;
  onmessage=({data:m})=>{
    if(m.canvas){e=escena(m.canvas);e.iniciar(m).catch(()=>{});}
    else if(m.avance)e?.avance(m.avance);
    else if(m.terminar)e?.terminar(()=>postMessage('listo'));
    else if(m.w)e?.acomodar(m);
  };
  postMessage('vivo');
}

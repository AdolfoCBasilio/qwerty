export function sonidoMago(){
  let ctx,paso=0;
  function iniciar(){
    if(!window.AudioContext)return;
    ctx??=new AudioContext();
    ctx.resume();
  }
  let soplo,filtro;
  function viento(velocidad){
    if(!ctx)return;
    if(!soplo){
      if(!velocidad)return;
      const pista=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
      const datos=pista.getChannelData(0);
      for(let i=0;i<datos.length;i++)datos[i]=Math.random()*2-1;
      const fuente=ctx.createBufferSource();
      fuente.buffer=pista;fuente.loop=true;
      filtro=ctx.createBiquadFilter();filtro.type='lowpass';
      soplo=ctx.createGain();soplo.gain.value=0;
      fuente.connect(filtro).connect(soplo).connect(ctx.destination);
      fuente.start();
    }
    filtro.frequency.setTargetAtTime(220+velocidad*950,ctx.currentTime,.1);
    soplo.gain.setTargetAtTime(.105*velocidad,ctx.currentTime,.09);
  }
  function nota(hz,retardo,duracion,volumen){
    if(!ctx)return;
    const t=ctx.currentTime+retardo;
    const tono=ctx.createOscillator(),ganancia=ctx.createGain();
    tono.frequency.value=hz;
    ganancia.gain.setValueAtTime(0,t);
    ganancia.gain.linearRampToValueAtTime(volumen,t+.009);
    ganancia.gain.exponentialRampToValueAtTime(.0001,t+duracion);
    tono.connect(ganancia).connect(ctx.destination);
    tono.start(t);tono.stop(t+duracion);
  }
  function caminar(dt,v,aire){
    if(aire||v<.4){paso=0;return;}
    paso+=dt*(5+v*1.76);
    if(paso>=Math.PI){
      paso%=Math.PI;
      nota(96,0,.085,.055);
      nota(213,.012,.04,.019);
    }
  }
  function encantar(i){
    const acorde=[[659,988,1318],[440,554,659,880],[523,784,1046,1568],[392,587,784,988,1175]][i];
    acorde.forEach((hz,j)=>nota(hz,j*.066,.72,.046));
  }
  // Carga que sube, golpe grave y coro brillante. Todo con tonos puros.
  function patronus(){
    barrido('sine',[196,392,784],.62,.05,3000);barrido('triangle',[98,196,392],.6,.04,1400);
    barrido('sine',[118,52,38],1.5,.2,420,.5);
    [392,587,784,988,1175,1568].forEach((hz,i)=>{nota(hz,.5+i*.035,2.4,.036);nota(hz*1.004,.53+i*.035,2.6,.022);});
    [2349,1976,2637,3136].forEach((hz,i)=>nota(hz,.95+i*.13,1.1,.013));
  }
  function deshacer(){barrido('triangle',[520,210,90],.9,.05,1500);[1175,1568,2093].forEach((hz,i)=>nota(hz,.05+i*.07,.9,.026));}
  function grito(){
    if(!ctx)return;
    const t=ctx.currentTime;
    for(const hz of [560,791,1170]){
      const voz=ctx.createOscillator(),ganancia=ctx.createGain();
      voz.type='sawtooth';
      for(let i=0;i<=70;i++){
        const f=hz*(.55+.77*Math.sin(.36+i*.034)+.12*Math.sin(i*1.7));
        voz.frequency.linearRampToValueAtTime(f,t+i*.018);
      }
      ganancia.gain.setValueAtTime(0,t);
      ganancia.gain.linearRampToValueAtTime(.027,t+.05);
      ganancia.gain.exponentialRampToValueAtTime(.0001,t+1.28);
      voz.connect(ganancia).connect(ctx.destination);voz.start(t);voz.stop(t+1.3);
    }
  }
  // Barrido de tono con filtro: base de las voces de las criaturas, sin ruido.
  function barrido(tipo,tonos,duracion,volumen,corte=6000,retardo=0){
    if(!ctx||volumen<=.0005)return;
    const t=ctx.currentTime+retardo,voz=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();
    voz.type=tipo;f.type='lowpass';f.frequency.value=corte;
    voz.frequency.setValueAtTime(tonos[0],t);
    tonos.slice(1).forEach((hz,i)=>voz.frequency.exponentialRampToValueAtTime(hz,t+duracion*(i+1)/(tonos.length-1)));
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(volumen,t+duracion*.16);
    g.gain.exponentialRampToValueAtTime(.0001,t+duracion);
    voz.connect(f).connect(g).connect(ctx.destination);voz.start(t);voz.stop(t+duracion+.02);
  }
  function rugido(v){
    for(const [k,vol] of [[1,.12],[1.012,.1],[.5,.13],[1.51,.045]])barrido('sawtooth',[62*k,128*k,96*k,70*k,38*k],2.3,vol*v,620);
  }
  const aleteo=v=>barrido('sine',[105,46],.34,.13*v,400);
  function ulular(){
    [[0,.2],[.3,.16],[.52,.62]].forEach(([r,d])=>barrido('sine',[392,415,370],d,.075,1200,r));
  }
  const chillido=()=>{barrido('triangle',[1500,2300,900],.34,.04,3400);barrido('triangle',[1180,1900,700],.4,.03,3000,.05);};
  const graznido=()=>{barrido('sawtooth',[720,1180,640],.42,.05,2400);barrido('sawtooth',[735,1200,650],.4,.035,2400,.02);};
  const cuerno=()=>{barrido('sawtooth',[146,196,196],1,.055,700);barrido('sawtooth',[220,294,294],1,.03,800);};
  const silbido=()=>{barrido('sine',[1300,2100],.24,.05,5000);barrido('sine',[2100,1500,2300],.42,.05,5000,.3);};
  function susurro(){[523,622,784,932].forEach((hz,i)=>nota(hz,i*.17,1.5,.022));}
  return {iniciar,caminar,encantar,patronus,deshacer,grito,viento,rugido,aleteo,ulular,chillido,graznido,cuerno,silbido,susurro};
}

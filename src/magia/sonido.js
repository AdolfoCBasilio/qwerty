export function sonidoMago(){
  let ctx,paso=0;
  function iniciar(){
    if(!window.AudioContext)return;
    ctx??=new AudioContext();
    ctx.resume();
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
  return {iniciar,caminar,encantar,grito};
}

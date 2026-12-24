// Síntesis en vivo: la frecuencia sigue la marcha y la potencia de los motores.
export function crearAudioRobot(){
  let ctx, salida, motor, volumen, mudo=false, paso=0, aire=false, carga=false;
  function iniciar(){
    if(!window.AudioContext) return;
    if(ctx){ if(ctx.state==='suspended') ctx.resume(); return; }
    ctx=new AudioContext();
    salida=ctx.createGain();
    salida.gain.value=mudo?0:.34;
    salida.connect(ctx.destination);
    motor=ctx.createOscillator();
    motor.type='triangle';
    volumen=ctx.createGain();
    volumen.gain.value=0;
    motor.connect(volumen).connect(salida);
    motor.start();
  }
  function tono(f,hasta,dur,g,tipo='sine',retardo=0){
    if(!ctx||mudo) return;
    const t=ctx.currentTime+retardo, o=ctx.createOscillator(), a=ctx.createGain();
    o.type=tipo;
    o.frequency.setValueAtTime(f,t);
    o.frequency.exponentialRampToValueAtTime(hasta,t+dur);
    a.gain.setValueAtTime(0,t);
    a.gain.linearRampToValueAtTime(g,t+.009);
    a.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(a).connect(salida);
    o.start(t); o.stop(t+dur+.01);
  }
  function efecto(id){
    if(id==='cambio')tono(1050,760,.06,.1,'triangle');
    if(id==='colocar'){tono(195,62,.13,.36);tono(880,330,.08,.12,'triangle',.035);}
    if(id==='retirar'){tono(740,80,.16,.14,'triangle');tono(340,72,.09,.22,'square',.03);}
    if(id==='pinza'){ tono(720,168,.24,.09,'triangle');tono(178,53,.09,.3,'sine',.15); }
    if(id==='despegue') tono(90,510,.33,.24,'triangle');
    if(id==='soldar'){tono(200,1200,.18,.09,'sawtooth');tono(740,990,.21,.16,'sine',.12);}
    if(id==='voz'){tono(590,840,.12,.11);tono(1130,880,.15,.1,'sine',.12);}
    if(id==='impacto'){tono(154,42,.24,.5);tono(1460,330,.1,.09,'triangle');}
  }
  function actualizar(dt,v,estado,material){
    const metal=material!==null;
    if(!ctx) return;
    if(aire&&!estado.aire) efecto('impacto');
    if(!aire&&estado.aire) efecto('despegue');
    if(!carga&&estado.esquiva) efecto('despegue');
    carga=estado.esquiva;
    aire=estado.aire;
    if(!aire){
      paso+=dt*v*2.56;
      if(paso>=Math.PI){
        paso%=Math.PI;
        tono(metal?[165,240,215,210,450,325,112,94,285][material]:133,54,.13,.31);
        tono(metal?1760:910,540,.085,metal?.13:.055,'triangle');
        tono(370,680,.16,.045,'triangle',.05);
      }
    }
    motor.frequency.setTargetAtTime(72+estado.empuje*151+v*11,ctx.currentTime,.07);
    volumen.gain.setTargetAtTime(.17*estado.empuje+.009*v,ctx.currentTime,.05);
  }
  addEventListener('blur',()=>ctx?.suspend());
  addEventListener('focus',()=>ctx?.resume());
  return {iniciar,efecto,actualizar,alternar(){
    mudo=!mudo;
    if(ctx) salida.gain.setTargetAtTime(mudo?0:.34,ctx.currentTime,.02);
    return !mudo;
  }};
}

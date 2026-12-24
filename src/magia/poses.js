// Gestos de combate. Cada cuadro clave dice cuánto gira cada articulación; lo que no
// aparece vuelve a la pose de marcha. b=brazo c=codo m=muñeca, D derecha con varita, I izquierda.
export const gestos={
  luz:{dura:.95,claves:[[0],[.2,{bDx:.35,cDx:-1.5,torsoY:-.2,baja:.03}],[.42,{bDx:-2.75,cDx:-.1,mDx:-.2,cabezaX:-.28,bIx:.25}],[.68,{bDx:-2.6,cDx:-.15,cabezaX:-.25,bIx:.2}],[1]]},
  abrir:{dura:.85,claves:[[0],[.22,{bDx:-.7,cDx:-1.9,mDy:-1.4,torsoY:-.35}],[.45,{bDx:-1.5,cDx:-.12,mDy:1.7,torsoY:.28,torsoX:.12}],[.65,{bDx:-1.5,cDx:-.15,mDy:1.7,torsoY:.22}],[1]]},
  levitar:{dura:.95,claves:[[0],[.18,{bDx:-1.15,bDz:-.75,cDx:-.4}],[.38,{bDx:-1.3,bDz:.4,cDx:-.55,torsoY:.2}],[.56,{bDx:-2.15,cDx:-.1,mDx:-.7,cabezaX:-.15}],[.74,{bDx:-2,cDx:-.2,cabezaX:-.12}],[1]]},
  guardian:{dura:1.3,claves:[[0],[.24,{bDx:-.5,cDx:-2,bDz:.25,bIx:-.5,cIx:-1.9,bIz:-.2,torsoX:-.18,baja:.09}],[.4,{bDx:-1.62,cDx:0,bIx:-1.45,cIx:-.1,torsoX:.2,cabezaX:-.1,baja:.05}],[.74,{bDx:-1.6,cDx:-.05,bIx:-1.4,cIx:-.15,torsoX:.14,baja:.05}],[1]]},
  revelar:{dura:1.05,claves:[[0],[.2,{bDx:-1.35,bDz:-1.1,cDx:-.15,torsoY:-.45}],[.52,{bDx:-1.4,bDz:.65,cDx:-.2,torsoY:.5}],[.72,{bDx:-.75,cDx:0,torsoX:.24,baja:.12}],[1]]},
  golpe:{dura:.62,claves:[[0],[.22,{torsoX:-.42,cabezaX:-.32,bDx:-.9,bDz:-.8,cDx:-.9,bIx:-.9,bIz:.8,cIx:-.8,baja:.08}],[.55,{torsoX:.18,baja:.14}],[1]]},
  esquivar:{dura:.46,claves:[[0],[.3,{torsoX:.42,torsoZ:.5,baja:.27,bIx:-.5,bIz:.7,cDx:-1.6}],[.62,{torsoX:.3,torsoZ:.24,baja:.2}],[1]]},
  saludo:{dura:2.1,claves:[[0],[.28,{torsoX:.72,cabezaX:.25,bDx:.2,bIx:-.5,cIx:-1.7,bIz:-.35}],[.7,{torsoX:.72,cabezaX:.25,bDx:.2,bIx:-.5,cIx:-1.7,bIz:-.35}],[1]]},
  caricia:{dura:1.7,claves:[[0],[.25,{bIx:-1.65,cIx:-.25}],[.42,{bIx:-1.85,cIx:-.1}],[.6,{bIx:-1.6,cIx:-.3}],[.78,{bIx:-1.85,cIx:-.1}],[1]]}
};
export const porHechizo=['luz','abrir','levitar','guardian','revelar'];
export const suave=x=>x*x*(3-2*x);
// Mezcla la pose de base con el gesto en el avance f (0 a 1).
export function mezclarPose(base,gesto,f){
  const {claves}=gesto;
  let i=1;
  while(i<claves.length-1&&f>claves[i][0])i++;
  const [ta,a={}]=claves[i-1],[tb,b={}]=claves[i];
  const k=suave(Math.max(0,Math.min(1,(f-ta)/(tb-ta))));
  const r={...base};
  for(const c of new Set([...Object.keys(a),...Object.keys(b)])){
    const reposo=base[c]??0,desde=a[c]??reposo;
    r[c]=desde+((b[c]??reposo)-desde)*k;
  }
  return r;
}
export const expresiones={
  calma:{parpado:.15},
  alegria:{sonrisa:1,mejillas:1,ceja:.004,parpado:.16},
  asombro:{asombro:1,ceja:.013,parpado:-.28},
  esfuerzo:{esfuerzo:1,ceja:-.007,frunce:.26,parpado:.13},
  miedo:{asombro:.65,ceja:.01,frunce:-.3,parpado:-.24},
  serio:{serio:1,ceja:-.005,frunce:.17,parpado:.1}
};

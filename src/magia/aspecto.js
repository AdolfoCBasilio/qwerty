// Lo que la persona elige en el vestidor. Los índices son estables para conservar las partidas.
export const claveAspecto='qwerty-magia-aspecto-v2';
const claveAnterior='qwerty-magia-aspecto-v1';
export const opciones={
  piel:{titulo:'Piel',colores:['#f3c9a8','#e3aa80','#cf8f63','#b47347','#8f5735','#6b3f29','#4c2c20','#8fb3c9']},
  rostro:{titulo:'Rostro',nombres:['Natural','Redondo','Afilado']},
  ojos:{titulo:'Ojos',colores:['#3f9c86','#4a7fc4','#7a4c2b','#6f8f3a','#8a5fc0','#d08a2c']},
  peinado:{titulo:'Peinado',nombres:['Revuelto','Hacia atrás','Corto']},
  pelo:{titulo:'Cabello',colores:['#1b1a26','#a8482a','#5f3823','#d8a850','#e9e4dc','#7b2f4f','#3d6f8f','#5a4a9a']},
  pecas:{titulo:'Pecas',nombres:['Con pecas','Sin pecas']},
  tunica:{titulo:'Túnica',nombres:['Medianoche','Brasa','Bosque','Noche','Alba','Cuero'],
    trajes:[['#4a4742','#b8924a','#3d3b39','#1f5a55'],['#4a2320','#b58a45','#2b1719','#8a2b22'],['#38432c','#a99a62','#262d22','#5c7038'],
      ['#34375a','#9aa3bd','#282b46','#44509a'],['#8f8168','#7d5530','#5b4636','#a5713d'],['#5a3b26','#c0a77e','#3b281c','#7a4a22']]},
  varita:{titulo:'Varita',nombres:['Roble trenzado','Cristal lunar','Rama viva','Latón astral','Coral de brasa','Estrella fugaz'],
    brillos:['#ffe9b0','#9fe4ff','#a8f08a','#ffd27a','#ff9a6b','#d9b8ff']}
};
export const inicial=Object.freeze(Object.fromEntries(Object.keys(opciones).map(k=>[k,0])));
const cuantas=o=>(o.nombres??o.colores).length;
export function validarAspecto(datos){
  const limpio={...inicial};
  if(datos&&typeof datos==='object')for(const k in opciones){
    const n=datos[k];
    if(Number.isInteger(n)&&n>=0&&n<cuantas(opciones[k]))limpio[k]=n;
  }
  return limpio;
}
export function alAzar(azar=Math.random,estrella=false){
  const nuevo=Object.fromEntries(Object.entries(opciones).map(([k,o])=>[k,Math.floor(azar()*cuantas(o))]));
  if(nuevo.varita===5&&!estrella)nuevo.varita=0;
  return validarAspecto(nuevo);
}
export function leerAspecto(){
  try{
    const guardado=localStorage.getItem(claveAspecto);
    if(guardado)return validarAspecto(JSON.parse(guardado));
    // La primera versión empezaba con cabello rojizo: conserva todo y pasa al negro.
    const previo=validarAspecto(JSON.parse(localStorage.getItem(claveAnterior)));
    return {...previo,pelo:previo.pelo<2?0:previo.pelo};
  }catch{return {...inicial};}
}

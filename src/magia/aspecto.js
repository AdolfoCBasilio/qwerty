// Lo que la persona elige en el vestidor. Los índices son estables para conservar las partidas.
export const claveAspecto='qwerty-magia-aspecto-v2';
const claveAnterior='qwerty-magia-aspecto-v1';
export const opciones={
  piel:{titulo:'Piel',colores:['#f3c9a8','#e3aa80','#cf8f63','#b47347','#8f5735','#6b3f29','#4c2c20','#8fb3c9']},
  rostro:{titulo:'Rostro',nombres:['Natural','Redondo','Afilado']},
  ojos:{titulo:'Ojos',colores:['#3f9c86','#4a7fc4','#7a4c2b','#6f8f3a','#8a5fc0','#d08a2c']},
  peinado:{titulo:'Peinado',nombres:['Revuelto','Largo','Rizado']},
  pelo:{titulo:'Cabello',colores:['#1b1a26','#a8482a','#5f3823','#d8a850','#e9e4dc','#7b2f4f','#3d6f8f','#5a4a9a']},
  pecas:{titulo:'Pecas',nombres:['Con pecas','Sin pecas']},
  tunica:{titulo:'Túnica',nombres:['Marea','Brasa','Bosque','Noche','Alba','Ceniza'],
    trajes:[['#17606f','#d9a441','#22304f'],['#8f2b26','#e8b04a','#3a1a22'],['#3c6436','#d8c07a','#26382b'],
      ['#2c2a52','#b9c4e8','#17152e'],['#d9cdb8','#c98a4a','#7a5a72'],['#4a4d57','#8fd6c4','#24262e']]},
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

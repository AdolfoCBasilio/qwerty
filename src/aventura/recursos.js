export const recursos=[
  ['Silicio','#ffbd4c','Construye un tramo por unidad con clic junto al puente.'],
  ['Energía','#69ffe0','Celdas para ampliar la batería e instalar el propulsor.'],
  ['Aleación','#b6cdff','Metal para fabricar piernas y batería.'],
  ['Código','#eb9aff','Fragmentos para programar el colector y el propulsor.'],
  ['Núcleo corrupto','#ff647f','Fuente del propulsor. Busca al otro lado del río.']
];
export const depositos=[
  [-4,6,2],[4,5,3],[-4,3,1],[4,11,1],
  [0,-12,2],[-4,-17,4],[4,-17,3]
];
export const recetas=[
  ['Piernas','piernas',[2],'Corre más rápido con Ctrl + W.'],
  ['Colector','brazo',[3],'Recoge recursos con E a mayor distancia.'],
  ['Batería','bateria',[1,2],'Amplía la carga máxima de 100 a 150.'],
  ['Propulsor','motor',[4,3,1],'Mantén V para flotar. Espacio sube y Shift baja.']
];
export function saldo(s){
  const total=[0,0,0,0,0];
  if(s.ciudad===15)total[2]++; // chatarra recuperada al levantar el taller
  depositos.forEach(([, ,tipo],i)=>{if(s.botin&1<<i)total[tipo]++;});
  recetas.forEach(([, ,coste],i)=>{
    if(s.equipo&1<<i)for(const tipo of coste)total[tipo]--;
  });
  return total;
}
export function fabricar(s,i){
  if(!recetas[i]||s.equipo&1<<i)return false;
  const prueba={...s,equipo:s.equipo|1<<i};
  if(saldo(prueba).some(n=>n<0))return false;
  s.equipo=prueba.equipo;
  return true;
}
export function modulos(s){
  return Object.fromEntries(recetas.map(([,id],i)=>[id,!!(s.equipo&1<<i)]));
}

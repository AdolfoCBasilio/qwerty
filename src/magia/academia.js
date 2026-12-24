export const claveAcademia='qwerty-academia-v1';
export const maestros=[
  {nombre:'Iria',x:4,z:10,asignatura:'Encantamientos'},
  {nombre:'Elio',x:44,z:-3,asignatura:'Pociones'}
];
export const receta=['Agua','Pétalos','Luz'];
export const validarClase=n=>Number.isInteger(n)&&n>=0&&n<=4?n:0;
export const cerca=(p,x,z,r)=>Math.abs(p.y)<2.8&&Math.hypot(p.x-x,p.z-z)<=r;
export function profesor(p){
  return maestros.findIndex(m=>cerca(p,m.x,m.z,2.6)&&(m.x<40||p.x<45.6&&p.x>40.4));
}
export function revelar(etapa,p){
  if(!etapa)return {etapa,mensaje:'Aprende Revelio con Iria en el patio'};
  if(etapa===1&&cerca(p,4,10,3))return {etapa:2,mensaje:'¡Práctica superada! Ve a la biblioteca'};
  if(etapa===1)return {etapa,mensaje:'Practica junto a Iria en el patio'};
  if(etapa===2&&p.x<=21&&cerca(p,21,11,4.7))return {etapa:3,mensaje:'Pasadizo abierto · Cruza hacia los invernaderos'};
  return {etapa,mensaje:etapa===2?'Busca la estantería al fondo de la biblioteca':'Revelio · Los sellos pendientes brillan'};
}
export function mezclar(paso,ingrediente){
  return receta[paso]===ingrediente?paso+1:0;
}
export function horario(hora){
  if(hora<6||hora>=21)return 'Noche';
  if(hora<9)return 'Desayuno';
  if(hora<16)return 'Clases';
  if(hora<19)return 'Paseo';
  return 'Cena';
}
export function distanciaCamara(anterior,libre,dt){
  return libre<anterior?libre:libre-(libre-anterior)*Math.exp(-6*dt);
}

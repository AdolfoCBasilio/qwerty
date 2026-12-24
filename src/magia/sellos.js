import {lugares} from './terreno.js';
import {conjuros} from './reglas.js';

// Los índices de los sellos son estables para conservar las partidas.
export const claveSellos='qwerty-magia-sellos-v1';
export const sellos=[
  {lugar:1,hechizo:0,pista:'Ilumina el farol'},
  {lugar:2,hechizo:1,pista:'Abre el libro cerrado'},
  {lugar:9,hechizo:2,pista:'Eleva la semilla'}
].map((s,i)=>{
  const [nombre,x,z]=lugares[s.lugar];
  return {...s,nombre,x,z,bit:1<<i};
});
export const completos=(1<<sellos.length)-1;
export const validarSellos=n=>Number.isInteger(n)&&n>=0&&n<=completos?n:0;
export function cercano(p){
  if(p.y>3||p.y<-.5)return null;
  return sellos.find(s=>Math.hypot(s.x-p.x,s.z-p.z)<=3.5&&
    (s.lugar!==9||Math.abs(p.x-s.x)<2.65))??null;
}
export function activarSello(fase,estado,p,i){
  const s=fase===3&&cercano(p);
  if(!s||estado&s.bit)return null;
  if(i!==s.hechizo)return {estado,mensaje:'Prueba '+conjuros[s.hechizo]};
  const nuevo=estado|s.bit;
  return {estado:nuevo,mensaje:nuevo===completos?'¡Tres sellos! Vuela para ver tu estela':'Sello activado · '+s.nombre};
}
export function orientacion(estado,p,giro){
  const pendientes=sellos.filter(s=>!(estado&s.bit));
  if(!pendientes.length)return null;
  const s=cercano(p);
  const cuenta=(sellos.length-pendientes.length)+'/3';
  if(s&&pendientes.includes(s))return {
    titulo:'Sellos '+cuenta+' · '+s.nombre,
    pista:s.pista+' · '+conjuros[s.hechizo],
    hechizo:s.hechizo
  };
  const [proximo]=pendientes;
  const dx=proximo.x-p.x,dz=p.z-proximo.z;
  const dir=Math.round((Math.atan2(dx,dz)+giro)*4/Math.PI);
  const flecha='↑↗→↘↓↙←↖'[(dir%8+8)%8];
  return {
    titulo:'Sellos '+cuenta+' · '+proximo.nombre+' '+flecha+' '+Math.ceil(Math.hypot(dx,dz))+' m',
    pista:p.y>3?'Desciende junto al sello':proximo.lugar===9?'Entra por un extremo del invernadero central':
      Math.abs(p.x)<8&&p.z<0?'Sal por el portón hacia el patio':'Busca el aro dorado en la sala'
  };
}

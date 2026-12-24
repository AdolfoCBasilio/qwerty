// X crece hacia el este, Z hacia el sur. El mismo relieve sirve a la malla y al piloto.
export const limite=92,agua=-6;
export const lugares=[
  ['Patio del viaducto',0,19],['Gran Comedor',-16,11],['Biblioteca',16,11],
  ['Torre de Astronomía',-19,-9],['Gran Salón',0,-10],['Torre del reloj',13,-9],
  ['Embarcadero',-41,12],['Viaducto de piedra',0,38],['Campo de Quidditch',48,57],
  ['Invernaderos',42,-7],['Cabaña de Hagrid',61,-36],['Bosque Prohibido',69,-66],
  ['Hogsmeade',5,-72],['Puente de madera',33,16],['Lago Negro',-35,-19],['Sauce boxeador',53,19]
];
const rampa=x=>Math.max(0,Math.min(1,x));
export function terreno(x,z){
  const costa=-23-3*Math.sin(z*.17)-Math.max(0,z-45)*.65;
  const lago=rampa((costa-x)/19);
  const cauce=rampa((12-Math.abs(z-38))/7)*rampa((34-x)/12);
  const arroyo=rampa((8-Math.abs(x-33))/6)*rampa((z+1)/8)*rampa((39-z)/10);
  const monte=rampa((Math.max(Math.abs(x),Math.abs(z))-79)/24);
  // Mantener las explanadas, el paso del puente y el pie del sauce a nivel.
  const ribera=rampa((x-42)/4)*rampa((61-x)/4)*rampa((z-6)/4)*rampa((28-z)/4)
    *rampa((Math.abs(z-16-.26*(x-42))-3.7)/2)*rampa((Math.hypot(x-53,z-19)-3)/2);
  const bosque=rampa((x-47)/7)*rampa((80-x)/6)*rampa((-z-41)/7)*rampa((z+79)/6)
    *rampa((Math.abs(x-56+(z+31)*6/31)-2.6)/3);
  const lomas=(.52+.27*Math.sin(x*.57+z*.17)+.21*Math.cos(z*.71-x*.14))*(ribera*.61+bosque*1.36);
  return lomas-8*Math.max(lago,cauce,arroyo)+monte*(7+3*Math.sin(x*.31)+2*Math.cos(z*.3));
}
export const enMirador=(x,z,y)=>y>=31.95&&Math.hypot(x+19,z+17)<7.1;
export function suelo(x,z,y=0){
  if(enMirador(x,z,y))return 32;
  if(Math.abs(x)<=3.1&&z>=25&&z<=51)return 0;
  if(Math.abs(z-11)<=2.5&&x>=21&&x<=43)return 0;
  if(Math.abs(z-16)<=2.1&&x>=24&&x<=42)return 0;
  if(Math.abs(z-12)<=2.4&&x<=-37&&x>=-51)return Math.max(-5.3,terreno(x,z));
  return terreno(x,z);
}

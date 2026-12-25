// X crece hacia el este, Z hacia el sur. El mismo relieve sirve a la malla y al piloto.
export const limite=92,agua=-6;
export const lugares=[
  ['Patio del viaducto',0,19],['Gran Comedor',-16,11],['Biblioteca',16,11],
  ['Torre de Astronomía',-19,-9],['Gran Salón',0,-10],['Torre del reloj',13,-9],
  ['Embarcadero',-41,12],['Viaducto de piedra',0,38],['Campo de Quidditch',48,57],
  ['Invernaderos',42,-7],['Cabaña de Hagrid',61,-36],['Bosque Prohibido',69,-66],
  ['Hogsmeade',5,-72],['Puente de madera',33,16],['Lago Negro',-35,-19],['Sauce boxeador',53,19]
];
const rutas=[[0,50,0,60],[0,60,24,60],[24,60,24,48],[24,48,45,16],[45,16,45,5],
  [45,16,25,16],[45,5,56,-31],[56,-31,62,-62],[56,-31,30,-48],[30,-48,4,-68],
  [0,-21,4,-68],[-23,12,-39,12],[-23,12,-23,-26],[-23,-26,25,-26],[25,-26,45,-16],[25,-26,25,16]];
// Distancia al sendero de tierra más cercano.
export function senda(x,z){
  let m=1e9;
  for(const [a,b,c,d] of rutas){
    const u=c-a,v=d-b,f=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    m=Math.min(m,(x-a-u*f)**2+(z-b-v*f)**2);
  }
  return Math.sqrt(m);
}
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
  const alto=lomas-8*Math.max(lago,cauce,arroyo)+monte*(7+3*Math.sin(x*.31)+2*Math.cos(z*.3));
  // El dragón aplanó su guarida de tanto dormir.
  const nido=rampa((43-Math.hypot(x+4,z-96))/13)*rampa((x+27)/8),k=nido*nido*(3-2*nido);
  return alto+(.35-alto)*k;
}
export const enGuarida=(x,z,r=36)=>Math.hypot(x+4,z-96)<r;
export const enMirador=(x,z,y)=>y>=31.95&&Math.hypot(x+19,z+17)<7.1;
export function suelo(x,z,y=0){
  if(enMirador(x,z,y))return 32;
  if(Math.abs(x)<=3.1&&z>=25&&z<=51)return 0;
  if(Math.abs(z-11)<=2.5&&x>=21&&x<=43)return 0;
  if(Math.abs(z-16)<=2.1&&x>=24&&x<=42)return 0;
  if(Math.abs(z-12)<=2.4&&x<=-37&&x>=-51)return Math.max(-5.3,terreno(x,z));
  return terreno(x,z);
}

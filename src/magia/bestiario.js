// Reglas de las criaturas, sin gráficos: se pueden probar fuera del navegador.
export const claveCriaturas='qwerty-magia-criaturas-v1';
export const habitantes={
  dragon:{nombre:'Umbraz, dragón de las cumbres',icono:'🐉',x:0,z:-150},
  hipogrifo:{nombre:'Céfiro, el hipogrifo',icono:'🦅',x:50,z:-40},
  aranas:{nombre:'Arañas de luna',icono:'🕷️',lugares:[[70,-70],[75,-54],[52,-68]]},
  centauros:{nombre:'Arce y Sauco, guardianes del bosque',icono:'🏹',lugares:[[58,-42],[65,-63]]},
  fantasmas:{nombre:'Nébula y Don Eco',icono:'👻'},
  fogoncillos:{nombre:'Tizo y Nuez, fogoncillos',icono:'🌰',lugares:[[-5,15],[39,3]]},
  lechuza:{nombre:'Lechuza mensajera',icono:'🦉'}
};
export const secretos=[
  {nombre:'Cofre del embarcadero',x:-43,z:12,pista:'Donde termina la madera y empieza el lago dejé mi primera estrella.'},
  {nombre:'Cofre del viaducto',x:1.6,z:46,pista:'Cruza el puente de piedra hacia el sur. Al final, junto al borde, duerme otra.'},
  {nombre:'Cofre de la aldea',x:4,z:-64,pista:'La última espera frente a los tejados de la aldea, al norte de todo.'}
];
export const todos=(1<<secretos.length)-1;
export const cartas=[
  {remite:'Guardabosques',titulo:'Un amigo con alas',texto:'Céfiro, el hipogrifo, descansa en el claro del bosque. Acércate caminando, salúdalo y espera su reverencia. Si confía en ti, te dejará montar.',
    objetivo:'Gánate la confianza de Céfiro',destino:'hipogrifo',lista:e=>e.vinculo>=2},
  {remite:'Archivo del castillo',titulo:'Voces en los muros',texto:'Dos fantasmas atraviesan las paredes del castillo. Cada uno sabe dónde hay un cofre escondido. Escúchalos y encuentra el primero.',
    objetivo:'Escucha a un fantasma y abre un cofre',destino:'fantasma',lista:e=>e.secretos>0},
  {remite:'Arce, guardián',titulo:'El bosque te observa',texto:'Los centauros cuidamos el sendero. Ven a presentarte y no lances hechizos sin motivo.',
    objetivo:'Habla con un centauro en el bosque',destino:'centauro',lista:e=>e.centauro>0},
  {remite:'Sauco, guardián',titulo:'Hilos de luna',texto:'Las arañas se acercan demasiado al sendero. No les hagas daño: un hechizo bien apuntado basta para ahuyentar a tres.',
    objetivo:'Ahuyenta a tres arañas de luna',destino:'arana',lista:e=>e.aranas>=3},
  {remite:'Tizo y Nuez',titulo:'La última estrella',texto:'Los fogoncillos ya encendimos la forja. Reúne los tres cofres de los fantasmas y tendrás una varita única.',
    objetivo:'Encuentra los tres cofres',destino:'fantasma',lista:e=>e.secretos===todos}
];
export const inicial=()=>({vinculo:0,pistas:0,secretos:0,centauro:0,aranas:0,cartas:0});
const topes={vinculo:2,pistas:todos,secretos:todos,centauro:1,aranas:999,cartas:cartas.length};
export function validarCriaturas(d){
  const e=inicial();
  if(d&&typeof d==='object')for(const k in topes)if(Number.isInteger(d[k])&&d[k]>=0&&d[k]<=topes[k])e[k]=d[k];
  e.pistas|=e.secretos;
  return e;
}
export function misionActiva(e){
  const c=cartas[e.cartas-1];
  return c&&!c.lista(e)?c:null;
}
export const esperaCarta=e=>e.cartas<cartas.length&&!misionActiva(e);
export function siguienteSecreto(e){return secretos.findIndex((_,i)=>!(e.pistas&1<<i));}
export function cofreCercano(e,p){
  if(p.y>3||p.y<-6)return -1;
  return secretos.findIndex((s,i)=>e.pistas&1<<i&&!(e.secretos&1<<i)&&Math.hypot(p.x-s.x,p.z-s.z)<2.4);
}
// El hipogrifo pide calma: correr cerca lo espanta mientras no haya confianza.
export function acercarse(vinculo,distancia,velocidad){
  if(vinculo<2&&distancia<6.5&&velocidad>4.4)return 'huye';
  if(distancia<4.2)return velocidad<.5?['saludar','acariciar','montar'][vinculo]:'espera';
  return distancia<11?'atento':'libre';
}
export function conductaArana(d,{vuelo,altura,susto}){
  if(susto>0)return 'huida';
  if(vuelo||altura>3)return 'ronda';
  return d<2.4?'salto':d<11?'caza':'ronda';
}

// --- Dragón
export const cadaCuanto=95,primera=28,duracion=19,territorio=71;
export const invade=p=>p.y>17&&Math.max(Math.abs(p.x),Math.abs(p.z))>territorio;
// Cruza el mapa por encima de quien juega y libra las torres del castillo.
export function pasada(u,centro,angulo,r={}){
  const s=(u*2-1)*245,sen=Math.sin(angulo),cos=Math.cos(angulo),curva=26*Math.sin(u*Math.PI*2);
  r.x=centro.x+sen*s+cos*curva;r.z=centro.z+cos*s-sen*curva;
  const cerca=Math.exp(-((s/92)**2));
  const torres=Math.exp(-((Math.hypot(r.x,r.z+8)/52)**4))*66;
  r.y=Math.max(98-(98-Math.max(34,centro.y+26))*cerca,torres);
  return r;
}
export function guardia(t,r={}){
  const a=t*.085;
  r.x=Math.sin(a)*172;r.z=Math.cos(a)*172;r.y=74+13*Math.sin(t*.21);
  return r;
}

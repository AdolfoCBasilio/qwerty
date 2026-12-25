// Reglas de las criaturas, sin gráficos: se pueden probar fuera del navegador.
export const claveCriaturas='qwerty-magia-criaturas-v1';
export const habitantes={
  dragon:{nombre:'Umbraz, el dragón dormido',icono:'🐉',x:-4,z:96},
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
// Duerme al sur. Despierta si alguien vuela por las orillas del mapa o si le lanzan un hechizo.
export const guarida={x:-4,z:96,giro:Math.PI-.35};
export const territorio=71;
export const invade=(p,piso=0)=>p.y-piso>3&&Math.max(Math.abs(p.x),Math.abs(p.z))>territorio;
// Terreno del castillo: ahí nadie persigue a nadie.
export const refugio={x0:-29,x1:29,z0:-33,z1:28};
export const aSalvo=p=>p.x>refugio.x0&&p.x<refugio.x1&&p.z>refugio.z0&&p.z<refugio.z1;
// Más lento que quien corre (6.4) y más rápido que quien camina (3.2).
export const pasoDragon=5.5,vueloDragon=12.5;
export function siguienteEstado(estado,{molesto=false,volando=false,extremo=false,salvo=false,listo=false,enCasa=false}){
  if(estado==='duerme')return !salvo&&(molesto||volando&&extremo)?'despierta':'duerme';
  if(estado==='despierta')return salvo?'regresa':listo?'persigue':'despierta';
  if(estado==='persigue')return salvo?'regresa':'persigue';
  return !salvo&&(molesto||volando&&extremo)?'persigue':enCasa?'duerme':'regresa';
}
// Edificios que rodea al correr: [x, z, radio].
const estorbos=[[48,57,27],[4,-72,24],[42,-7,16],[61,-36,9]];
export function rodear(q,margen=17){
  for(const [x,z,radio] of estorbos){
    const e=Math.hypot(q.x-x,q.z-z)||1,k=radio+margen*.6;
    if(e<k){q.x=x+(q.x-x)/e*k;q.z=z+(q.z-z)/e*k;}
  }
  const {x0,x1,z0,z1}=refugio,cx=Math.max(x0,Math.min(x1,q.x)),cz=Math.max(z0,Math.min(z1,q.z)),d=Math.hypot(q.x-cx,q.z-cz),m=margen+11;
  if(d<m){
    if(d>.01){q.x=cx+(q.x-cx)/d*m;q.z=cz+(q.z-cz)/d*m;}
    else{const lados=[[q.x-x0,-1,0],[x1-q.x,1,0],[q.z-z0,0,-1],[z1-q.z,0,1]].sort((a,b)=>a[0]-b[0])[0];q.x+=lados[1]*(lados[0]+m);q.z+=lados[2]*(lados[0]+m);}
  }
  return q;
}
// En vuelo libra las torres.
export const librar=(x,z)=>Math.exp(-((Math.hypot(x,z+3)/50)**4))*84;

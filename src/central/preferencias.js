const clave='qwerty-camara-v1';
const opciones=[
  ['sensibilidad','Giro horizontal',15,200,65],
  ['vertical','Giro vertical',15,200,65],
  ['fov','Campo de visión',55,100,70],
  ['balance','Balanceo',0,100,0],
  ['velocidad','Velocidad de vuelo',50,250,100]
];
export function preferencias(){
  let guardadas={};
  try{guardadas=JSON.parse(localStorage.getItem(clave))||{};}catch{}
  guardadas={vertical:guardadas?.sensibilidad,...guardadas};
  return Object.fromEntries(opciones.map(([k,,min,max,v])=>[k,Number.isFinite(guardadas[k])?Math.min(max,Math.max(min,guardadas[k])):v]));
}
export function controlesVista(panel,config){
  for(const [k,n,min,max] of opciones){
    const fila=document.createElement('label');
    fila.innerHTML=n+' <output></output><input type="range" min="'+min+'" max="'+max+'" aria-label="'+n+'">';
    const entrada=fila.querySelector('input'),valor=fila.querySelector('output');
    entrada.dataset.opcion=k;
    entrada.value=config[k];
    const mostrar=()=>valor.value=config[k]+(k==='fov'?'°':'%');
    mostrar();
    entrada.oninput=()=>{
      config[k]=+entrada.value;mostrar();
      try{localStorage.setItem(clave,JSON.stringify(config));}catch{}
    };
    panel.append(fila);
  }
}

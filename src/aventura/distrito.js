export const fusibles=[[-3,6],[3,4]];
export const reactor=[0,-4],taller=[8,-7];
export const progresoValido=n=>[0,1,2,3,7,15].includes(n)?n:0;

export function mision(s,p){
  const fase=s.ciudad;
  const distancia=([x,z])=>Math.hypot(x-p.x,z-p.z);
  let destino,objetivo,texto,cambio,radio=2.6,clic=false;
  if(fase<3){
    const i=fase===1?1:fase===2?0:Number(distancia(fusibles[1])<distancia(fusibles[0]));
    destino=fusibles[i];
    objetivo='Recupera los fusibles · '+(fase?1:0)+'/2';
    texto='Recoger fusible';
    cambio={ciudad:fase|1<<i};
    if(s.equipo&2)radio=4;
  }else if(fase===3){
    destino=reactor;
    objetivo='Repara la central eléctrica';
    texto='Instalar los dos fusibles';
    cambio={ciudad:7};
    radio=3.4;
  }else{
    destino=taller;
    objetivo=fase===7?'Sigue la línea hasta el taller':'Base activa · Distrito recuperado';
    texto=fase===7?'Construir banco de trabajo':'Usar taller y recargar';
    clic=fase===7;
    cambio=clic?{ciudad:15}:null;
  }
  const metros=distancia(destino);
  const accion=metros<=radio&&p.y<2.5?{texto,cambio,clic}:null;
  return {destino,objetivo,accion,metros};
}

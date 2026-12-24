// Las unidades del laboratorio corresponden al lado de un cubo.
export const escalaRobot=.53;
export const alturaRobot=1.8;
export const radioRobot=.30;
export const ojos=1.62;
export const ojosAgachado=1.36;

export function cruzaTecho(antes,ahora,base){
  return antes+alturaRobot<=base+.001 && ahora+alturaRobot>=base;
}

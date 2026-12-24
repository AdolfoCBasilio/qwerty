import * as T from 'three';

// Un solo lugar para la bruma y el revelado de color. Se cambian antes de compilar
// los materiales, así todo el mundo comparte la misma luz sin pases adicionales.
// El sol sigue un arco fijo: basta su ángulo, que viaja en la densidad de la bruma.
export const direccionSol=(ang,v=new T.Vector3())=>v.set(25*Math.cos(ang),Math.max(3,15*Math.sin(ang)),13).normalize();
const C=T.ShaderChunk;
C.fog_pars_vertex=`
#ifdef USE_FOG
  varying vec3 vBruma;
#endif`;
C.fog_vertex=`
#ifdef USE_FOG
  vBruma=transpose(mat3(viewMatrix))*mvPosition.xyz;
#endif`;
C.fog_pars_fragment=`
#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec3 vBruma;
#endif`;
C.fog_fragment=`
#ifdef USE_FOG
  {
    float d=length(vBruma);
    vec3 rayo=vBruma/max(d,.001);
    vec3 luzSol=normalize(vec3(25.*cos(fogDensity),max(3.,15.*sin(fogDensity)),13.));
    // Bruma acumulada en los valles, integrada a lo largo del rayo.
    float alto=cameraPosition.y+9.,k=.032,v=rayo.y*k*d;
    float valle=exp(-max(0.,alto)*k)*(abs(v)>.001?(1.-exp(-v))/v:1.);
    float niebla=1.-exp(-d*(.00135+.0068*min(valle,3.)));
    niebla*=smoothstep(3.,38.,d);
    float haz=pow(max(0.,dot(rayo,luzSol)),5.);
    vec3 tinte=fogColor*mix(vec3(.93,1.,1.08),vec3(1.62,1.24,.82),haz);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,tinte,min(niebla,.95));
  }
#endif`;
// Revelado de cine: contraste suave, sombras frías, luces cálidas y color contenido.
C.tonemapping_pars_fragment=C.tonemapping_pars_fragment.replace(
  /vec3 CustomToneMapping\( vec3 color \) \{[^}]*\}/,
  `vec3 CustomToneMapping( vec3 color ) {
    color*=toneMappingExposure;
    float l=dot(color,vec3(.2126,.7152,.0722));
    color=mix(vec3(l),color,.86);
    color*=mix(vec3(.9,.99,1.1),vec3(1.05,1.,.92),smoothstep(.02,.5,l));
    color=(color*(2.51*color+.06))/(color*(2.43*color+.59)+.14);
    return clamp(color,0.,1.);
  }`);

export function revelar(render){
  render.toneMapping=T.CustomToneMapping;
  render.toneMappingExposure=.8;
}

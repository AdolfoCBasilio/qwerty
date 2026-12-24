import * as T from 'three';

// La capa se deforma desde los hombros. El reverso comparte el mismo tejido.
function crearCapa(padre){
  const tela=new T.PlaneGeometry(1,1,36,24);
  const pos=tela.attributes.position,uv=tela.attributes.uv;
  pos.setUsage(T.DynamicDrawUsage);
  const lienzo=document.createElement('canvas');
  lienzo.width=512;lienzo.height=768;
  const c=lienzo.getContext('2d');
  c.fillStyle='#201f33';c.fillRect(0,0,512,768);
  c.strokeStyle='#922439';c.lineWidth=30;c.strokeRect(0,0,512,768);
  c.strokeStyle='#efbb60';c.lineWidth=4;c.strokeRect(19,0,474,744);
  c.strokeRect(28,0,456,730);
  // Emblema de la torre: una estrella dentro de una órbita.
  c.translate(256,313);
  c.beginPath();c.arc(0,0,64,0,Math.PI*2);c.stroke();
  c.fillStyle='#ffcf79';
  for(const [y,r] of [[0,87],[126,13],[-126,13]]){
    c.beginPath();
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,k=i%2?17:i%4?40:r;
      const d=r<20?(i%2?4:r):k;
      c.lineTo(.76*d*Math.cos(a),y+d*Math.sin(a));
    }
    c.fill();
  }
  const map=new T.CanvasTexture(lienzo);map.colorSpace=T.SRGBColorSpace;
  for(const material of [new T.MeshStandardMaterial({map,side:T.FrontSide}),
    new T.MeshStandardMaterial({color:'#971a39',side:T.BackSide})]){
    const m=new T.Mesh(tela,material);m.frustumCulled=false;padre.add(m);
  }
  return (t,marcha,vuelo)=>{
    for(let i=0;i<pos.count;i++){
      const u=uv.getX(i)*2-1,v=1-uv.getY(i);
      const pliegue=Math.cos(14*u+v*.45*Math.sin(t*3))*.035;
      const onda=Math.sin(t*(3+4*marcha)-v*5+u*3)*v*(.02+marcha*.05+vuelo*.1);
      const x=-u*(.21+.25*v)+onda*.38;
      const y=1.4-v*(1.18-.55*vuelo-.1*marcha)+v*v*(onda+.11*u*u);
      const z=-.124-.23*v+u*u*(.09+.16*v)+pliegue*(.35+v)
        -v*v*(.46*marcha+.84*vuelo)+onda;
      pos.setXYZ(i,x,y,z);
    }
    pos.needsUpdate=true;tela.computeVertexNormals();
  };
}

export function crearMago(){
  const raiz=new T.Group();
  const material=(color,metalness=0)=>new T.MeshStandardMaterial({color,metalness,roughness:.68});
  const negro=material('#232133'),sombra=material('#151320'),vino=material('#8f1834'),
    oro=material('#edb750',.42),piel=material('#c98961'),pelo=material('#4b251e'),
    cobre=material('#713c28'),cuero=material('#452936'),camisa=material('#f4dec4');
  const esfera=new T.SphereGeometry(1,20,14);
  function poner(padre,obj,x,y,z){
    padre.add(obj);obj.position.set(x,y,z);return obj;
  }
  const grupo=(padre,...p)=>poner(padre,new T.Group(),...p);
  function oval(padre,m,x,y,z,a,b,d){
    const o=poner(padre,new T.Mesh(esfera,m),x,y,z);
    o.scale.set(a,b,d);return o;
  }
  function tubo(padre,m,y,a,b,h,prof=1){
    const o=poner(padre,new T.Mesh(new T.CylinderGeometry(a,b,h,16),m),0,y,0);
    o.scale.z=prof;return o;
  }
  const cuerpo=grupo(raiz,0,0,0),cabeza=grupo(cuerpo,0,1.61,0);
  tubo(cuerpo,negro,1.12,.221,.17,.49,.7);
  tubo(cuerpo,negro,.68,.17,.28,.46,.78);
  tubo(cuerpo,cuero,.918,.184,.184,.074,.72);
  oval(cuerpo,oro,0,.92,.135,.045,.034,.014);
  oval(cuerpo,camisa,0,1.26,.136,.104,.135,.024);
  tubo(cuerpo,piel,1.416,.084,.09,.17);
  oval(cabeza,piel,0,0,0,.174,.21,.175);
  oval(cabeza,pelo,0,.078,-.034,.199,.191,.203);
  oval(cabeza,piel,0,-.034,.17,.022,.029,.024);
  oval(cabeza,cuero,0,-.094,.154,.034,.007,.006);
  for(let i=0;i<15;i++){
    const a=i*Math.PI*2/15;
    oval(cabeza,i%3?pelo:cobre,Math.sin(a)*.153,.06+.072*Math.cos(a),Math.cos(a)*.155-.021,
      .065,.116+.019*Math.sin(i*8),.068).rotation.z=-.3;
  }
  for(let i=0;i<5;i++)
    oval(cabeza,i%2?pelo:cobre,.055*i-.112,.173+.028*Math.sin(i),.112,.06,.101,.075).rotation.z=-.7;
  const piernas=[],brazos=[];
  for(const s of [-1,1]){
    oval(cabeza,piel,s*.169,-.028,0,.036,.048,.026);
    oval(cabeza,sombra,s*.068,-.008,.161,.017,.027,.009);
    oval(cabeza,camisa,s*.068-.004,0,.17,.005,.007,.004);
    oval(cabeza,pelo,s*.07,.037,.157,.036,.008,.009).rotation.z=s*.14;
    const pierna=grupo(cuerpo,s*.104,.82,0);
    tubo(pierna,sombra,-.196,.092,.073,.405);
    const rodilla=grupo(pierna,0,-.39,0);
    tubo(rodilla,cuero,-.183,.078,.068,.35);
    tubo(rodilla,oro,-.071,.08,.08,.018);
    oval(rodilla,cuero,0,-.351,.044,.081,.077,.141);
    piernas.push({s,pierna,rodilla});
    const brazo=grupo(cuerpo,s*.215,1.317,0);
    oval(brazo,negro,0,0,0,.093,.094,.095);
    tubo(brazo,negro,-.131,.093,.079,.27);
    const codo=grupo(brazo,0,-.258,0);
    tubo(codo,negro,-.115,.08,.119,.245);
    tubo(codo,vino,-.225,.12,.122,.048);
    tubo(codo,oro,-.202,.119,.119,.012);
    oval(codo,piel,0,-.286,0,.056,.076,.057);
    brazos.push({s,brazo,codo});
  }
  const mano=grupo(brazos[0].codo,0,-.29,0);
  const capa=crearCapa(cuerpo);
  oval(cuerpo,vino,0,1.315,-.16,.231,.102,.116);
  oval(cuerpo,vino,0,1.24,-.18,.147,.109,.082);
  tubo(cuerpo,vino,1.397,.157,.206,.105,.9);
  tubo(cuerpo,oro,1.392,.186,.193,.018,.9);
  oval(cuerpo,oro,0,1.342,.18,.032,.034,.014);
  let paso=0,ritmo=0,montado=0,gesto=0;
  function animar(t,dt,vel,aire,vuelo){
    ritmo=T.MathUtils.damp(ritmo,aire?0:Math.min(1,vel/3),13,dt);
    montado=T.MathUtils.damp(montado,Number(vuelo),10,dt);
    gesto=Math.max(0,gesto-dt*2.3);
    const pulso=Math.sin(gesto*Math.PI);
    paso+=dt*(5+vel*1.76);
    cuerpo.position.y=.004*Math.sin(t*3)+ritmo*.028*Math.abs(Math.cos(paso));
    cabeza.rotation.y=.06*Math.sin(t*1.55);
    cabeza.rotation.x=-.11*pulso;
    for(const {s,pierna,rodilla} of piernas){
      const andar=s*Math.sin(paso)*ritmo;
      pierna.rotation.x=andar*.56-montado*1.07-(aire&&!vuelo?.32:0);
      pierna.rotation.z=s*(.04+.26*montado);
      rodilla.rotation.x=Math.max(0,s*Math.cos(paso))*.7*ritmo+montado*1.52+(aire&&!vuelo?.71:0);
    }
    for(const {s,brazo,codo} of brazos){
      const lanza=s<0;
      brazo.rotation.z=s*(.155+.095*ritmo+.13*pulso);
      brazo.rotation.x=lanza?-.36-.74*pulso-.13*montado:-.49*Math.sin(paso)*ritmo-.64*montado;
      codo.rotation.x=lanza?-.9-.15*pulso:-.22-.47*montado;
    }
    capa(t,ritmo,montado);
  }
  return {raiz,mano,animar,lanzar(){gesto=1;}};
}

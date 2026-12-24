"""Regenerar con Python 3.11, bpy==4.5.3 y numpy<2, o Blender 4.5 -b -P arte/ribera.py."""
from pathlib import Path
from random import Random
from math import sin, cos, tau
import bpy
from mathutils import Vector as V

rng = Random(381)
r = rng.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
destino = Path(__file__).resolve().parents[1] / 'assets/magia/ribera.glb'
destino.parent.mkdir(exist_ok=True, parents=True)
verts, caras, tonos = [], [], []


def punto(p, tono, factor=1):
    verts.append(tuple(p))
    tonos.append([min(1, c * factor) for c in tono] + [1])
    return len(verts)-1


def exportar(nombre):
    mesh = bpy.data.meshes.new(nombre)
    mesh.from_pydata(verts, [], caras)
    if nombre.startswith('Copa'):
        uv = mesh.uv_layers.new()
        for loop in mesh.loops:
            uv.data[loop.index].uv = [(0,0),(1,0),(1,1),(0,1)][loop.vertex_index % 4]
    color = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
    for dato, tono in zip(color.data, tonos):
        dato.color = tono
    obj = bpy.data.objects.new(nombre, mesh)
    bpy.context.collection.objects.link(obj)
    verts.clear()
    tonos.clear()
    caras.clear()


def tira(a, b, n):
    for i in range(n):
        j = (i+1) % n
        caras.append((a+i, a+j, b+j, b+i))


def tallo(a, b, radio, tono, n=5):
    base = len(verts)
    rot = (b-a).to_track_quat('Z', 'Y')
    for centro, escala in ((a, 1), (b, .64)):
        for i in range(n):
            t = tau*i/n
            punto(centro + rot @ V((cos(t), sin(t), 0))*radio*escala, tono, .8+.2*cos(t))
    tira(base, base+n, n)


def volumen(centro, escala, tono, n=8, musgo=False):
    for j, (z, ancho) in enumerate([(-1,.4),(-.4,1),(.44,.91),(.92,.52),(1,0)]):
        base = len(verts)
        for i in range(n):
            t = tau*(i+j*.16)/n
            s = ancho*r(.83,1.17)
            v = V((s*cos(t)*escala[0],s*sin(t)*escala[1],z*escala[2]))
            c = (.15,.22,.038) if musgo and j>=2 and rng.random()<.8 else tono
            punto(centro+v,c,(.65+.32*z)*r(.78,1.28))
        if j:
            tira(base-n,base,n)


for i in range(9):
    t = i*2.4
    eje = V((cos(t),sin(t),0))
    lado = V((-sin(t),cos(t),0))
    largo = r(.54,.95)
    def curva(u):
        return eje*largo*u+V((0,0,largo*(1.95*u-1.43*u*u)))
    for j in range(1,10):
        u = j/10
        a = curva(u)
        tallo(curva(u-.1),a,.007,(.21,.34,.045),3)
        for signo in [-1,1]:
            b = a+lado*signo*largo*.22*(1-u**2)+eje*.105
            centro = a.lerp(b,.52)+V((0,0,.028))
            k = len(verts)
            for v,s in [(a,.42),(centro-eje*.034,.83),(b,1),(centro+eje*.034,.74)]:
                punto(v,(.14,.36,.03),s*(.6+u))
            caras.append((k,k+1,k+2,k+3))
exportar('Helecho')

for i in range(38):
    t = i*2.4
    q = V((cos(t),sin(t),0))
    a = q*r(0,.26)
    b = a+q*r(.05,.23)+V((0,0,r(.14,.52)))
    k = len(verts)
    for p, f in [(a,.22),(a+V((.035,.025,0)),.3),(b,1.4)]:
        punto(p,(.21,.33,.049),f)
    caras.append((k,k+1,k+2))
exportar('Hierba')
for i in range(4):
    a = V((r(-.21,.21),r(-.18,.18),0))
    b = a+V((r(-.12,.12),0,r(.42,.95)))
    tallo(a,b,.013,(.12,.25,.056))
    for j in range(7):
        v = b+V((.047*cos(j*2.4),.047*sin(j*2.4),-.05*j))
        volumen(v,(.047,.047,.064),(.51,.19,.83),5)
exportar('Dedalera')
volumen(V((0,0,.08)),(.76,.61,.55),(.23,.19,.16),11,True)
exportar('Roca')

def hoja(origen, t, largo, tono, subida):
    eje = V((cos(t), sin(t), subida))*largo
    lado = V((-sin(t), cos(t), .19))*largo*.36
    medio = origen+eje*.47
    k = len(verts)
    for p, luz in [(origen,.48),(medio+lado,.91),(origen+eje,1.25),(medio-lado,.75)]:
        punto(p,tono,luz)
    caras.append((k,k+1,k+2,k+3))


for especie in ('Roble','Abedul'):
    brotes = []
    claro = especie=='Abedul'
    madera = (.53,.45,.34) if claro else (.125,.053,.028)
    radio = .23 if claro else .41
    for i in range(9):
        a = i*2.4
        d = V((cos(a),sin(a),0))
        tallo(V((0,0,.37)),d*r(.82,1.52)+V((0,0,-.12)),radio*.46,(.076,.13,.021) if i%3 else madera)
    base = V((0,0,-.24))
    for j in range(6):
        b = V((.18*sin(j),.14*cos(j),1.2*(j+1)))
        tallo(base,b,radio,madera,11)
        for k in range(11):
            t = k*tau/11
            offset = V((cos(t),sin(t),0))*radio
            color = (.096,.15,.024) if j==0 and k%3 else (.062,.03,.018)
            if claro:
                v = base.lerp(b,r(.17,.87))+offset*.78
                tallo(v,v+V((-sin(t),cos(t),.11))*.15,.024,color)
            else:
                tallo(base+offset*.91,b+offset*.64,.04,color)
        radio *= .75
        base = b
        if j<2:
            continue
        for i in range(4):
            t = i*2.4+j
            longitud = (7-j)*r(.35,.61)*(.65 if claro else 1)
            extremo = b+V((cos(t)*longitud,sin(t)*longitud,r(.36,1.12)))
            codo = b.lerp(extremo,.53)+V((.14,-.08,-.29))
            tallo(b,codo,.119,madera)
            tallo(codo,extremo,.081,madera)
            for k in range(4):
                a = t+k*2.4
                punta = extremo+V((cos(a)*.7,sin(a)*.7,r(-.31,.81)))
                tallo(extremo,punta,.042,madera)
                brotes.append((punta,a))
    exportar(especie)
    # Abanicos de hojas con una base oscura y puntas iluminadas.
    for origen,angulo in brotes:
        for i in range(3):
            t = angulo+i*2.1
            ancho = r(.56,.84) if claro else r(.73,1.03)
            lateral = V((-sin(t),cos(t),r(-.32,.32)))*ancho
            direccion = V((cos(t),sin(t),r(-.9,1.85))).normalized()*ancho*1.94
            a = origen-direccion*.31
            tono = (.31,.49,.071) if claro else (.135,.327,.044)
            brillo = (.45+origen.z*.09)*r(.76,1.19)
            k = len(verts)
            for v,luz in [(a-lateral,.41),(a+lateral,.51),(a+direccion+lateral,1.33),(a+direccion-lateral,1.13)]:
                punto(v,tono,brillo*luz)
            caras.append((k,k+1,k+2,k+3))
    exportar('Copa'+especie)

for i in range(5):
    t = i*2.4
    b = V((.18*cos(t),.18*sin(t),r(.28,.61)))
    tallo(V((0,0,0)),b,.012,(.08,.21,.025))
    for j in range(8):
        hoja(b,j*tau/8,.086,(.96,.86,.59),.17)
    volumen(b,(.035,.035,.04),(.98,.44,.025),5)
exportar('Margarita')
for i in range(7):
    hoja(V((r(-.32,.32),r(-.26,.26),.013)),i*2.4,r(.09,.22),(.59,r(.13,.35),.032),.06)
exportar('Hojarasca')
for i in range(3):
    a = V((0,0,-.025))
    for j in range(4):
        b = V(((j+1)*.31,.14*sin(j*2)+i*j*.081,.034-j*.024))
        tallo(a,b,.086-j*.018,(.17,.078,.031))
        a = b
exportar('Raiz')
bpy.ops.export_scene.gltf(filepath=str(destino),export_format='GLB',export_vertex_color='ACTIVE',export_normals=False)

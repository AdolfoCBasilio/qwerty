"""Forja de criaturas realistas: esculpe volúmenes, les talla relieve y los viste de plumas, pelo o púas.

Medidas como en el juego (x a su izquierda, y arriba, z al frente). Blender solo se usa para aligerar mallas.
"""
import json
import struct
from math import comb, cos, pi, sin, tau
import bpy
import numpy as np
from mathutils.kdtree import KDTree
from taller import Molde, SALIDA, lineal, red_superficie

LADOS = ((1, 'I'), (-1, 'D'))
V = lambda *a: np.array(a, float)
uno = lambda q: q / (np.linalg.norm(q, axis=-1, keepdims=True) + 1e-12)
paso = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mixto = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]


# ---------- Ruido suave y repetible ----------
_red = np.random.default_rng(11).random((32, 32, 32)).astype('f')


def ruido(p, fr=1., octavas=3, semilla=0):
    """Entre -1 y 1."""
    r, a, s = 0, 1, 0
    for o in range(octavas):
        q = np.asarray(p) * fr * 2 ** o + semilla * 7.3 + o * 3.1
        i = np.floor(q).astype(int)
        f = q - i
        f = f * f * (3 - 2 * f)
        e = 0
        for k in range(8):
            b = np.array([k & 1, k >> 1 & 1, k >> 2])
            j = (i + b) % 32
            e = e + _red[j[..., 0], j[..., 1], j[..., 2]] * np.prod(np.where(b, f, 1 - f), -1)
        r, s, a = r + a * (e * 2 - 1), s + a, a * .5
    return r / s * 1.6


def celdas(p, fr):
    """Distancia al borde de placas irregulares: 0 en la grieta, 1 en el centro."""
    q = np.asarray(p) * fr
    i = np.floor(q).astype(int)
    d1 = np.full(len(q), 9.)
    d2 = d1.copy()
    for k in range(27):
        b = np.array([k % 3 - 1, k // 3 % 3 - 1, k // 9 - 1])
        j = (i + b) % 32
        c = i + b + .15 + .7 * np.stack([_red[j[:, 0], j[:, 1], j[:, 2]], _red[j[:, 1], j[:, 2], j[:, 0]], _red[j[:, 2], j[:, 0], j[:, 1]]], -1)
        d = np.linalg.norm(q - c, axis=1)
        m = d < d1
        d2 = np.where(m, d1, np.minimum(d2, d))
        d1 = np.where(m, d, d1)
    return np.clip((d2 - d1) * 1.7, 0, 1)


def normales(v, tri):
    c = np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]])
    n = np.zeros_like(v)
    for k in range(3):
        np.add.at(n, tri[:, k], c)
    return uno(n)


def curva(puntos, n):
    """Catmull-Rom por los puntos dados."""
    p = np.asarray(puntos, float)
    p = np.r_[[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]
    t = np.linspace(0, len(p) - 3 - 1e-9, n)
    i = t.astype(int)
    f = (t - i)[:, None]
    a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)


def mezclar(molde, p):
    d = None
    for z in molde.piezas:
        e = molde.distancia(p, z)
        if d is None:
            d = e
        else:
            h = np.maximum(z[7] - np.abs(d - e), 0) / z[7]
            d = np.minimum(d, e) - h * h * z[7] / 4
    return d


def aligerar(v, tri, objetivo):
    if len(tri) <= objetivo:
        return v, tri
    m = bpy.data.meshes.new('m')
    m.from_pydata(v.tolist(), [], tri.tolist())
    o = bpy.data.objects.new('m', m)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    q = o.modifiers.new('r', 'DECIMATE')
    q.ratio = objetivo / len(tri)
    bpy.ops.object.modifier_apply(modifier='r')
    m = o.data
    m.calc_loop_triangles()
    nv = np.empty(len(m.vertices) * 3, 'f')
    m.vertices.foreach_get('co', nv)
    nt = np.empty(len(m.loop_triangles) * 3, 'i')
    m.loop_triangles.foreach_get('vertices', nt)
    bpy.data.objects.remove(o)
    return nv.reshape(-1, 3).astype(float), nt.reshape(-1, 3)


def aligerar_piel(m, objetivo):
    """Aligera una pieza con dibujo (uv): suelda las costuras para que no se abran y luego recupera color y pesos."""
    _, primero, junta = np.unique(np.round(m['v'], 5), axis=0, return_index=True, return_inverse=True)
    t = junta.reshape(-1)[m['tri']]
    bien = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0])
    tri, t = m['tri'][bien], t[bien]
    malla = bpy.data.meshes.new('m')
    malla.from_pydata(m['v'][primero].tolist(), [], t.tolist())
    malla.uv_layers.new(name='uv').data.foreach_set('uv', m['uv'][tri.ravel()].astype('f').ravel())
    o = bpy.data.objects.new('m', malla)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.modifiers.new('r', 'DECIMATE').ratio = objetivo / len(t)
    bpy.ops.object.modifier_apply(modifier='r')
    malla = o.data
    malla.calc_loop_triangles()
    v, L = np.empty(len(malla.vertices) * 3, 'f'), np.empty(len(malla.loop_triangles) * 3, 'i')
    malla.vertices.foreach_get('co', v)
    malla.loop_triangles.foreach_get('loops', L)
    lv, lu = np.empty(len(malla.loops), 'i'), np.empty(len(malla.loops) * 2, 'f')
    malla.loops.foreach_get('vertex_index', lv)
    malla.uv_layers[0].data.foreach_get('uv', lu)
    bpy.data.objects.remove(o)
    v = v.reshape(-1, 3).astype(float)
    par, inv = np.unique(np.c_[lv[L], np.round(lu.reshape(-1, 2)[L], 5)], axis=0, return_inverse=True)
    a = par[:, 0].astype(int)
    i = cercanos(m['v'], v)[a]
    return dict(v=v[a], n=m['n'][i], tri=inv.reshape(-1, 3), c=m['c'][i], uv=par[:, 1:], w={h: x[i] for h, x in m['w'].items()})


def cercanos(a, b):
    kd = KDTree(len(a))
    for i, q in enumerate(a):
        kd.insert(q, i)
    kd.balance()
    return np.array([kd.find(q)[1] for q in b])


# ---------- Piezas: diccionarios con v, n, tri, c, uv y pesos ----------
def fundir(molde, voxel, objetivo, suavidad=.05, talla=None, color=None, sombra=.75, radio=.1):
    """Barro continuo. talla(v, n) devuelve cuánto sale o se hunde cada punto; color(v, n, tono, hueco) lo pinta."""
    v, caras = molde.malla(voxel)
    caras = np.array(caras)
    tri = np.r_[caras[:, [0, 1, 2]], caras[:, [0, 2, 3]]]
    n = normales(v, tri)
    base = v
    if talla:
        v = v + n * np.asarray(talla(v, n))[:, None]
        n = normales(v, tri)
    # Hueco: cuánto se hunde un punto respecto a sus vecinos, para oscurecer pliegues y aclarar crestas.
    ar = np.r_[tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]
    hueco = np.einsum('ij,ij->i', v, n)
    s, k = np.zeros_like(v), np.zeros(len(v))
    for a, b in ((0, 1), (1, 0)):
        np.add.at(s, ar[:, a], v[ar[:, b]])
        np.add.at(k, ar[:, a], 1)
    hueco = np.einsum('ij,ij->i', s / k[:, None] - v, n) / voxel
    nv, nt = aligerar(v, tri, objetivo)
    i = cercanos(v, nv)
    nn, b, hueco = n[i], base[i], np.clip(hueco[i] * 2.2, -1, 1)
    huesos, w, tono = molde.pesos(b, suavidad)
    luz = np.ones(len(nv))
    for r in (.35, 1, 2.4):
        luz *= .55 + .45 * np.clip(mezclar(molde, b + nn * radio * r) / (radio * r), 0, 1)
    luz = 1 - sombra * (1 - luz) * (1.1 - .4 * nn[:, 1])
    if color:
        tono = color(nv, nn, tono, hueco)
    tono = tono * luz[:, None] * (1 - .35 * hueco)[:, None]
    return dict(v=nv, n=nn, tri=nt, c=np.clip(tono, 0, 1), uv=None, w={h: w[:, j] for j, h in enumerate(huesos)})


def color(c):
    return lineal(c) if isinstance(c, str) else np.asarray(c, float)


def tubo(puntos, radios, tono, hueso, lados=8, pasos=16, punta=None, anillos=0, hondo=.12, plano=1., normal=(0, 1, .01), cierra=True):
    """Cuerno, garra, raíz o hueso: sigue una curva; radios se interpola. anillos talla costillas."""
    p = curva(puntos, pasos)
    t = np.linspace(0, 1, pasos)
    r = np.interp(t, np.linspace(0, 1, len(radios)), radios)
    d = uno(np.gradient(p, axis=0))
    u = uno(np.cross(d, normal))
    for i in range(1, pasos):                        # marco sin torsiones
        u[i] = uno(u[i - 1] - (u[i - 1] @ d[i]) * d[i])
    w = np.cross(d, u)
    a = np.arange(lados + 1) * tau / lados
    if anillos:
        r = r * (1 - hondo * (.5 + .5 * np.cos(t * anillos * tau)) ** 2)
    off = u[:, None] * np.cos(a)[None, :, None] + w[:, None] * np.sin(a)[None, :, None] * plano
    v = (p[:, None] + off * r[:, None, None]).reshape(-1, 3)
    m = lados + 1
    tri = []
    for i in range(pasos - 1):
        for j in range(lados):
            q = i * m + j
            tri += [(q, q + 1, q + m + 1), (q, q + m + 1, q + m)]
    n = uno((u[:, None] * np.cos(a)[None, :, None] * plano + w[:, None] * np.sin(a)[None, :, None]).reshape(-1, 3))
    c = np.repeat(mixto(color(tono), color(punta if punta is not None else tono), t), m, 0)
    if anillos:
        c = c * np.repeat(.62 + .38 * (.5 - .5 * np.cos(t * anillos * tau)), m)[:, None]
    tri = np.array(tri)
    if np.einsum('ij,ij->i', normales(v, tri), n).mean() < 0:
        tri = tri[:, ::-1]
    T = np.repeat(t, m)
    pesos = {h: np.interp(T, *q) if isinstance(q, tuple) else np.full(len(v), q) for h, q in ({hueso: 1.} if isinstance(hueso, str) else hueso).items()}
    return dict(v=v, n=n, tri=tri, c=c, uv=np.c_[np.tile(a / tau, pasos), T], w=pesos)


def bola(c, r, tono, hueso, lados=16, aros=10, mira=None, corte=pi):
    """Esfera u óvalo. Con mira, el polo apunta hacia ahí y corte deja solo un casquete (iris, párpado)."""
    r = np.broadcast_to(np.asarray(r, float), 3)
    A, B = np.meshgrid(np.linspace(0, corte, aros + 1), np.arange(lados + 1) * tau / lados, indexing='ij')
    q = np.stack([np.sin(A) * np.sin(B), np.cos(A), np.sin(A) * np.cos(B)], -1).reshape(-1, 3)
    if mira is not None:
        z = uno(V(*mira))
        x = uno(np.cross([0, 1, .001], z))
        q = q[:, :1] * x + q[:, 1:2] * z + q[:, 2:] * np.cross(x, z)
    m, tri = lados + 1, []
    for i in range(aros):
        for j in range(lados):
            k = i * m + j
            tri += [(k, k + m, k + m + 1), (k, k + m + 1, k + 1)]
    tri, v = np.array(tri), q * r + c
    if np.einsum('ij,ij->i', normales(v, tri), q).mean() < 0:
        tri = tri[:, ::-1]
    return dict(v=v, n=uno(q / r), tri=tri, c=np.tile(color(tono), (len(v), 1)), uv=np.c_[(B / tau).ravel(), (A / corte).ravel()], w={hueso: np.ones(len(v))})


def tarjeta(puntos, ancho, normal, tono, hueso, celda=0, punta=None, pasos=4, perfil=(1, 1), n=None, comba=0., volteo=False, raiz=.55):
    """Tira que lleva una pluma o un mechón dibujado. celda elige el dibujo del atlas (cuatro columnas)."""
    p = curva(puntos, pasos) if len(puntos) > 2 else np.linspace(puntos[0], puntos[1], pasos)
    d = uno(np.gradient(p, axis=0))
    u = uno(np.cross(d, normal))
    t = np.linspace(0, 1, pasos)
    a = ancho * np.interp(t, np.linspace(0, 1, len(perfil)), perfil)
    x = (-1, 0, 1) if comba else (-1, 1)
    k = len(x)
    w = uno(np.cross(u, d))
    v = np.concatenate([[p[i] + u[i] * a[i] * j - w[i] * comba * abs(j) * a[i] for j in x] for i in range(pasos)])
    tri = []
    for i in range(pasos - 1):
        for j in range(k - 1):
            q = i * k + j
            tri += [(q, q + 1, q + k + 1), (q, q + k + 1, q + k)]
    g = np.repeat(w, k, 0)
    nn = uno(g * .35 + np.asarray(n)) if n is not None else g
    if n is not None and (g @ np.asarray(n)).mean() < 0:
        nn = uno(-g * .35 + np.asarray(n))
    U = [(celda + .5 + (.49 * j * (-1 if volteo else 1))) / 4 for j in x]
    T = np.repeat(t, k)
    pesos = {h: np.interp(T, *q) if isinstance(q, tuple) else np.full(len(v), q) for h, q in ({hueso: 1.} if isinstance(hueso, str) else hueso).items()}
    return dict(v=v, n=nn, tri=np.array(tri), c=mixto(color(tono), color(punta if punta is not None else tono), T) * (raiz + (1 - raiz) * paso(0, .55, T))[:, None], uv=np.c_[np.tile(U, pasos), T * .98 + .01], w=pesos)


def sembrar(m, separacion, donde, rng, tope=9000):
    """Puntos repartidos sobre una pieza, sin amontonarse. donde(v, n) da la probabilidad de 0 a 1."""
    v, tri = m['v'], m['tri']
    a = np.linalg.norm(np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]]), axis=1)
    g = np.asarray(donde(v[tri].mean(1), m['n'][tri].mean(1)), float)
    a = a * (g > 0)
    cuantos = int(min(tope * 6, a.sum() / 2 / separacion ** 2 * 5))
    f = rng.choice(len(tri), cuantos, p=a / a.sum())
    b = rng.dirichlet((1, 1, 1), cuantos)
    p, q = np.einsum('ij,ijk->ik', b, v[tri[f]]), {}
    ok = []
    for i in np.flatnonzero(rng.random(cuantos) < g[f]):
        k = tuple(np.floor(p[i] / separacion).astype(int))
        if any(np.sum((p[i] - p[j]) ** 2) < separacion ** 2 for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) for j in q.get((k[0] + x, k[1] + y, k[2] + z), ())):
            continue
        q.setdefault(k, []).append(i)
        ok.append(i)
    ok = np.array(ok[:tope])
    lleva = lambda x: np.einsum('ij,ij...->i...', b[ok], x[tri[f[ok]]])
    return p[ok], uno(lleva(m['n'])), lleva(m['c']), {h: lleva(w) for h, w in m['w'].items()}


def unir(*piezas):
    piezas = [q for p in piezas for q in (p if isinstance(p, list) else [p])]
    huesos = sorted({h for p in piezas for h in p['w']})
    k, tri = 0, []
    for p in piezas:
        tri.append(p['tri'] + k)
        k += len(p['v'])
    return dict(v=np.concatenate([p['v'] for p in piezas]), n=np.concatenate([p['n'] for p in piezas]), c=np.concatenate([p['c'] for p in piezas]),
                uv=None if any(p['uv'] is None for p in piezas) else np.concatenate([p['uv'] for p in piezas]), tri=np.concatenate(tri),
                w={h: np.concatenate([p['w'].get(h, np.zeros(len(p['v']))) for p in piezas]) for h in huesos})


# ---------- Salida ----------
class Fiera:
    def __init__(self, nombre):
        self.nombre, self.huesos, self.mallas = nombre, {}, []
        bpy.ops.wm.read_factory_settings(use_empty=True)

    def hueso(self, n, pos, padre=None):
        self.huesos[n] = (V(*pos), padre)
        return self

    def malla(self, nombre, material, *piezas):
        m = unir(*piezas)
        faltan = set(m['w']) - set(self.huesos)
        assert not faltan, (nombre, faltan)
        self.mallas.append(dict(m, nombre=nombre, material=material))
        return m

    def exportar(self, ruta=None):
        ruta = ruta or SALIDA / f'{self.nombre}.glb'
        j = dict(asset={'version': '2.0', 'generator': 'arte/forja.py'}, scene=0, scenes=[], nodes=[], meshes=[], materials=[], skins=[], accessors=[], bufferViews=[],
                 extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'])
        bina = bytearray()

        def acc(x, comp, tipo, norma=False, limites=False, ancho=None, destino=34962):
            b = x.tobytes()
            j['bufferViews'].append(dict(buffer=0, byteOffset=len(bina), byteLength=len(b), **({'byteStride': ancho} if ancho else {}), **({'target': destino} if destino else {})))
            bina.extend(b + bytes(-len(b) % 4))
            a = dict(bufferView=len(j['bufferViews']) - 1, componentType=comp, count=len(x), type=tipo)
            if norma:
                a['normalized'] = True
            if limites:
                a.update(min=x.min(0).tolist(), max=x.max(0).tolist())
            j['accessors'].append(a)
            return len(j['accessors']) - 1
        nombres = list(self.huesos)
        ids = {h: i for i, h in enumerate(nombres)}
        for h, (p, padre) in self.huesos.items():
            hijos = [ids[x] for x in nombres if self.huesos[x][1] == h]
            j['nodes'].append(dict(name=h, translation=(p - (self.huesos[padre][0] if padre else 0)).tolist(), **({'children': hijos} if hijos else {})))
        ibm = np.tile(np.eye(4, dtype='<f4').ravel(), (len(nombres), 1))
        ibm[:, 12:15] = [-self.huesos[h][0] for h in nombres]
        j['skins'] = [dict(joints=list(range(len(nombres))), inverseBindMatrices=acc(ibm, 5126, 'MAT4', destino=None))]
        mats, total = {}, 0
        for m in self.mallas:
            if m['material'] not in mats:
                mats[m['material']] = len(mats)
                j['materials'].append(dict(name=m['material']))
            W = np.stack([m['w'].get(h, np.zeros(len(m['v']))) for h in nombres], 1)
            k = np.argsort(-W, 1)[:, :4]
            x = np.take_along_axis(W, k, 1)
            x = np.round(x / x.sum(1, keepdims=True) * 255).astype(int)
            x[:, 0] += 255 - x.sum(1)
            k[x == 0] = 0
            N = len(m['v'])
            at = dict(POSITION=acc(m['v'].astype('<f4'), 5126, 'VEC3', limites=True),
                      NORMAL=acc(np.c_[np.round(m['n'] * 127).astype('i1'), np.zeros(N, 'i1')], 5120, 'VEC3', True, ancho=4),
                      COLOR_0=acc(np.round(np.c_[np.clip(m['c'], 0, 1), np.ones(N)] * 255).astype('u1'), 5121, 'VEC4', True),
                      JOINTS_0=acc(k.astype('u1'), 5121, 'VEC4'), WEIGHTS_0=acc(x.astype('u1'), 5121, 'VEC4', True))
            if m['uv'] is not None:
                at['TEXCOORD_0'] = acc(np.round(np.clip(m['uv'], 0, 1) * 65535).astype('<u2'), 5123, 'VEC2', True)
            t = m['tri'].ravel()
            ind = acc(t.astype('<u2'), 5123, 'SCALAR', destino=34963) if N < 65536 else acc(t.astype('<u4'), 5125, 'SCALAR', destino=34963)
            j['meshes'].append(dict(name=m['nombre'], primitives=[dict(attributes=at, indices=ind, material=mats[m['material']])]))
            j['nodes'].append(dict(name=m['nombre'], mesh=len(j['meshes']) - 1, skin=0))
            total += len(m['tri'])
        n = len(nombres)
        j['scenes'] = [dict(nodes=[i for i, h in enumerate(nombres) if self.huesos[h][1] is None] + list(range(n, len(j['nodes']))))]
        j['buffers'] = [dict(byteLength=len(bina))]
        t = json.dumps(j, separators=(',', ':')).encode()
        t += b' ' * (-len(t) % 4)
        ruta.write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(bina)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(bina), b'BIN\0') + bytes(bina))
        print(f"{self.nombre}: {total} triángulos, {n} huesos, {ruta.stat().st_size // 1024} KB · " + ' '.join(f"{m['nombre']} {len(m['tri'])}" for m in self.mallas), flush=True)


# ---------- Patas y cuerpo de caballo, para Céfiro y los centauros ----------
def pata_caballo(m, c, x, z, trasera, l, padre, tono, bajo, casco, g=1.):
    """Pata con sus músculos, corvejón o rodilla, tendón, menudillo y casco. Devuelve el casco. g engrosa la caña."""
    s = 1 if x > 0 else -1
    n = ('pt' if trasera else 'pd') + l
    if trasera:
        q = [(x, 1.2, z), (x * 1.08, .86, z + .1), (x, .56, z - .16), (x, .17, z - .1), (x, .055, z - .03)]
        m.hueso(n + '1', q[0], padre).hueso(n + '2', q[1], n + '1').hueso(n + '3', q[2], n + '2')
        a, b, d = n + '1', n + '2', n + '3'
        c.oval((x * .92, 1.12, z - .02), (.135, .24, .21), tono, a, giro=(-.25, 0, 0), k=.1)
        c.oval((x * 1.02, .98, z - .1), (.1, .2, .13), tono, a, giro=(.2, 0, 0), k=.07)
        c.huso(q[0], q[1], .16, .105, tono, a, k=.08)
        c.oval((x * 1.08, .87, z + .095), (.07, .085, .07), tono, b, k=.05)
        c.huso((x * 1.06, .85, z + .06), (x * 1.0, .62, z - .1), .1 * g, .055 * g, tono, b, k=.05)
        c.huso((x * 1.02, .8, z - .03), (x, .6, z - .19), .062 * g, .026 * g, tono, b, k=.04)
        c.oval((x, .565, z - .165), (.04 * g, .062 * g, .055 * g), tono, d, k=.03)
        c.huso((x, .6, z - .2), (x, .52, z - .185), .026 * g, .024 * g, tono, d, k=.02)
        c.huso((x, .53, z - .15), (x, .2, z - .095), .033 * g, .028 * g, bajo, d, k=.03)
        c.huso((x, .5, z - .183), (x, .2, z - .127), .016 * g, .017 * g, bajo, d, k=.018)
        me, cu = (x, .175, z - .103), (x, .09, z - .05)
    else:
        q = [(x, 1.12, z), (x * 1.02, .82, z - .02), (x, .52, z + .02), (x, .17, z), (x, .055, z + .06)]
        m.hueso(n + '1', q[0], padre).hueso(n + '2', q[2], n + '1').hueso(n + '3', q[3], n + '2')
        a, b, d = n + '1', n + '2', n + '3'
        c.oval((x * .98, 1.12, z + .02), (.105, .23, .15), tono, a, giro=(.35, 0, 0), k=.09)
        c.huso((x, 1.0, z - .02), (x * 1.02, .78, z), .115, .078 * g, tono, a, k=.07)
        c.oval((x * 1.05, .84, z + .035), (.062 * g, .13 * g, .06 * g), tono, a, k=.04)
        c.huso((x * 1.02, .8, z), (x, .56, z + .02), .074 * g, .043 * g, tono, a, k=.04)
        c.oval((x, .52, z + .028), (.047 * g, .058 * g, .046 * g), tono, b, k=.025)
        c.huso((x, .49, z + .02), (x, .2, z + .004), .032 * g, .028 * g, bajo, b, k=.025)
        c.huso((x, .47, z - .012), (x, .2, z - .028), .016 * g, .017 * g, bajo, b, k=.018)
        me, cu = (x, .175, z), (x, .09, z + .042)
    c.oval(me, (.038 * g, .042 * g, .043 * g), bajo, d, k=.02)
    c.huso(me, cu, .032 * g, .037 * g, bajo, d, k=.02)
    zc = cu[2] + .02
    t = np.arange(17) * tau / 16
    perfil = ((.098, .040 * g, .008), (.09, .047 * g, .012), (.045, .057 * g, .022), (0, .066 * g, .032))
    v = np.concatenate([[(x + sin(k) * r, y, zc + av * (cos(k) > -.3) + cos(k) * r * 1.12) for k in t] for y, r, av in perfil])
    tri = np.array([z for i in range(3) for j in range(16) for z in ((i * 17 + j, (i + 1) * 17 + j, (i + 1) * 17 + j + 1), (i * 17 + j, (i + 1) * 17 + j + 1, i * 17 + j + 1))])
    nn = normales(v, tri)
    if (nn * (v - [x, .05, zc])).sum() < 0:
        tri, nn = tri[:, ::-1], -nn
    y = v[:, 1]
    return dict(v=v, n=nn, tri=tri, c=color(casco) * (.75 + .25 * np.sin(y * 190) ** 2)[:, None] * (.7 + 3 * y)[:, None], uv=None, w={d: np.ones(len(v))})


def grupa(c, tono, hueso):
    """Barril, costillas, lomo, ancas y vientre recogido."""
    c.oval((0, 1.23, -.02), (.29, .32, .62), tono, hueso, k=.14)
    c.oval((0, 1.27, -.55), (.29, .285, .34), tono, hueso, k=.14)
    c.oval((0, 1.13, .1), (.255, .27, .45), tono, hueso, k=.12)
    for s, _ in LADOS:
        c.oval((s * .15, 1.33, -.6), (.15, .19, .26), tono, hueso, giro=(.25, 0, 0), k=.09)
        c.oval((s * .17, 1.22, .32), (.13, .25, .19), tono, hueso, giro=(.3, 0, 0), k=.1)
    c.huso((0, 1.44, -.72), (0, 1.4, -.86), .075, .05, tono, hueso, k=.08)


def musculo_caballo(v):
    """Tendones y separaciones que se marcan bajo la piel."""
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]
    d = -.012 * np.exp(-((z + .36 + (y - 1.2) * .35) / .035) ** 2) * paso(.85, 1.05, y) * paso(1.5, 1.3, y)
    d += -.009 * np.exp(-((z + .72 - (y - 1.0) * .3) / .03) ** 2) * paso(.8, .95, y) * paso(1.4, 1.2, y)
    d += -.010 * np.exp(-((z - .27 - (y - 1.2) * .4) / .03) ** 2) * paso(.9, 1.05, y) * paso(1.5, 1.3, y)
    costillas = np.exp(-((z + .02) / .2) ** 2) * paso(1.02, 1.12, y) * paso(1.42, 1.3, y)
    d += .0028 * np.sin(z * 62 + y * 9) * costillas
    d += .004 * np.sin(y * 9 + z * 21) * np.sin(z * 13) * paso(.2, .28, x) * paso(.9, 1.1, y)
    return d + .0018 * ruido(v, 26, 2) * paso(.5, .8, y)


def rodado(v, tono, claro, oscuro, calza, alto=.62, contraste=.75):
    """Capa torda: lunares claros con red oscura, y extremidades que se oscurecen."""
    k = celdas(v + .02 * np.stack([ruido(v, 9, 2, i) for i in (1, 2, 3)], -1), 11)
    lunar = paso(.12, .6, k)
    fuerza = .25 + .75 * paso(-.45, .5, ruido(v, 2.3, 2, 5))
    c = mixto(color(oscuro), color(claro), np.clip(1 - (1 - lunar) * fuerza * contraste, 0, 1))
    c = c * (1 + .1 * ruido(v, 5, 3, 9))[:, None]
    p = paso(alto + .28, alto - .22, v[:, 1] + .05 * ruido(v, 7, 2))
    return mixto(c, color(calza), p * .93)


def cola_caballo(m, y, z, tonos, padre, rng, n=60, largo=.85):
    m.hueso('cola1', (0, y, z), padre).hueso('cola2', (0, y - .3, z - .22), 'cola1')
    r = []
    for i in range(n):
        a = V(rng.normal(0, .02), y + rng.normal(0, .015), z + rng.uniform(-.01, .05))
        x, L = rng.normal(0, .075), largo * rng.uniform(.72, 1.12)
        g = rng.uniform(0, tau)
        q = [a, a + [x * .4, -.02, -.12], a + [x, -.4 * L, -.2 + rng.normal(0, .035)], a + [x * 1.15, -.75 * L, -.19 + rng.normal(0, .05)], a + [x * .9, -L, -.13 + rng.normal(0, .05)]]
        r.append(tarjeta(q, .036, (sin(g), .15, cos(g)), tonos[i % len(tonos)], {'cola1': ((0, .25, .6), (1, .7, 0)), 'cola2': ((0, .25, .6), (0, .3, 1))}, 2, pasos=9, perfil=(.5, 1, 1.1, .9), n=(sin(g) * .7, .1, -.6)))
    return r

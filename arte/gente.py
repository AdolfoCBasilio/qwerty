"""Alumnos, maestros y fantasmas de Mundo mágico, con la misma anatomía que el protagonista.

Uso: python gente.py alumno|bruno|alumna|lia|maestro|maestra|dama|caballero|todos
Cada uno se guarda aligerado en assets/magia/personajes/gente/ y comparte las texturas de heroe/.
"""
import json
import os
import subprocess
import sys
from math import cos, pi, sin, tau

# El cuerpo base es neutro: al bajar los rasgos masculinos queda un rostro más suave.
ELLA = {'macrodetails/caucasian-male-young': .3, 'macrodetails/universal-male-young-averagemuscle-averageweight': .35, 'macrodetails/universal-male-young-averagemuscle-minweight': .4,
        'chin/chin-width-decr': .6, 'chin/chin-triangle': .4, 'chin/chin-height-decr': .25, 'chin/chin-width-incr': 0, 'chin/chin-prominent-decr': .3,
        'eyes/@eye-scale-incr': .5, 'mouth/mouth-upperlip-volume-incr': .55, 'mouth/mouth-lowerlip-volume-incr': .55, 'mouth/mouth-scale-horiz-incr': 0, 'mouth/mouth-cupidsbow-incr': .4, 'eyes/@eye-corner2-up': .35, 'cheek/@cheek-bones-incr': .25,
        'nose/nose-scale-horiz-decr': .45, 'nose/nose-scale-vert-decr': .3, 'nose/nose-point-up': .25, 'nose/nose-hump-decr': .4, 'nose/nose-width2-incr': 0,
        'head/head-oval': .55, 'head/head-age-decr': .4, 'eyebrows/eyebrows-trans-up': .3, 'eyebrows/eyebrows-angle-down': .45, 'mouth/mouth-angles-up': .45,
        'neck/neck-scale-horiz-decr': .7, 'neck/neck-scale-depth-decr': .5, 'forehead/forehead-nubian-incr': .2}
MAYOR = {'head/head-age-incr': .85, 'head/head-age-decr': 0, 'cheek/@cheek-volume-decr': .5, 'cheek/@cheek-volume-incr': 0, 'cheek/@cheek-bones-incr': .5,
         'eyes/@eye-bag-incr': .6, 'mouth/mouth-laugh-lines-in': .5, 'nose/nose-hump-incr': .3, 'nose/nose-hump-decr': 0, 'nose/nose-scale-vert-incr': .25, 'nose/nose-scale-vert-decr': 0}
QUIENES = {
    'alumno': dict(rostro={'head/head-round': .35, 'cheek/@cheek-volume-incr': .35, 'nose/nose-point-up': .2}, casco='Pelo_revuelto'),
    'bruno': dict(rostro={'head/head-square': .35, 'chin/chin-width-incr': .45, 'nose/nose-scale-horiz-incr': .35, 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-upperlip-volume-incr': .4}, casco='Pelo_rizado'),
    'alumna': dict(rostro=ELLA, casco='Pelo_largo', pelo='melena', largo=.36),
    'lia': dict(rostro={**ELLA, 'head/head-round': .3, 'cheek/@cheek-volume-incr': .45, 'nose/nose-scale-horiz-decr': .1}, casco='Pelo_largo', pelo='coleta', largo=.34),
    'maestro': dict(rostro=MAYOR, casco='Pelo_largo', pelo='melena', largo=.24, barba=.2, sombrero=1),
    'maestra': dict(rostro={**ELLA, **MAYOR, 'head/head-age-incr': .2, 'cheek/@cheek-volume-decr': .05, 'eyes/@eye-bag-incr': .1, 'nose/nose-hump-incr': 0, 'mouth/mouth-laugh-lines-in': .15}, casco='Pelo_largo', pelo='melena', largo=.4, sombrero=1),
    'dama': dict(rostro=ELLA, casco='Pelo_largo', pelo='melena', largo=.55, espectro=1),
    'caballero': dict(rostro=MAYOR, casco='Pelo_largo', pelo='melena', largo=.2, barba=.11, espectro=1),
}
quien = sys.argv[1]
if quien == 'todos':
    # Cada persona necesita su propio proceso; de tres en tres para no saturar el equipo.
    lista = list(QUIENES)
    for i in range(0, len(lista), 3):
        ps = [subprocess.Popen([sys.executable, __file__, q]) for q in lista[i:i + 3]]
        assert not any(p.wait() for p in ps)
    sys.exit()
Q = QUIENES[quien]
os.environ['ROSTRO'] = json.dumps(Q['rostro'])

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
import heroe as H
from taller import SALIDA

uno, P, HUESOS = H.uno, H.P, H.HUESOS
rng = np.random.default_rng(sum(map(ord, quien)))
originales = {m['nombre']: m for m in H.MALLAS}
ojo_y, cz = P['ojoI'][1], P['cabeza'][2]


def reducir(m, objetivo, corte=None):
    """Aligera soldando antes las costuras para que no se abran. Los pesos vienen del vértice original más cercano."""
    v, uv, tri = m['v'], m['uv'], m['tri']
    if corte is not None:
        tri = tri[corte(v[tri].mean(1))]
    _, primero, junta = np.unique(np.round(v, 5), axis=0, return_index=True, return_inverse=True)
    junta = junta.reshape(-1)
    t = junta[tri]
    bien = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0])
    tri, t = tri[bien], t[bien]
    malla = bpy.data.meshes.new('m')
    malla.from_pydata(v[primero].tolist(), [], t.tolist())
    capa = malla.uv_layers.new(name='uv')
    if uv is not None:
        capa.data.foreach_set('uv', uv[tri.ravel()].astype('f').ravel())
    o = bpy.data.objects.new('m', malla)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    if len(t) > objetivo:
        q = o.modifiers.new('r', 'DECIMATE')
        q.ratio = objetivo / len(t)
        bpy.ops.object.modifier_apply(modifier='r')
    malla = o.data
    malla.calc_loop_triangles()
    nv = np.empty(len(malla.vertices) * 3)
    malla.vertices.foreach_get('co', nv)
    nv = nv.reshape(-1, 3)
    L = np.array([q.loops[:] for q in malla.loop_triangles])
    lv = np.empty(len(malla.loops), int)
    malla.loops.foreach_get('vertex_index', lv)
    lu = np.empty(len(malla.loops) * 2)
    malla.uv_layers[0].data.foreach_get('uv', lu)
    lu = np.round(lu.reshape(-1, 2), 5)
    bpy.data.objects.remove(o)
    kd = KDTree(len(v))
    for i, q in enumerate(v):
        kd.insert(q, i)
    kd.balance()
    n = H.normales(nv, lv[L])
    par, inv = np.unique(np.c_[lv[L.ravel()], lu[L.ravel()]], axis=0, return_inverse=True)
    a = par[:, 0].astype(int)
    cerca = np.array([kd.find(q)[1] for q in nv])
    return dict(m, v=nv[a], n=n[a], uv=par[:, 1:] if uv is not None else None, w=m['w'][cerca][a], tri=inv.reshape(-1, 3), formas={})


def pieza(nombre, material, v, F, w, uv=None):
    antes = len(H.MALLAS)
    H.agregar(nombre, material, np.asarray(v, float), F, w, uv, F if uv is not None else None)
    return H.MALLAS.pop(antes)


# ---------- Pelo largo, coletas y barba: tiras que siguen el cráneo y luego cuelgan ----------
class Tiras:
    def __init__(self):
        self.V, self.F, self.U, self.W, self.k = [], [], [], [], 0

    def mas(self, pts, nor, ancho, punta=.4, pesos=None):
        pts, nor = np.array(pts), np.array(nor)
        d = uno(np.gradient(pts, axis=0))
        u = uno(np.cross(d, nor))
        t, m = rng.integers(4), len(pts)
        for i in range(m):
            f = i / (m - 1)
            a = ancho * (1 - (1 - punta) * f ** 1.5) * (.6 + .4 * min(1, f * 5))
            for x in (-1, 1):
                self.V.append(pts[i] + u[i] * x * a)
                self.U.append(((t + .5 + x * .47) / 4, 1 - f * .9 - .04))
                self.W.append(pesos(f) if pesos else {'cabeza': 1})
            if i:
                b = self.k + 2 * i
                self.F.append((b - 2, b - 1, b + 1, b))
        self.k += 2 * m

    def malla(self, nombre):
        w = np.zeros((len(self.V), len(HUESOS)))
        for i, q in enumerate(self.W):
            for h, x in q.items():
                w[i, HUESOS.index(h)] = x
        m = pieza(nombre, 'Mechas', self.V, self.F, w, np.array(self.U))
        # Sombreado de volumen: la normal apunta hacia fuera de la cabeza.
        c = np.array([0, 0, cz + .01])
        c = np.where((m['v'][:, 1:2] > ojo_y), [0, ojo_y + .03, cz + .01], np.c_[0 * m['v'][:, 0], m['v'][:, 1], np.full(len(m['v']), cz + .01)])
        m['n'] = uno(.75 * uno(m['v'] - c) + .25 * m['n'] * np.sign(np.einsum('ij,ij->i', m['n'], m['v'] - c))[:, None])
        return m


casco = originales[Q['casco']]
arbol_pelo = BVHTree.FromPolygons(casco['v'].tolist(), casco['tri'].tolist())
centro = np.array([0, ojo_y + .03, cz + .012])


def sobre_craneo(a, f, alza):
    d = np.array([sin(a) * sin(f), cos(f), cos(a) * sin(f)])
    q = arbol_pelo.ray_cast(Vector(centro + d * .3), Vector(-d))[0]
    r = np.linalg.norm(np.array(q) - centro) if q else .1
    return centro + d * (min(r, .16) + alza), d


def librar(p, margen=.014):
    """Deja el pelo por fuera de la túnica."""
    for arbol in (H.arb, H.arbol):
        co, n, _, d = arbol.find_nearest(Vector(p), .09)
        if co is not None:
            falta = margen - (Vector(p) - co).dot(n)
            if falta > 0:
                p = p + np.array(n) * min(falta, .06)
    return p


def melena(n, largo, frente=.72):
    T = Tiras()
    for i in range(n):
        a = rng.uniform(frente, pi) * rng.choice((-1, 1))
        alza, onda, fase = rng.uniform(.004, .016), rng.uniform(.004, .011), rng.uniform(0, tau)
        pts, nor = [], []
        for f in np.linspace(.12, 1.72, 7):
            p, d = sobre_craneo(a * min(1, .55 + f * .45), f, alza * min(1, f * 2))
            pts.append(p)
            nor.append(d)
        L = largo * rng.uniform(.75, 1.08) * (1 if abs(a) > 1.2 else .86)
        p, afuera = pts[-1], np.array([sin(a), 0, cos(a)])
        for k in range(1, 8):
            f = k / 7
            p = p + np.array([0, -L / 7, 0]) + afuera * (.006 - .01 * f) + np.array([1, 0, .5]) * onda * sin(f * 8 + fase)
            p = librar(p, .01 + alza)
            pts.append(p)
            nor.append(uno(afuera + [0, .15, 0]))
        T.mas(pts, nor, rng.uniform(.013, .021), .35, lambda f: {'cabeza': max(0., 1 - max(0, f - .55) * 1.9), 'pecho': min(1., max(0, f - .55) * 1.9)})
    return T.malla('Mechas')


def recogido(n, largo):
    """Coleta alta (largo > 0) o moño."""
    T = Tiras()
    nudo, d0 = sobre_craneo(pi, 1.05 if largo else .95, .02)
    for i in range(60):
        a, f0 = rng.uniform(-pi, pi), rng.uniform(.9, 1.5)
        if abs(a) < .7:
            f0 = .8
        ini, _ = sobre_craneo(a, f0, .003)
        pts, nor = [], []
        for t in np.linspace(0, 1, 7):
            q = ini * (1 - t) + nudo * t
            e = uno(q - centro)
            hit = arbol_pelo.ray_cast(Vector(centro + e * .3), Vector(-e))[0]
            pts.append(centro + e * (min(np.linalg.norm(np.array(hit) - centro), .17) + .004 + .012 * t) if hit else q)
            nor.append(e)
        T.mas(pts, nor, .015, .6)
    for i in range(n):
        g = rng.uniform(0, tau)
        if largo:
            ab = np.array([cos(g) * .035, 0, sin(g) * .03])
            L, fase = largo * rng.uniform(.8, 1.1), rng.uniform(0, tau)
            pts, nor = [], []
            for t in np.linspace(0, 1, 10):
                ola = sin(min(1, t * 1.25) * pi)
                p = nudo + d0 * (.01 + .075 * min(1, t * 3) - .03 * t) + [0, .03 * sin(min(1, t * 3) * pi) - L * t ** 1.25, 0] + ab * ola * 1.1 + np.array([.006 * sin(t * 9 + fase), 0, 0])
                pts.append(librar(p, .014) if t > .3 else p)
                nor.append(uno(ab + d0 * .02 + 1e-6))
            T.mas(pts, nor, .013, .3)
        else:
            eje = uno(np.cross(d0, [cos(g), sin(g), .2]))
            lado = np.cross(d0, eje)
            c = nudo + d0 * .028
            pts = [c + (eje * cos(t) + (d0 * .8 + lado * .6) * sin(t)) * .042 for t in np.linspace(0, 3.6, 9)]
            T.mas(pts, [uno(p - c) for p in pts], .012, .8)
    return T.malla('Mechas')


def barba(largo):
    m = originales['Cabeza']
    v, n = m['v'], m['n']
    boca = ojo_y - .069
    zona = np.flatnonzero((v[:, 1] < ojo_y - .055) & (v[:, 1] > ojo_y - .125) & (v[:, 2] > cz + .015) & (n[:, 2] > -.2)
                          & ~((np.abs(v[:, 0]) < .027) & (np.abs(v[:, 1] - boca) < .0125)) & ((np.abs(v[:, 0]) > .035) | (v[:, 1] < boca + .016)))
    T = Tiras()
    for i in rng.choice(zona, 230):
        p, no = v[i], n[i]
        # El bigote cae a los lados de la boca.
        bigote = p[1] > boca
        L = .035 if bigote else largo * rng.uniform(.6, 1.05) * (1 - 4.5 * abs(p[0]))
        L = max(.03, L)
        pts, nor = [], []
        for t in np.linspace(0, 1, 7):
            lado = np.array([np.sign(p[0]) * (.03 * t if bigote else -abs(p[0]) * .55 * t * t), 0, 0])
            pts.append(p + no * (.0015 + .012 * sin(t * pi * .7)) + lado + [0, -L * t, .012 * sin(t * 2.2) - (.02 * t * t if not bigote else 0)])
            nor.append(uno(no + [0, 0, .5]))
        T.mas(pts, nor, .0085, .25)
    return T.malla('Barba')


# ---------- Ropa ----------
def falda(piso, vuelo=.09, filas=9, espectro=False):
    """Continúa la túnica hasta el suelo y acompaña el paso de cada pierna."""
    an, base = np.array(H.anillo), P['cadera']
    # La túnica del protagonista va abierta al frente; aquí se cierra con un paño.
    a0, a1 = np.arctan2(an[0][0], an[0][2]), np.arctan2(an[-1][0], an[-1][2])
    r0, r1 = (np.hypot(q[0], q[2]) for q in (an[0], an[-1]))
    n = 7
    da = (a0 - a1 + pi) % tau - pi
    paso = [np.array([sin(a1 + da * t) * r, an[-1][1] * (1 - t) + an[0][1] * t, cos(a1 + da * t) * r]) for t in np.linspace(0, 1, n)[1:] for r in [r1 * (1 - t) + r0 * t]]
    an = np.concatenate([an, paso])
    m, V, U, W, F = len(an), [], [], [], []
    for j in range(filas):
        f = j / (filas - 1)
        for i, q in enumerate(an):
            a = np.arctan2(q[0], q[2])
            r = np.hypot(q[0], q[2]) + vuelo * f + .017 * f * cos(a * 9 + 1) + .008 * f * cos(a * 17)
            y = q[1] + (piso - base[1] - q[1]) * f + (.05 * sin(a * 5) + .035 * sin(a * 11)) * f * f * (1 if espectro else 0)
            V.append(base + [sin(a) * r, y, cos(a) * r])
            U.append((a * .17 / .16, V[-1][1] / .16))
            s = np.clip(.5 + V[-1][0] * 5, 0, 1)
            k = min(.72, f * 1.1)
            rod = np.clip(f - .5, 0, 1) * .9
            w = np.zeros(len(HUESOS))
            w[HUESOS.index('cadera')] = 1 - k
            for l, x in (('I', s), ('D', 1 - s)):
                w[HUESOS.index('muslo' + l)] += k * x * (1 - rod)
                w[HUESOS.index('rodilla' + l)] += k * x * rod
            W.append(w)
            if i and j:
                b = j * m + i
                F.append((b - m - 1, b - 1, b, b - m))
    n = 2 * m
    cuerpo = pieza('Falda', 'Capa', V, F[:-(m - 1)] if not espectro else F, np.array(W), np.array(U))
    orilla = pieza('Orilla', 'Metal', V, F[-(m - 1):], np.array(W), np.array(U)) if not espectro else None
    if np.einsum('ij,ij->i', cuerpo['n'], cuerpo['v'] - [0, 0, cz]).mean() < 0:
        for q in (cuerpo, orilla):
            if q:
                q['tri'], q['n'] = q['tri'][:, ::-1], -q['n']
    return [cuerpo] + ([orilla] if orilla else [])


def torno(nombre, material, perfil, c, doblez=lambda y: (0, 0), lados=28, hueso='cabeza'):
    V, F, U = [], [], []
    for j, (r, y) in enumerate(perfil):
        dx, dz = doblez(y)
        for i in range(lados + 1):
            a = tau * i / lados
            V.append(np.array(c) + [sin(a) * r + dx, y, cos(a) * r * 1.12 + dz])
            U.append((i / lados * 4, y / .16))
            if i and j:
                b = j * (lados + 1) + i
                F.append((b - 1, b, b - lados - 1, b - lados - 2))
    m = pieza(nombre, material, V, F, H.rigido(len(V), hueso), np.array(U))
    return m


def sombrero():
    c = [0, ojo_y + .062, cz + .012]
    dobla = lambda y: (.05 * max(0, (y - .16) / .2) ** 2, -.13 * max(0, (y - .08) / .28) ** 2)
    ala = [(.108, .014), (.15, .004), (.2, -.006 + .004), (.236, .012), (.24, .017), (.2, .008), (.15, .014), (.112, .024)]
    cono = [(.116, .02), (.113, .06), (.1, .11), (.092, .13), (.079, .18), (.071, .2), (.052, .26), (.043, .285), (.024, .34), (.004, .385)]
    r = [torno('Ala', 'Capa', ala, c), torno('Cono', 'Capa', cono, c, dobla), torno('Cinta', 'Metal', [(.119, .024), (.1185, .052)], c)]
    for m in r:
        # Las caras miran hacia fuera.
        if m['nombre'] != 'Ala' and np.einsum('ij,ij->i', m['n'], m['v'] - [0, ojo_y + .2, cz]).mean() < 0:
            m['tri'], m['n'] = m['tri'][:, ::-1], -m['n']
    return r


def ribete():
    m = reducir(originales['Vivo'], 2600)
    m['v'] = m['v'] + m['n'] * .0035
    return m


def armar(cerca):
    x = (lambda a, b: a if cerca else b)
    r = [reducir(originales['Cabeza'], x(3800, 560)), reducir(originales['Manos'], x(800, 130))]
    if cerca:
        cejas = originales['Cejas']
        if 'macrodetails/caucasian-male-young' in Q['rostro']:
            # Cejas más finas y pestañas marcadas.
            v = cejas['v'].copy()
            for l in (v[:, 0] > 0, v[:, 0] <= 0):
                v[l, 1] = v[l, 1].mean() + (v[l, 1] - v[l, 1].mean()) * .72 + .002
            cejas = dict(cejas, v=v)
            r.append(originales['Pestanas'])
        r += [cejas, reducir(originales['Ojos'], 420)]
        r.append(reducir(originales['Traje'], 1500, lambda c: (c[:, 1] > H.YC - .06) & (np.abs(c[:, 0]) < .14)))
    r.append(reducir(originales['Capa'], x(3800, 460)))
    r += falda(.045 if not Q.get('espectro') else -.12, .09 if not Q.get('espectro') else .2, x(9, 4), Q.get('espectro'))
    if cerca:
        r += [ribete(), reducir(originales['Broche'], 420), reducir(originales['Capucha'], 700), reducir(originales['CapuchaForro'], 420)]
    if not Q.get('espectro'):
        r.append(reducir(originales['Zapatos'], x(700, 90)))
    r.append(dict(reducir(casco, x(1500, 300)), material='Pelo'))
    global rng
    rng = np.random.default_rng(5)
    if cerca or Q.get('pelo'):
        if Q.get('pelo') == 'melena':
            r.append(melena(x(150, 34), Q['largo']))
        elif Q.get('pelo'):
            r.append(recogido(x(70, 18), Q.get('largo', 0)))
    if Q.get('barba') and cerca:
        r.append(barba(Q['barba']))
    if Q.get('sombrero'):
        r += sombrero()
    for m in r:
        m['formas'] = {}
    return r


H.MALLAS[:] = [dict(m, nombre=m['nombre'] + ('' if c else '_lejos')) for c in (True, False) if c or not Q.get('espectro') for m in armar(c)]
d = SALIDA / 'gente'
d.mkdir(exist_ok=True)
H.exportar(d / f'{quien}.glb')
for c in ('', '_lejos'):
    print(quien, c or 'cerca', sum(len(m['tri']) for m in H.MALLAS if m['nombre'].endswith('_lejos') == bool(c)))

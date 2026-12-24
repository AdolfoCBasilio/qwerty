"""Protagonista de Mundo mágico, sobre anatomía humana real.

Genera assets/magia/personajes/heroe.glb y las texturas de personajes/heroe/.
Base: MakeHuman (makehumancommunity.org), datos con licencia CC0. Se leen de arte/makehuman/
(fuera de git): el paquete makehuman_system_assets_cc0 y la carpeta data de su repositorio.
"""
import json
import os
import struct
import sys
from math import pi, tau, sin, cos
from pathlib import Path
import numpy as np
from taller import Molde, SALIDA

MH = Path(__file__).resolve().parent / 'makehuman'
uno = lambda q: q / (np.linalg.norm(q, axis=-1, keepdims=True) + 1e-12)


# ---------- Lectura ----------
def leer_obj(ruta, grupo=None):
    v, vt, f, ft, g = [], [], [], [], None
    for l in open(ruta):
        p = l.split()
        if not p:
            continue
        if p[0] == 'v':
            v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt':
            vt.append([float(x) for x in p[1:3]])
        elif p[0] == 'g':
            g = p[1]
        elif p[0] == 'f' and (grupo is None or g == grupo):
            q = [x.split('/') for x in p[1:]]
            f.append([int(x[0]) - 1 for x in q])
            ft.append([int(x[1]) - 1 for x in q])
    return np.array(v), np.array(vt), f, ft


base, uvb, caras, carasuv = leer_obj(MH / '3dobjs/base.obj', 'body')


def objetivo(ruta):
    d = np.zeros_like(base)
    for l in open(MH / 'targets' / (ruta + '.target')):
        p = l.split()
        if len(p) == 4 and p[0].isdigit():
            d[int(p[0])] = [float(x) for x in p[1:]]
    return d


def mezcla(d):
    r = np.zeros_like(base)
    for k, x in d.items():
        for lado in (('l-', 'r-') if '@' in k else ('',)):
            r += x * objetivo(k.replace('@', lado))
    return r


# Rostro propio: joven, mandíbula firme, nariz recta y mejillas llenas.
FORMA = {
    'macrodetails/caucasian-male-young': 1,
    'macrodetails/universal-male-young-averagemuscle-averageweight': .7,
    'macrodetails/universal-male-young-averagemuscle-minweight': .3,
    'head/head-oval': .25, 'head/head-age-decr': .22, 'head/head-fat-decr': .1,
    'chin/chin-width-incr': .2, 'chin/chin-jaw-drop-decr': .15,
    'nose/nose-scale-vert-decr': .1, 'nose/nose-hump-decr': .15, 'nose/nose-width2-incr': .1,
    'mouth/mouth-scale-horiz-incr': .12, 'mouth/mouth-lowerlip-volume-incr': .15,
    'eyes/@eye-scale-incr': .12, 'cheek/@cheek-volume-incr': .15,
}
# gente.py reutiliza todo este modelo con otros rostros.
FORMA.update(json.loads(os.environ.get('ROSTRO', '{}')))
cuerpo = base + mezcla(FORMA)
E = 'expression/units/caucasian/'
par = lambda n, x: {f'{E}{n.replace("*", l)}': x for l in ('left', 'right')}
GESTOS = {
    'redonda': {'head/head-round': .55, 'cheek/@cheek-volume-incr': .7, 'chin/chin-width-incr': .4, 'head/head-fat-incr': .25},
    'afilada': {'head/head-invertedtriangular': .5, 'cheek/@cheek-volume-decr': .6, 'chin/chin-triangle': .5, 'cheek/@cheek-bones-incr': .5},
    'sonrisa': {E + 'mouth-corner-puller': .6, E + 'mouth-elevation': .1, **par('eye-*-slit', .15)},
    'asombro': {E + 'mouth-open': .22, E + 'mouth-pursing': .55, **par('eye-*-opened-up', .5)},
    'esfuerzo': {E + 'mouth-compression': .5, E + 'mouth-retraction': .35, **par('nose-*-elevation', .25)},
    'serio': {E + 'mouth-compression': .3, E + 'mouth-depression': .2},
    'parpadeo': par('eye-*-closure', 1),
    'cejas': par('eyebrows-*-up', .8),
    'ceno': {**par('eyebrows-*-down', .9)},
    'pena': {**par('eyebrows-*-inner-up', .9)},
}
gestos = {k: mezcla(d) for k, d in GESTOS.items()}

# ---------- Huesos ----------
esq = json.load(open(MH / 'rigs/default.mhskel'))
pesos_mh = json.load(open(MH / 'rigs/default_weights.mhw'))['weights']
punto = lambda n, x='head': cuerpo[esq['joints'][esq['bones'][n][x]]].mean(0)
LADOS = ((1, 'I', 'L'), (-1, 'D', 'R'))


def destino(n):
    n, _, l = n.partition('.')
    s = {'L': 'I', 'R': 'D', '': ''}[l]
    for claves, h in ((('eye',), 'cabeza'), (('neck',), 'cuello'), (('spine04', 'spine03'), 'torso'), (('spine05', 'root', 'pelvis'), 'cadera'),
                      (('spine01', 'spine02', 'breast', 'clavicle'), 'pecho'), (('shoulder', 'upperarm'), 'brazo' + s), (('lowerarm',), 'codo' + s),
                      (('wrist', 'metacarpal', 'finger1'), 'mano' + s), (('upperleg',), 'muslo' + s), (('lowerleg',), 'rodilla' + s), (('foot', 'toe'), 'pie' + s)):
        if n.startswith(claves):
            return h
    if n.startswith('finger'):
        return ('dedos' if n.endswith('-1') else 'puntas') + s
    return 'cabeza'


HUESOS = ['cadera', 'torso', 'pecho', 'cuello', 'cabeza'] + [p + l for _, l, _ in LADOS for p in ('brazo', 'codo', 'mano', 'dedos', 'puntas', 'muslo', 'rodilla', 'pie', 'ojo')]
PADRE = {'cadera': None, 'torso': 'cadera', 'pecho': 'torso', 'cuello': 'pecho', 'cabeza': 'cuello'}
for _, l, _ in LADOS:
    PADRE.update({'brazo' + l: 'pecho', 'codo' + l: 'brazo' + l, 'mano' + l: 'codo' + l, 'dedos' + l: 'mano' + l, 'puntas' + l: 'dedos' + l,
                  'muslo' + l: 'cadera', 'rodilla' + l: 'muslo' + l, 'pie' + l: 'rodilla' + l, 'ojo' + l: 'cabeza'})
W = np.zeros((len(base), len(HUESOS)))          # huesos del juego
nombres_mh = [n for n in esq['bones'] if n in pesos_mh]
Wm = np.zeros((len(base), len(nombres_mh)))     # huesos originales, para bajar los brazos
for j, n in enumerate(nombres_mh):
    i, x = np.array([q[0] for q in pesos_mh[n]], int), np.array([q[1] for q in pesos_mh[n]])
    Wm[i, j] = x
    if n.startswith('shoulder01'):
        W[i, HUESOS.index('pecho')] += x * .5
        x = x * .5
    W[i, HUESOS.index(destino(n))] += x
Wm /= Wm.sum(1, keepdims=True) + 1e-9
W /= W.sum(1, keepdims=True) + 1e-9


# ---------- Pose de reposo: brazos abajo y mano relajada ----------
def arco(a, b):
    a, b = uno(a), uno(b)
    c, d = np.cross(a, b), a @ b
    K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]])
    return np.eye(3) + K + K @ K / (1 + d)


def eje(u, a):
    u = uno(np.asarray(u, float))
    K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]])
    return np.eye(3) + sin(a) * K + (1 - cos(a)) * K @ K


M = {n: np.eye(4) for n in nombres_mh}


def girar(R, p, previa=np.eye(4)):
    """Gira alrededor de un punto que ya se movió con la matriz previa."""
    m = np.eye(4)
    q = (previa @ np.r_[p, 1])[:3]
    m[:3, :3], m[:3, 3] = R, q - R @ p
    return m


for s, l, L in LADOS:
    ho, co, mu = (punto(n + '.' + L) for n in ('upperarm01', 'lowerarm01', 'wrist'))
    R1 = arco(co - ho, np.array([s * .2, -1, -.05]))
    m1 = girar(R1, ho)
    medio = girar(arco(uno(co - ho), uno(uno(co - ho) + uno(np.array([s * .2, -1, -.05])))), ho)
    R2 = arco(R1 @ (mu - co), np.array([s * .1, -1, .13])) @ R1
    m2 = girar(R2, co, m1)
    # La palma mira al muslo: índice adelante, meñique atrás.
    nud = R2 @ (punto('finger2-1.' + L) - punto('finger5-1.' + L))
    u = uno(R2 @ (mu - co))
    nud = uno(nud - (nud @ u) * u)
    meta = np.array([0, 0, 1.]) - u[2] * u
    meta = uno(meta)
    ang = np.arctan2(np.cross(nud, meta) @ u, nud @ meta)
    R3 = eje(u, ang) @ R2
    m3 = girar(R3, mu, m2)
    mm = girar(eje(u, ang * .5) @ R2, co, m1)
    M['shoulder01.' + L] = medio
    for n in ('upperarm01', 'upperarm02'):
        M[n + '.' + L] = m1
    M['lowerarm01.' + L], M['lowerarm02.' + L] = m2, mm
    for n in nombres_mh:
        if n.endswith('.' + L) and n.startswith(('wrist', 'metacarpal', 'finger')):
            M[n] = m3
    # El pulgar baja junto al índice, listo para sostener la varita.
    previa, R = m3, R3
    for t, a in ((1, .75), (2, .35), (3, .3)):
        n = f'finger1-{t}.{L}'
        R = eje([1, 0, -s * .35], a) @ R
        previa = girar(R, punto(n), previa)
        M[n] = previa
    for k in range(2, 6):
        previa, R = m3, R3
        for t, a in ((1, .16), (2, .3), (3, .2)):
            n = f'finger{k}-{t}.{L}'
            R = eje(R3 @ (punto('finger2-1.' + L) - punto('finger5-1.' + L)), -s * (a + .03 * (k - 2))) @ R
            previa = girar(R, punto(n), previa)
            M[n] = previa
# Piernas rectas bajo la cadera, no abiertas en compás.
for s, l, L in LADOS:
    ho, co, mu = (punto(n + '.' + L) for n in ('upperleg01', 'lowerleg01', 'foot'))
    recto = lambda d, x: uno(np.array([s * x, d[1], d[2]]))
    d = co - ho
    R1 = arco(d, recto(d, .1))
    m1 = girar(R1, ho)
    d = mu - co
    m2 = girar(arco(d, recto(d, .02)), co, m1)
    m3 = girar(np.eye(3), mu, m2)
    for n in nombres_mh:
        if n.endswith('.' + L):
            if n.startswith('upperleg'):
                M[n] = m1
            elif n.startswith('lowerleg'):
                M[n] = m2
            elif n.startswith(('foot', 'toe')):
                M[n] = m3
matrices = np.stack([M[n] for n in nombres_mh])


def posar(v, w):
    m = np.einsum('ij,jkl->ikl', w, matrices)
    return np.einsum('ikl,il->ik', m, np.c_[v, np.ones(len(v))])[:, :3]


llevar = lambda p, n: (M[n] @ np.r_[p, 1])[:3]
# De decímetros a metros, con los tobillos bajo el origen.
tob = (punto('foot.L') + punto('foot.R')) / 2
piso = min(cuerpo[i][1] for f in caras for i in f)
ALTO = 1.655 / ((punto('eye.L')[1] - piso) * .1 + .025)
SUELA = .025


def juego(p):
    q = (np.asarray(p) - [0, piso, tob[2] + .35]) * .1 * ALTO
    return q + [0, SUELA * ALTO, 0]


print('estatura', round(ALTO, 3), 'ojos', juego(punto('eye.L')).round(3))
P = {}
for n, o in (('cadera', None), ('torso', 'spine04'), ('pecho', 'spine02'), ('cuello', 'neck01'), ('cabeza', 'head')):
    P[n] = juego(punto(o)) if o else None
P['cadera'] = juego((punto('upperleg01.L') + punto('upperleg01.R')) / 2) + [0, .03, 0]
for n in ('cadera', 'torso', 'pecho', 'cuello', 'cabeza'):
    P[n][0] = 0
for s, l, L in LADOS:
    for h, o in (('brazo', 'upperarm01'), ('codo', 'lowerarm01'), ('mano', 'wrist'), ('dedos', 'finger3-1'), ('puntas', 'finger3-2'),
                 ('muslo', 'upperleg01'), ('rodilla', 'lowerleg01'), ('pie', 'foot'), ('ojo', 'eye')):
        o += '.' + L
        P[h + l] = juego(llevar(punto(o), o) if o in M else punto(o))
print({k: v.round(3).tolist() for k, v in P.items()})


# ---------- Mallas ----------
def subdividir(F):
    """Catmull-Clark como operador lineal: sirve igual para posiciones, pesos y gestos."""
    F = [list(f) for f in F]
    usados = sorted({i for f in F for i in f})
    idx = {v: k for k, v in enumerate(usados)}
    n, aristas = len(usados), {}
    for j, f in enumerate(F):
        for a, b in zip(f, f[1:] + f[:1]):
            aristas.setdefault((min(a, b), max(a, b)), []).append(j)
    ea = {e: k for k, e in enumerate(aristas)}
    nuevas = []
    for j, f in enumerate(F):
        m = len(f)
        for k in range(m):
            a, b, c = f[k - 1], f[k], f[(k + 1) % m]
            nuevas.append([idx[b], n + ea[min(b, c), max(b, c)], n + len(ea) + j, n + ea[min(a, b), max(a, b)]])
    E_ = np.array(list(aristas))
    interior = np.array([len(q) == 2 for q in aristas.values()])
    cf = [aristas[tuple(e)] for e in E_.tolist()]

    def op(x, liso=True):
        x = np.asarray(x, float)
        fp = np.stack([x[f].mean(0) for f in F])
        med = (x[E_[:, 0]] + x[E_[:, 1]]) / 2
        ep, vp = med.copy(), x[usados].copy()
        if liso:
            ii = np.flatnonzero(interior)
            q = np.array([cf[i] for i in ii])
            ep[ii] = (med[ii] + fp[q].mean(1)) / 2
            Q = np.zeros_like(x); R_ = np.zeros_like(x); bo = np.zeros_like(x)
            nf, ne, nb = np.zeros(len(x)), np.zeros(len(x)), np.zeros(len(x))
            for j, f in enumerate(F):
                Q[f] += fp[j]
                nf[f] += 1
            for k in (0, 1):
                np.add.at(R_, E_[:, k], med)
                np.add.at(ne, E_[:, k], 1)
                e = E_[~interior]
                np.add.at(bo, e[:, k], x[e[:, 1 - k]])
                np.add.at(nb, e[:, k], 1)
            u = np.array(usados)
            N = nf[u][:, None]
            dentro = Q[u] / N ** 2 + 2 * R_[u] / ne[u][:, None] / N + (N - 3) * x[u] / N
            orilla = .75 * x[u] + bo[u] / 8
            vp = np.where((nb[u] == 0)[:, None], dentro, np.where((nb[u] == 2)[:, None], orilla, x[u]))
        return np.r_[vp, ep, fp]
    return nuevas, op


def normales(v, tri):
    c = np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]])
    n = np.zeros_like(v)
    for k in range(3):
        np.add.at(n, tri[:, k], c)
    return uno(n)


MALLAS = []


def triangular(F):
    return np.array([(f[0], f[k], f[k + 1]) for f in F for k in range(1, len(f) - 1)])


def agregar(nombre, material, v, F, w, uv=None, Fuv=None, formas=None):
    """v ya en metros; w sobre HUESOS. Une posición y uv en vértices únicos."""
    T, Tu = triangular(F), triangular(Fuv) if Fuv is not None else None
    n = normales(v, T)
    if Tu is None:
        usados, inv = np.unique(T, return_inverse=True)
        a, tri, u = usados, inv.reshape(-1, 3), None if uv is None else uv[usados]
    else:
        pares, inv = np.unique(np.c_[T.ravel(), Tu.ravel()], axis=0, return_inverse=True)
        a, tri, u = pares[:, 0], inv.reshape(-1, 3), uv[pares[:, 1]]
    fs = {}
    for k, d in (formas or {}).items():
        fs[k] = (d[a], (normales(v + d, T) - n)[a])
    MALLAS.append(dict(nombre=nombre, material=material, v=v[a], n=n[a], uv=u, w=w[a], tri=tri, formas=fs))
    print(f'{nombre}: {len(tri)} triángulos')


def rangos(texto):
    r, t, i = set(), texto.split(), 0
    while i < len(t):
        if i + 2 < len(t) and t[i + 1] == '-':
            r |= set(range(int(t[i]), int(t[i + 2]) + 1))
            i += 3
        else:
            r.add(int(t[i]))
            i += 1
    return r


class Prenda:
    """Pieza ajustada al cuerpo: sigue su forma, sus gestos y su pose."""

    def __init__(self, carpeta):
        d = MH / carpeta
        self.v, self.uv, self.F, self.Fuv = leer_obj(next(d.glob('*.obj')))
        self.esc, ref, mod, borra = {}, [], None, ''
        for l in open(next(d.glob('*.mhclo'))):
            p = l.split()
            if not p or p[0] == '#':
                continue
            if p[0][1:] == '_scale':
                self.esc[p[0][0]] = (int(p[1]), int(p[2]), float(p[3]))
            elif p[0] in ('verts', 'delete_verts', 'weights'):
                mod = p[0]
            elif mod == 'verts' and p[0].isdigit():
                ref.append([float(x) for x in p] if len(p) == 9 else [float(p[0])] * 3 + [1, 0, 0, 0, 0, 0])
            elif mod == 'delete_verts':
                borra += ' ' + l
        r = np.array(ref)
        self.i, self.b, self.d = r[:, :3].astype(int), r[:, 3:6], r[:, 6:]
        self.borra = rangos(borra)

    def ajustar(self, c):
        e = [abs(c[a][k] - c[b][k]) / s if s else 1 for k, (a, b, s) in ((k, self.esc.get(x, (0, 0, 0))) for k, x in enumerate('xyz'))]
        return np.einsum('ij,ijk->ik', self.b, c[self.i]) + self.d * e

    def interpolar(self, w):
        r = np.clip(np.einsum('ij,ijk->ik', self.b, w[self.i]), 0, None)
        return r / (r.sum(1, keepdims=True) + 1e-9)

    def formas(self, cuales):
        a = self.ajustar(cuerpo)
        return {k: (self.ajustar(cuerpo + gestos[k]) - a) * .1 * ALTO for k in cuales}

    def posada(self):
        return juego(posar(self.ajustar(cuerpo), self.interpolar(Wm)))


rigido = lambda n, h: np.eye(len(HUESOS))[np.full(n, HUESOS.index(h))]
traje, zapato = Prenda('clothes/male_elegantsuit01'), Prenda('clothes/shoes01')

# Cabeza, cuello y manos; lo que tapa la ropa no se dibuja.
oculto = traje.borra | zapato.borra
visibles = [k for k, f in enumerate(caras) if not all(i in oculto for i in f)]
alto = juego(cuerpo)[:, 1]
es_mano = W[:, [HUESOS.index(p + l) for p in ('mano', 'dedos', 'puntas', 'codo') for l in 'ID']].sum(1) > .5
cab = [k for k in visibles if alto[caras[k]].min() > 1.36 and not es_mano[caras[k]].any()]
man = [k for k in visibles if es_mano[caras[k]].all()]
listo = juego(posar(cuerpo, Wm))
F2, op = subdividir([caras[k] for k in cab])
U2, opu = subdividir([carasuv[k] for k in cab])
agregar('Cabeza', 'Piel', op(listo), F2, op(W), opu(uvb, False), U2, {k: op(d * .1 * ALTO) for k, d in gestos.items()})
agregar('Manos', 'Piel', listo, [caras[k] for k in man], W, uvb, [carasuv[k] for k in man])

cara_ = ('redonda', 'afilada', 'sonrisa', 'asombro', 'esfuerzo', 'serio', 'parpadeo', 'cejas', 'ceno', 'pena')
for nombre, carpeta, mat, formas in (
        ('Cejas', 'eyebrows/eyebrow009', 'Cejas', ('redonda', 'afilada', 'cejas', 'ceno', 'pena')),
        ('Pestanas', 'eyelashes/eyelashes01', 'Pestanas', ('redonda', 'afilada', 'sonrisa', 'asombro', 'parpadeo')),
        ('Dientes', 'teeth/teeth_base', 'Dientes', ('redonda', 'afilada', 'asombro')),
        ('Pelo_revuelto', 'hair/short02', 'Pelo_revuelto', ('redonda', 'afilada')),
        ('Pelo_largo', 'hair/short04', 'Pelo_largo', ('redonda', 'afilada')),
        ('Pelo_rizado', 'hair/short01', 'Pelo_rizado', ('redonda', 'afilada'))):
    q = Prenda(carpeta)
    v = juego(q.ajustar(cuerpo))
    agregar(nombre, mat, v, q.F, rigido(len(v), 'cabeza'), q.uv, q.Fuv, q.formas(formas))


def mechones():
    """Tiras de pelo sobre la melena: rompen el borde de casco y despeinan el flequillo."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    q = Prenda('hair/short02')
    v = juego(q.ajustar(cuerpo))
    T = triangular(q.F)
    piel = BVHTree.FromPolygons(v.tolist(), T.tolist())
    r = np.random.default_rng(8)
    ojos_y, cx = P['ojoI'][1], np.array([.02, P['ojoI'][1] + .125, P['cabeza'][2] - .07])
    area = np.linalg.norm(np.cross(v[T[:, 1]] - v[T[:, 0]], v[T[:, 2]] - v[T[:, 0]]), axis=1)
    centro = np.array([0, ojos_y + .02, P['cabeza'][2] + .005])
    V, F, U, k, hechos = [], [], [], 0, 0
    while hechos < 230:
        t = T[r.choice(len(T), p=area / area.sum())]
        p = v[t].T @ r.dirichlet((1, 1, 1))
        if p[1] < ojos_y - .02 or (p[1] < ojos_y + .03 and p[2] > centro[2]):
            continue
        frontal = p[2] > centro[2] + .02 and p[1] > ojos_y + .07
        largo = r.uniform(.055, .085) if frontal else r.uniform(.045, .07)
        ancho, lado, alza = r.uniform(.011, .018), r.uniform(-.6, .6), r.uniform(.002, .009)
        pts, nor = [], []
        for i in range(8):
            f = i / 7
            c_, n_, *_r = piel.find_nearest(Vector(p))
            c_, n_ = np.array(c_), np.array(n_)
            if n_ @ (c_ - centro) < 0:
                n_ = -n_
            pts.append(c_ + n_ * (.001 + alza * np.sin(f * pi * .75) + .01 * f ** 3 * (.4 + abs(lado))))
            nor.append(n_)
            d = c_ - cx
            g = uno(d) + np.array([.55 * np.sign(c_[0] + .03) * frontal + .5 * lado, -.55, .35 * frontal])
            g = uno(g - (g @ n_) * n_)
            p = c_ + g * largo / 7
            if i > 3 and ((p[1] < ojos_y + .03 and p[2] > centro[2] + .045) or (p[1] < ojos_y - .055 and p[2] > centro[2] - .03)):
                break
        if len(pts) < 5:
            continue
        hechos += 1
        pts, nor = np.array(pts), np.array(nor)
        d = uno(np.gradient(pts, axis=0))
        u = uno(np.cross(d, nor))
        tira, m = r.integers(4), len(pts)
        for i in range(m):
            f = i / (m - 1)
            a = ancho * (1 - .45 * f)
            for x in (-1, 0, 1):
                V.append(pts[i] + u[i] * x * a + nor[i] * (.0022 if x == 0 else -.001))
                U.append(((tira + .5 + x * .47) / 4, 1 - f * .98 - .01))
            if i:
                b = k + 3 * i
                F += [(b - 3, b - 2, b + 1, b), (b - 2, b - 1, b + 2, b + 1)]
        k += 3 * m
    V = np.array(V)
    T = triangular(F)
    n = normales(V, T)
    if (np.einsum('ij,ij->i', n, V - centro) > 0).mean() < .5:
        F = [f[::-1] for f in F]
    agregar('Mechones', 'Mechones', V, F, rigido(len(V), 'cabeza'), np.array(U), F)


mechones()
o = Prenda('eyes/high-poly')
v = juego(o.ajustar(cuerpo))
w = np.where(v[:, :1] > 0, rigido(len(v), 'ojoI'), rigido(len(v), 'ojoD'))
# La córnea transparente del original no hace falta: el brillo lo pone el material.
ve = [k for k, f in enumerate(o.Fuv) if not (o.uv[f].mean(0)[0] > .85 and o.uv[f].mean(0)[1] < .14)]
agregar('Ojos', 'Ojos', v, [o.F[k] for k in ve], w, o.uv, [o.Fuv[k] for k in ve])
v_traje, w_traje = traje.posada(), traje.interpolar(W)
agregar('Traje', 'Traje', v_traje, traje.F, w_traje, traje.uv, traje.Fuv)
agregar('Zapatos', 'Zapatos', zapato.posada(), zapato.F, zapato.interpolar(W), zapato.uv, zapato.Fuv)

# ---------- Capa del colegio: abierta al frente, capucha atrás y mangas anchas ----------
from mathutils import Vector
from mathutils.bvhtree import BVHTree
arbol = BVHTree.FromPolygons(v_traje.tolist(), [list(f) for f in traje.F])


def contorno(y, a, margen, tope=9):
    """Distancia del eje a la ropa interior en el ángulo a (0 = frente), sin contar los brazos."""
    d = np.array([sin(a), 0, cos(a)])
    q = arbol.ray_cast(Vector((0, y, zc)), Vector(d))[0]
    return margen + min(tope, np.hypot(q.x, q.z - zc) if q else .1)


zc = P['pecho'][2] + .02
B, C_, MA = P['brazoI'], P['codoI'], P['manoI']
hx, hy = B[0], B[1]
print('hombro', B.round(3), 'traje x hombro', v_traje[v_traje[:, 1] > hy - .02][:, 0].max().round(3))
CLARO = '#ffffff'
c = Molde(.07)
ycad = P['cadera'][1]
c.oval((0, hy - .11, zc - .012), (.178, .2, .138), CLARO, 'pecho')
c.oval((0, hy - .015, zc - .03), (.185, .062, .092), CLARO, 'pecho')
c.oval((0, hy - .3, zc - .008), (.17, .2, .132), CLARO, 'torso')
c.huso((0, ycad + .16, zc - .008), (0, ycad - .2, zc - .008), .165, .185, CLARO, 'cadera')
for s, l, _ in LADOS:
    m = np.array([s, 1, 1])
    c.oval(B * m + [-s * .01, -.008, -.004], (.062, .066, .07), CLARO, 'brazo' + l, k=.06)
    mangas = globals().get('mangas') or Molde(.04)
    mangas.huso(B * m + [0, -.01, 0], C_ * m, .06, .064, CLARO, 'brazo' + l, k=.05)
    mangas.huso(C_ * m, MA * m + (MA - C_) * m * .12, .064, .102, CLARO, 'codo' + l, k=.04)


def telar(v):
    """Pliegues que cuelgan del hombro y se cierran en el codo."""
    a = np.arctan2(v[:, 0], v[:, 2] - zc)
    brazo = np.abs(v[:, 0]) > hx - .02
    k = np.clip((hy - .02 - v[:, 1]) / .3, 0, 1)
    d = np.where(brazo, 0, .0055 * k * (np.sin(a * 9 + v[:, 1] * 3) + .5 * np.sin(a * 17 + 1)))
    s = np.sign(v[:, 0])
    t = np.clip((hy - v[:, 1]) / (hy - C_[1]), 0, 1)
    ej = np.stack([s * (hx + t * (C_[0] - hx)), v[:, 1], np.full(len(v), B[2])], 1)
    codo = np.exp(-((v[:, 1] - C_[1]) / .1) ** 2)
    db = .0032 * codo * np.sin(v[:, 1] * 95 + v[:, 2] * 46 + 2 * np.sin(v[:, 0] * 30)) + .0045 * np.clip((C_[1] - v[:, 1]) / .2, 0, 1) * np.sin(np.arctan2(v[:, 2] - .03, (v[:, 0] - s * MA[0])) * 6)
    n = v - np.where(brazo[:, None], ej, np.stack([0 * a, v[:, 1], np.full(len(v), zc)], 1))
    v = v + uno(n) * np.where(brazo, db, d)[:, None]
    return v


def fuera(v, F, margen=.012):
    """Empuja la capa para que siempre quede por fuera del saco y la alisa."""
    vec = [set() for _ in v]
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]):
            vec[a].add(b)
            vec[b].add(a)
    vec = [list(q) for q in vec]
    for vuelta in range(4):
        for i in range(len(v)):
            co, n, _, d = arbol.find_nearest(Vector(v[i]), .12)
            if co is None:
                continue
            falta = margen - (Vector(v[i]) - co).dot(n)
            if falta > 0:
                v[i] += np.array(n) * min(falta, .05)
        if vuelta < 3:
            v = np.array([.5 * v[i] + .5 * v[q].mean(0) for i, q in enumerate(vec)])
    return v


def tejer(molde, voxel=.0125):
    v, F = molde.malla(voxel)
    hs, w0, _ = molde.pesos(v, .045)
    v = fuera(telar(v), F)
    w = np.zeros((len(v), len(HUESOS)))
    for j, h in enumerate(hs):
        w[:, HUESOS.index(h)] = w0[:, j]
    return v, w, triangular(F)


def recortar(v, w, T, g):
    """Deja la parte con g>0 y corta los triángulos justo en el borde. Devuelve también ese borde."""
    v, w, g = list(v), list(w), list(g)
    corte, salida, borde = {}, [], []

    def medio(a, b):
        k = (min(a, b), max(a, b))
        if k not in corte:
            t = g[k[0]] / (g[k[0]] - g[k[1]])
            corte[k] = len(v)
            v.append(v[k[0]] * (1 - t) + v[k[1]] * t)
            w.append(w[k[0]] * (1 - t) + w[k[1]] * t)
        return corte[k]
    for t in T:
        p = [g[i] > 0 for i in t]
        if all(p):
            salida.append(tuple(t))
        elif any(p):
            solo = p.index(sum(p) == 1)
            a, b, c_ = (t[(solo + k) % 3] for k in range(3))
            x, y = medio(a, b), medio(a, c_)
            if p[solo]:
                salida.append((a, x, y))
                borde.append((x, y))
            else:
                salida += [(x, b, c_), (x, c_, y)]
                borde.append((y, x))
    return np.array(v), np.array(w), np.array(salida), borde


YC = ycad + .05                                   # ahí continúa la falda que mueve el viento
abre = lambda y: np.interp(y, [YC, hy - .32, hy - .12, hy + .03], [.092, .082, .068, .062])
# Frente abierto, cuello, puños y cadera.
cuello = lambda v: np.hypot(v[:, 0] / .083, (v[:, 2] - P['cuello'][2] - .012) / .082) - 1 + np.clip((hy + .01 - v[:, 1]) * 30, 0, 9)
puno = MA + (MA - C_) * .1
dirp = uno(MA - C_)
v, w, T = tejer(c)
v, w, T, b1 = recortar(v, w, T, np.where(v[:, 2] > zc, np.abs(v[:, 0]) - abre(v[:, 1]), 1.))
v, w, T, _ = recortar(v, w, T, cuello(v))
v, w, T, _ = recortar(v, w, T, v[:, 1] - YC)
vm, wm, Tm = tejer(mangas, .0115)
vm, wm, Tm, b2 = recortar(vm, wm, Tm, -((vm * np.c_[np.sign(vm[:, 0]), np.ones((len(vm), 2))] - puno) @ dirp))
arb = BVHTree.FromPolygons(v.tolist(), T.tolist())
k = len(v)
v, w, T = np.r_[v, vm], np.r_[w, wm], np.r_[T, Tm + k]
orillas = [b1, [(x + k, y + k) for x, y in b2]]
w /= w.sum(1, keepdims=True)
tela = lambda v: np.c_[np.arctan2(v[:, 0], v[:, 2] - zc) * .17 + np.abs(v[:, 0]) * .4, v[:, 1]] / .16
agregar('Capa', 'Capa', v, T.tolist(), w, tela(v))
n = normales(v, T)
# Vivo dorado: cordón fino sobre cada orilla.
vv, ww, tt = [], [], []
k = 0
for b in orillas:
    vivos = set(map(tuple, np.sort(T[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1).tolist()))
    for x, y in b:
        if (min(x, y), max(x, y)) not in vivos:
            continue
        d = uno(v[y] - v[x])
        for q in (x, y):
            lado = uno(np.cross(d, n[q]))
            for a in range(5):
                f = a / 5 * tau
                vv.append(v[q] + (lado * cos(f) + n[q] * sin(f)) * .0042)
                ww.append(w[q])
        tt += [(k + a, k + (a + 1) % 5, k + 5 + (a + 1) % 5, k + 5 + a) for a in range(5)]
        k += 10
agregar('Vivo', 'Metal', np.array(vv), tt, np.array(ww))
# Anillo donde nace la falda: el juego la cose justo aquí.
anillo = []
a0 = np.arctan2(abre(YC), arb.ray_cast(Vector((abre(YC) + .004, YC + .004, 1)), Vector((0, 0, -1)))[0].z - zc)
for i in range(45):
    a = pi + (i / 44 * 2 - 1) * (pi - a0 - .03)
    q = arb.ray_cast(Vector((0, YC + .004, zc)), Vector((sin(a), 0, cos(a))))[0]
    anillo.append([float(q.x), float(q.y), float(q.z)])
print('anillo radios', [round(float(np.hypot(q[0], q[2] - zc)), 3) for q in anillo])
anillo = (np.array(anillo) - P['cadera']).round(4).tolist()

# Capucha recogida sobre la espalda.
c = Molde(.035)
yh, zh = hy + .035, P['cuello'][2]
def reposo(a, r):
    x, z = sin(a) * r, zh + .008 + cos(a) * r * .95
    q = [t.ray_cast(Vector((x, 1.62, z)), Vector((0, -1, 0)))[0] for t in (arb, arbol)]
    return x, max(p.y for p in q if p), z


vuelta = []
for a in np.linspace(.75, tau - .75, 17):
    x, y, z = reposo(a, .098 + .008 * abs(sin(a)))
    vuelta.append((x, y + .006, z))
c.camino(vuelta, np.interp(np.linspace(0, 1, 17), [0, .2, .5, .8, 1], [.007, .015, .024, .015, .007]).tolist(), CLARO, 'pecho')
atras = lambda y: arb.ray_cast(Vector((0, y, -1)), Vector((0, 0, 1)))[0].z
c.oval((0, yh - .06, atras(yh - .09) - .008), (.1, .062, .042), CLARO, 'pecho', giro=(.35, 0, 0))
c.oval((0, yh - .135, atras(yh - .135) - .012), (.073, .085, .03), CLARO, 'pecho', giro=(.15, 0, 0))
c.oval((0, yh - .22, atras(yh - .22) - .004), (.03, .05, .02), CLARO, 'pecho')


def pliegue(v):
    k = np.clip((yh - .01 - v[:, 1]) / .1, 0, 1)
    v[:, 2] -= .006 * k * np.cos(v[:, 0] * 70 + v[:, 1] * 9)
    v[:, 1] += .003 * np.sin(np.arctan2(v[:, 0], v[:, 2] - zh) * 11)
    return v


v, F = c.malla(.0095, pliegue)
T2 = triangular(F)
# Por dentro la capucha muestra el forro.
nn = normales(v, T2)
hacia = np.c_[-v[:, 0], np.full(len(v), .03), zh + .012 - v[:, 2]]
g = np.minimum(np.einsum('ij,ij->i', nn, uno(hacia)) - .1, (v[:, 1] - (yh - .1)) * 20)
for _ in range(6):
    m_ = np.zeros(len(v))
    np.add.at(m_, T2.ravel(), np.repeat(g[T2].mean(1), 3))
    g = m_ / np.bincount(T2.ravel(), minlength=len(v))
for nombre, mat, q in (('Capucha', 'Capa', -g), ('CapuchaForro', 'Forro', g)):
    v2, w2, t2, _ = recortar(v, rigido(len(v), 'pecho'), T2, q)
    agregar(nombre, mat, v2, t2.tolist(), w2, tela(v2))


# Broche de dos botones y cadena, y estrella QWERTY en el pecho.
def frente(x, y):
    q = arb.ray_cast(Vector((x, y, 1)), Vector((0, 0, -1)))[0]
    q2 = arbol.ray_cast(Vector((x, y, 1)), Vector((0, 0, -1)))[0]
    return max(q.z if q else -1, q2.z if q2 else -1)


def tubo(puntos, r, lados=6):
    p = np.array(puntos)
    d = uno(np.gradient(p, axis=0))
    v, F = [], []
    for i in range(len(p)):
        a = uno(np.cross(d[i], [0, 1, .3]))
        b = np.cross(a, d[i])
        v += [p[i] + (a * cos(j / lados * tau) + b * sin(j / lados * tau)) * r for j in range(lados)]
        if i:
            k = (i - 1) * lados
            F += [(k + j, k + (j + 1) % lados, k + lados + (j + 1) % lados, k + lados + j) for j in range(lados)]
    return np.array(v), F


yb = hy - .06
xb = abre(yb) + .012
pz = []
for s in (1, -1):
    z = frente(s * xb, yb)
    aro = [(s * xb + cos(a) * .0085, yb + sin(a) * .0085, z + .004) for a in np.linspace(0, tau, 17)]
    pz += [tubo(aro, .0042), (np.array([(s * xb, yb, z + .01)] + [(s * xb + cos(a) * .0085, yb + sin(a) * .0085, z + .005) for a in np.linspace(0, tau, 17)[:-1]]), [(0, 1 + j, 1 + (j + 1) % 16) for j in range(16)])]
zz = max(frente(x, yb - .01) for x in np.linspace(-xb, xb, 9)) + .006
pz.append(tubo([(x, yb - .012 * (1 - (x / xb) ** 2), zz) for x in np.linspace(-xb, xb, 15)], .0028))
xe, ye = .118, hy - .155
ze = frente(xe, ye) + .003
nx = uno(np.array([frente(xe - .02, ye) - frente(xe + .02, ye), 0, .04]))
tx = np.cross([0, 1, 0], nx)
lug = lambda x, y, z: np.array([xe, ye, ze]) + tx * x + np.array([0, 1, 0]) * y + nx * z
pz.append(tubo([lug(cos(a) * .024, sin(a) * .024, .001) for a in np.linspace(0, tau, 25)], .0018))
est = [lug(0, 0, .006)] + [lug(sin(i * pi / 4) * r, cos(i * pi / 4) * r, .001) for i in range(8) for r in [.019 if i % 2 == 0 else .006]]
pz.append((np.array(est), [(0, 1 + (i + 1) % 8, 1 + i) for i in range(8)]))
vv, tt, k = [], [], 0
for v, F in pz:
    vv.append(v)
    tt += [tuple(i + k for i in f) for f in F]
    k += len(v)
vv = np.concatenate(vv)
agregar('Broche', 'Metal', vv, tt, rigido(len(vv), 'pecho'))


# ---------- GLB ----------
def exportar(ruta):
    j = dict(asset={'version': '2.0', 'generator': 'arte/heroe.py'}, scene=0, scenes=[], nodes=[], meshes=[], materials=[], skins=[], accessors=[], bufferViews=[],
             extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'])
    bina = bytearray()

    def vista(b, paso=None, destino=None):
        j['bufferViews'].append(dict(buffer=0, byteOffset=len(bina), byteLength=len(b), **({'byteStride': paso} if paso else {}), **({'target': destino} if destino else {})))
        bina.extend(b + bytes(-len(b) % 4))
        return len(j['bufferViews']) - 1

    def acc(x, comp, tipo, norma=False, limites=False, paso=None, destino=34962):
        a = dict(bufferView=vista(x.tobytes(), paso, destino), componentType=comp, count=len(x), type=tipo)
        if norma:
            a['normalized'] = True
        if limites:
            a.update(min=x.min(0).tolist(), max=x.max(0).tolist())
        j['accessors'].append(a)
        return len(j['accessors']) - 1

    def ralo(x, comp, datos, norma=False, corte=6e-5):
        """Los gestos mueven pocos vértices: se guardan solo esos."""
        k = np.flatnonzero(np.abs(x).max(1) > corte)
        a = dict(componentType=comp, count=len(x), type='VEC3', **({'normalized': True} if norma else {}))
        if comp == 5126:
            a.update(min=np.minimum(x.min(0), 0).astype('f4').tolist(), max=np.maximum(x.max(0), 0).astype('f4').tolist())
        if len(k):
            a['sparse'] = dict(count=len(k), indices=dict(bufferView=vista(k.astype('<u2').tobytes()), componentType=5123), values=dict(bufferView=vista(datos(x[k]).tobytes())))
        j['accessors'].append(a)
        return len(j['accessors']) - 1
    ids = {h: i for i, h in enumerate(HUESOS)}
    for h in HUESOS:
        p = PADRE[h]
        hijos = [ids[x] for x in HUESOS if PADRE[x] == h]
        j['nodes'].append(dict(name=h, translation=(P[h] - (P[p] if p else 0)).tolist(), **({'children': hijos} if hijos else {})))
    ibm = np.tile(np.eye(4, dtype='<f4').ravel(), (len(HUESOS), 1))
    ibm[:, 12:15] = [-P[h] for h in HUESOS]
    j['skins'] = [dict(joints=list(range(len(HUESOS))), inverseBindMatrices=acc(ibm, 5126, 'MAT4', destino=None))]
    mats = {}
    for m in MALLAS:
        assert len(m['v']) < 65536
        if m['material'] not in mats:
            mats[m['material']] = len(mats)
            j['materials'].append(dict(name=m['material']))
        w, k = m['w'].copy(), np.argsort(-m['w'], 1)[:, :4]
        x = np.take_along_axis(w, k, 1)
        x = np.round(x / x.sum(1, keepdims=True) * 255).astype(int)
        x[:, 0] += 255 - x.sum(1)
        k[x == 0] = 0
        at = dict(POSITION=acc(m['v'].astype('<f4'), 5126, 'VEC3', limites=True),
                  NORMAL=acc(np.c_[np.round(m['n'] * 127).astype('i1'), np.zeros(len(m['v']), 'i1')], 5120, 'VEC3', True, paso=4),
                  JOINTS_0=acc(k.astype('u1'), 5121, 'VEC4'), WEIGHTS_0=acc(x.astype('u1'), 5121, 'VEC4', True))
        if m['uv'] is not None:
            t = np.c_[m['uv'][:, 0], 1 - m['uv'][:, 1]]
            en01 = t.min() >= 0 and t.max() <= 1
            at['TEXCOORD_0'] = acc(np.round(t * 65535).astype('<u2'), 5123, 'VEC2', True) if en01 else acc(t.astype('<f4'), 5126, 'VEC2')
        q = dict(attributes=at, indices=acc(m['tri'].ravel().astype('<u2'), 5123, 'SCALAR', destino=34963), material=mats[m['material']])
        malla = dict(name=m['nombre'], primitives=[q])
        if m['formas']:
            q['targets'] = [dict(POSITION=ralo(d, 5126, lambda x: x.astype('<f4')), NORMAL=ralo(dn, 5126, lambda x: x.astype('<f4'), corte=.03)) for d, dn in m['formas'].values()]
            malla['extras'] = dict(targetNames=list(m['formas']))
        j['meshes'].append(malla)
        j['nodes'].append(dict(name=m['nombre'], mesh=len(j['meshes']) - 1, skin=0))
    n = len(HUESOS)
    j['scenes'] = [dict(nodes=[0] + list(range(n, len(j['nodes']))), extras=dict(anillo=anillo))]
    j['buffers'] = [dict(byteLength=len(bina))]
    t = json.dumps(j, separators=(',', ':')).encode()
    t += b' ' * (-len(t) % 4)
    ruta.write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(bina)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(bina), b'BIN\0') + bytes(bina))
    print(f"{ruta.stem}: {sum(len(m['tri']) for m in MALLAS)} triángulos, {ruta.stat().st_size // 1024} KB")


if __name__ == '__main__':
    exportar(SALIDA / 'heroe.glb')


# ---------- Texturas ----------
def texturas():
    import bpy
    d = SALIDA / 'heroe'
    d.mkdir(exist_ok=True)

    def abrir(r, lado):
        i = bpy.data.images.load(str(MH / r))
        i.alpha_mode = 'CHANNEL_PACKED'
        if i.size[0] != lado:
            i.scale(lado, lado)
        x = np.empty(lado * lado * 4, 'f')
        i.pixels.foreach_get(x)
        return x.reshape(lado, lado, 4)

    def guardar(x, nombre, calidad=82):
        i = bpy.data.images.new(nombre, x.shape[1], x.shape[0], alpha=True)
        i.alpha_mode = 'CHANNEL_PACKED'
        i.pixels.foreach_set(np.clip(x, 0, 1).astype('f').ravel())
        i.filepath_raw, i.file_format = str(d / (nombre + '.webp')), 'WEBP'
        i.save(quality=calidad)
    guardar(abrir('skins/young_caucasian_male/young_lightskinned_male_diffuse.png', 2048), 'piel', 93)
    for n, r in (('revuelto', 'short02'), ('largo', 'short04'), ('rizado', 'short01')):
        x = abrir(f'hair/{r}/{r}_diffuse.png', 1024)
        g = x[..., :3].mean(-1)
        q = x[..., 3] > .5
        g = np.clip((g - np.percentile(g[q], 1)) / (np.percentile(g[q], 99) - np.percentile(g[q], 1)), 0, 1)
        x[..., :3] = (.22 + .78 * g)[..., None]
        guardar(x, 'pelo_' + n)
    # Mechones: cuatro tiras de hebras finas que se juntan en la punta.
    r = np.random.default_rng(3)
    x = np.zeros((512, 512, 4))
    x[..., :3] = .5
    col = np.arange(512)
    for t in range(4):
        for h in range(75):
            a, fin, on, fa = r.uniform(-1, 1), r.uniform(.6, 1), r.uniform(.5, 3), r.uniform(0, tau)
            tono = r.uniform(.3, 1)
            for y in range(int(512 * fin)):
                f = y / 512
                cx = (t + .5) * 128 + a * (56 - 34 * f) + on * np.sin(f * 7 + fa)
                an = 1.5 * (1 - (f / fin) ** 4) + .25
                c0 = int(cx)
                for q in range(c0 - 2, c0 + 4):
                    k = np.clip(an - abs(q - cx) + .5, 0, 1)
                    if k > .05 and 0 <= q < 512:
                        fila = 511 - y
                        x[fila, q, :3] = x[fila, q, :3] * (1 - k) + tono * (.75 + .25 * np.sin(f * 9 + h)) * k
                        x[fila, q, 3] = max(x[fila, q, 3], k * min(1, y / 40 + .1))
    guardar(x, 'mechones')
    x = abrir('eyes/materials/grey_eye.png', 512)
    # El alfa marca el iris, que el juego tiñe.
    yy, xx = np.mgrid[0:512, 0:512] / 512
    iris = np.zeros((512, 512))
    for cx, cy in ((.2907, 1 - .7033), (.7067, 1 - .2967)):
        r = np.hypot(xx - cx, yy - cy)
        iris = np.maximum(iris, np.clip((.118 - r) / .012, 0, 1) * np.clip((r - .036) / .008, 0, 1))
    x[..., 3] = 1 - iris * .75
    guardar(x, 'ojos', 90)
    x = abrir('eyebrows/eyebrow009/eyebrow009.png', 256)
    x[..., :3] = 1
    guardar(x, 'cejas')
    guardar(abrir('eyelashes/eyelashes01/eyelashes01.png', 256), 'pestanas')
    guardar(abrir('teeth/teeth_base/teeth.png', 256), 'dientes')
    x = abrir('clothes/male_elegantsuit01/male_elegantsuit01_diffuse.png', 1024)
    # El alfa marca la corbata para darle el color de la túnica.
    yy, xx = np.mgrid[0:1024, 0:1024] / 1024
    zona = (xx > .355) & (xx < .425) & (yy > .815) & (yy < .93)
    azul = np.clip((x[..., 2] - x[..., 0] - .015) / .04, 0, 1) * zona
    gris = x[..., :3].mean(-1)
    x[..., :3] = x[..., :3] * (1 - azul[..., None]) + (azul * (.45 + gris * .5))[..., None]
    x[..., 3] = 1 - azul * .75
    guardar(x, 'traje', 86)
    guardar(abrir('clothes/shoes01/shoes01_diffuse.png', 512), 'zapatos')
    print('texturas', sum(f.stat().st_size for f in d.glob('*.webp')) // 1024, 'KB')


if '--texturas' in sys.argv:
    texturas()

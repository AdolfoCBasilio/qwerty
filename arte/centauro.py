"""Guardián del bosque: torso y rostro sobre la anatomía humana de heroe.py, cuerpo de caballo tordo y equipo de arquero.
Uso: python centauro.py"""
import json
import os
from math import cos, pi, sin, tau

os.environ['ROSTRO'] = json.dumps({
    'head/head-age-incr': 1.0, 'head/head-age-decr': 0, 'head/head-rectangular': .5, 'head/head-square': .25, 'head/head-oval': 0, 'head/head-fat-decr': .4,
    'cheek/@cheek-volume-decr': .75, 'cheek/@cheek-volume-incr': 0, 'cheek/@cheek-bones-incr': .9, 'chin/chin-width-incr': .55, 'chin/chin-prominent-incr': .35,
    'chin/chin-height-incr': .25, 'chin/chin-bones-incr': .4, 'nose/nose-hump-incr': .45, 'nose/nose-hump-decr': 0, 'nose/nose-scale-vert-incr': .35, 'nose/nose-scale-vert-decr': 0,
    'nose/nose-scale-depth-incr': .3, 'mouth/mouth-lowerlip-volume-incr': 0, 'mouth/mouth-laugh-lines-in': .8, 'mouth/mouth-angles-down': .4,
    'eyebrows/eyebrows-trans-down': .55, 'eyebrows/eyebrows-angle-down': .5, 'eyes/@eye-scale-incr': 0, 'eyes/@eye-bag-incr': .6,
    'ears/@ear-shape-pointed': 1, 'ears/@ear-scale-vert-incr': .7, 'neck/neck-scale-horiz-incr': .8, 'neck/neck-scale-depth-incr': .6, 'forehead/forehead-temple-decr': .3})
import numpy as np
import heroe as Hu
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from forja import *
from fieras import manta

rng = np.random.default_rng(8)
f = Fiera('centauro')
E = 1.17
P = {k: p.copy() for k, p in Hu.P.items()}
ys, yc, ojo_y = P['brazoI'][1], P['cadera'][1], P['ojoI'][1]
idx = Hu.HUESOS.index
brazo_w = lambda w: sum(w[:, idx(p + l)] for p in ('brazo', 'codo', 'mano', 'dedos', 'puntas') for l in 'ID')

# ---------- Piel: de la cadera a la coronilla, subdividida para tallar músculo ----------
alto = Hu.juego(Hu.posar(Hu.cuerpo, Hu.Wm))[:, 1]
pierna = Hu.W[:, [idx(p + l) for p in ('rodilla', 'pie') for l in 'ID']].sum(1) > .2
es_brazo = brazo_w(Hu.W) > .4
cual = [k for k, c in enumerate(Hu.caras) if not pierna[c].any() and (es_brazo[c].any() or alto[c].min() > yc - .12)]
F2, op = Hu.subdividir([Hu.caras[k] for k in cual])
U2, opu = Hu.subdividir([Hu.carasuv[k] for k in cual])
v, w, uv = op(Hu.juego(Hu.posar(Hu.cuerpo, Hu.Wm))), op(Hu.W), opu(Hu.uvb, False)
tri = Hu.triangular(F2)
G = lambda q, c, r: np.exp(-(((q - np.array(c)) / np.array(r)) ** 2).sum(-1))


def corpulencia(q, wa, s=None):
    """Hombros anchos y tórax profundo; los brazos se recorren completos."""
    q = q.copy()
    s = np.sign(q[:, 0]) if s is None else s
    k = lambda y: .2 * np.exp(-((y - ys + .02) / .17) ** 2) * paso(ys + .2, ys + .05, y) - .03 * np.exp(-((y - yc - .13) / .09) ** 2)
    dx = P['brazoI'][0] * k(ys)
    q[:, 0] += (1 - wa) * q[:, 0] * k(q[:, 1]) + wa * s * (dx + .035 * paso(ys, ys - .5, q[:, 1]))
    q[:, 2] = (q[:, 2] - P['pecho'][2]) * (1 + .16 * np.exp(-((q[:, 1] - ys + .1) / .15) ** 2) * (1 - wa)) + P['pecho'][2]
    return q


wa = np.clip(brazo_w(w), 0, 1)
# Volumen del brazo alrededor de su hueso: deltoides, bíceps, tríceps y antebrazo.
for s, l in LADOS:
    A, B, C = P['brazo' + l], P['codo' + l], P['mano' + l]
    lado = (np.sign(v[:, 0]) == s) * wa
    for a, b, g in ((A, B, lambda t: .33 * np.exp(-((t - .5) / .3) ** 2) + .2 * np.exp(-((t - .12) / .16) ** 2)), (B, C, lambda t: .34 * np.exp(-((t - .24) / .22) ** 2) + .1)):
        ab = b - a
        t = np.clip((v - a) @ ab / (ab @ ab), 0, 1)
        en = lado * ((v - a) @ ab / (ab @ ab) > -.1) * ((v - a) @ ab / (ab @ ab) < 1.02)
        c0 = a + t[:, None] * ab
        sube = paso(-.03, .2, (v - a) @ ab / (ab @ ab)) if a is B else 1
        v = v + (v - c0) * (g(t) * en * sube)[:, None]
    # Puño entornado para sostener el arco.
    for h, a in (('dedos', 1.0 if s > 0 else .55), ('puntas', 1.05 if s > 0 else .5)):
        pw = (w[:, idx('dedos' + l)] + w[:, idx('puntas' + l)]) if h == 'dedos' else w[:, idx('puntas' + l)]
        q = v - P[h + l]
        g = -s * a * pw
        v = np.where((pw > .01)[:, None], np.stack([q[:, 0] * np.cos(g) - q[:, 1] * np.sin(g), q[:, 0] * np.sin(g) + q[:, 1] * np.cos(g), q[:, 2]], -1) + P[h + l], v)
v = corpulencia(v, wa)
for n in P:
    if n[:-1] in ('brazo', 'codo', 'mano', 'dedos', 'puntas'):
        P[n] = corpulencia(P[n][None], np.ones(1), np.array([1. if n[-1] == 'I' else -1.]))[0]
n0 = normales(v, tri)

ax, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]
frente, dorso, tronco = paso(.0, .55, n0[:, 2]), paso(.0, -.5, n0[:, 2]), 1 - wa
yp, yb, yn = ys - .115, ys - .185, yc + .135            # pectoral, su borde y ombligo
om = np.exp
d = .026 * om(-((ax - .083) / .072) ** 2 - ((y - yp) / .062) ** 2) * frente
d -= .013 * om(-((y - yb + .02 * (ax / .1 - .8) ** 2) / .010) ** 2) * om(-((ax - .08) / .065) ** 4) * frente
d -= .010 * om(-(ax / .010) ** 2) * paso(yn - .02, yn + .04, y) * paso(ys, ys - .06, y) * frente
recto = om(-((ax - .036) / .031) ** 4) * paso(yn - .09, yn - .03, y) * paso(yb + .005, yb - .02, y)
for k in range(3):
    yk = yb - .035 - k * .053
    d += .0095 * om(-((y - yk) / .021) ** 2) * recto * frente
    d -= .0055 * om(-((y - yk + .0265) / .006) ** 2) * recto * frente
d -= .009 * om(-((ax - .078) / .011) ** 2) * paso(yn - .08, yn, y) * paso(yb, yb - .04, y) * frente
d += .008 * om(-((ax - .125) / .035) ** 2 - ((y - yn - .02) / .05) ** 2) * tronco
for k in range(4):                                       # serrato
    d += .006 * om(-((y - (yb + .005 - k * .034) + .5 * (ax - .13)) / .010) ** 2 - ((ax - .135) / .026) ** 2) * tronco
d -= .012 * om(-(((v - [0, yn, z.max()]) / [.009, .010, 9]) ** 2).sum(1)) * frente
d += .013 * om(-(((ax - .15) / .05) ** 2 + ((y - ys + .16) / .09) ** 2)) * dorso * tronco
d -= .012 * om(-(ax / .014) ** 2) * paso(yc, yc + .1, y) * paso(ys + .08, ys, y) * dorso
d += .010 * om(-(((ax - .045) / .025) ** 2)) * paso(yc, yc + .06, y) * paso(ys - .1, ys - .2, y) * dorso
d += .010 * om(-(((ax - .09) / .045) ** 2 + ((y - ys - .02) / .05) ** 2)) * dorso * tronco
# Clavículas y tendones del cuello.
d += .007 * om(-((y - ys - .035 - .12 * (ax - .06)) / .009) ** 2) * om(-((ax - .09) / .06) ** 4) * frente * tronco
d -= .006 * om(-((y - ys - .012 - .12 * (ax - .06)) / .012) ** 2) * om(-((ax - .09) / .05) ** 4) * frente * tronco
for s, l in LADOS:                                       # separación de deltoides, bíceps y venas del antebrazo
    A, B, C = P['brazo' + l], P['codo' + l], P['mano' + l]
    t = (v - A) @ (B - A) / ((B - A) @ (B - A))
    m = (np.sign(v[:, 0]) == s) * wa
    d += m * .009 * om(-((t - .55) / .2) ** 2) * paso(.1, .8, n0[:, 2])
    d -= m * .007 * om(-((t - .36 - .1 * n0[:, 2]) / .05) ** 2) * paso(-.6, .4, n0[:, 0] * s)
    u = (v - B) @ (C - B) / ((C - B) @ (C - B))
    d += m * .0018 * np.sin(np.arctan2(n0[:, 0], n0[:, 2]) * 5 + u * 6) * paso(0, .15, u) * paso(1, .7, u)
d += .0012 * ruido(v, 38, 2) * paso(ojo_y - .1, ojo_y - .2, y)
fr, r1, r2 = v[:, 2] > P['cabeza'][2] + .03, np.abs(v[:, 0]), v[:, 1] - ojo_y
for k in range(4):
    d -= .0019 * om(-((r2 - .043 - k * .0135 - .003 * np.sin(r1 * 70 + k)) / .0022) ** 2) * om(-(r1 / .043) ** 4) * fr
d -= .0024 * om(-((r1 - .0085) / .0026) ** 2) * om(-((r2 - .022) / .012) ** 2) * fr
for k in range(4):
    d -= .0016 * om(-((r2 - .002 + (k - 1.5) * (.006 + (r1 - .05) * .35)) / .0019) ** 2) * om(-((r1 - .058) / .009) ** 2) * fr
d -= .0030 * om(-((r1 - .024 - .30 * np.maximum(-r2 - .035, 0)) / .0038) ** 2) * om(-((r2 + .058) / .021) ** 4) * fr
d -= .0020 * om(-((r2 + .018 + .25 * (r1 - .03)) / .0026) ** 2) * om(-((r1 - .032) / .014) ** 2) * fr
v = v + n0 * d[:, None]
# Orejas en punta, tiradas hacia atrás.
oreja = paso(.074, .083, np.abs(v[:, 0])) * paso(ojo_y - .015, ojo_y + .022, v[:, 1]) * (v[:, 1] > ojo_y - .03) * (np.abs(v[:, 2] - P['cabeza'][2]) < .06)
k = oreja * paso(ojo_y - .01, ojo_y + .035, v[:, 1]) ** 1.5
v = v + np.stack([np.sign(v[:, 0]) * .010 * k, .040 * k, -.020 * k], -1)
v[:, 2] += -(v[:, 2] - (P['cabeza'][2] - .02)) * .55 * k * paso(.4, 1, k)
piel_n = normales(v, tri)

# A escala de centauro, con la cadera sobre la cruz del caballo.
T0 = V(0, 1.47 - E * yc, .53 - E * P['cadera'][2])
subir = lambda q: np.asarray(q) * E + T0
v = subir(v)
P = {k: subir(q) for k, q in P.items()}
ojo_y, ys, yc = P['ojoI'][1], subir([0, ys, 0])[1], 1.47
cz = P['cabeza'][2]
print({k: q.round(3).tolist() for k, q in P.items() if k[-1] != 'D'})

H = f.hueso
H('raiz', (0, 0, 0)).hueso('lomo', (0, 1.25, 0), 'raiz').hueso('torso', (0, 1.42, .5), 'lomo').hueso('pecho', P['pecho'], 'torso').hueso('cabeza', P['cuello'] * .4 + P['cabeza'] * .6, 'pecho')
for s, l in LADOS:
    H('brazo' + l, P['brazo' + l], 'pecho').hueso('codo' + l, P['codo' + l], 'brazo' + l).hueso('mano' + l, P['mano' + l], 'codo' + l)


def pesos(w, y=None):
    r = {}
    for h, a in (('cadera', 'torso'), ('torso', 'torso'), ('pecho', 'pecho'), ('cuello', None), ('cabeza', 'cabeza')):
        if a:
            r[a] = r.get(a, 0) + w[:, idx(h)]
    r['pecho'] = r['pecho'] + .45 * w[:, idx('cuello')]
    r['cabeza'] = r['cabeza'] + .55 * w[:, idx('cuello')]
    for l in 'ID':
        r['torso'] = r['torso'] + w[:, idx('muslo' + l)]
        r['cabeza'] = r['cabeza'] + w[:, idx('ojo' + l)]
        for h in ('brazo', 'codo'):
            r[h + l] = w[:, idx(h + l)]
        r['mano' + l] = sum(w[:, idx(h + l)] for h in ('mano', 'dedos', 'puntas'))
    return r


# Piel curtida: más oscura en pliegues, rojiza en hombros, manos y nariz; barba al ras y nacimiento del pelo en gris.
W = pesos(w)
tono = np.tile(V(.70, .575, .505), (len(v), 1))
pliegue = np.clip(d * 55, -1, 1)
tono = tono * (1 + .26 * np.minimum(pliegue, 0) + .06 * np.maximum(pliegue, 0))[:, None]
rojo = .5 * paso(ys - .1, ys + .02, v[:, 1]) * paso(ojo_y - .2, ojo_y - .28, v[:, 1]) + .7 * (W['manoI'] + W['manoD'])
tono = tono * (1 - .5 * np.clip(rojo, 0, 1)[:, None] * V(.02, .16, .2))
tono = tono * (1 + .09 * ruido(v, 7, 3))[:, None]
for s in (1, -1):                                        # pezones
    c = v[np.argmin(np.linalg.norm((v - [s * .115 * E, ys - .15 * E, v[W['pecho'] > .5][:, 2].max()]) * [1, 1, .3], axis=1))]
    tono = mixto(tono, V(.5, .3, .25), .75 * np.exp(-(np.linalg.norm(v - c, axis=1) / .013) ** 4))
rel = v - V(0, ojo_y, cz)
barba = paso(-.050 * E, -.068 * E, rel[:, 1]) * paso(-.15, -.12, rel[:, 1]) * paso(-.0, .03, rel[:, 2]) * (1 - np.exp(-(rel[:, 0] / .03) ** 2 - ((rel[:, 1] + .073 * E) / .011) ** 2))
tono = tono * (1 - .5 * barba * (.7 + .5 * ruido(v, 120, 1)))[:, None]
CEN = V(0, ojo_y + .035 * E, cz + .012)
dirc = uno(v - CEN)
az, po = np.arctan2(np.abs(dirc[:, 0]), dirc[:, 2]), np.arccos(np.clip(dirc[:, 1], -1, 1))
linea = np.interp(az, [0, .5, .95, 1.35, 1.9, pi], [1.0, .96, 1.1, 1.24, 2.05, 2.3])   # hasta dónde baja el pelo según el lado
cuero = paso(linea + .06, linea - .1, po) * (W['cabeza'] > .5)
tono = mixto(tono, V(.2, .19, .18), .85 * cuero)
tono = mixto(tono, V(.30, .19, .16), .6 * np.clip(-pliegue - .5, 0, 1))
# Une posición y dibujo de la piel en vértices únicos.
Tu = Hu.triangular(U2)
par, inv = np.unique(np.c_[tri.ravel(), Tu.ravel()], axis=0, return_inverse=True)
a = par[:, 0]
uvp = uv[par[:, 1]]
tri_p = inv.reshape(-1, 3)
tri_p = tri_p[(v[a][:, 1] > 1.488)[tri_p].any(1) | (np.abs(v[a][:, 0]) > .27)[tri_p].all(1)]   # bajo el cinto sigue el caballo
piel = dict(v=v[a], n=piel_n[a], tri=tri_p, c=np.clip(tono[a], 0, 1), uv=np.c_[uvp[:, 0], 1 - uvp[:, 1]], w={h: x[a] for h, x in W.items()})
f.malla('Piel', 'Piel', aligerar_piel(piel, 24000))
mallas = {m['nombre']: m for m in Hu.MALLAS}
for nombre, material, c in (('Ojos', 'Iris', V(.72, .6, .47)), ('Cejas', 'Cejas', V(.33, .31, .29))):
    m = mallas[nombre]
    f.malla(nombre, material, dict(v=subir(m['v']), n=m['n'], tri=m['tri'], c=np.tile(c, (len(m['v']), 1)), uv=np.c_[m['uv'][:, 0], 1 - m['uv'][:, 1]], w={'cabeza': np.ones(len(m['v']))}))

# ---------- Caballo ----------
PELO, CALZA = '#a39d96', '#2a2624'
c = Molde(.12)
grupa(c, PELO, 'lomo')
c.oval((0, 1.2, .42), (.265, .31, .29), PELO, 'lomo').oval((0, 1.16, .58), (.2, .21, .15), PELO, 'lomo')
c.camino([(0, 1.28, .42), (0, 1.42, .5), (0, 1.5, .525)], [.24, .178, .15], PELO, ['lomo', 'torso'], k=.1)
cascos = []
for s, l in LADOS:
    c.oval((s * .11, 1.13, .67), (.105, .15, .1), PELO, 'lomo', k=.045).oval((s * .07, 1.46, .6), (.075, .07, .07), PELO, 'torso', k=.06)
    c.oval((s * .115, 1.44, .52), (.085, .085, .115), PELO, 'torso', k=.05)
    cascos += [pata_caballo(f, c, s * .185, .5, False, l, 'lomo', PELO, PELO, '#1f1b19', 1.32), pata_caballo(f, c, s * .195, -.6, True, l, 'lomo', PELO, PELO, '#1f1b19', 1.32)]


def talla(q, n):
    e = musculo_caballo(q)
    e -= .016 * om(-(q[:, 0] / .022) ** 2) * paso(.95, 1.05, q[:, 1]) * paso(1.4, 1.25, q[:, 1]) * paso(.5, .62, q[:, 2])
    r = np.abs(q[:, 1] - .12) < .1
    return e + .004 * ruido(q, 60, 2) * r


pinta = lambda q, n, t, h: rodado(q, t, '#b9b4ad', '#47423f', CALZA, .6, .95)
cab = fundir(c, .0165, 16000, .06, talla, pinta)
f.malla('Cuerpo', 'Pelaje', cab)
f.malla('Cascos', 'Casco', *cascos)
# Cernejas sobre los cascos.
cern = []
for m in cascos:
    h = next(iter(m['w']))
    x, zc = m['v'][:, 0].mean(), m['v'][:, 2].mean()
    for i in range(15):
        g = i * tau / 15 + rng.normal(0, .1)
        e = V(sin(g), 0, cos(g))
        p = V(x, .17, zc - .025) + e * .043
        cern.append(tarjeta([p, p + e * .035 + [0, -.05, 0], p + e * .048 + [0, -.13, 0]], .026, e, '#2e2927', h, 2, punta='#6b635d', pasos=4, n=e))

# ---------- Melena larga peinada hacia atrás ----------
cabeza = piel['w']['cabeza'] > .5
craneo = BVHTree.FromPolygons(piel['v'].tolist(), piel['tri'][cabeza[piel['tri']].all(1)].tolist())


def sobre_piel(d, alza):
    q = craneo.ray_cast(Vector(CEN + d * .5), Vector(-d))[0]
    r = min(np.linalg.norm(np.array(q) - CEN), .17 * E) if q else .1 * E
    return CEN + d * (r + alza)


GRIS = ('#8c8781', '#6f6a65', '#a8a39c', '#57524e', '#b9b4ac')
pelo = []
for i in range(340):
    lado = rng.choice((-1, 1))
    g = rng.uniform(0, 2.6)
    f0 = np.interp(g, [0, .5, .95, 1.35, 1.9, pi], [1.0, .96, 1.1, 1.24, 2.0, 2.2]) - (abs(rng.normal(0, .5)) if i > 150 else rng.uniform(-.03, .07))
    f0 = max(.12, f0)
    d0 = V(lado * sin(g) * sin(f0), cos(f0), cos(g) * sin(f0))
    atras = uno(V(lado * rng.uniform(.0, .55), rng.uniform(-.45, .1), -1))
    capa, onda, fase = rng.uniform(.003, .026), rng.uniform(.004, .012), rng.uniform(0, tau)
    pts, no = [], []
    for t in np.linspace(0, 1, 7):
        e = uno(d0 * (1 - t) + atras * t + V(0, .55 * sin(t * pi) * (d0[2] > -.3), 0))
        pts.append(sobre_piel(e, capa * min(1, t * 4 + .1)))
        no.append(e)
    L, p = rng.uniform(.3, .52), pts[-1]
    for k in range(1, 7):
        t = k / 6
        p = p + V(onda * sin(t * 7 + fase) + lado * .003, -L / 6 * (.65 + .35 * t), (-.024 * (1 - t) - .004))
        pts.append(p)
        no.append(uno(V(lado * .3, .2, -1)))
    cd = np.linspace(0, 1, len(pts))
    m = tarjeta(pts, rng.uniform(.0085, .0155), no[3], GRIS[i % 5], {'cabeza': ((0, .6, .85), (1, 1, .25)), 'pecho': ((0, .6, .85), (0, 0, .75))}, 2, pasos=13, perfil=(.7, 1, 1, .8), punta='#cbc6bd' if i % 4 == 0 else None, raiz=.75)
    # Cada tira se acuesta sobre el cráneo y toma su luz.
    q = curva(no, 13)
    dd = uno(np.gradient(curva(pts, 13), axis=0))
    u = uno(np.cross(dd, uno(q)))
    aa = np.linalg.norm(m['v'][1::2] - m['v'][::2], axis=1)[:, None] / 2
    ce = curva(pts, 13)
    m['v'][::2], m['v'][1::2] = ce - u * aa, ce + u * aa
    m['n'] = np.repeat(uno(uno(q) + V(0, .25, 0)), 2, 0)
    pelo.append(m)
# Crin baja que une la espalda con el lomo.
pelo += cola_caballo(f, 1.42, -.86, ('#c9c4bb', '#9a948c', '#e3dfd6', '#7a746d'), 'lomo', rng, 80, 1.02)
f.malla('Melena', 'Crin', *pelo, *cern)

# ---------- Equipo: cinturón, bandolera, brazaletes, collar, carcaj y arco ----------
cuerpo = BVHTree.FromPolygons(piel['v'].tolist(), piel['tri'].tolist())


def rayo(c, d, arbol=cuerpo, lejos=0, h=.01):
    """Sale desde dentro del cuerpo: el primer cruce es la piel, sin tropezar con los brazos."""
    q = arbol.ray_cast(Vector(np.asarray(c)), Vector(d))[0]
    return (np.array(q) if q else np.asarray(c) + d * .17) + d * h


def correa(c, u, w_, ancho, tono, hueso, arbol=cuerpo, h=.009, cols=56, orla='#1f120a', lejos=.7, sube=lambda g: 0):
    """Cinta de cuero cerrada en el plano u-w, con filos oscuros."""
    n_ = uno(np.cross(u, w_))
    filas, p, t = 5, [], []
    G_ = np.linspace(0, tau, cols)
    medio = [rayo(c + n_ * sube(g), u * sin(g) + w_ * cos(g), arbol, lejos, h) for g in G_]
    R = [np.linalg.norm(m - c) for m in medio]
    for i in range(filas):
        q = i / (filas - 1) * 2 - 1
        for j, g in enumerate(G_):
            e = u * sin(g) + w_ * cos(g)
            x = rayo(c + n_ * (sube(g) + q * ancho / 2), e, arbol, lejos, h if abs(q) < .9 else h * .35)
            p.append(x)
            t.append(color(orla) if abs(q) > .6 else color(tono))
    m = manta(np.array(p), filas, cols, np.array(t), 'torso')
    if isinstance(hueso, str):
        m['w'] = {hueso: np.ones(len(p))}
    else:                                                # hereda el movimiento de la piel que cubre
        i = cercanos(piel['v'], m['v'])
        m['w'] = {h_: x[i] for h_, x in piel['w'].items()}
    return m


X, Y, Z = np.eye(3)
cuero, metal = [], []
atras = lambda g: -.02 * cos(g) * (1 if cos(g) > 0 else 2.6)   # el cinto sube por la espalda
cz_ = P['cadera'][2]
cuero.append(correa(V(0, 1.535, cz_), X, Z, .062, '#5a3a22', 'torso', h=.02, sube=atras))
cuero.append(correa(V(0, 1.498, cz_), X, Z, .03, '#3b2515', 'torso', h=.027, sube=atras))
fre = rayo(V(0, 1.513, cz_), Z, h=.026)
metal += [bola(fre, (.037, .037, .012), '#a87a35', 'torso', 20, 10), bola(fre + [0, 0, .009], (.02, .02, .009), '#e2b768', 'torso', 14, 8)]
for g in np.linspace(.35, tau - .35, 17):
    metal.append(bola(rayo(V(0, 1.535 + atras(g), cz_), V(sin(g), 0, cos(g)), h=.021), (.007,) * 3, '#b98d48', 'torso', 7, 5))
inc = uno(V(1, 1.05, 0))
cuero.append(correa(V(0, ys - .16, P['pecho'][2]), inc, Z, .036, '#4a2f1b', None, h=.007))
q = rayo(V(0, ys - .16, P['pecho'][2]), uno(inc * -.12 + Z), h=.012)
metal.append(bola(q, (.024, .024, .008), '#a87a35', 'pecho', 16, 8))
for s, l in LADOS:
    A, B = P['codo' + l], P['mano' + l]
    antebrazo = BVHTree.FromPolygons(piel['v'].tolist(), piel['tri'][((piel['w']['codo' + l] + piel['w']['mano' + l]) > .5)[piel['tri']].all(1)].tolist())
    dd = uno(B - A)
    u = uno(np.cross(dd, Z))
    w_ = np.cross(u, dd)
    c0 = A + (B - A) * .66
    cuero.append(correa(c0, u, w_, .135, '#4d311d', 'codo' + l, antebrazo, .007, 30, lejos=.2))
    for k in (-1, 0, 1):
        cuero.append(correa(c0 + dd * k * .042, u, w_, .012, '#8b6237', 'codo' + l, antebrazo, .012, 30, orla='#6b4826', lejos=.2))
# Collar: cordón, cuentas azules y cristal.
cuello = V(0, P['cuello'][1] + .012, P['cuello'][2] - .012)
pts = []
for g in np.linspace(-pi, pi, 41):
    e = V(sin(g), 0, cos(g))
    baja = .235 * np.exp(-(g / .55) ** 2) + .03 * (g > -1.6) * (g < 1.6) * cos(g)
    pts.append(rayo(cuello - [0, baja, 0], e, h=.006))
cor = tubo(pts, (.0042,), '#2a1a10', 'pecho', 5, 90)
cuero.append(dict(cor, uv=None))
for k in (13, 15, 17, 23, 25, 27):
    metal.append(bola(pts[k] + [0, 0, .004], (.0095,) * 3, '#2f6fa8', 'pecho', 10, 7))
pc = pts[20] + V(0, -.022, .006)
metal.append(tubo([pc + [0, .03, 0], pc + [0, .008, .004], pc + [0, -.024, .002], pc + [0, -.045, 0]], (.004, .013, .012, .001), '#9fd4ea', 'pecho', 6, 8, '#e4f7ff'))
# Carcaj en el costado derecho, con flechas emplumadas.
b0, b1 = V(-.335, 1.23, .3), V(-.315, 1.66, .13)
dq = uno(b1 - b0)
cuero.append(dict(tubo([b0, b0 + dq * .06, b0 + dq * .3, b1], (.03, .056, .064, .072), '#4a2d19', 'torso', 16, 14, '#6a4427'), uv=None))
for t in (.12, .4):
    cuero.append(dict(tubo([b0 + dq * (t - .012), b0 + dq * (t + .012)], (.071, .073), '#a27b42', 'torso', 16, 3), uv=None))
madera, plumas = [], []
for k in range(8):
    g, r = k * 2.4, .014 + .032 * (k % 3) / 2
    e = np.cross(dq, uno(V(sin(g), .1, cos(g)))) * r
    p = b1 + e
    fin = p + dq * rng.uniform(.13, .2) + e * .5
    madera.append(tubo([p - dq * .1, fin], (.0055,), '#7a5a38', 'torso', 5, 3))
    for j in range(3):
        n_ = uno(np.cross(dq, V(sin(j * 2.1), .2, cos(j * 2.1))))
        q0 = fin - dq * .1
        x = np.array([q0, q0 + dq * .02 + n_ * .022, fin - dq * .005 + n_ * .018, fin - dq * .012])
        plumas.append(dict(v=x, n=np.tile(uno(np.cross(dq, n_)), (4, 1)), tri=np.array([(0, 1, 2), (0, 2, 3)]), c=np.tile(color(('#d8d2c4', '#5a6f86', '#2c2a2c')[k % 3]), (4, 1)), uv=None, w={'torso': np.ones(4)}))
# Arco recurvo en la mano izquierda: en reposo va a lo largo del costado y sube al apuntar.
gp = P['dedosI'] + V(-.028, -.018, 0)
arco = [gp + V(0, yy, zz) for zz, yy in ((-.80, .13), (-.74, .185), (-.55, .17), (-.3, .06), (-.1, 0), (0, -.004), (.1, 0), (.3, .06), (.55, .17), (.74, .185), (.80, .13))]
madera.append(tubo(arco, (.007, .010, .014, .018, .021, .022, .021, .018, .014, .010, .007), '#4a2c18', 'manoI', 8, 48, '#5a3820', normal=X, plano=1.35))
cuero.append(dict(tubo([gp + V(0, 0, -.07), gp, gp + V(0, 0, .07)], (.025, .026, .025), '#2c1a10', 'manoI', 10, 9, anillos=9, hondo=.15), uv=None))
for zz in (-.42, .42):
    cuero.append(dict(tubo([gp + V(0, .115 - .012, zz - .02), gp + V(0, .115 + .008, zz + .02)] if zz > 0 else [gp + V(0, .115 + .008, zz - .02), gp + V(0, .115 - .012, zz + .02)], (.02, .02), '#a27b42', 'manoI', 9, 4), uv=None))
H('cuerda', gp + V(0, .178, 0), 'manoI').hueso('flecha', gp + V(0, .178, 0), 'cuerda')
hilo = tubo([gp + V(0, .178, -.745), gp + V(0, .178, 0), gp + V(0, .178, .745)], (.0032,), '#d9d0b8', 'manoI', 4, 3)
cen = np.abs(hilo['v'][:, 2] - gp[2]) < .1
hilo['w'] = {'manoI': 1. * ~cen, 'cuerda': 1. * cen}
f0 = gp + V(0, .178, 0)
fl = [tubo([f0, f0 + V(0, -.84, 0)], (.0055,), '#8a6a45', 'flecha', 6, 3), tubo([f0 + V(0, -.83, 0), f0 + V(0, -.85, 0), f0 + V(0, -.92, 0)], (.004, .015, .0005), '#c8ccd0', 'flecha', 5, 6, plano=.35)]
for j in range(3):
    n_ = V(sin(j * 2.1), 0, cos(j * 2.1))
    x = np.array([f0 + [0, -.03, 0], f0 + V(0, -.045, 0) + n_ * .024, f0 + V(0, -.12, 0) + n_ * .02, f0 + [0, -.14, 0]])
    fl.append(dict(v=x, n=np.tile(uno(np.cross(Y, n_)), (4, 1)), tri=np.array([(0, 1, 2), (0, 2, 3)]), c=np.tile(color('#d8d2c4'), (4, 1)), uv=None, w={'flecha': np.ones(4)}))
sin_uv = lambda q: [dict(m, uv=None) for m in q]
f.malla('Correas', 'Cuero', *sin_uv(cuero))
f.malla('Herrajes', 'Metal', *sin_uv(metal))
f.malla('Arco', 'Madera', *sin_uv(madera), *sin_uv([hilo]))
f.malla('Flechas', 'Hojas', *sin_uv(plumas), *sin_uv(fl))
f.exportar()

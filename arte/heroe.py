"""Protagonista de Mundo mágico. Genera assets/magia/personajes/heroe.glb."""
import sys
from math import cos, sin, pi, tau
import numpy as np
from taller import Molde, Modelo, Suma, bola, mechon, lineal, rotar

m = Modelo('heroe')
H = m.hueso
H('raiz', (0, 0, 0))
H('cadera', (0, .93, 0), 'raiz')
H('torso', (0, 1.03, 0), 'cadera')
H('pecho', (0, 1.2, 0), 'torso')
H('cuello', (0, 1.43, -.01), 'pecho')
H('cabeza', (0, 1.51, 0), 'cuello')
LADOS = ((1, 'I'), (-1, 'D'))
for s, l in LADOS:
    H('brazo' + l, (s * .185, 1.355, -.01), 'pecho')
    H('codo' + l, (s * .245, 1.105, -.015), 'brazo' + l)
    H('mano' + l, (s * .285, .872, .01), 'codo' + l)
    H('dedos' + l, (s * .297, .79, .02), 'mano' + l)
    H('muslo' + l, (s * .092, .89, 0), 'cadera')
    H('rodilla' + l, (s * .1, .49, .01), 'muslo' + l)
    H('pie' + l, (s * .104, .1, -.015), 'rodilla' + l)
    H('ojo' + l, (s * .06, 1.634, .106), 'cabeza')
    H('parpado' + l, (s * .06, 1.634, .106), 'cabeza')
    H('ceja' + l, (s * .064, 1.682, .15), 'cabeza')

# El color base es casi blanco: el juego lo tiñe con lo que elija la persona.
CLARO, RUBOR = '#f6f2ee', '#f5dacd'

# Cabeza. Cráneo, pómulos, mandíbula marcada, nariz con aletas y orejas con pliegue.
c = Molde(.04)
c.oval((0, 1.68, -.02), (.138, .142, .155), CLARO, 'cabeza')
c.oval((0, 1.607, .043), (.099, .09, .094), CLARO, 'cabeza', k=.06)
c.oval((0, 1.559, .098), (.04, .028, .036), CLARO, 'cabeza', k=.045)
c.oval((0, 1.512, .099), (.027, .019, .023), CLARO, 'cabeza', k=.04)
for s, l in LADOS:
    c.huso((s * .084, 1.594, -.004), (s * .064, 1.548, .032), .03, .023, CLARO, 'cabeza', k=.04)
    c.huso((s * .064, 1.548, .032), (s * .017, 1.512, .094), .023, .018, CLARO, 'cabeza', k=.035)
    c.oval((s * .07, 1.601, .09), (.035, .023, .031), RUBOR, 'cabeza', giro=(0, 0, s * .35), k=.045)
    c.huso((s * .026, 1.679, .134), (s * .094, 1.683, .094), .013, .011, CLARO, 'cabeza', k=.03)
    # Oreja: concha hundida y borde enrollado.
    g = (0, s * .5, 0)
    c.oval((s * .143, 1.62, -.012), (.011, .034, .022), RUBOR, 'cabeza', giro=g, k=.016)
    borde = [(s * .147, 1.606, .008), (s * .152, 1.632, .009), (s * .158, 1.656, -.004), (s * .162, 1.652, -.026), (s * .159, 1.626, -.034), (s * .15, 1.6, -.02), (s * .146, 1.589, -.004)]
    c.camino(borde, [.0045, .0055, .006, .006, .0055, .0065, .007], CLARO, 'cabeza', k=.009)
c.huso((0, 1.672, .137), (0, 1.616, .1625), .0085, .0105, CLARO, 'cabeza', k=.024)
c.oval((0, 1.607, .1665), (.0135, .0115, .0125), RUBOR, 'cabeza', k=.013)
for s in (1, -1):
    c.oval((s * .0135, 1.602, .1565), (.0085, .0075, .0105), RUBOR, 'cabeza', k=.009)
c.huso((0, 1.55, -.022), (0, 1.38, -.02), .05, .06, CLARO, 'cuello', k=.045)
for s in (1, -1):
    c.huso((s * .047, 1.53, -.005), (s * .012, 1.39, .035), .009, .009, CLARO, 'cuello', k=.03)


def hundir_ojos(v):
    for s in (1, -1):
        d = v - np.array([s * .06, 1.634, .14])
        f = np.exp(-(((d[:, 0] / .037) ** 2 + (d[:, 1] / .031) ** 2 + (d[:, 2] / .06) ** 2)) ** 1.6)
        v[:, 2] -= .034 * f
        # Orificios de la nariz y comisuras.
        d = v - np.array([s * .0085, 1.5955, .16])
        v[:, 1] += .0045 * np.exp(-((d[:, 0] / .0055) ** 2 + (d[:, 1] / .006) ** 2 + (d[:, 2] / .008) ** 2))
        d = v - np.array([s * .036, 1.557, .125])
        v[:, 2] -= .004 * np.exp(-((d[:, 0] / .007) ** 2 + (d[:, 1] / .009) ** 2 + (d[:, 2] / .03) ** 2))
    d = v - np.array([0, 1.58, .14])
    v[:, 2] -= .002 * np.exp(-((d[:, 0] / .0045) ** 2 + (d[:, 1] / .009) ** 2 + (d[:, 2] / .04) ** 2))
    d = v - np.array([0, 1.534, .13])
    v[:, 2] -= .004 * np.exp(-((d[:, 0] / .024) ** 2 + (d[:, 1] / .006) ** 2 + (d[:, 2] / .04) ** 2))
    return v


def cara_redonda(v):
    f = np.clip((1.64 - v[:, 1]) / .12, 0, 1) * (v[:, 1] > 1.47)
    v[:, 0] *= 1 + .11 * f
    v[:, 1] += .012 * f * (v[:, 2] > .02)
    return v


def cara_afilada(v):
    f = np.clip((1.62 - v[:, 1]) / .12, 0, 1) * (v[:, 1] > 1.47)
    v[:, 0] *= 1 - .13 * f
    v[:, 1] -= .017 * f * (v[:, 2] > .04)
    return v


def sonrisa_mejillas(v):
    for s in (1, -1):
        d = v - np.array([s * .07, 1.592, .11])
        f = np.exp(-(d ** 2).sum(1) / .0011)
        v += f[:, None] * np.array([s * .004, .009, .007])
    return v


piel = m.material('Piel', .62)
m.fundir('Cabeza', c, .0056, piel, .03, reducir=13000, relieve=hundir_ojos, sombra=.22,
         claves={'redonda': cara_redonda, 'afilada': cara_afilada, 'sonrisa': sonrisa_mejillas})

# Apoyar boca, cejas y pecas sobre la piel real.
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import bpy
arbol = BVHTree.FromObject(bpy.data.objects['Cabeza'], bpy.context.evaluated_depsgraph_get())


def frente(x, y):
    toque = arbol.ray_cast(Vector((x, -1, y)), Vector((0, 1, 0)))[0]
    return -toque.y if toque else .12


# Manos con dedos separados.
for s, l in LADOS:
    c = Molde(.013)
    x = s * .29
    c.huso((s * .275, .93, 0), (x, .845, .012), .029, .032, CLARO, 'mano' + l)
    c.oval((x, .838, .014), (.022, .04, .038), CLARO, 'mano' + l)
    for i in range(4):
        z = -.018 + i * .0205
        largo = (.056, .066, .07, .06)[i]
        c.huso((x + s * .003, .812, z), (x - s * .004, .812 - largo * .55, z + .003), .0112, .0104, CLARO, 'dedos' + l, k=.007)
        c.huso((x - s * .004, .812 - largo * .55, z + .003), (x - s * .02, .812 - largo, z + .006), .0104, .0085, CLARO, 'dedos' + l, k=.007)
    c.huso((x - s * .004, .86, .04), (x - s * .014, .815, .066), .0125, .0095, CLARO, 'mano' + l, k=.012)
    m.fundir('Mano' + l, c, .0055, piel, .018, reducir=1300, sombra=.2)

# Ojos: globo, iris y pupila son piezas aparte para que la mirada se mueva.
ojos, iris, negro = m.material('Ojos', .18), m.material('Iris', .16), m.material('Pupila', .12)
parpados, blanco, pestanas = Suma(), Suma(), Suma()
aro, pupila, luz = Suma(), Suma(), Suma()
for s, l in LADOS:
    p = np.array([s * .06, 1.634, .106])
    blanco.mas(bola(p, (.034, .036, .034), 18, 12), '#fbf8f2', 'ojo' + l)
    aro.mas(bola(p, (.0347, .0367, .0347), 28, 6, corte=.63, giro=(pi / 2, 0, 0)), '#ffffff', 'ojo' + l, '#3c3c3c')
    pupila.mas(bola(p, (.0353, .0373, .0353), 20, 4, corte=.35, giro=(pi / 2, 0, 0)), '#0c0a12', 'ojo' + l)
    luz.mas(bola(p + [.0085, .0105, .0322], .0044, 8, 6), '#ffffff', 'ojo' + l)
    parpados.mas(bola(p, (.0368, .0388, .0368), 24, 9, corte=pi * .48, giro=(-.53, 0, s * -.1)), CLARO, 'parpado' + l)
    # Pestañas: franja oscura sobre el borde del párpado, más larga hacia afuera.
    G, vv = rotar(-.53, 0, s * -.1), []
    for i in range(17):
        a = -1.25 + 2.5 * i / 16
        fuera = .5 + .5 * a * s / 1.25
        largo = (.0018 + .0068 * fuera ** 1.6) * (1 - abs(a / 1.32) ** 6)
        for ang, rr in ((pi * .455, .0374), (pi * .482, .0381), (pi * .474 - .1 * fuera, .0379 + largo)):
            vv.append(p + G @ (np.array([sin(ang) * sin(a), cos(ang), sin(ang) * cos(a)]) * rr))
    pestanas.mas((np.array(vv), [(3 * i + j, 3 * i + 3 + j, 3 * i + 3 + (j + 1) % 3, 3 * i + (j + 1) % 3) for i in range(16) for j in range(3)]), '#0c0a12', 'parpado' + l)
for nombre, d, mat in (('Globos', blanco, ojos), ('Iris', aro, iris), ('Pupilas', pupila, negro)):
    m.objeto(nombre, *d.datos()[:2], d.datos()[2], d.datos()[3], mat, sombra=.1)
m.objeto('Brillo', *luz.datos(), m.material('Luz', .1, brillo='#ffffff'), sombra=0)
m.objeto('Pestanas', *pestanas.datos(), m.material('Pestana', .5, doble=True), sombra=0)
m.objeto('Parpados', *parpados.datos(), m.material('Parpado', .62, doble=True), sombra=.15)


# Boca: labio superior con arco, labio inferior lleno y fondo oscuro. Cambia con cada gesto.
FILAS = 8


def labio(curva, abre, ancho=.03, lleno=1):
    v, caras, n = [], [], 19
    for i in range(n):
        u = i / (n - 1) * 2 - 1
        x = ancho * u
        borde = max(0, 1 - abs(u) ** 2.4)
        arco = 1 - .3 * np.exp(-(u / .17) ** 2)
        eje = 1.557 + curva * (u * u - .45)
        sup, inf = .0082 * borde * arco * lleno, .0098 * borde * lleno
        ab = abre * np.sqrt(borde)
        for y, z in ((eje + ab + sup, -.0012), (eje + ab + sup * .5, .0036), (eje + ab + .0004, .0028), (eje + ab - .0002, -.001),
                     (eje - ab - .0002, -.001), (eje - ab - .0004, .003), (eje - ab - inf * .5, .0048), (eje - ab - inf, -.0012)):
            v.append((x, y, frente(x, y) + (z * (.25 + .75 * borde) if z > 0 else z + .0006)))
        if i:
            k = (i - 1) * FILAS
            caras += [(k + j, k + j + 1, k + FILAS + j + 1, k + FILAS + j) for j in range(FILAS - 1)]
    return np.array(v), caras


v, caras = labio(.004, .0001)
tono = np.tile(np.array([lineal(q) for q in ('#e0a690', '#cf8076', '#a9524f', '#4a1b20', '#4a1b20', '#b05a55', '#d88a7e', '#e0a690')]), (19, 1))
m.objeto('Boca', v, caras, tono, 'cabeza', m.material('Boca', .42, doble=True), sombra=0, claves={
    'sonrisa': lambda _: labio(.0165, .003, .037, .85)[0],
    'asombro': lambda _: labio(0, .0125, .018, .9)[0],
    'esfuerzo': lambda _: labio(-.01, .0035, .031, .8)[0],
    'serio': lambda _: labio(-.004, .0002, .028)[0]})

cejas = Suma()
for s, l in LADOS:
    f = np.linspace(0, 1, 7)
    x, y = s * (.02 + .083 * f), 1.683 + .017 * np.sin(np.minimum(1, f * 1.45) * pi / 2) - .034 * np.maximum(0, f - .6) ** 1.2
    cejas.mas(mechon([(a, b, frente(a, b) + .0052) for a, b in zip(x, y)], .0066, .42, 6, 11, normal=(0, 0, 1)), CLARO, 'ceja' + l)
pelo = m.material('Pelo', .36)
m.objeto('Cejas', *cejas.datos(), pelo, sombra=.1)
pecas = Suma()
rng = np.random.default_rng(5)
for i in range(22):
    s = 1 if i % 2 else -1
    x, y = s * rng.uniform(.02, .092), rng.uniform(1.584, 1.612)
    pecas.mas(bola((x, y, 0), (.0021, .0019, .0008), 6, 4), '#a3583a', 'cabeza')
pv, pc, pt, pw = pecas.datos()

# --- Cabello: cada mechón recorre el cráneo desde el remolino y luego cae; nada queda como casco ni como púas.
CRANEO, RAD = np.array([0, 1.675, -.018]), np.array([.147, .152, .166])
REMOLINO = np.array([.16, .86, -.48]) / np.linalg.norm([.16, .86, -.48])
RAYA = -.3


def unidad(q):
    return q / (np.linalg.norm(q) + 1e-9)


def cinta(c, normales, ancho, grueso, punta=.5, corte=((-1, 0), (-.5, .75), (0, 1), (.5, .75), (1, 0), (0, -.6))):
    """Mechón aplanado con lomo, orientado con la superficie de la cabeza."""
    n = len(c)
    d = np.gradient(c, axis=0)
    v, caras, L = [], [], len(corte)
    for i in range(n):
        t = i / (n - 1)
        u = unidad(np.cross(unidad(d[i]), normales[i]))
        w = unidad(np.cross(u, unidad(d[i])))
        k = min(1, .55 + t * 2.2) * (1 - max(0, (t - punta) / (1 - punta)) ** 1.7) + .02
        for a, b in corte:
            v.append(c[i] + u * a * ancho * k + w * b * grueso * k)
        if i:
            q = (i - 1) * L
            caras += [(q + j, q + (j + 1) % L, q + L + (j + 1) % L, q + L + j) for j in range(L)]
    v = np.array(v)
    # Cuidar que las caras miren hacia afuera.
    a, b, e = v[caras[0][0]], v[caras[0][1]], v[caras[0][3]]
    if np.dot(np.cross(b - a, e - a), (a + b) / 2 - c[0]) < 0:
        caras = [q[::-1] for q in caras]
    return v, caras


def recorrido(d, estilo, r, capa):
    fino = r.uniform(-1, 1)
    frontal = d[2] > .05 and d[1] > .3
    largo = {'revuelto': 1.0, 'largo': 2.4, 'rizado': .8}[estilo] * r.uniform(.85, 1.15)
    if estilo == 'revuelto' and not frontal:
        largo *= .82 if d[1] > 0 else .72
    tope = r.uniform(.2, .4)
    lado = 1 if d[0] > RAYA else -1
    paso, pts, nor, libre = .1, [], [], None
    n = max(5, int(largo / paso))
    for i in range(n + 1):
        t = i / n
        if libre is None:
            alza = .035 + capa + (.075 if estilo == 'revuelto' else .05) * sin(min(1, t * 1.25) * pi * .62)
            alza += .05 * max(0, d[2]) * t
            if estilo == 'revuelto':
                alza += .07 * max(0, t - .72) * (1 + fino)
            q = CRANEO + d * RAD * (1 + alza)
            pts.append(q)
            nor.append(unidad(d / RAD))
            baja = -(REMOLINO - np.dot(REMOLINO, d) * d)
            f = unidad(baja) * 1.0 + np.array([lado * (1.15 if d[2] > .0 and d[1] > .1 else .1), -.55, 0]) + np.array([.22 * fino, 0, .1 * fino])
            if d[2] > .55 and estilo != 'revuelto':
                f = f + [lado * 1.6, 0, -.5]
            f = unidad(f - np.dot(f, d) * d)
            sig = unidad(d + f * paso)
            # El flequillo termina antes de los ojos.
            if sig[2] > .5 and sig[1] < tope and abs(sig[0]) < .72:
                if estilo == 'revuelto':
                    if i > 3:
                        break
                sig = unidad(d + unidad(np.array([lado * 1.0, -.12, -.5]) - np.dot([lado * 1.0, -.12, -.5], d) * d) * paso)
            if estilo == 'largo' and sig[1] < -.12:
                libre = q
            d = sig
        else:
            # Más abajo de la sien el cabello largo cuelga y se recoge un poco en la punta.
            j = len(pts)
            fuera = np.array([nor[-1][0], 0, min(nor[-1][2], .25)])
            q = pts[-1] + np.array([0, -.033, 0]) + fuera * (.004 - .0032 * max(0, j - 12)) + np.array([0, 0, -.0035])
            # Termina donde empieza la ropa.
            if q[1] < 1.43 + .018 * fino:
                break
            pts.append(q)
            nor.append(unidad(fuera))
    return np.array(pts), np.array(nor)


def cabellera(estilo):
    base = Molde(.03)
    base.oval(CRANEO + [0, .006, -.01], (.146, .15, .16), '#8a8a8a', 'cabeza')
    base.oval((0, 1.61, -.072), (.1, .082, .074), '#8a8a8a', 'cabeza', k=.05)
    v, caras = base.malla(.012)
    # Se hunde poco a poco hacia el rostro para que no se note un borde.
    f = np.clip(v[:, 2] / .05, 0, 1) * np.clip((1.772 - .75 * np.abs(v[:, 0]) - v[:, 1]) / .04, 0, 1)
    v = CRANEO + (v - CRANEO) * (1 - .26 * f[:, None])
    suma = Suma().mas((v, caras), '#7c7c80', 'cabeza')
    tonos = ('#ffffff', '#b4b2ba', '#dcdae0', '#8e8c96', '#c8c6cf')
    r = np.random.default_rng(12)
    N = {'revuelto': 330, 'largo': 260, 'rizado': 230}[estilo]
    for i in range(N):
        y = 1 - 1.72 * (i + .5) / N
        a = i * 2.39996 + r.uniform(-.12, .12)
        h = np.sqrt(max(0, 1 - y * y))
        d = np.array([h * sin(a), y, h * cos(a)])
        if d[2] > .1 and y < .54 - .5 * max(0, abs(d[0]) - .5):
            continue
        if abs(d[0]) > .8 and d[2] > -.25 and y < -.12:
            continue
        if estilo == 'rizado' and y < -.42:
            continue
        # Las raíces altas van por encima: así se arma por capas.
        capa = .012 + .03 * max(0, y) + r.uniform(0, .022)
        c, n = recorrido(d, estilo, r, capa)
        if len(c) < 4:
            continue
        ancho, grueso = r.uniform(.013, .021), .006
        if estilo == 'rizado':
            t = np.linspace(0, 1, 19)
            idx = t * (len(c) - 1)
            k = np.minimum(idx.astype(int), len(c) - 2)
            fr = (idx - k)[:, None]
            c, n = c[k] * (1 - fr) + c[k + 1] * fr, n[k] * (1 - fr) + n[k + 1] * fr
            dd = np.gradient(c, axis=0)
            fase, giro = r.uniform(0, tau), r.choice((-1, 1))
            R = .013 * np.minimum(1, t * 3)
            for q in range(len(c)):
                u = unidad(np.cross(unidad(dd[q]), n[q]))
                ang = fase + giro * t[q] * tau * 2.1
                c[q] = c[q] + u * cos(ang) * R[q] + n[q] * (sin(ang) * R[q] + .012 + .02 * t[q])
            ancho, grueso = r.uniform(.0095, .013), .0068
        suma.mas(cinta(c, n, ancho, grueso, .45) if estilo == 'revuelto' else cinta(c, n, ancho, grueso, .7, ((-1, 0), (0, 1), (1, 0), (0, -.7))), tonos[i % 5], 'cabeza', '#ffffff')
    if estilo == 'largo':
        # Trenza de tres cabos sujeta con una cuenta.
        for h in range(3):
            t = np.linspace(0, 1, 34)
            eje = np.stack([.142 - .012 * t, 1.6 - .3 * t, .05 + .035 * t], 1)
            f = t * tau * 2.6 + h * tau / 3
            c = eje + np.stack([np.sin(f) * .0125, np.zeros(34), np.sin(2 * f) * .007], 1)
            suma.mas(cinta(c, np.tile([.6, 0, .8], (34, 1)), .0105, .0095, .9), tonos[h], 'cabeza', '#ffffff')
    m.objeto('Pelo_' + estilo, *suma.datos(), pelo, sombra=.3)


for e in ('revuelto', 'largo', 'rizado'):
    cabellera(e)

# --- Ropa
tela, ribete = m.material('Tela', .86), m.material('Ribete', .7)
cuero, metal, camisa = m.material('Cuero', .6), m.material('Metal', .32, .85), m.material('Camisa', .9)


def aro_tela(y, rx, rz, alto, z=0, n=36, bulto=0):
    t = np.linspace(0, tau, n + 1)[:-1]
    v, caras = [], []
    perfil = ((-1, .96), (-.6, 1.05), (.6, 1.05), (1, .96))
    for j, (h, k) in enumerate(perfil):
        v += [(sin(a) * rx * (k + bulto * np.sin(a * 6 + j)), y + h * alto / 2, z + cos(a) * rz * (k + bulto * np.sin(a * 6 + j))) for a in t]
        if j:
            b = (j - 1) * n
            caras += [(b + i, b + (i + 1) % n, b + n + (i + 1) % n, b + n + i) for i in range(n)]
    return np.array(v), caras


def arrugas(centro_y, fuerza, n=9):
    def f(v):
        a = np.arctan2(v[:, 0], v[:, 2])
        k = np.clip((centro_y - v[:, 1]) / .3, 0, 1)
        d = fuerza * k * (np.sin(a * n + v[:, 1] * 7) * .7 + np.sin(a * (n * 2 + 1) + 1.3) * .3)
        r = np.hypot(v[:, 0], v[:, 2]) + 1e-6
        v[:, 0] += v[:, 0] / r * d
        v[:, 2] += v[:, 2] / r * d
        return v
    return f


def pliegue_cintura(v):
    v = arrugas(1.36, .0045, 7)(v)
    k = np.exp(-((v[:, 1] - 1.05) / .055) ** 2)
    a = np.arctan2(v[:, 0], v[:, 2])
    d = .0042 * k * np.sin(v[:, 1] * 150 + 2.2 * np.sin(a * 3))
    q = np.hypot(v[:, 0], v[:, 2]) + 1e-6
    v[:, 0] += v[:, 0] / q * d
    v[:, 2] += v[:, 2] / q * d
    return v


c = Molde(.06)
c.oval((0, 1.265, -.004), (.168, .15, .113), CLARO, 'pecho')
c.oval((0, 1.345, -.012), (.192, .064, .088), CLARO, 'pecho')
c.oval((0, 1.1, 0), (.135, .13, .1), CLARO, 'torso')
c.oval((0, .965, 0), (.156, .1, .118), CLARO, 'cadera')
m.fundir('Tunica', c, .0092, tela, .07, reducir=5600, relieve=pliegue_cintura, sombra=.36)
tronco = BVHTree.FromObject(bpy.data.objects['Tunica'], bpy.context.evaluated_depsgraph_get())


def torso(a, y):
    """Punto de la túnica visto desde afuera en el ángulo a."""
    d = np.array([sin(a), 0, cos(a)])
    q = tronco.ray_cast(Vector((d[0], -d[2], y)), Vector((-d[0], d[2], 0)))[0]
    return np.array([q.x, q.z, -q.y])


def franja(puntos, normales, ancho, alza=.004, arriba=None):
    v, caras = [], []
    p = np.array(puntos)
    d = np.gradient(p, axis=0)
    for i in range(len(p)):
        u = np.cross(d[i], normales[i])
        u /= np.linalg.norm(u) + 1e-9
        for a, b in ((-1, -.0015), (-.8, alza), (.8, alza), (1, -.0015)):
            v.append(p[i] + u * a * ancho + normales[i] * b)
        if i:
            k = (i - 1) * 4
            caras += [(k + j, k + 4 + j, k + 5 + j, k + 1 + j) for j in range(3)]
    return np.array(v), caras


def reparto(y):
    f = np.clip((y - 1.1) / .12, 0, 1)
    return {'pecho': f, 'torso': 1 - f}


# Pechera: vivos dorados, botones y bandolera de cuero.
vivos, botones, banda = Suma(), Suma(), Suma()
for s in (1, -1):
    ys = np.linspace(1.33, 1.005, 14)
    v, caras = franja([torso(np.arctan2(s * .034, .11), y) for y in ys], [np.array([0, 0, 1])] * 14, .0062, .003)
    vivos.mas((v, caras), CLARO, reparto(v[:, 1]))
for y in (1.255, 1.195, 1.135, 1.075):
    v, caras = bola(torso(0, y) + [0, 0, .001], (.0095, .0095, .006), 10, 6)
    botones.mas((v, caras), '#ffffff', reparto(v[:, 1]))
an = np.linspace(0, tau, 41)
v, caras = franja([torso(a, 1.165 - .135 * sin(a)) for a in an], [np.array([sin(a), 0, cos(a)]) for a in an], .0165, .007)
banda.mas((v, caras), '#ffffff', reparto(v[:, 1]))
m.objeto('Vivos', *vivos.datos(), m.material('RibeteDoble', .7, doble=True), sombra=.2)
m.objeto('Botones', *botones.datos(), metal, sombra=.1)
m.objeto('Bandolera', *banda.datos(), m.material('CueroDoble', .55, doble=True), sombra=.25)

# Faldón abierto al frente, con vuelo propio: sigue a la cadera y a cada pierna.
v, caras, w = [], [], []
N, A = 44, 12
for j in range(A + 1):
    f = j / A
    for i in range(N + 1):
        a = .16 + (tau - .32) * i / N
        r = .137 + .105 * f ** .85 + .013 * f * np.sin(a * 8) + .006 * f * np.sin(a * 17)
        v.append((sin(a) * r, .985 - .42 * f - .012 * f * np.sin(a * 8), cos(a) * r * .84))
        lado = np.clip(.5 + sin(a) * 1.4, 0, 1)
        g = .62 * f
        w.append((1 - g, g * lado, g * (1 - lado)))
        if j and i:
            k = (j - 1) * (N + 1) + i - 1
            caras.append((k, k + N + 1, k + N + 2, k + 1))
v, w = np.array(v), np.array(w)
pesosf = (['cadera', 'musloI', 'musloD'], w)
borde = [i for i, q in enumerate(caras) if i // N >= A - 1 or i % N in (0, N - 1)]
m.objeto('Faldon', v, [q for i, q in enumerate(caras) if i not in set(borde)], lineal(CLARO), pesosf, m.material('TelaDoble', .86, doble=True), sombra=.45)
m.objeto('FaldonBorde', v, [caras[i] for i in borde], lineal(CLARO), pesosf, m.material('RibeteDoble', .7, doble=True), sombra=.35)

hebillas = Suma()
for s, l in LADOS:
    c = Molde(.035)
    c.oval((s * .175, 1.343, -.01), (.054, .053, .057), CLARO, 'brazo' + l)
    c.huso((s * .19, 1.345, -.01), (s * .245, 1.105, -.015), .057, .05, CLARO, 'brazo' + l)
    c.huso((s * .245, 1.105, -.015), (s * .283, .935, .004), .05, .07, CLARO, 'codo' + l)

    def pliegues(v, s=s):
        t = np.clip((1.2 - v[:, 1]) / .28, 0, 1)
        d = .0045 * t * np.sin(v[:, 1] * 95 + v[:, 2] * 22)
        eje = np.stack([s * (.19 + (1.345 - v[:, 1]) * .23), v[:, 1], np.full(len(v), -.008)], 1)
        n = v - eje
        return v + n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-6) * d[:, None]
    m.fundir('Manga' + l, c, .0105, tela, .045, reducir=1500, relieve=pliegues, sombra=.34)
    puno = Suma()
    for r, y, mat in ((.082, .93, 0), (.08, .954, 0)):
        t = np.linspace(0, tau, 23)[:-1]
        vv = np.array([(s * .284 + cos(a) * r, y + dy, .004 + sin(a) * r) for dy in (-.016, .016) for a in t] + [(s * .284 + cos(a) * r * .74, .928, .004 + sin(a) * r * .74) for a in t])
        cc = [(i, 22 + i, 22 + (i + 1) % 22, (i + 1) % 22) for i in range(22)] + [(i, (i + 1) % 22, 44 + (i + 1) % 22, 44 + i) for i in range(22)]
        puno.mas((vv, cc), CLARO, 'codo' + l)
    m.objeto('Puno' + l, *puno.datos(), m.mats['RibeteDoble'], sombra=.2)

    c = Molde(.04)
    c.huso((s * .09, .92, 0), (s * .1, .49, .012), .083, .055, '#e7e1dc', 'muslo' + l)
    c.huso((s * .1, .49, .012), (s * .104, .3, -.005), .055, .05, '#e7e1dc', 'rodilla' + l)
    m.fundir('Pantalon' + l, c, .0135, m.material('Pantalon', .9), .05, reducir=900, sombra=.35)
    c = Molde(.03)
    c.huso((s * .103, .4, -.005), (s * .104, .12, -.018), .068, .052, '#ffffff', 'rodilla' + l)
    c.huso((s * .104, .075, -.035), (s * .108, .052, .1), .05, .045, '#ffffff', 'pie' + l)
    c.oval((s * .11, .047, .118), (.047, .037, .055), '#ffffff', 'pie' + l)
    c.oval((s * .104, .062, -.045), (.045, .05, .045), '#ffffff', 'pie' + l)

    def suela(v):
        v[:, 1] = np.maximum(v[:, 1], .012)
        return v
    m.fundir('Bota' + l, c, .0105, cuero, .035, reducir=1400, relieve=suela, sombra=.35,
             color=lambda v, t: t * np.where(v[:, 1:2] < .03, .4, 1) * np.where(np.abs(v[:, 1:2] - .395) < .028, 1.25, 1))
    heb = Suma()
    for y, r in ((.33, .0665), (.2, .059)):
        t = np.linspace(0, tau, 19)[:-1]
        vv = np.array([(s * .1035 + cos(a) * r * k, y + dy, -.008 + sin(a) * r * k) for dy, k in ((-.011, 1.02), (.011, 1.03)) for a in t])
        heb.mas((vv, [(i, 18 + i, 18 + (i + 1) % 18, (i + 1) % 18) for i in range(18)]), '#5a4436', 'rodilla' + l)
    v, caras = aro_tela(.398, .076, .076, .058, z=-.006, n=22, bulto=.012)
    v[:, 0] += s * .103
    heb.mas((v, caras), '#c9a78c', 'rodilla' + l)
    for y, z in ((.33, .061), (.2, .049)):
        v, caras = bola((s * .1035, y, z), (.0125, .0135, .005), 4, 4, giro=(0, 0, pi / 4))
        hebillas.mas((v, caras), '#ffffff', 'rodilla' + l)
    m.objeto('Correas' + l, *heb.datos(), m.material('CueroDoble', .55, doble=True), sombra=.2)


cinto = Suma().mas(aro_tela(.99, .153, .121, .052), '#ffffff', 'cadera')
for s in (1, -1):
    c = Molde(.012).oval((s * .148, .915, .028), (.027, .045, .038), '#ffffff', 'cadera').oval((s * .153, .938, .03), (.029, .026, .042), '#c9b7a8', 'cadera')
    m.fundir('Bolsa' + ('I' if s > 0 else 'D'), c, .0085, cuero, .02, reducir=420)
m.objeto('Cinto', *cinto.datos(), m.mats['CueroDoble'], sombra=.2)

# Esclavina: tela con caída sobre los hombros, vivo dorado y capucha recogida atrás.
perfil = np.array([(.084, .08, 1.452), (.1, .092, 1.44), (.145, .108, 1.432), (.2, .124, 1.42), (.246, .138, 1.386), (.268, .15, 1.334), (.272, .154, 1.316), (.274, .156, 1.302)])
N, v, w = 60, [], []
for j, (rx, rz, y) in enumerate(perfil):
    f = j / (len(perfil) - 1)
    for i in range(N):
        a = tau * i / N
        onda = 1 + .035 * f ** 2 * sin(a * 9 + .4) + .014 * f ** 2 * sin(a * 17)
        # Al frente y atrás baja un poco más que sobre los hombros.
        v.append((np.sign(sin(a)) * abs(sin(a)) ** .8 * rx * onda, y - (.03 * f + .028 * sin(f * pi)) * cos(a) ** 2, -.01 + cos(a) * rz * onda))
        g = .55 * f * max(0, abs(sin(a)) - .45) / .55
        w.append((1 - g, g * (sin(a) > 0), g * (sin(a) <= 0)))
v, w = np.array(v), np.array(w, float)
v_esclavina = v
tira = lambda a, b: [(j * N + i, (j + 1) * N + i, (j + 1) * N + (i + 1) % N, j * N + (i + 1) % N) for j in range(a, b) for i in range(N)]
huesos = ['pecho', 'brazoI', 'brazoD']
dentro = v - np.c_[np.sin(np.tile(np.arange(N), len(perfil)) * tau / N), np.full(len(v), 1.2), np.cos(np.tile(np.arange(N), len(perfil)) * tau / N)] * .005
capa = m.material('Capa', .88)
fuera = tira(0, len(perfil) - 2)
m.objeto('Esclavina', np.r_[v, dentro], fuera + [tuple(k + len(v) for k in q[::-1]) for q in tira(0, len(perfil) - 1)], lineal(CLARO), (huesos, np.r_[w, w]), capa, sombra=.4)
m.objeto('EsclavinaBorde', v * [1.004, 1, 1.004], tira(len(perfil) - 3, len(perfil) - 1), lineal(CLARO), (huesos, w), m.mats['RibeteDoble'], sombra=.3)
c = Molde(.03)
vuelta = [(sin(a) * .118, 1.447 - .012 * abs(cos(a)), -.02 + cos(a) * .108) for a in np.linspace(1.05, tau - 1.05, 13)]
c.camino(vuelta, [.012, .017, .022, .026, .029, .031, .032, .031, .029, .026, .022, .017, .012], CLARO, 'pecho')
c.oval((0, 1.4, -.15), (.1, .06, .042), CLARO, 'pecho', giro=(.3, 0, 0))
c.oval((0, 1.335, -.178), (.07, .075, .028), CLARO, 'pecho', giro=(.12, 0, 0))
c.oval((0, 1.262, -.182), (.03, .045, .018), CLARO, 'pecho')


def pliegue_capucha(v):
    k = np.clip((1.43 - v[:, 1]) / .1, 0, 1)
    v[:, 2] -= .005 * k * np.cos(v[:, 0] * 75 + v[:, 1] * 9)
    return v


m.fundir('Capucha', c, .0095, capa, .04, reducir=3600, relieve=pliegue_capucha, sombra=.4)
solapa = aro_tela(1.432, .078, .076, .044, z=-.008)
m.objeto('CuelloCamisa', *solapa, lineal(CLARO), 'pecho', camisa, sombra=.2)

# Broche: estrella dentro de una órbita, emblema de QWERTY.
br = Suma()
m.objeto('Hebillas', *hebillas.datos(), metal, sombra=.1, suave=False)
centro = np.array([0, 1.345, np.interp(-1.345, -v_esclavina[::60, 1], v_esclavina[::60, 2]) + .013])
t = np.linspace(0, tau, 25)[:-1]
vv = []
for a in t:
    for b in np.linspace(0, tau, 7)[:-1]:
        vv.append(centro + [cos(a) * (.029 + .0032 * cos(b)), sin(a) * (.029 + .0032 * cos(b)), .0032 * sin(b)])
br.mas((np.array(vv), [(i * 6 + j, ((i + 1) % 24) * 6 + j, ((i + 1) % 24) * 6 + (j + 1) % 6, i * 6 + (j + 1) % 6) for i in range(24) for j in range(6)]), '#ffffff', 'pecho')
est = [centro + [0, 0, .008]] + [centro + [sin(a) * r, cos(a) * r, 0] for i in range(8) for a, r in [(i * pi / 4, .024 if i % 2 == 0 else .0075)]] + [centro - [0, 0, .004]]
br.mas((np.array(est), [(0, 1 + (i + 1) % 8, 1 + i) for i in range(8)] + [(9, 1 + i, 1 + (i + 1) % 8) for i in range(8)]), '#fff3c4', 'pecho')
heb = centro * 0 + [0, .99, .1275]
vv = np.array([heb + [x * .027, y * .023, z * .006] for z in (0, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
br.mas((vv, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), '#ffffff', 'cadera')
m.objeto('Broche', *br.datos(), metal, sombra=.1, suave=False)

for i in range(0, len(pv), 30):
    q = pv[i:i + 30]
    q[:, 2] += frente(q[:, 0].mean(), q[:, 1].mean())
m.objeto('Pecas', pv, pc, pt, pw, m.material('Pecas', .8), sombra=0)

if '--ver' in sys.argv:
    for nombre, tono in dict(Piel='#d99a72', Parpado='#d1906a', Pelo='#1b1a26', Tela='#16566b', TelaDoble='#16566b', Ribete='#d9a441', RibeteDoble='#d9a441', Cuero='#5b3a2a', CueroDoble='#5b3a2a', Capa='#22304f', Pantalon='#343044', Iris='#3f9c86', Metal='#e8bd62').items():
        nt = m.mats[nombre].node_tree
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
        mix.inputs[0].default_value = 1
        cap = [n for n in nt.nodes if n.type == 'VERTEX_COLOR'][0]
        nt.links.new(cap.outputs[0], mix.inputs[6])
        mix.inputs[7].default_value = (*lineal(tono), 1)
        nt.links.new(mix.outputs[2], nt.nodes['Principled BSDF'].inputs['Base Color'])
    # Tres hojas independientes para poder revisarlas a la vez: 0 rostro, 1 cuerpo, 2 otros peinados.
    ruta, hoja = sys.argv[-2], int(sys.argv[-1])
    cara = (0, 1.6, 0)
    vistas = ([(.02, .02, cara, 1.25), (.75, .05, cara, 1.25), (pi / 2, .05, cara, 1.25), (pi - .4, .15, cara, 1.25)],
              [(.35, .06), (pi - .5, .1), (.35, .05, (0, 1.2, 0), 1.9)],
              [(.5, .05, cara, 1.35)])[min(hoja, 2)]
    vivo = ('revuelto', 'revuelto', 'largo', 'rizado')[hoja]
    m.retrato(f'{ruta}{hoja}', vistas, centro=(0, .93, 0), dist=4.2, lente=70, tam=(480, 600), ocultar=['Pelo_' + o for o in ('revuelto', 'largo', 'rizado') if o != vivo])
else:
    m.exportar()

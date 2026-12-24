"""Criaturas de Mundo mágico. Uso: python criaturas.py dragon|hipogrifo|arana|lechuza|centauro|fogoncillo|ciervo|todas
Diseños propios de QWERTY. Con «--ver RUTA» hace una hoja de revisión en vez de exportar."""
import sys
from math import cos, sin, pi, tau
import numpy as np
from taller import Molde, Modelo, Suma, bola, mechon, lineal

LADOS = ((1, 'I'), (-1, 'D'))


def moteado(fr=6, cantidad=.18, vientre=None, bajo=None, semilla=0):
    """Textura pintada en los vértices; vientre aclara lo que mira hacia abajo."""
    def f(v, t):
        q = v * fr + semilla
        n = np.sin(q[:, 0] * 1.7 + np.sin(q[:, 2] * 1.3)) * np.sin(q[:, 1] * 2.1 + 1.2 * np.sin(q[:, 0])) * np.sin(q[:, 2] * 1.9 + q[:, 1])
        n = n * .7 + .3 * np.sin(q[:, 0] * 5.1) * np.sin(q[:, 1] * 4.7) * np.sin(q[:, 2] * 5.3)
        t = t * (1 + cantidad * n)[:, None]
        if vientre:
            k = np.clip(bajo(v), 0, 1)[:, None]
            t = t * (1 - k) + lineal(vientre) * k
        return t
    return f


def pluma(a, b, ancho, normal=(0, 1, 0)):
    """Hoja plana con raquis: dos caras inclinadas."""
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    u = np.cross(d, normal)
    u /= np.linalg.norm(u) + 1e-9
    w = np.cross(u, d)
    w /= np.linalg.norm(w) + 1e-9
    v, caras = [], []
    for i, (t, k) in enumerate(((0, .45), (.3, .95), (.65, 1), (.88, .72), (1, .12))):
        c = a + d * t
        v += [c - u * ancho * k - w * ancho * .12, c + w * ancho * .12, c + u * ancho * k - w * ancho * .12]
        if i:
            q = (i - 1) * 3
            caras += [(q, q + 1, q + 4, q + 3), (q + 1, q + 2, q + 5, q + 4)]
    return np.array(v), caras


def ojo(suma, c, r, lado, hueso, color, frente=.75):
    """Globo con iris y pupila que mira al frente y un poco afuera."""
    c = np.array(c, float)
    d = np.array([lado * (1 - frente), 0, frente])
    d /= np.linalg.norm(d)
    suma['ojo'].mas(bola(c, r, 14, 9), '#fbf4e2', hueso)
    ang = np.arctan2(d[0], d[2])
    suma['ojo'].mas(bola(c, r * 1.03, 16, 4, corte=.85, giro=(pi / 2, ang, 0)), color, hueso)
    suma['negro'].mas(bola(c, r * 1.06, 14, 4, corte=.45, giro=(pi / 2, ang, 0)), '#0b0910', hueso)
    suma['luz'].mas(bola(c + d * r * .98 + [r * .2, r * .3, 0], r * .13, 6, 4), '#ffffff', hueso)


def ojos(m):
    s = {'ojo': Suma(), 'negro': Suma(), 'luz': Suma()}

    def poner():
        m.objeto('Ojos', *s['ojo'].datos(), m.material('Ojos', .2), sombra=.1)
        m.objeto('Pupilas', *s['negro'].datos(), m.material('Pupila', .1), sombra=0)
        m.objeto('Brillos', *s['luz'].datos(), m.material('Luz', .1, brillo='#ffffff'), sombra=0)
    return s, poner


def ala_plumas(m, hombro, codo, muneca, punta, largo, colores, mat, n=(6, 7, 9), ancho=.075):
    """Tres capas de plumas repartidas en brazo, antebrazo y mano."""
    for s, l in LADOS:
        esp = np.array([s, 1, 1])
        P = [np.array(q, float) * esp for q in (hombro, codo, muneca, punta)]
        padre = 'pecho' if 'pecho' in m.huesos else 'torso'
        for i in range(3):
            m.hueso(f'ala{l}{i + 1}', P[i], padre if i == 0 else f'ala{l}{i}')
        suma = Suma()
        for tramo in range(3):
            a, b, h = P[tramo], P[tramo + 1], f'ala{l}{tramo + 1}'
            suma.mas(mechon([a, (a + b) / 2 + [0, .02, .03], b + (b - a) * .08], ancho * (.95 - .22 * tramo), .75, 7, 6), colores[0], h)
            for capa, (escala, alto) in enumerate(((1, 0), (.62, .022), (.34, .04))):
                cuantas = n[tramo] + (2 if capa == 2 else 0)
                for i in range(cuantas):
                    f = (i + .5) / cuantas
                    base = a + (b - a) * f + [0, alto, .01]
                    atras = np.array([s * (.12 + .1 * f), -.05, -1.0])
                    if tramo == 2:
                        g = f ** .9 * 1.18
                        atras = np.array([s * (.22 + np.sin(g)), -.02, -np.cos(g)])
                    atras /= np.linalg.norm(atras)
                    L = largo * escala * ((.72, .85, 1.12)[tramo] + .1 * np.sin(f * pi))
                    suma.mas(pluma(base, base + atras * L, ancho * (.92 if capa == 0 else .8)), colores[min(capa, 2)] if capa else colores[1], h, colores[3] if capa == 0 else None)
        m.objeto('Ala' + l, *suma.datos(), mat, sombra=.38)


# ---------------------------------------------------------------- dragón
def dragon():
    m = Modelo('dragon')
    H = m.hueso
    H('raiz', (0, 0, 0))
    H('pecho', (0, .1, .7), 'raiz')
    H('cola1', (0, .0, -1.5), 'raiz')
    cuello = [(0, .35, 1.7), (0, .8, 2.5), (0, 1.22, 3.3)]
    for i, q in enumerate(cuello):
        H(f'cuello{i + 1}', q, 'pecho' if i == 0 else f'cuello{i}')
    H('cabeza', (0, 1.5, 4.0), 'cuello3')
    H('mandibula', (0, 1.38, 4.25), 'cabeza')
    colaz = [-1.5, -2.8, -4.1, -5.4, -6.7, -8.1]
    for i in range(1, 5):
        H(f'cola{i + 1}', (0, -.05 - .06 * i, colaz[i]), f'cola{i}')
    OBS, VIENTRE = '#3a1526', '#c98a4a'
    c = Molde(.35)
    c.oval((0, .1, .75), (.86, .92, 1.15), OBS, 'pecho')
    c.oval((0, .02, -.55), (.68, .74, 1.2), OBS, 'raiz')
    c.camino([(0, .3, 1.4)] + cuello[1:] + [(0, 1.52, 3.95)], [.68, .5, .4, .36], OBS, ['cuello1', 'cuello2', 'cuello3'])
    c.camino([(0, 0, -1.3)] + [(0, -.05 - .06 * i, colaz[i]) for i in range(1, 6)], [.6, .43, .32, .22, .13, .05], OBS, [f'cola{i}' for i in range(1, 6)])
    # cráneo, hocico, arcos y mejillas
    c.oval((0, 1.62, 4.2), (.4, .32, .5), OBS, 'cabeza', k=.2)
    c.huso((0, 1.62, 4.5), (0, 1.5, 5.45), .28, .19, OBS, 'cabeza', k=.2)
    c.oval((0, 1.57, 5.45), (.23, .14, .2), OBS, 'cabeza', k=.12)
    for s, l in LADOS:
        c.huso((s * .27, 1.8, 4.68), (s * .37, 1.88, 4.2), .085, .13, OBS, 'cabeza', k=.12)
        c.oval((s * .3, 1.45, 4.1), (.15, .21, .3), OBS, 'cabeza', k=.12)
        H('pd' + l + '1', (s * .62, -.25, 1.05), 'pecho')
        H('pd' + l + '2', (s * .85, -.95, .75), 'pd' + l + '1')
        H('pt' + l + '1', (s * .5, -.15, -1.05), 'raiz')
        H('pt' + l + '2', (s * .82, -.95, -.8), 'pt' + l + '1')
        c.huso((s * .6, -.2, 1.05), (s * .85, -.95, .75), .33, .2, OBS, 'pd' + l + '1', k=.2)
        c.huso((s * .85, -.95, .75), (s * .85, -1.55, 1.1), .2, .13, OBS, 'pd' + l + '2', k=.12)
        c.oval((s * .5, -.2, -1.0), (.36, .5, .55), OBS, 'pt' + l + '1', k=.25)
        c.huso((s * .55, -.35, -1), (s * .82, -.95, -.8), .4, .24, OBS, 'pt' + l + '1', k=.2)
        c.huso((s * .82, -.95, -.8), (s * .85, -1.6, -1.25), .22, .14, OBS, 'pt' + l + '2', k=.12)
        for z, h in ((1.1, 'pd'), (-1.25, 'pt')):
            for j in (-1, 0, 1):
                c.huso((s * .85, -1.58, z), (s * .85 + j * .17, -1.7, z + .36), .1, .06, OBS, h + l + '2', k=.08)

    def placas(v):
        eje = np.interp(v[:, 2], [-8, -1.5, 1.4, 2.5, 3.3, 4], [-.3, 0, .2, .8, 1.22, 1.45])
        return np.clip((eje - .12 - v[:, 1]) * 4.5, 0, 1) * (np.abs(v[:, 0]) < .52) * (v[:, 2] < 4.05) * (.8 + .2 * np.sign(np.sin(v[:, 2] * 15)))

    def escamas(v):
        q = np.sin(v[:, 2] * 21) * np.sin((v[:, 1] + np.abs(v[:, 0])) * 21)
        v[:, 1] += .016 * q
        return v
    piel = m.material('Escamas', .48, .12)
    m.fundir('Cuerpo', c, .062, piel, .22, reducir=17000, relieve=escamas, sombra=.5,
             color=moteado(3.2, .5, VIENTRE, placas))
    c = Molde(.09)
    c.huso((0, 1.36, 4.2), (0, 1.27, 5.35), .22, .13, OBS, 'mandibula')
    for s, l in LADOS:
        c.huso((s * .2, 1.38, 4.15), (s * .1, 1.29, 5.25), .12, .08, OBS, 'mandibula')
    m.fundir('Mandibula', c, .045, piel, .1, reducir=1800, sombra=.4, color=moteado(3, .35, VIENTRE, lambda v: (1.3 - v[:, 1]) * 5))
    hueso, S = m.material('Cuerno', .4), Suma()
    for s, l in LADOS:
        S.mas(mechon([(s * .25, 1.85, 4.05), (s * .5, 2.2, 3.7), (s * .55, 2.35, 3.0), (s * .4, 2.75, 2.45)], .13, .9, 8, 11), '#2a1f22', 'cabeza', '#e4cda0')
        S.mas(mechon([(s * .38, 1.55, 3.95), (s * .65, 1.65, 3.6), (s * .72, 1.8, 3.2)], .085, .9, 7, 7), '#2a1f22', 'cabeza', '#e4cda0')
        S.mas(mechon([(s * .38, 1.36, 4.05), (s * .6, 1.3, 3.8), (s * .7, 1.35, 3.5)], .06, .9, 6, 6), '#2a1f22', 'cabeza', '#e4cda0')
        for i in range(8):
            z = 4.62 + i * .115
            x = s * (.235 - .011 * i)
            S.mas(mechon([(x, 1.44, z), (x * 1.02, 1.37, z + .01), (x, 1.27 - .06 * (i in (5, 7)), z + .03)], .034, 1, 5, 4), '#f4e8cb', 'cabeza')
            if i < 7:
                S.mas(mechon([(x * .8, 1.36, z + .05), (x * .82, 1.44, z + .06), (x * .8, 1.52, z + .05)], .028, 1, 5, 4), '#f4e8cb', 'mandibula')
        for z, h in ((1.1, 'pd'), (-1.25, 'pt')):
            for j in (-1, 0, 1):
                q = np.array([s * .85 + j * .17, -1.7, z + .36])
                S.mas(mechon([q, q + [j * .03, .03, .15], q + [j * .05, -.16, .27]], .065, 1, 6, 5), '#2a1f22', h + l + '2', '#e4cda0')
    # cresta que recorre el lomo
    for i in range(40):
        z = 3.8 - i * .285
        y = np.interp(-z, [-4, -3.3, -2.5, -1.4, -.5, 1.5, 2.8, 4.1, 5.4, 6.7, 8.1], [1.87, 1.6, 1.27, .93, .95, .57, .3, .15, .0, -.15, -.3])
        alto = .16 + .27 * np.exp(-((z - 1) / 2.6) ** 2)
        h = ('cuello3' if z > 3.2 else 'cuello2' if z > 2.5 else 'cuello1' if z > 1.7 else 'pecho' if z > .2 else 'raiz' if z > -1.5 else f'cola{min(5, int((-z - 1.5) / 1.3) + 1)}')
        S.mas(mechon([(0, y - .1, z), (0, y + alto * .6, z - .02), (0, y + alto, z - .3)], .1, .4, 6, 5, normal=(1, 0, 0)), '#5b1c22', h, '#f0a44c')
    for s in (1, -1):
        S.mas(pluma((0, -.3, -7.7), (s * .55, -.3, -8.7), .22), '#5b1c22', 'cola5', '#f0a44c')
    m.objeto('Cuernos', *S.datos(), hueso, sombra=.25)

    # alas: brazo, dedos y membrana con comba
    for s, l in LADOS:
        q = lambda *a: np.array(a, float) * [s, 1, 1]
        hombro, codo, muneca = q(.6, .65, 1.05), q(2.3, 1.15, .45), q(4.0, 1.25, 1.35)
        H('ala' + l + '1', hombro, 'pecho')
        H('ala' + l + '2', codo, 'ala' + l + '1')
        H('ala' + l + '3', muneca, 'ala' + l + '2')
        puntas = [q(8.6, 1.0, .9), q(7.7, .8, -1.7), q(5.9, .7, -3.1), q(3.7, .6, -3.5)]
        fin = q(.5, .25, -1.9)
        c = Molde(.12)
        c.huso(hombro, codo, .26, .17, OBS, 'ala' + l + '1')
        c.huso(codo, muneca, .17, .12, OBS, 'ala' + l + '2')
        for p in puntas[:3]:
            medio = muneca + (p - muneca) * .5 + [0, .16, 0]
            c.camino([muneca, medio, p], [.1, .065, .022], OBS, 'ala' + l + '3', k=.08)
        medio = muneca + (puntas[3] - muneca) * .5 + [0, .14, 0]
        c.camino([muneca, medio, puntas[3]], [.09, .06, .022], OBS, 'ala' + l + '2', k=.08)
        m.fundir('Brazo' + l, c, .06, piel, .12, reducir=3600, sombra=.4, color=moteado(3, .4))
        garra = Suma().mas(mechon([muneca, muneca + q(.15, .2, .3), muneca + q(.1, .1, .65)], .09, 1, 6, 6), '#2a1f22', 'ala' + l + '3', '#e4cda0')
        m.objeto('Garra' + l, *garra.datos(), hueso)
        v, caras, w, tono = [], [], [], []
        claro, oscuro = lineal('#d65a2c'), lineal('#571626')

        def panel(eje_a, eje_b, wa, wb, n=10, k=12):
            """eje_a y eje_b: funciones 0..1 que recorren los bordes del panel."""
            ini = len(v)
            for i in range(k + 1):
                t = i / k
                a, b = eje_a(t), eje_b(t)
                for j in range(n + 1):
                    u = j / n
                    p = a + (b - a) * u
                    arco = 4 * u * (1 - u)
                    # borde festoneado y vela hinchada
                    p = p + (eje_a(0) + (eje_b(0) - eje_a(0)) * u - p) * arco * .2 * t ** 3
                    p[1] -= arco * .23 * t
                    v.append(p)
                    f = wa * (1 - u) + wb * u
                    w.append(f)
                    vena = .5 + .5 * np.sin(u * 19 + t * 7) * np.sin(t * 23 + u * 5)
                    g = (.25 + .75 * arco) * (.35 + .65 * t) * (.8 + .3 * vena)
                    tono.append(oscuro * (1 - g) + claro * g)
                    if i and j:
                        z = ini + (i - 1) * (n + 1) + j - 1
                        caras.append((z, z + 1, z + n + 2, z + n + 1))
        # pesos: ala1, ala2, ala3, raiz
        W = np.eye(4)
        dedo = lambda p: (lambda t: muneca + (p - muneca) * t + np.array([0, .32 * t * (1 - t) * 2, 0]))
        d = [dedo(p) for p in puntas]
        panel(d[0], d[1], W[2], W[2])
        panel(d[1], d[2], W[2], W[2])
        panel(d[2], d[3], W[2], W[1])
        interior_a = lambda t: codo + (puntas[3] - codo) * t
        # triángulo muñeca-codo-dedo, y vela que llega al cuerpo
        panel(d[3], lambda t: muneca + (codo - muneca) * min(1, t * 1.6) if t < .625 else codo + (puntas[3] - codo) * ((t - .625) / .375), W[1], W[1], 5, 12)
        panel(interior_a, lambda t: hombro + (fin - hombro) * t, W[1] * .5 + W[0] * .5, W[0] * .35 + W[3] * .65)
        m.objeto('Vela' + l, v, caras, np.array(tono), (['ala' + l + '1', 'ala' + l + '2', 'ala' + l + '3', 'raiz'], np.array(w)), m.material('Membrana', .62, doble=True), sombra=.1)
    s, poner = ojos(m)
    brasa = Suma()
    for lado, l in LADOS:
        c0 = np.array([lado * .285, 1.69, 4.52])
        brasa.mas(bola(c0, .098, 14, 9), '#ffb52e', 'cabeza')
        s['negro'].mas(bola(c0 + [lado * .055, 0, .035], (.02, .08, .03), 8, 6, giro=(0, lado * .9, 0)), '#120507', 'cabeza')
        brasa.mas(bola((lado * .09, 1.64, 5.6), (.03, .025, .03), 6, 4), '#ff7a22', 'cabeza')
    m.objeto('Pupilas', *s['negro'].datos(), m.material('Pupila', .1), sombra=0)
    m.objeto('Brasa', *brasa.datos(), m.material('Brasa', .3, brillo='#ff9a2e'), sombra=0)
    return m, [(.75, .22), (2.5, .5), (.6, .05, (0, 1.4, 3.9), 5.5)], (0, .3, -.8), 27


# ---------------------------------------------------------------- caballos
def pata_caballo(m, c, x, z, trasera, l, color, casco, padre, S, calce=None):
    s = 1 if x > 0 else -1
    n = ('pt' if trasera else 'pd') + l
    if trasera:
        q = [(x, 1.2, z), (x * 1.08, .86, z + .1), (x, .56, z - .16), (x, .17, z - .1), (x, .05, z - .03)]
        r = [.2, .125, .064, .045, .056]
    else:
        q = [(x, 1.12, z), (x * 1.02, .82, z - .02), (x, .52, z + .02), (x, .17, z), (x, .05, z + .06)]
        r = [.155, .092, .06, .043, .055]
    m.hueso(n + '1', q[0], padre).hueso(n + '2', q[2] if not trasera else q[1], n + '1').hueso(n + '3', q[3] if not trasera else q[2], n + '2')
    hs = [n + '1', n + '1', n + '2', n + '3'] if not trasera else [n + '1', n + '2', n + '3', n + '3']
    c.camino(q, r, color, hs, k=.06)
    t = np.linspace(0, tau, 15)[:-1]
    v = np.array([(q[4][0] + sin(a) * ra, y, q[4][2] + .01 + cos(a) * ra * 1.15) for y, ra in ((.095, .054), (.0, .075)) for a in t])
    S.mas((v, [(i, (i + 1) % 14, 14 + (i + 1) % 14, 14 + i) for i in range(14)] + [tuple(range(14)), tuple(range(27, 13, -1))]), casco, n + '3')
    if calce:
        for i in range(9):
            a = i * tau / 9
            p = np.array([q[3][0] + sin(a) * .045, .2, q[3][2] + cos(a) * .045])
            S.mas(mechon([p, p + [sin(a) * .035, -.04, cos(a) * .035], p + [sin(a) * .045, -.14, cos(a) * .045 + .02]], .02, .6, 5, 5), calce, n + '3')


def cola_caballo(m, S, y, z, colores, padre, rng):
    m.hueso('cola1', (0, y, z), padre).hueso('cola2', (0, y - .3, z - .22), 'cola1')
    for i in range(26):
        a = np.array([rng.normal(0, .022), y + rng.normal(0, .02), z])
        x = rng.normal(0, .06)
        S.mas(mechon([a, a + [x * .4, .05, -.18], a + [x, -.3, -.3], a + [x * 1.5, -rng.uniform(.65, .9), -.22]], .026, .5, 5, 9), colores[i % len(colores)],
              {'cola1': np.repeat(np.linspace(1, 0, 9), 5), 'cola2': np.repeat(np.linspace(0, 1, 9), 5)})


def hipogrifo():
    m = Modelo('hipogrifo')
    rng = np.random.default_rng(3)
    AZUL, HUMO, CREMA, COBRE = '#3f5a78', '#76808c', '#efe3cb', '#c47a3d'
    H = m.hueso
    H('raiz', (0, 0, 0)).hueso('torso', (0, 1.25, 0), 'raiz')
    H('pecho', (0, 1.3, .4), 'torso').hueso('cuello', (0, 1.45, .72), 'pecho').hueso('cabeza', (0, 2.0, 1.0), 'cuello').hueso('pico', (0, 1.98, 1.2), 'cabeza')
    c, S = Molde(.13), Suma()
    c.oval((0, 1.24, -.5), (.33, .33, .42), HUMO, 'torso')
    c.oval((0, 1.2, 0), (.32, .34, .6), HUMO, 'torso')
    c.oval((0, 1.27, .5), (.33, .39, .38), AZUL, 'pecho')
    c.huso((0, 1.42, .68), (0, 1.98, 1.0), .25, .155, AZUL, 'cuello')
    c.oval((0, 2.07, 1.06), (.165, .165, .2), CREMA, 'cabeza', k=.08)
    for s, l in LADOS:
        c.huso((s * .07, 2.17, 1.22), (s * .13, 2.16, 1.02), .045, .05, AZUL, 'cabeza', k=.05)
        pata_caballo(m, c, s * .19, -.6, True, l, HUMO, '#2c2624', 'torso', S, '#efe3cb')
        # pata de águila
        n = 'pd' + l
        H(n + '1', (s * .2, 1.1, .58), 'pecho').hueso(n + '2', (s * .21, .68, .5), n + '1').hueso(n + '3', (s * .21, .12, .58), n + '2')
        c.huso((s * .2, 1.12, .58), (s * .21, .66, .5), .16, .085, AZUL, n + '1', k=.09)
        c.huso((s * .21, .68, .5), (s * .21, .12, .58), .055, .04, COBRE, n + '2', k=.03)
        for a in (-.55, 0, .55, pi):
            d = np.array([sin(a), 0, cos(a)]) * (.2 if a < 3 else .13)
            p = np.array([s * .21, .1, .58])
            c.huso(p, p + d * .65 + [0, .015, 0], .035, .03, COBRE, n + '3', k=.025)
            c.huso(p + d * .65 + [0, .015, 0], p + d + [0, -.06, 0], .03, .024, COBRE, n + '3', k=.02)
            S.mas(mechon([p + d + [0, -.05, 0], p + d * 1.25 + [0, -.03, 0], p + d * 1.4 + [0, -.1, 0]], .024, 1, 5, 5), '#26211f', n + '3')
    m.fundir('Cuerpo', c, .03, m.material('Pelaje', .8), .09, reducir=11000, sombra=.42, color=moteado(9, .3))
    # plumaje sobre pecho y cuello, en hileras
    for fila in range(11):
        t = fila / 10
        eje = np.array([0, 1.12, .52]) * (1 - t) + np.array([0, 1.98, .98]) * t + np.array([0, 0, .07 * sin(t * pi)])
        R = .40 * (1 - t) + .19 * t
        for i in range(15):
            a = tau * (i + .5 * (fila % 2)) / 15
            d = np.array([sin(a), .3 * cos(a) * -1, cos(a)])
            p = eje + d * [R * .88, R * .5, R * .9]
            abajo = np.array([sin(a) * .06, -.17, cos(a) * .05 - .05])
            S.mas(pluma(p + [0, .03, 0], p + abajo + d * .035, .06, normal=d), (AZUL, '#527294', '#34506b')[(i + fila) % 3], 'pecho' if t < .3 else 'cuello', '#a9bccb')
    for i in range(13):
        a = (i - 6) * .16
        p = np.array([sin(a) * .1, 2.2 - abs(a) * .05, .98 - .02 * (i % 2)])
        S.mas(pluma(p, p + [sin(a) * .22, .13 - abs(a) * .12, -.3], .036, normal=(0, 1, .4)), CREMA if i % 2 else COBRE, 'cabeza', COBRE)
    for i in range(16):
        t = i / 15
        p = np.array([0, 2.16 - .75 * t, .9 - .42 * t])
        for s in (-1, 1):
            S.mas(pluma(p, p + [s * .1, -.12, -.2], .045, normal=(s, .4, 0)), COBRE if i % 2 else '#527294', 'cabeza' if t < .12 else 'cuello' if t < .8 else 'pecho', CREMA)
    cola_caballo(m, S, 1.4, -.9, ('#efe3cb', '#c47a3d', '#8d5a35'), 'torso', rng)
    # silla ligera: aparece solo cuando ya hay confianza
    m.objeto('Plumas', *S.datos(), m.material('Plumas', .74, doble=True), sombra=.36)
    c = Molde(.03).huso((0, 2.11, 1.2), (0, 2.09, 1.36), .078, .05, '#e2a63c', 'cabeza').huso((0, 2.09, 1.36), (0, 1.98, 1.44), .05, .014, '#5a4128', 'cabeza')
    m.fundir('PicoAlto', c, .014, m.material('Pico', .35), .04, reducir=700)
    c = Molde(.03).huso((0, 2.03, 1.18), (0, 2.0, 1.35), .055, .02, '#c98a2c', 'pico')
    m.fundir('PicoBajo', c, .014, m.material('Pico', .35), .04, reducir=300)
    ala_plumas(m, (.27, 1.5, .42), (.95, 1.72, .28), (1.65, 1.74, .5), (2.35, 1.7, .25), .92, (AZUL, '#2b4159', '#6d8daa', CREMA), m.mats['Plumas'], ancho=.1)
    c = Molde(.04).oval((0, 1.55, -.02), (.24, .055, .3), '#7a2f2b', 'torso').huso((-.13, 1.6, -.26), (.13, 1.6, -.26), .05, .05, '#7a2f2b', 'torso').huso((0, 1.6, .2), (0, 1.69, .24), .035, .03, '#e2b34d', 'torso')
    m.fundir('Silla', c, .022, m.material('Silla', .55), .04, reducir=900)
    s, poner = ojos(m)
    for lado, l in LADOS:
        ojo(s, (lado * .118, 2.105, 1.17), .042, lado, 'cabeza', '#f2a72d', .45)
    poner()
    return m, [(.8, .15), (2.4, .35), (.7, .05, (0, 1.8, .9), 3)], (0, 1.2, 0), 10


def cara_humana(m, c, y, z, piel, hueso, k=1):
    """Rostro sencillo, del centauro."""
    c.oval((0, y, z), (.115 * k, .14 * k, .13 * k), piel, hueso)
    c.oval((0, y - .09 * k, z + .035 * k), (.08 * k, .065 * k, .08 * k), piel, hueso, k=.05)
    c.huso((0, y + .02 * k, z + .115 * k), (0, y - .035 * k, z + .148 * k), .013 * k, .02 * k, piel, hueso, k=.03)
    for s in (1, -1):
        c.oval((s * .05 * k, y + .04 * k, z + .1 * k), (.042 * k, .016 * k, .026 * k), piel, hueso, giro=(0, 0, -s * .15), k=.025)
        c.oval((s * .055 * k, y - .035 * k, z + .085 * k), (.035 * k, .03 * k, .03 * k), piel, hueso, k=.03)


def centauro():
    m = Modelo('centauro')
    rng = np.random.default_rng(8)
    PIEL, PELO, NEGRO = '#a86f4c', '#6b3e26', '#2a1b17'
    H = m.hueso
    H('raiz', (0, 0, 0)).hueso('lomo', (0, 1.25, 0), 'raiz').hueso('torso', (0, 1.4, .56), 'lomo').hueso('pecho', (0, 1.8, .62), 'torso').hueso('cabeza', (0, 2.26, .62), 'pecho')
    c, S = Molde(.12), Suma()
    c.oval((0, 1.22, -.5), (.32, .33, .42), PELO, 'lomo')
    c.oval((0, 1.18, 0), (.31, .33, .6), PELO, 'lomo')
    c.oval((0, 1.22, .48), (.3, .34, .32), PELO, 'lomo')
    c.huso((0, 1.45, .58), (0, 1.62, .61), .19, .165, PIEL, 'torso')
    c.oval((0, 1.72, .62), (.175, .2, .13), PIEL, 'torso', k=.1)
    c.oval((0, 1.93, .61), (.235, .165, .15), PIEL, 'pecho', k=.09)
    for s, l in LADOS:
        c.oval((s * .1, 1.95, .7), (.105, .08, .07), PIEL, 'pecho', k=.04)
        c.oval((s * .27, 2.0, .6), (.09, .09, .09), PIEL, 'brazo' + l, k=.06)
        H('brazo' + l, (s * .27, 2.0, .6), 'pecho').hueso('codo' + l, (s * .34, 1.7, .57), 'brazo' + l).hueso('mano' + l, (s * .37, 1.43, .66), 'codo' + l)
        c.camino([(s * .28, 2.0, .6), (s * .34, 1.7, .57), (s * .37, 1.43, .66)], [.078, .062, .046], PIEL, ['brazo' + l, 'codo' + l], k=.04)
        c.oval((s * .375, 1.36, .69), (.04, .06, .05), PIEL, 'mano' + l, k=.03)
        for i in range(4):
            c.huso((s * .385, 1.33, .665 + i * .024), (s * .35, 1.27, .68 + i * .024), .015, .013, PIEL, 'mano' + l, k=.01)
        pata_caballo(m, c, s * .18, .5, False, l, PELO, NEGRO, 'lomo', S, NEGRO)
        pata_caballo(m, c, s * .19, -.58, True, l, PELO, NEGRO, 'lomo', S, NEGRO)
    c.huso((0, 2.05, .6), (0, 2.24, .62), .08, .07, PIEL, 'pecho', k=.05)
    cara_humana(m, c, 2.36, .64, PIEL, 'cabeza')
    for s, l in LADOS:
        c.huso((s * .11, 2.36, .62), (s * .21, 2.42, .57), .03, .012, PIEL, 'cabeza', k=.02)

    def patas(v):
        return np.clip((.75 - v[:, 1]) * 2, 0, 1)
    m.fundir('Cuerpo', c, .0225, m.material('Pelaje', .76), .06, reducir=17000, sombra=.42, color=moteado(8, .16, NEGRO, patas))
    # melena, barba y crin que baja por la espalda
    for i in range(70):
        y = 1 - 1.15 * (i + .5) / 70
        a = i * 2.4
        d = np.array([np.sqrt(1 - y * y) * sin(a), y, np.sqrt(1 - y * y) * cos(a)])
        if d[2] > .2 and y < .62:
            continue
        p = np.array([0, 2.385, .63]) + d * [.118, .135, .132]
        lado = np.sign(d[0]) or 1
        S.mas(mechon([p, p + d * .05 + [0, .02, -.02], p + [d[0] * .1 + lado * .02 * (d[2] > 0), -.18, -.1], p + [d[0] * .12, -rng.uniform(.32, .5), -.12]], .025, .5, 5, 8), ('#3a2119', '#4b2c1e', '#2a1713')[i % 3], 'cabeza', '#7a4a2c')
    for i in range(22):
        a = (i - 10.5) * .125
        p = np.array([sin(a) * .088, 2.275 - .02 * cos(a * 2), .7 + cos(a) * .055])
        S.mas(mechon([p, p + [sin(a) * .03, -.06, .035], p + [-sin(a) * .03, -.17 + abs(a) * .05, .015]], .019, .6, 5, 6), ('#3a2119', '#4b2c1e')[i % 2], 'cabeza', '#7a4a2c')
    for i in range(18):
        t = i / 17
        p = np.array([0, 2.02 - .52 * t, .47 - .06 * t])
        S.mas(mechon([p, p + [rng.normal(0, .04), .03, -.09], p + [rng.normal(0, .06), -.13, -.13]], .032, .5, 5, 6), '#3a2119', 'pecho' if t < .5 else 'torso')
    cola_caballo(m, S, 1.38, -.9, ('#2a1b17', '#3a2119', '#4b2c1e'), 'lomo', rng)
    # corona, hombrera de hojas y lanza con hoja de luna
    for i in range(12):
        a = tau * i / 12
        p = np.array([sin(a) * .137, 2.45, .635 + cos(a) * .148])
        S.mas(pluma(p, p + [sin(a) * .035, .09, cos(a) * .03], .026, normal=(sin(a), 0, cos(a))), '#5f8a3c' if i % 2 else '#c79a3a', 'cabeza', '#d8d27a')
    for fila in range(3):
        for i in range(8):
            a = -.9 + i * .26
            p = np.array([.2 + .055 * fila + .05 * cos(a), 2.08 - .035 * fila, .6 + sin(a) * .11])
            S.mas(pluma(p, p + [.1, -.11, sin(a) * .05], .042, normal=(.7, .7, 0)), ('#3f6a35', '#5f8a3c', '#7a9a45')[fila], 'brazoI', '#c9cf79')
    S.mas(mechon([(-.25, 2.07, .66), (-.04, 1.88, .94), (.19, 1.52, .78)], .03, .4, 6, 9, normal=(0, 0, 1)), '#5a3a26', 'pecho')
    m.objeto('Detalles', *S.datos(), m.material('Detalles', .7, doble=True), sombra=.3)
    L = Suma()
    c = Molde(.015).huso((-.37, .25, .72), (-.37, 2.55, .72), .02, .017, '#6d4a2f', 'manoD')
    m.fundir('Lanza', c, .013, m.material('Madera', .7), .05, reducir=420)
    L.mas(pluma((-.37, 2.5, .72), (-.37, 2.92, .72), .06, normal=(0, 0, 1)), '#cfe9ee', 'manoD').mas(pluma((-.37, 2.5, .72), (-.37, 2.92, .72), .06, normal=(1, 0, 0)), '#cfe9ee', 'manoD')
    for s in (1, -1):
        L.mas(mechon([(-.37, 2.5, .72), (-.37 + s * .14, 2.5, .72), (-.37 + s * .16, 2.68, .72)], .022, .6, 6, 7), '#e0b65a', 'manoD')
    m.objeto('Hoja', *L.datos(), m.material('Metal', .3, .7, doble=True))
    cej = Suma()
    for s in (1, -1):
        cej.mas(mechon([(s * .018, 2.402, .775), (s * .055, 2.425, .772), (s * .1, 2.408, .725)], .0125, .7, 6, 7, normal=(0, 0, 1)), '#2a1713', 'cabeza')
    m.objeto('Cejas', *cej.datos(), m.mats['Detalles'])
    s, poner = ojos(m)
    for lado, l in LADOS:
        ojo(s, (lado * .05, 2.372, .748), .0245, lado, 'cabeza', '#d99a2c', .97)
    poner()
    return m, [(.7, .1), (2.4, .2), (.35, .02, (0, 2.25, .6), 2.2)], (0, 1.4, 0), 8


def arana():
    m = Modelo('arana')
    rng = np.random.default_rng(4)
    N, O = '#3b3138', '#191419'
    m.hueso('raiz', (0, 0, 0)).hueso('torso', (0, .62, .15), 'raiz').hueso('abdomen', (0, .7, -.15), 'torso').hueso('cabeza', (0, .62, .5), 'torso')
    c, S = Molde(.08), Suma()
    c.oval((0, .64, .2), (.34, .24, .38), N, 'torso')
    c.oval((0, .66, .6), (.21, .18, .2), N, 'cabeza')
    c.oval((0, .92, -.78), (.55, .5, .72), N, 'abdomen')
    c.huso((0, .7, -.1), (0, .8, -.3), .1, .16, N, 'abdomen')
    c.oval((0, .82, -1.5), (.09, .08, .14), O, 'abdomen', k=.1)
    patas = Suma()
    for s, l in LADOS:
        m.hueso('quijada' + l, (s * .09, .56, .75), 'cabeza')
        c.huso((s * .09, .58, .74), (s * .1, .42, .88), .075, .055, O, 'quijada' + l, k=.05)
        S.mas(mechon([(s * .1, .42, .88), (s * .13, .3, .95), (s * .05, .17, .92)], .045, 1, 7, 7), '#5c1620', 'quijada' + l, '#f3d9a0')
        for i in range(4):
            ang = (.62, 1.22, 1.82, 2.45)[i]
            d = np.array([s * sin(ang), 0, cos(ang)])
            largo = (1.08, .92, .95, 1.15)[i]
            a = np.array([0, .62, .2]) + d * [.27, 0, .3]
            rod = a + d * .62 * largo + [0, .66, 0]
            tob = a + d * 1.28 * largo + [0, .06, 0]
            pie = a + d * 1.62 * largo
            pie[1] = 0
            n = f'p{l}{i}'
            m.hueso(n + 'a', a, 'torso').hueso(n + 'b', rod, n + 'a').hueso(n + 'c', tob, n + 'b')
            c.camino([a, a + (rod - a) * .5 + [0, .05, 0], rod], [.075, .09, .06], N, n + 'a', k=.05)
            c.huso(rod, tob, .062, .04, N, n + 'b', k=.03)
            c.huso(tob, pie, .04, .013, O, n + 'c', k=.03)
            for q in range(17):
                t = q / 16
                p = a + (rod - a) * t * 2 if t < .5 else rod + (tob - rod) * (t * 2 - 1)
                e = rng.normal(0, 1, 3)
                e /= np.linalg.norm(e)
                patas.mas(mechon([p + e * .04, p + e * .1, p + e * .15 + [0, -.03, 0]], .009, 1, 3, 3), '#8b7468', n + ('a' if t < .5 else 'b'))

    def dibujo(v):
        # Hojas de luna sobre el lomo, propias de este bosque.
        x, z = v[:, 0], v[:, 2] + .78
        r = np.hypot(np.abs(x) - .17, z * .8)
        luna = (np.abs(r - .17) < .045) & (v[:, 1] > .95)
        raya = (np.abs(x) < .03) & (np.abs(z) < .55) & (v[:, 1] > .95)
        anillo = (v[:, 2] > -2) & (np.sin(np.hypot(x, v[:, 2] - .2) * 17) > .72) & (np.hypot(x, v[:, 2] - .2) > .5) & (v[:, 1] < .9) & ((np.abs(x) > .56) | (v[:, 2] > -.1))
        return (luna | raya) * .95 + anillo * .45
    m.fundir('Cuerpo', c, .027, m.material('Quitina', .55), .05, reducir=13000, sombra=.4, color=moteado(9, .4, '#7fd6b4', dibujo))
    for i in range(150):
        d = rng.normal(0, 1, 3)
        d[1] = abs(d[1])
        d /= np.linalg.norm(d)
        p = np.array([0, .92, -.78]) + d * [.54, .49, .71]
        patas.mas(mechon([p, p + d * .08, p + d * .13 + [0, -.02, -.06]], .011, 1, 3, 3), '#6d5a55', 'abdomen')
    m.objeto('Vello', *patas.datos(), m.material('Vello', .9), sombra=.2)
    m.objeto('Colmillos', *S.datos(), m.material('Colmillo', .3), sombra=.2)
    o = Suma()
    for x, y, z, r in ((.062, .7, .775, .05), (.145, .735, .71, .034), (.16, .655, .72, .026), (.085, .8, .7, .026)):
        for s in (1, -1):
            o.mas(bola((s * x, y, z), r, 12, 8), '#8effc4', 'cabeza')
    m.objeto('Brasa', *o.datos(), m.material('Brasa', .15, brillo='#5cffab'), sombra=0)
    return m, [(.6, .35), (2.6, .5), (.3, .15, (0, .6, .6), 3)], (0, .5, -.1), 8


def lechuza():
    m = Modelo('lechuza')
    B, C, P = '#f3ead8', '#c79a62', '#8a623d'
    m.hueso('raiz', (0, 0, 0)).hueso('torso', (0, .2, 0), 'raiz').hueso('cabeza', (0, .36, .01), 'torso').hueso('cola', (0, .13, -.08), 'torso').hueso('carta', (0, .02, .03), 'torso')
    c = Molde(.04)
    c.oval((0, .22, 0), (.105, .15, .1), B, 'torso', giro=(-.15, 0, 0))
    c.oval((0, .4, .015), (.105, .092, .09), C, 'cabeza')
    for s in (1, -1):
        c.oval((s * .044, .405, .068), (.052, .058, .026), B, 'cabeza', k=.012)
        c.oval((s * .04, .09, .02), (.034, .05, .035), B, 'torso', k=.03)
    espalda = lambda v: np.clip((-v[:, 2] - .0) * 22, 0, 1) * (v[:, 1] < .5)
    m.fundir('Cuerpo', c, .0085, m.material('Plumon', .88), .03, reducir=4200, color=moteado(60, .22, C, espalda))
    S = Suma()
    for fila in range(6):
        for i in range(11):
            a = tau * (i + .5 * (fila % 2)) / 11
            y = .31 - fila * .034
            R = .1 - .004 * abs(fila - 2) ** 1.5
            p = np.array([sin(a) * R, y, cos(a) * R * .93 + .02 - .02 * fila / 5])
            atras = cos(a) < .2
            S.mas(pluma(p, p + [sin(a) * .012, -.055, cos(a) * .012], .021, normal=(sin(a), .1, cos(a))), (C if (i + fila) % 2 else P) if atras else (B if (i + fila) % 3 else '#e0c9a2'), 'torso', B if atras else P)
    for i in range(7):
        a = (i - 3) * .15
        S.mas(pluma((sin(a) * .03, .13, -.085), (sin(a) * .16, .035, -.22), .024), C if i % 2 else P, 'cola', B)
    for s in (1, -1):
        for i in range(4):
            S.mas(pluma((s * (.045 + i * .012), .465 - i * .008, .035), (s * (.075 + i * .015), .525 - i * .018, .015), .012, normal=(0, 0, 1)), P, 'cabeza', C)
        for j in (-1, 0, 1):
            S.mas(mechon([(s * .04, .055, .03), (s * .04 + j * .015, .03, .065), (s * .04 + j * .022, .004, .08)], .009, 1, 5, 5), '#3a2d26', 'torso')
    m.objeto('Plumas', *S.datos(), m.material('Plumas', .8, doble=True), sombra=.3)
    ala_plumas(m, (.085, .3, 0), (.21, .325, -.01), (.33, .33, .03), (.47, .32, .0), .19, (C, P, '#dcbd8c', B), m.mats['Plumas'], n=(4, 4, 6), ancho=.024)
    c = Molde(.01).huso((0, .395, .1), (0, .36, .115), .015, .004, '#e0a845', 'cabeza')
    m.fundir('Pico', c, .004, m.material('Pico', .35), .02, reducir=120)
    v = np.array([(x, y, z) for z in (.075, .087) for x, y in ((-.075, -.02), (.075, -.02), (.075, .075), (-.075, .075))])
    k = Suma().mas((v, [(4, 5, 6, 7), (3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), '#fff3d3', 'carta')
    k.mas((np.array([(-.075, .075, .088), (.075, .075, .088), (0, .018, .091)]), [(0, 2, 1)]), '#e6cf9c', 'carta').mas(bola((0, .02, .09), (.015, .015, .006), 10, 6), '#a8243a', 'carta')
    m.objeto('Carta', *k.datos(), m.material('Papel', .85, doble=True), suave=False, sombra=.1)
    s, poner = ojos(m)
    for lado, l in LADOS:
        ojo(s, (lado * .045, .41, .083), .0225, lado, 'cabeza', '#e8912a', .95)
    poner()
    return m, [(.5, .1), (2.6, .3), (.2, .05, (0, .35, 0), 1.2)], (0, .25, 0), 2


def fogoncillo():
    """Guardián del fogón: piel de barro, barba de musgo y sombrero de bellota con una brasa."""
    m = Modelo('fogoncillo')
    rng = np.random.default_rng(2)
    BARRO, HOJA, MANDIL = '#c98058', '#7fa04a', '#355f73'
    H = m.hueso
    H('raiz', (0, 0, 0)).hueso('torso', (0, .22, 0), 'raiz').hueso('cabeza', (0, .42, 0), 'torso')
    c, S = Molde(.035), Suma()
    c.oval((0, .28, 0), (.135, .145, .12), MANDIL, 'torso')
    c.oval((0, .2, .01), (.145, .09, .13), MANDIL, 'torso')
    c.oval((0, .53, .01), (.155, .13, .14), BARRO, 'cabeza', k=.02)
    c.oval((0, .49, .14), (.043, .036, .042), '#dd8f66', 'cabeza', k=.025)
    for s, l in LADOS:
        c.oval((s * .085, .475, .09), (.05, .04, .045), '#e2946c', 'cabeza', k=.03)
        H('brazo' + l, (s * .13, .35, 0), 'torso').hueso('mano' + l, (s * .2, .2, .04), 'brazo' + l).hueso('pierna' + l, (s * .065, .14, 0), 'raiz')
        c.camino([(s * .125, .35, 0), (s * .18, .27, .01), (s * .2, .19, .04)], [.044, .042, .034], '#e9dcc0', 'brazo' + l, k=.02)
        c.oval((s * .205, .15, .05), (.035, .043, .037), BARRO, 'mano' + l, k=.012)
        for i in range(3):
            c.huso((s * .205, .13, .03 + i * .022), (s * .19, .095, .04 + i * .022), .015, .013, BARRO, 'mano' + l, k=.008)
        c.huso((s * .065, .15, 0), (s * .07, .06, 0), .05, .045, '#5b4136', 'pierna' + l, k=.02)
        c.oval((s * .075, .035, .045), (.052, .036, .085), '#5b4136', 'pierna' + l, k=.02)
        S.mas(pluma((s * .14, .53, 0), (s * .33, .6, -.04), .055, normal=(0, .3, 1)), HOJA, 'cabeza', '#c9cf79')
        S.mas(mechon([(s * .035, .59, .14), (s * .07, .62, .13), (s * .11, .595, .1)], .014, .6, 5, 6), '#5d7a35', 'cabeza')
    m.fundir('Cuerpo', c, .0105, m.material('Barro', .85), .025, reducir=7000, sombra=.36, color=moteado(38, .1))
    # delantal con bolsillo
    v = np.array([(sin(a) * .152 * k, y, cos(a) * .137 * k + .012) for y, k in ((.36, .82), (.3, .97), (.22, 1.04), (.13, 1.07)) for a in np.linspace(-.85, .85, 9)])
    S.mas((v, [(i * 9 + j, i * 9 + j + 9, i * 9 + j + 10, i * 9 + j + 1) for i in range(3) for j in range(8)]), '#d9b26a', 'torso')
    for i in range(24):
        a = (i - 11.5) * .105
        p = np.array([sin(a) * .125, .455 - .015 * cos(a), .03 + cos(a) * .105])
        S.mas(mechon([p, p + [sin(a) * .03, -.05, .03], p + [sin(a) * .01, -.12 + abs(a) * .045, .02]], .021, .6, 5, 6), (HOJA, '#5d7a35', '#94b356')[i % 3], 'cabeza', '#b9c86f')
    # copa de bellota
    for fila in range(6):
        t = fila / 6
        n = 20 - fila * 2
        R, y = .185 * cos(t * 1.35), .605 + .125 * sin(t * 1.5)
        for i in range(n):
            a = tau * (i + .5 * (fila % 2)) / n
            p = np.array([sin(a) * R * .93, y + .03, .0 + cos(a) * R * .93])
            S.mas(pluma(p, p + [sin(a) * .025, -.045, cos(a) * .025], .034, normal=(sin(a), .5, cos(a))), ('#7a4d2c', '#8f5d36', '#69401f')[(i + fila) % 3], 'cabeza', '#b98851')
    S.mas(bola((0, .625, 0), (.165, .115, .165), 16, 8, corte=pi * .5), '#5a371d', 'cabeza')
    S.mas(mechon([(0, .72, 0), (.01, .79, 0), (.045, .84, .01)], .02, 1, 6, 6), '#5a371d', 'cabeza')
    m.objeto('Detalles', *S.datos(), m.material('Detalles', .8, doble=True), sombra=.35)
    b = Suma().mas(bola((.05, .845, .01), (.028, .034, .028), 10, 8), '#ffb347', 'cabeza')
    m.objeto('Brasa', *b.datos(), m.material('Brasa', .3, brillo='#ff9a3a'), sombra=0)
    v, caras = [], []
    for i in range(11):
        u = i / 5 - 1
        z = .142 - .06 * u * u
        v += [(u * .048, .437 + .016 * u * u + .008 * np.sqrt(1 - u * u), z + .012), (u * .048, .437 + .016 * u * u - .006 * np.sqrt(1 - u * u), z + .014)]
        if i:
            caras.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
    s, poner = ojos(m)
    for lado, l in LADOS:
        ojo(s, (lado * .062, .545, .122), .036, lado, 'cabeza', '#4f9a6a', .97)
    poner()
    return m, [(.5, .1), (2.6, .2), (.2, .05, (0, .55, 0), 1.6)], (0, .42, 0), 2.4


def ciervo():
    """Ciervo de luz del hechizo protector. El rojo del vértice dice cuánto brilla cada parte."""
    m = Modelo('ciervo')
    rng = np.random.default_rng(12)
    CUERPO, MEDIO, ASTA = '#8a8a8a', '#b8b8b8', '#ffffff'
    H = m.hueso
    H('raiz', (0, 0, 0)).hueso('torso', (0, 1.12, 0), 'raiz').hueso('pecho', (0, 1.18, .38), 'torso')
    H('cuello', (0, 1.36, .56), 'pecho').hueso('cabeza', (0, 1.86, .82), 'cuello')
    c, S = Molde(.11), Suma()
    c.oval((0, 1.14, -.44), (.2, .235, .3), CUERPO, 'torso')
    c.oval((0, 1.1, -.06), (.195, .225, .46), CUERPO, 'torso')
    c.oval((0, 1.12, .34), (.205, .28, .29), CUERPO, 'pecho')
    c.oval((0, 1.31, .28), (.1, .1, .24), CUERPO, 'pecho')
    c.camino([(0, 1.26, .47), (0, 1.55, .68), (0, 1.84, .8)], [.2, .135, .092], CUERPO, 'cuello', k=.09)
    c.oval((0, 1.9, .86), (.082, .092, .125), MEDIO, 'cabeza', giro=(.35, 0, 0), k=.05)
    c.huso((0, 1.885, .93), (0, 1.79, 1.15), .068, .04, MEDIO, 'cabeza', k=.05)
    c.oval((0, 1.785, 1.165), (.04, .034, .034), MEDIO, 'cabeza', k=.025)
    for s, l in LADOS:
        c.oval((s * .062, 1.925, .925), (.02, .026, .034), MEDIO, 'cabeza', k=.025)
        for tras, x, z in ((False, s * .115, .36), (True, s * .125, -.5)):
            n = ('pt' if tras else 'pd') + l
            if tras:
                q = [(x, 1.1, z), (x * 1.12, .8, z + .1), (x, .55, z - .15), (x, .16, z - .07), (x, .06, z - .02)]
                r = [.165, .1, .043, .027, .034]
                hs, piv = [n + '1', n + '2', n + '3', n + '3'], (q[0], q[1], q[2])
            else:
                q = [(x, 1.06, z), (x * 1.05, .78, z - .02), (x, .5, z + .02), (x, .15, z), (x, .06, z + .045)]
                r = [.12, .066, .038, .026, .033]
                hs, piv = [n + '1', n + '1', n + '2', n + '3'], (q[0], q[2], q[3])
            H(n + '1', piv[0], 'torso' if tras else 'pecho').hueso(n + '2', piv[1], n + '1').hueso(n + '3', piv[2], n + '2')
            c.camino(q, r, CUERPO, hs, k=.05)
            for d in (-1, 1):
                p = np.array(q[4])
                S.mas(mechon([p + [d * .014, .02, 0], p + [d * .02, -.03, .02], p + [d * .012, -.058, .075]], .027, .8, 6, 5), ASTA, n + '3')
        # orejas y astas de seis puntas
        o = np.array([s * .07, 1.975, .83])
        S.mas(mechon([o, o + [s * .11, .06, -.03], o + [s * .23, .075, -.06]], .048, .35, 7, 8, normal=(0, 0, 1)), MEDIO, 'cabeza')
        tallo = [np.array(q) for q in ((s * .04, 1.98, .85), (s * .2, 2.16, .62), (s * .52, 2.42, .5), (s * .4, 2.86, .66))]
        eje = lambda t: sum(k * (1 - t) ** (3 - i) * t ** i * tallo[i] for i, k in enumerate((1, 3, 3, 1)))
        S.mas(mechon(tallo, .03, 1, 7, 16), ASTA, 'cabeza')
        for t, d, g in ((.05, (s * .05, .1, .27), .02), (.2, (s * .08, .1, .24), .019), (.42, (s * .1, .2, .24), .02),
                        (.62, (s * .19, .24, .08), .019), (.77, (s * -.05, .24, .16), .017), (.87, (s * .13, .2, -.08), .016)):
            a, d = eje(t), np.array(d)
            S.mas(mechon([a, a + d * [.75, .25, .7], a + d], g, 1, 6, 8), ASTA, 'cabeza')
    # melena del pecho, crin y cola en mechones largos
    for i in range(54):
        t = i / 53
        a = rng.uniform(-1.5, 1.5)
        eje_c = np.array([0, 1.16, .46]) * (1 - t) + np.array([0, 1.72, .76]) * t
        R = .2 * (1 - t) + .095 * t
        p = eje_c + np.array([sin(a) * R, -.03, cos(a) * R * .95])
        S.mas(mechon([p, p + [sin(a) * .05, -.05, .07], p + [sin(a) * .03, -rng.uniform(.15, .27), .03]], .026, .5, 5, 6), MEDIO, 'pecho' if t < .3 else 'cuello')
    for i in range(20):
        t = i / 19
        p = np.array([0, 1.86 - .5 * t, .74 - .34 * t])
        S.mas(mechon([p, p + [rng.normal(0, .03), .05, -.07], p + [rng.normal(0, .05), -.03, -.19]], .025, .5, 5, 6), MEDIO, 'cuello' if t < .8 else 'pecho')
    H('cola1', (0, 1.24, -.7), 'torso').hueso('cola2', (0, 1.2, -.82), 'cola1')
    for i in range(9):
        a = np.array([rng.normal(0, .02), 1.24, -.7])
        S.mas(mechon([a, a + [rng.normal(0, .04), .05, -.12], a + [rng.normal(0, .05), -.14, -.19]], .03, .5, 5, 6), MEDIO, 'cola1' if i % 2 else 'cola2')
    m.fundir('Cuerpo', c, .021, m.material('Luz', .5), .06, reducir=9000, sombra=0)
    m.objeto('Astas', *S.datos(), m.material('Luz', .5), sombra=0)
    return m, [(.8, .1), (0, .05), (1.57, .05), (2.5, .3)], (0, 1.35, .1), 8


TODAS = dict(ciervo=ciervo, dragon=dragon, hipogrifo=hipogrifo, arana=arana, lechuza=lechuza, centauro=centauro, fogoncillo=fogoncillo)
if __name__ == '__main__':
    pedidas = list(TODAS) if sys.argv[1] == 'todas' else sys.argv[1].split(',')
    for nombre in pedidas:
        m, vistas, centro, dist = TODAS[nombre]()
        if '--ver' in sys.argv:
            m.retrato(f'{sys.argv[-1]}-{nombre}', vistas, centro=centro, dist=dist, lente=70, tam=(560, 480))
        else:
            m.exportar()

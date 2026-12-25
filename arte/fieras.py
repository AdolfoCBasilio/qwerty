"""Criaturas realistas de Mundo mágico. Uso: python fieras.py hipogrifo|dragon|arana|mandragora|todas
Diseños propios de QWERTY. El centauro vive en centauro.py porque su torso parte de la anatomía humana."""
import subprocess
import sys
import numpy as np
from forja import *


def sobre(molde, eje, dirs, holgura=.01, lejos=.8):
    """Puntos sobre la piel vista desde un eje interior: sirve para ajustar monturas y correas."""
    eje, dirs = np.broadcast_to(eje, dirs.shape).astype(float), uno(dirs)
    a, b = np.zeros(len(dirs)), np.full(len(dirs), lejos)
    for _ in range(22):
        m = (a + b) / 2
        dentro = mezclar(molde, eje + dirs * m[:, None]) < 0
        a, b = np.where(dentro, m, a), np.where(dentro, b, m)
    return eje + dirs * (a + holgura)[:, None]


def manta(p, filas, cols, tono, hueso, grueso=.012):
    """Lámina ajustada a una cuadrícula de puntos."""
    i = np.arange(filas * cols).reshape(filas, cols)
    a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    tri = np.r_[np.c_[a, b, c], np.c_[a, c, d]]
    n = normales(p, tri)
    if (n * (p - p.mean(0))).sum() < 0:
        tri, n = tri[:, ::-1], -n
    return dict(v=p, n=n, tri=tri, c=np.asarray(tono) if np.ndim(tono) == 2 else np.tile(color(tono), (len(p), 1)), uv=None, w={hueso: np.ones(len(p))})


def tangente(d, n):
    d = np.broadcast_to(d, n.shape)
    return uno(d - np.einsum('ij,ij->i', d, n)[:, None] * n)


def plumaje(siembra, flujo, largo, ancho, celda, alza, tonos, rng, pasos=3, comba=0, raiz=.0, caida=.0, puntas=None, mano=1., sombra=.55):
    """Viste los puntos sembrados. flujo(p, n), largo(p) y tonos(p, i) deciden cada pluma."""
    P, N, _, W = siembra
    D, L, r = flujo(P, N), largo(P), []
    for i in range(len(P)):
        n, d = N[i], uno(D[i] + rng.normal(0, .12 * mano, 3))
        k = L[i] * rng.uniform(.82, 1.18)
        a = P[i] + n * raiz
        q = [a, a + d * k * .5 + n * alza * k * .75, a + d * k + n * alza * k * .55 + V(0, -caida * k, 0)]
        t = tonos(P[i], i)
        r.append(tarjeta(q, ancho * L[i] * rng.uniform(.85, 1.15), n, t, {h: float(x[i]) for h, x in W.items() if x[i] > .02}, celda, pasos=pasos, n=n, comba=comba,
                         punta=puntas(P[i], i) if puntas else None, perfil=(.8, 1, 1), volteo=rng.random() < .5, raiz=sombra))
    return r


# ---------------------------------------------------------------- Céfiro
def ala_ave(f, rng, s, l, hombro, codo, muneca, punta, tonos):
    """Ala de águila gigante. Cada rémige tiene su propio hueso: el ala se abre en abanico, dobla las puntas y se pliega como la de un ave real."""
    P = [np.asarray(q, float) * [s, 1, 1] for q in (hombro, codo, muneca, punta)]
    for i in range(3):
        f.hueso(f'ala{l}{i + 1}', P[i], 'pecho' if i == 0 else f'ala{l}{i}')
    r = []
    corte = np.r_[0, np.cumsum([np.linalg.norm(P[i + 1] - P[i]) for i in range(3)])]
    total = corte[-1]
    eje = lambda t: np.array([np.interp(t, corte, [q[k] for q in P]) for k in range(3)])

    def rumbo(t):
        g = np.interp(t, [0, corte[1], corte[2], corte[2] + .5 * (total - corte[2]), total], [.06, .12, .30, .78, 1.36])
        return V(s * sin(g), 0, -cos(g))
    BL, CR, GR, OS, NE = tonos
    prim = lambda t: np.interp(t, [corte[2], corte[2] + .45, total - .2, total], [1.30, 1.72, 1.90, 1.62])
    sec = lambda t: np.interp(t, [0, corte[1], corte[2]], [.86, 1.06, 1.36])
    # Rémiges: cañón blanco, cuerpo gris y punta negra; las primarias se separan como dedos.
    remiges = []
    for n, a, b, L, ancho, hueso, padre, base_c, punta_c, perfil in (
            (6, .06, corte[1] - .04, sec, .150, 'ter', 1, GR, OS, (.55, .95, 1, .95)),
            (12, corte[1] + .02, corte[2] - .02, sec, .118, 'sec', 2, GR, OS, (.55, .95, 1, .95)),
            (10, corte[2] + .03, total, prim, .125, 'rem', 3, GR, NE, (.5, .95, 1, .74, .56))):
        for i in range(n):
            t = a + (b - a) * (i + .5) / n
            d, k, o = rumbo(t), L(t), eje(t)
            nombre = f'{hueso}{l}{i}'
            f.hueso(nombre, o, f'ala{l}{padre}')
            w = {nombre: 1.}
            if hueso != 'ter':
                f.hueso(f'fin{nombre}', o + d * k * .52, nombre)
                w = {nombre: ((0, .42, .72, 1), (1, 1, .15, 0)), f'fin{nombre}': ((0, .42, .72, 1), (0, 0, .85, 1))}
            remiges.append((t, nombre))
            base = o + V(0, .0022 * i, 0) - d * .03
            q = [base, base + d * k * .5 + V(0, .035 * k, 0), base + d * k]
            tono = mixto(color(base_c), color(OS), .35 * (i % 2) + .3 * (hueso == 'rem'))
            r.append(tarjeta(q, ancho, (0, 1, 0), tono, w, 0, punta=punta_c, pasos=10 if hueso == 'rem' else 7, perfil=perfil, comba=.14, n=(0, 1, 0), volteo=s < 0))
    dueno = lambda t: min(remiges, key=lambda q: abs(q[0] - t))[1]

    def fila(n, a, b, L, ancho, alto, tono, punta, celda=1, cara=1, atras=0., pasos=4, sube=.05):
        for i in range(n):
            t = a + (b - a) * (i + .5) / n
            d, k = rumbo(t), (L(t) if callable(L) else L) * rng.uniform(.96, 1.05)
            base = eje(t) + V(0, alto + .0024 * (i % 2), 0) - d * .02 - d * atras
            q = [base, base + d * k * .5 + V(0, sube * k * .5, 0), base + d * k]
            r.append(tarjeta(q, ancho, (0, cara, 0), tono[i % len(tono)], {dueno(t): 1.}, celda, punta=punta, pasos=pasos, perfil=(.6, 1, 1, 1), comba=.12, n=(0, cara, 0), volteo=s < 0))
    largo = lambda t: prim(t) if t > corte[2] else sec(t)
    # Coberteras en escalera: plumas anchas y redondas, blancas arriba y azul pizarra abajo.
    fila(26, .0, total - .01, lambda t: largo(t) * .60, .150, .030, ['#b9c0c8', '#a8b0ba'], '#66707e', 0, pasos=5)
    fila(28, .0, total - .02, lambda t: largo(t) * .43, .138, .050, ['#dcdfe2', '#cdd2d8'], '#aab2bc', 0)
    fila(32, .0, total - .03, lambda t: .40 - .08 * t / total, .118, .068, [BL, '#e4e4e2'], '#ccd0d4', 0)
    fila(36, .0, total - .03, lambda t: .28 - .06 * t / total, .092, .084, [BL], '#dfe0df', 0, atras=.02)
    fila(44, .0, total - .02, lambda t: .18 - .04 * t / total, .064, .096, [BL], '#e6e5e1', 0, atras=.06, pasos=3)
    # Cara inferior, clara y sedosa.
    fila(28, .02, total - .04, lambda t: largo(t) * .52, .140, -.030, ['#c9ced4', '#bcc3cb'], '#8b95a2', 0, cara=-1, sube=-.02)
    fila(34, .0, total - .04, .32, .105, -.055, ['#dfe1e3', CR], '#c3c9cf', 0, cara=-1, sube=-.04)
    B = [f'ala{l}{i}' for i in (1, 2, 3)]
    # Brazo musculoso, forrado de plumitas como escamas.
    hueso = Molde(.08)
    hueso.huso(P[0] - [s * .22, .08, .02], P[1], .19, .088, BL, B[0]).huso(P[1], P[2], .088, .066, BL, B[1]).huso(P[2], P[3], .066, .018, BL, B[2])
    hueso.oval(P[2] + [0, 0, .02], (.085, .075, .085), BL, B[2])
    brazo = fundir(hueso, .030, 1300, .08, lambda v, n: .010 * paso(.05, .5, celdas(v, 15)), lambda v, n, t, h: mixto(color('#aab0b6'), color(BL), paso(.0, .45, celdas(v, 15))), sombra=.3)
    # Escamas de pluma sobre el borde de ataque.
    siembra = sembrar(brazo, .042, lambda v, n: np.ones(len(v)), rng)
    r += plumaje(siembra, lambda p, n: tangente(V(s * .55, -.05, -1), n), lambda p: np.full(len(p), .105), .40, 0, .03, lambda p, i: mixto(color(BL), color('#c3c8cd'), rng.random() * .8), rng, 3, raiz=.004)
    f.malla('Brazo' + l, 'Plumon', brazo)
    f.malla('Ala' + l, 'Plumas', *r)


def ala_plegada(f, rng, s, l):
    """Ala recogida: un escudo ovalado de plumas en teja que cubre el costado, del hombro a la grupa."""
    h = f'pleg{l}'
    f.hueso(h, (s * .40, 1.72, .40), 'torso')
    c = Molde(.12)
    c.oval((s * .47, 1.52, .36), (.17, .33, .36), '#f4f4f1', h).oval((s * .47, 1.47, -.02), (.145, .36, .50), '#f4f4f1', h)
    c.oval((s * .41, 1.50, -.46), (.10, .29, .46), '#dfe2e4', h)
    base = fundir(c, .024, 700, .1, sombra=.35)
    r = []
    # Rémiges: abanico que asoma por atrás y por abajo.
    for i in range(15):
        u = i / 14
        a = V(s * (.435 + .035 * u), 1.72 - .47 * u, -.20 + .30 * u)
        b = V(s * (.350 + .055 * u), 1.66 - .52 * u, -1.12 - .24 * sin(u ** .8 * pi) + .10 * u * u)
        m = (a + b) / 2 + V(s * (.055 + .002 * i), .035 - .05 * u, 0)
        claro = i % 2
        r.append(tarjeta([a, m, b], .098, (s, .25, 0), mixto(color('#c9ced4'), color('#7d8793'), u * .6 + .2 * claro), {h: 1.}, 0, punta=mixto(color('#8a949f'), color('#1f2733'), min(1, .25 + .6 * u + .18 * claro)), pasos=7, perfil=(.8, 1, 1, .62), comba=.2, n=(s, .2, 0), volteo=s < 0, raiz=.4))
    # Coberteras: chicas y apretadas en el hombro, anchas y redondas hacia atrás.
    largo = lambda p: np.interp(p[:, 2], [-.70, -.30, .10, .40, .70], [.40, .36, .25, .14, .09])
    flujo = lambda p, n: tangente(np.c_[0 * p[:, 0], -.10 - .55 * (1.62 - p[:, 1]) * paso(-.6, .5, p[:, 2]) + .25 * paso(1.35, 1.15, p[:, 1]), -np.ones(len(p))], n)
    for paso_, a, b in ((.088, -.62, .12), (.052, .06, .42), (.034, .38, .95)):
        siembra = sembrar(base, paso_, lambda v, n: (v[:, 2] > a) * (v[:, 2] < b) * (n[:, 0] * s > -.25) * (n[:, 1] > -.55), rng)
        r += plumaje(siembra, flujo, largo, .36, 0, .06, lambda p, i: mixto(color('#f6f5f1'), color('#b3bbc4'), float(np.clip(.6 * paso(.2, -.6, p[2]) + rng.uniform(-.1, .3), 0, 1))), rng, 5, raiz=.004, mano=.5, comba=.12, sombra=.36,
                      puntas=lambda p, i: mixto(color('#ffffff'), color('#a9b2bc'), float(.75 * paso(.0, -.6, p[2]))))
    f.malla('Plegada' + l, 'Plumas', *r)
    f.malla('Escudo' + l, 'Plumon', base)


def hipogrifo():
    f = Fiera('hipogrifo')
    rng = np.random.default_rng(3)
    BLANCO, CREMA, GRIS, OSCURO, NEGRO = '#f7f6f2', '#e2dfd8', '#a3adb8', '#3a4656', '#141b27'
    PELO = '#7d8187'
    # Marco de la cabeza: el origen es el centro del cráneo.
    C = V(0, 2.44, .90)
    K = lambda x, y, z: C + V(x, y, z)
    H = f.hueso
    H('raiz', (0, 0, 0)).hueso('torso', (0, 1.25, 0), 'raiz')
    H('pecho', (0, 1.35, .3), 'torso').hueso('cuello', (0, 1.66, .5), 'pecho').hueso('cabeza', (0, 2.26, .80), 'cuello').hueso('pico', K(0, -.05, .12), 'cabeza')
    c = Molde(.12)

    def tronco(c):
        grupa(c, PELO, 'torso')
        c.oval((0, 1.25, -.05), (.37, .38, .62), PELO, 'torso').oval((0, 1.31, -.58), (.36, .33, .38), PELO, 'torso')
        for s in (1, -1):
            c.oval((s * .20, 1.27, -.62), (.20, .33, .31), PELO, 'torso', k=.09)
        # Quilla de ave: un solo volumen enorme del hombro al esternón.
        c.oval((0, 1.42, .36), (.43, .42, .46), BLANCO, 'pecho')
        c.oval((0, 1.50, .62), (.37, .40, .36), BLANCO, 'pecho')
        for s in (1, -1):
            c.oval((s * .24, 1.46, .56), (.25, .36, .33), BLANCO, 'pecho', k=.1)
    tronco(c)
    # Cuello de columna: casi vertical y tan ancho como la cabeza.
    c.camino([(0, 1.52, .46), (0, 1.84, .60), (0, 2.12, .73), (0, 2.36, .83)], [.46, .385, .290, .212], BLANCO, ['cuello', 'cuello', 'cabeza'], k=.12)
    c.oval(K(0, 0, 0), (.176, .160, .205), BLANCO, 'cabeza', k=.07)
    c.oval(K(0, .02, .10), (.135, .115, .135), BLANCO, 'cabeza', k=.05)
    c.oval(K(0, -.035, .165), (.085, .085, .085), BLANCO, 'cabeza', k=.04)
    cascos = []
    for s, l in LADOS:
        # Ceja en visera, inclinada hacia el pico.
        c.camino([K(s * .050, .050, .222), K(s * .118, .088, .165), K(s * .160, .092, .06), K(s * .165, .07, -.05)], [.022, .034, .034, .02], BLANCO, 'cabeza', k=.03)
        c.oval(K(s * .092, -.070, .055), (.088, .088, .125), BLANCO, 'cabeza', k=.05)
        cascos.append(pata_caballo(f, c, s * .22, -.6, True, l, 'torso', PELO, PELO, '#1d1d20', 1.6))
        n = 'pd' + l
        H(n + '1', (s * .27, 1.22, .50), 'pecho').hueso(n + '2', (s * .30, .74, .46), n + '1').hueso(n + '3', (s * .30, .15, .53), n + '2')
        c.oval((s * .27, 1.16, .52), (.215, .34, .29), BLANCO, n + '1', k=.09)
        c.huso((s * .285, 1.0, .52), (s * .30, .76, .47), .175, .115, BLANCO, n + '1', k=.07)

    ojos = [K(s * .136, .030, .128) for s in (1, -1)]

    def talla(v, n):
        d = musculo_caballo(v) * (v[:, 2] < .1)
        for o in ojos:
            d -= .040 * np.exp(-(((v - o) / V(.045, .034, .055)) ** 2).sum(1))
        return d

    def antifaz(v):
        """Raya oscura que nace en el pico, cruza el ojo y se afila hacia la nuca."""
        z = v[:, 2] - C[2]
        y = v[:, 1] - C[1] - np.interp(z, [-.12, .13, .22], [.045, .030, .0])
        return np.exp(-(y / np.interp(z, [-.14, .0, .13, .22], [.008, .018, .034, .022])) ** 2) * paso(-.15, -.05, z) * paso(.25, .20, z) * (np.abs(v[:, 0]) > .05)

    def pinta(v, n, t, h):
        k = paso(-.05, .22, v[:, 2] + .06 * ruido(v, 8, 2)) * paso(.4, .52, v[:, 1])
        capa = rodado(v, t, '#8d9197', '#5b6067', '#27282d', .62, .38)
        b = mixto(color('#cfd2d4'), color(BLANCO), paso(-.4, .5, ruido(v, 9, 2)))
        return mixto(mixto(capa, b, k), color('#2b2624'), np.clip(antifaz(v), 0, .92))
    cuerpo = fundir(c, .019, 13500, .06, talla, pinta, sombra=.55)
    f.malla('Cuerpo', 'Pelaje', cuerpo)
    f.malla('Cascos', 'Casco', *cascos)

    # Plumaje fino y en punta, peinado hacia abajo: cabeza lisa, cuello denso y pecho de plumas largas.
    lejos_ojo = lambda v: np.minimum(*[np.linalg.norm((v - o) * [1, 1.35, .8], axis=1) for o in ojos])
    borde = lambda v: paso(.0, .26, v[:, 2] + .1 * ruido(v, 5, 2)) * (v[:, 1] > .80)
    cabeza = sembrar(cuerpo, .021, lambda v, n: (v[:, 1] > 2.27) * (lejos_ojo(v) > .043) * (v[:, 2] < C[2] + .19), rng)
    cuello = sembrar(cuerpo, .031, lambda v, n: borde(v) * (v[:, 1] < 2.31) * (v[:, 1] > 1.62), rng)
    pecho = sembrar(cuerpo, .042, lambda v, n: borde(v) * (v[:, 1] < 1.66), rng)

    def tonos(p, i):
        frio = .5 * paso(.35, .0, p[2]) + .30 * paso(1.35, .85, p[1]) + .10 + .30 * ruido(p[None], 3.2, 2)[0]
        return mixto(mixto(color(BLANCO), color(CREMA), rng.random() * .9), color('#838d98'), float(np.clip(frio + rng.uniform(-.2, .28), 0, .8)))

    def orillas(p, i):
        return mixto(color('#ffffff'), color('#8f98a2'), float(np.clip(.6 * paso(.3, .0, p[2]) + (rng.random() < .16) * .55, 0, 1)))
    caida = lambda p, n: tangente(np.c_[p[:, 0] * .25, -np.ones(len(p)), -.22 - 1.5 * paso(.45, .05, p[:, 2])], n)

    def peinado(p, n):
        # En la cara las plumas corren del pico a la nuca y luego bajan por el cuello.
        atras = paso(C[2] - .16, C[2] + .10, p[:, 2]) * paso(2.24, 2.36, p[:, 1])
        return tangente(np.c_[p[:, 0] * .4, -1 + .75 * atras, -.25 - 1.3 * atras], n)

    def cara(p, i):
        return mixto(mixto(color(BLANCO), color(CREMA), rng.random() * .5), color('#2b2624'), float(np.clip(antifaz(p[None])[0], 0, .9)))
    pl = plumaje(cabeza, peinado, lambda p: .052 + .055 * paso(C[2] + .12, C[2] - .12, p[:, 2]), .30, 1, .05, cara, rng, 3, raiz=.0, mano=.7, sombra=.42)
    pl += plumaje(cuello, caida, lambda p: .110 + .055 * paso(2.2, 1.7, p[:, 1]), .25, 1, .075, tonos, rng, 3, raiz=-.002, puntas=orillas, mano=1.1, sombra=.30)
    pl += plumaje(pecho, caida, lambda p: .200 - .045 * paso(1.2, .85, p[:, 1]), .23, 1, .085, tonos, rng, 4, raiz=-.003, puntas=orillas, mano=1.2, sombra=.26)
    f.malla('Plumas', 'Plumas', *pl)
    for s, l in LADOS:
        ala_ave(f, rng, s, l, (.47, 1.78, .34), (1.36, 2.00, .14), (2.44, 2.06, .48), (3.52, 1.98, .12), (BLANCO, CREMA, GRIS, OSCURO, NEGRO))
        ala_plegada(f, rng, s, l)
    f.malla('Cola', 'Crin', *cola_caballo(f, 1.44, -.90, ('#b9bcc0', '#85898f', '#5a5d63', '#d4d5d6'), 'torso', rng, 150, 1.05))

    # Pico corto y poderoso: cera pálida, cuerpo azul pizarra y gancho.
    PIZ, CERA = '#515b67', '#b3a572'
    c = Molde(.03).oval(K(0, -.012, .232), (.070, .066, .060), CERA, 'cabeza').oval(K(0, -.018, .285), (.053, .062, .062), PIZ, 'cabeza')
    c.huso(K(0, -.008, .310), K(0, -.050, .372), .044, .034, PIZ, 'cabeza').huso(K(0, -.050, .372), K(0, -.140, .378), .034, .004, '#2f363f', 'cabeza')
    for s in (1, -1):                                   # comisura
        c.huso(K(s * .050, -.052, .250), K(s * .088, -.050, .150), .020, .012, CERA, 'cabeza')

    def narina(v, n):
        return -.013 * sum(np.exp(-(((v - K(s * .056, .012, .250)) / V(.022, .011, .017)) ** 2).sum(1)) for s in (1, -1)) - .35 * v[:, 0] ** 2
    alto = fundir(c, .0095, 1900, .035, narina, lambda v, n, t, h: t * (1 + .14 * ruido(v, 30, 2))[:, None], radio=.04)
    c = Molde(.03).huso(K(0, -.082, .13), K(0, -.088, .25), .056, .042, CERA, 'pico').huso(K(0, -.088, .25), K(0, -.090, .335), .042, .014, PIZ, 'pico')
    f.malla('Pico', 'Pico', alto, fundir(c, .011, 600, .04, radio=.04))
    f.malla('Ojos', 'Ojos', *[bola(K(s * .112, .026, .128), .040, '#c4701a', 'cabeza', 20, 12, (s * .82, -.05, .57)) for s in (1, -1)])
    # Párpado grueso e inclinado: mirada severa.
    parpados = [bola(K(s * .1125, .027, .1285), .0445, '#2f2a28', 'cabeza', 18, 8, (s * .42, .88, -.16), 1.22) for s in (1, -1)]
    f.malla('Parpados', 'Plumon', *parpados)

    # Patas de rapaz: gruesas, con escudos en anillo, dedos nudosos y uñas como dagas.
    ESC, UNA, g = '#4a4d53', '#101114', []
    for s, l in LADOS:
        n = 'pd' + l
        x = s * .30
        c = Molde(.05)
        c.huso((x, .98, .49), (x, .70, .46), .115, .092, ESC, n + '1').oval((x, .69, .47), (.098, .105, .10), ESC, n + '2')
        c.huso((x, .64, .47), (x, .22, .52), .086, .070, ESC, n + '2').oval((x, .15, .53), (.092, .088, .105), ESC, n + '3')
        for a in (-.60, 0, .60, pi):
            d, L = V(sin(a), 0, cos(a)), .30 if a < 3 else .19
            q = [V(x, .15, .53) + d * L * t + [0, y, 0] for t, y in ((.1, 0), (.42, -.022), (.72, -.022), (1, -.088))]
            c.camino(q, [.062, .052, .047, .036], ESC, n + '3')
            for k in (1, 2):
                c.oval(q[k] + [0, -.014, 0], (.051, .045, .051), ESC, n + '3', k=.02)
            g.append(tubo([q[3] - d * .03 + [0, .018, 0], q[3] + d * .08 + [0, .040, 0], q[3] + d * .15 + [0, 0, 0], q[3] + d * .17 + [0, -.062, 0]], (.036, .032, .019, .001), UNA, n + '3', 8, 10, '#2c2d32'))
        escudos = lambda v, n: .011 * np.abs(np.sin(v[:, 1] * 62)) ** .6 * paso(.2, .27, v[:, 1]) * paso(-.2, .4, n[:, 2]) + .005 * celdas(v, 30)
        g.append(dict(fundir(c, .012, 2400, .04, escudos, lambda v, n, t, h: t * (1 + .30 * ruido(v, 18, 3))[:, None], radio=.05), uv=None))
    f.malla('Garras', 'Garra', *[dict(q, uv=None) for q in g])

    # Montura de cuero ceñida al lomo: aparece solo cuando ya hay confianza.
    cu = Molde(.12)
    tronco(cu)

    def lamina(z0, z1, a0, tono, filas=15, cols=25, h=.02, orla=None):
        Z, A = np.meshgrid(np.linspace(z0, z1, filas), np.linspace(-a0, a0, cols), indexing='ij')
        Z, A = Z.ravel(), A.ravel()
        p = sobre(cu, np.c_[0 * Z, np.full(len(Z), 1.22), Z], np.c_[np.sin(A), np.cos(A), 0 * Z], h)
        borde = np.minimum(np.minimum(Z - z0, z1 - Z) / .035, (a0 - np.abs(A)) / .14)
        t = mixto(color(orla or tono), color(tono), (borde > .75) * 1.)
        return manta(p, filas, cols, t, 'torso')
    sil = [lamina(-.36, .2, 1.15, '#3c4a5e', orla='#c9a55a', h=.03), lamina(-.29, .13, .8, '#5a3422', h=.045, orla='#38200f'), lamina(-.03, .03, pi, '#3a2417', 4, 60, h=.024)]
    q = Molde(.05).oval((0, 1.56, -.09), (.15, .045, .2), '#6a3d26', 'torso').camino([(-.15, 1.585, -.25), (0, 1.65, -.3), (.15, 1.585, -.25)], [.03, .036, .03], '#6a3d26', 'torso').huso((0, 1.56, .08), (0, 1.66, .12), .045, .034, '#4c2a19', 'torso')
    sil.append(dict(fundir(q, .0125, 1100, .04, radio=.05), uv=None))
    f.malla('Silla', 'Cuero', *sil)
    return f


# ---------------------------------------------------------------- Umbraz, el dragón
def cara_dragon(f, rng):
    """Cabeza de Umbraz: cráneo ancho, hocico pesado, colmillos por fuera, cuernos de carnero y ojos de brasa."""
    J, G = V(0, 1.95, 5.75), 1.52
    K = lambda x, y, z: J + V(x, y, z) * G
    R = lambda *a: tuple(np.array(a) * G)
    H, PIEL = 'cabeza', '#4a4039'
    f.hueso('mandibula', K(0, -.06, .16), H).hueso('garganta', K(0, -.10, .26), H)
    c = Molde(.09)
    # Empalme con el cuello, cráneo y músculos que cierran la quijada.
    c.oval(K(0, .0, -.08), R(.40, .38, .36), PIEL, H).oval(K(0, .17, .16), R(.37, .27, .42), PIEL, H)
    # Puente ancho que baja recto hasta una nariz cuadrada.
    c.huso(K(0, .15, .50), K(0, .035, 1.05), .255 * G, .185 * G, PIEL, H, k=.12)
    c.oval(K(0, .015, 1.17), R(.235, .165, .19), PIEL, H, k=.08).oval(K(0, -.055, 1.22), R(.225, .095, .15), PIEL, H, k=.05)
    c.huso(K(0, .345, .46), K(0, .175, 1.02), .07 * G, .055 * G, PIEL, H, k=.07)
    for s, l in LADOS:
        c.oval(K(s * .36, .00, .10), R(.215, .31, .35), PIEL, H, k=.09)
        c.huso(K(s * .43, .11, .20), K(s * .215, .035, .74), .115 * G, .060 * G, PIEL, H, k=.06)
        # Ceja en cuña: tapa el ojo por arriba y le da furia.
        c.camino([K(s * .095, .195, .90), K(s * .225, .262, .74), K(s * .345, .310, .48), K(s * .45, .30, .08)], [.050 * G, .082 * G, .105 * G, .100 * G], PIEL, H, k=.09)
        c.oval(K(s * .125, .105, 1.215), R(.098, .088, .105), PIEL, H, k=.045)
        c.camino([K(s * .30, -.115, .40), K(s * .235, -.115, .80), K(s * .205, -.120, 1.18)], [.075 * G, .072 * G, .080 * G], PIEL, H, k=.05)
    ojos = [K(s * .285, .195, .655) for s in (1, -1)]
    fosas = [K(s * .128, .100, 1.315) for s in (1, -1)]
    cerca = lambda v, p, e: np.exp(-(((v - p) / (np.array(e) * G)) ** 2).sum(1))
    comisura = lambda v: sum(cerca(v, K(s * .33, -.10, .40), (.12, .075, .20)) for s in (1, -1))
    boca = lambda v, n: paso(-.45, -.8, n[:, 1]) * paso(K(0, 0, .12)[2], K(0, 0, .28)[2], v[:, 2]) * paso(.24 * G, .19 * G, np.abs(v[:, 0])) * paso(J[1] - .02 * G, J[1] - .09 * G, v[:, 1])

    def escama(v):
        # Placas grandes atrás, grano fino en el hocico.
        u = paso(K(0, 0, .35)[2], K(0, 0, .95)[2], v[:, 2])
        q = v + .03 * ruido(v, 5, 2)[:, None]
        return celdas(q, 11) * (1 - u) + celdas(q, 18) * u

    def talla(v, n):
        b = boca(v, n)
        z = (v[:, 2] - J[2]) / G
        d = .020 * (paso(0, .45, escama(v)) - .6) * (1 - b)
        d += .022 * ruido(v * [1, 1.5, 1.8], 4.5, 4) * (1 - b)
        # Arrugas del gruñido entre el ojo y la nariz.
        d += .020 * np.sin((z * 1.0 + (v[:, 1] - J[1]) / G * .75) * 58) * paso(.70, .80, z) * paso(1.10, .98, z) * paso(.06, .14, np.abs(v[:, 0]) / G) * (1 - b)
        for o in ojos:
            d -= .125 * cerca(v, o, (.070, .045, .085))
        for o in fosas:
            d -= .260 * cerca(v, o, (.052, .050, .080))
        d -= .055 * comisura(v)
        return d + .018 * np.sin(z * 34) * b

    def pinta(v, n, t, h):
        k = escama(v)
        q = mixto(color('#1a1717'), color('#544a43'), paso(-.55, .6, ruido(v, 2.2, 3)))
        q = mixto(q, color('#7f6f5f'), .30 * paso(.25, .9, n[:, 1]) * paso(-.3, .5, ruido(v, 5, 2)))
        q = q * (.42 + .68 * paso(0, .42, k))[:, None]
        q = q * (1 + .75 * paso(K(0, 0, .85)[2], K(0, 0, 1.15)[2], v[:, 2]))[:, None]
        # Carne viva en la comisura, cuencas y grietas.
        rojo = np.clip(.95 * comisura(v) + .55 * sum(cerca(v, o + V(0, -.05, .02) * G, (.10, .09, .13)) for o in ojos) + .30 * paso(.30, .05, k) * paso(.1, .6, ruido(v, 1.6, 2, 3)), 0, .9)
        q = mixto(q, color('#6e1410') * (.7 + .5 * ruido(v, 14, 2))[:, None], rojo)
        q = mixto(q, color('#050303'), np.clip(1.25 * sum(cerca(v, o + V(0, 0, -.06) * G, (.044, .042, .075)) for o in fosas), 0, 1))
        q = mixto(q, color('#0a0505'), np.clip(1.1 * sum(cerca(v, o, (.062, .036, .07)) for o in ojos), 0, .95))
        return mixto(q, color('#4a100e'), boca(v, n))
    f.malla('Cabeza', 'Escamas', fundir(c, .033, 10700, .08, talla, pinta, radio=.16, sombra=.95))

    # Quijada: hueso ancho, mentón cuadrado y piso de carne.
    M = 'mandibula'
    c = Molde(.07)
    c.huso(K(0, -.225, .15), K(0, -.285, 1.02), .200 * G, .125 * G, PIEL, M).oval(K(0, -.275, 1.10), R(.180, .090, .135), PIEL, M, k=.05)
    for s, l in LADOS:
        c.camino([K(s * .335, -.13, .10), K(s * .275, -.215, .52), K(s * .175, -.235, 1.06)], [.150 * G, .105 * G, .082 * G], PIEL, M, k=.05)
    piso = lambda v, n: paso(.45, .85, n[:, 1]) * paso(.21 * G, .15 * G, np.abs(v[:, 0]))
    f.malla('Mandibula', 'Escamas', fundir(c, .030, 4200, .06, lambda v, n: (.020 * (paso(0, .45, escama(v)) - .6) + .018 * ruido(v, 5, 3)) * (1 - piso(v, n)) - .10 * piso(v, n),
                                            lambda v, n, t, h: mixto(mixto(color('#332b28'), color('#8a7560'), paso(-.5, .6, ruido(v, 2.4, 3)) * paso(.6, -.5, n[:, 1])) * (.42 + .68 * paso(0, .42, escama(v)))[:, None], color('#4a100e'), piso(v, n)), radio=.12, sombra=.9))
    c = Molde(.05).camino([K(0, -.19, .20), K(0, -.150, .55), K(0, -.165, .86), K(0, -.185, 1.02)], [.085 * G, .098 * G, .080 * G, .040 * G], '#7d2a2c', M)
    f.malla('Lengua', 'Pico', fundir(c, .026, 700, .05, lambda v, n: -.045 * np.exp(-(v[:, 0] / .035) ** 2) * paso(.2, .7, n[:, 1]) - .3 * v[:, 0] ** 2, lambda v, n, t, h: t * (1 + .35 * ruido(v, 14, 3))[:, None], radio=.08))
    # Horno en la garganta: solo se enciende al abrir las fauces.
    f.malla('Horno', 'Brasa', bola(K(0, -.10, .26), np.array(R(.13, .075, .10)), '#d03206', 'garganta', 16, 10))

    # Colmillos: los grandes salen por fuera del labio, los chicos llenan la boca.
    q = []

    def diente(x, y, z, L, g, abre, hueso, atras=0.):
        s = 1 if x > 0 else -1
        a = K(x, y, z)
        d = V(s * abre, -1 if hueso == H else 1, atras) * L * G
        q.append(tubo([a - d * .18, a + d * .5 + V(s * .10, 0, .10) * L * G, a + d], (g * G, g * .82 * G, .003), '#8d7748', hueso, 6, 6, '#efe4c4'))
    for s in (1, -1):
        for z, L, g in ((.50, .075, .018), (.58, .095, .021), (.66, .080, .019), (.74, .125, .025), (.82, .090, .020), (.90, .165, .031), (.98, .095, .021), (1.06, .110, .023), (1.15, .225, .038), (1.235, .105, .022)):
            x = np.interp(z, [.4, .8, 1.15, 1.25], [.300, .245, .215, .170])
            diente(s * x, -.150, z, L * rng.uniform(.92, 1.1), g, .10, H, rng.uniform(-.12, .05))
        for x, L in ((.105, .10), (.040, .085)):
            diente(s * x, -.135, 1.325, L, .020, .0, H, .05)
        for z, L, g in ((.46, .07, .017), (.56, .09, .020), (.65, .075, .018), (.75, .11, .022), (.86, .085, .019), (.95, .10, .021), (1.055, .120, .030)):
            x = np.interp(z, [.4, .8, 1.06], [.285, .235, .215])
            diente(s * x, -.190, z, L * rng.uniform(.92, 1.1), g, .16, M, -.05)
        for x, L in ((.135, .12), (.075, .085), (.025, .075)):
            diente(s * x, -.225, 1.185, L, .019, .0, M, .10)
    f.malla('Colmillos', 'Pico', *q)

    # Cuernos: dos de carnero que caen junto a la cara y dos barridos hacia atrás.
    q, HUESO, PUNTA = [], '#1f1a18', '#6d6152'
    for s, l in LADOS:
        q.append(tubo([K(s * .33, .33, .06), K(s * .62, .50, -.16), K(s * .88, .34, -.20), K(s * .96, -.02, -.04), K(s * .90, -.36, .20), K(s * .80, -.60, .50)],
                      np.array((.215, .225, .200, .155, .092, .004)) * G, HUESO, H, 12, 84, PUNTA, 15, .13, plano=1.25))
        q.append(tubo([K(s * .20, .38, .02), K(s * .30, .72, -.20), K(s * .36, .98, -.60), K(s * .34, 1.08, -1.10)], np.array((.115, .095, .062, .003)) * G, HUESO, H, 9, 36, PUNTA, 9, .12))
        # Púas de la quijada y de la sien.
        for x, y, z, L, a, b in ((.50, .12, -.10, .34, .15, -.9), (.52, -.08, -.04, .30, -.10, -.9), (.48, -.24, .04, .26, -.40, -.7), (.40, -.32, .20, .18, -.8, -.4), (.40, .36, -.22, .42, .55, -.9)):
            p, d = K(s * x, y, z), V(s * .75, a, b)
            q.append(tubo([p - d * .12, p + d * L * .5 * G, p + (d + V(0, .12, -.15)) * L * G], np.array((.062, .042, .002)) * G, HUESO, H, 7, 8, PUNTA, 4, .1))
        # Placas en fila sobre la ceja: corona dentada.
        for i in range(7):
            u = i / 6
            p = K(s * np.interp(u, [0, .5, 1], [.115, .30, .40]), np.interp(u, [0, .5, 1], [.285, .455, .44]), np.interp(u, [0, .5, 1], [.80, .42, .02]))
            L = np.interp(u, [0, .6, 1], [.07, .17, .24])
            q.append(tubo([p - V(0, .05, 0) * G, p + V(s * .03, L * .55, -L * .35) * G, p + V(s * .05, L, -L * .95) * G], np.array((.052 + .02 * u, .040 + .012 * u, .002)) * G, HUESO, H, 5, 6, PUNTA, plano=.55, normal=(1, 0, .2)))
        for i in range(5):                              # barbas de púas bajo la quijada
            z = .30 + i * .17
            p = K(s * np.interp(z, [.3, 1.0], [.20, .11]), -.36, z)
            q.append(tubo([p + V(0, .06, 0) * G, p + V(s * .02, -.05, -.03) * G, p + V(s * .03, -.13 - .02 * (i % 2), -.09) * G], np.array((.036, .026, .002)) * G, HUESO, M, 6, 6, PUNTA))
    # Hoja de hueso en la frente y espinas del centro.
    for y, z, L, g in ((.325, .72, .10, .045), (.375, .52, .26, .090), (.43, .26, .30, .085), (.42, -.02, .36, .080), (.36, -.28, .40, .080)):
        p = K(0, y, z)
        q.append(tubo([p - V(0, .06, -.05) * G, p + V(0, L * .5, -L * .25) * G, p + V(0, L, -L * .9) * G], np.array((g, g * .85, .002)) * G, HUESO, H, 4, 7, PUNTA, plano=.42, normal=(1, 0, 0)))
    f.malla('Cornamenta', 'Cuerno', *q)
    f.malla('Ojos', 'Rasgados', *[bola(K(s * .262, .176, .640), .040 * G, '#ff2a00', H, 16, 10, (s * .60, -.02, .80)) for s in (1, -1)])
    f.malla('Parpados', 'Escamas', *[bola(K(s * .262, .177, .640), .0465 * G, '#241c1a', H, 12, 7, (-s * .42, .88, .20), 1.42) for s in (1, -1)],
            *[bola(K(s * .262, .175, .640), .0455 * G, '#2a1a17', H, 12, 5, (s * .16, -.97, .10), 1.06) for s in (1, -1)])


def dragon():
    f = Fiera('dragon')
    rng = np.random.default_rng(5)
    H = f.hueso
    LOMO, VIENTRE, HUESO, PUNTA = '#4b3f3a', '#6a5643', '#241e1b', '#85745f'
    H('raiz', (0, 0, 0)).hueso('pecho', (0, .1, .7), 'raiz').hueso('cola1', (0, .0, -2.9), 'raiz')
    cuello = [(0, .35, 1.7), (0, 1.0, 3.0), (0, 1.52, 4.4)]
    for i, q in enumerate(cuello):
        H(f'cuello{i + 1}', q, 'pecho' if i == 0 else f'cuello{i}')
    H('cabeza', (0, 1.95, 5.75), 'cuello3')
    cara_dragon(f, rng)
    zc = [-2.9, -5.1, -7.4, -9.8, -12.3, -15.4]
    for i in range(1, 5):
        H(f'cola{i + 1}', (0, -.05 - .06 * i, zc[i]), f'cola{i}')
    c = Molde(.32)
    # Tórax de toro: quilla, pectorales, joroba de músculo y cadera ancha.
    c.oval((0, -.02, .75), (1.28, 1.30, 1.50), LOMO, 'pecho')
    c.oval((0, .85, .75), (.98, .66, 1.10), LOMO, 'pecho', k=.35)
    c.oval((0, -.75, 1.15), (.62, .62, .95), LOMO, 'pecho', k=.35)
    c.oval((0, -.02, -.95), (1.08, 1.08, 1.95), LOMO, 'raiz')
    c.oval((0, .10, -2.6), (1.0, .92, 1.05), LOMO, 'raiz')
    c.camino([(0, .35, 1.35), (0, .98, 2.75), (0, 1.48, 4.15), (0, 1.86, 5.42)], [1.22, 1.06, .92, .68], LOMO, ['cuello1', 'cuello2', 'cuello3'])
    c.camino([(0, .02, -2.7)] + [(0, -.05 - .06 * i, zc[i]) for i in range(1, 6)], [.98, .82, .64, .46, .29, .10], LOMO, [f'cola{i}' for i in range(1, 6)])
    patas = []
    for s, l in LADOS:
        # Pectoral, hombro y dorsal que mueven el ala; tendones del cuello.
        c.oval((s * .62, -.38, 1.25), (.68, .74, .85), LOMO, 'pecho', k=.2)
        c.oval((s * .98, .62, .85), (.66, .72, .80), LOMO, 'pecho', k=.22)
        c.oval((s * .78, .42, -.1), (.55, .72, 1.05), LOMO, 'pecho', k=.22)
        c.huso((s * .80, .55, 1.45), (s * .52, 1.62, 4.60), .44, .28, LOMO, 'cuello2', k=.16)
        # Pata trasera larga: muslo de toro, corva alta y garra ancha.
        H('pt' + l + '1', (s * .8, -.15, -2.5), 'raiz').hueso('pt' + l + '2', (s * 1.3, -1.75, -2.0), 'pt' + l + '1')
        c.oval((s * .9, -.35, -2.4), (.70, 1.10, 1.02), LOMO, 'pt' + l + '1', k=.2)
        c.huso((s * 1.0, -.6, -2.3), (s * 1.3, -1.75, -1.95), .74, .44, LOMO, 'pt' + l + '1', k=.16)
        c.oval((s * 1.32, -1.98, -2.28), (.37, .62, .45), LOMO, 'pt' + l + '2', k=.12)
        c.huso((s * 1.3, -1.75, -1.98), (s * 1.34, -2.8, -2.85), .42, .24, LOMO, 'pt' + l + '2', k=.12)
        c.huso((s * 1.34, -2.8, -2.85), (s * 1.34, -3.42, -2.45), .24, .26, LOMO, 'pt' + l + '2', k=.1)
        for j in (-1, 0, 1):
            c.camino([(s * 1.34 + j * .10, -3.42, -2.4), (s * 1.34 + j * .32, -3.47, -1.98), (s * 1.34 + j * .45, -3.58, -1.58)], [.22, .19, .14], LOMO, 'pt' + l + '2', k=.07)
        c.huso((s * 1.34, -3.42, -2.6), (s * 1.34, -3.56, -3.02), .18, .12, LOMO, 'pt' + l + '2', k=.07)
    ejez, ejey = [-15.4, -2.9, .7, 1.4, 2.75, 4.15, 5.4, 7], [-.35, -.1, -.1, .25, .95, 1.48, 1.85, 1.85]
    bajo = lambda v: np.interp(v[:, 2], ejez, ejey) - v[:, 1]
    # Placas anchas del vientre, desde la garganta hasta la cola.
    faja = lambda v: np.interp(v[:, 2], [-15.4, -7.4, -2.9, .7, 2.9, 5.2], [.08, .36, .72, .98, .72, .42])
    vientre = lambda v, n: paso(.02, .3, bajo(v)) * paso(1.15, .85, np.abs(v[:, 0]) / faja(v)) * paso(6.0, 5.6, v[:, 2]) * paso(.35, -.25, n[:, 1])

    def placas(v):
        q, cara = v + .06 * ruido(v, 2, 2)[:, None], paso(5.4, 6.0, v[:, 2])
        return celdas(q, 8.6) * (1 - cara) + celdas(q, 13) * cara

    def talla(v, n):
        b = vientre(v, n)
        g = np.mod(v[:, 2] * 3.6 + .35 * np.abs(v[:, 0]), 1)
        placa = .055 * (paso(0, .3, g) * paso(1, .8, g) - .5) * b
        k = placas(v)
        esc = (.021 * (paso(0, .5, k) - .6) * (1 - b)) * np.interp(v[:, 2], [-14, -7], [.3, .8])
        pliegue = .045 * ruido(v * [1, 1, 2.2], 2.6, 4) + .02 * np.sin(v[:, 2] * 11 + v[:, 1] * 5 + 2 * ruido(v, 1.5)) * paso(1.5, 2, v[:, 2]) * paso(5.4, 4.9, v[:, 2]) * (1 - b)
        costilla = .03 * np.sin(v[:, 2] * 9 - v[:, 1] * 4) * np.exp(-((v[:, 2] - .1) / .8) ** 2) * paso(.35, .6, np.abs(v[:, 0])) * paso(-.7, -.3, v[:, 1])
        fibra = .045 * ruido(v * [2.6, .8, 1.0], 2.2, 3, 7) * (1 - b) * paso(-4.6, -2.9, v[:, 2])
        return fibra + placa + esc + pliegue + costilla

    def pinta(v, n, t, h):
        b = vientre(v, n)
        q = mixto(color('#1d1919'), color('#51463f'), paso(-.6, .6, ruido(v, 1.3, 3)))
        q = mixto(q, color('#4d2a20'), .40 * paso(.1, .7, ruido(v, .8, 2, 4)) * paso(.6, -.2, n[:, 1]))
        q = q * (.6 + .5 * paso(0, .4, placas(v)))[:, None]
        p = mixto(color('#33271f'), color(VIENTRE), paso(.0, .35, np.mod(v[:, 2] * 3.6 + .35 * np.abs(v[:, 0]), 1))) * (1 + .25 * ruido(v, 6, 3))[:, None]
        q = mixto(q, p, b)
        return q
    cuerpo = fundir(c, .06, 12600, .2, talla, pinta, radio=.42, sombra=.95)
    f.malla('Cuerpo', 'Escamas', cuerpo)
    # Garras y cresta.
    q = []
    for s, l in LADOS:
        for j in (-1, 0, 1):
            p = V(s * 1.34 + j * .45, -3.58, -1.58)
            q.append(tubo([p + [0, .03, -.08], p + [j * .05, .08, .20], p + [j * .08, -.03, .42], p + [j * .08, -.28, .54]], (.145, .125, .075, .005), '#1d1817', 'pt' + l + '2', 8, 10, '#5d4d40'))
    for i in range(56):                                 # cresta del lomo
        z = 5.1 - i * .355
        cerca = cuerpo['v'][(np.abs(cuerpo['v'][:, 0]) < .12) & (np.abs(cuerpo['v'][:, 2] - z) < .14)]
        y = cerca[:, 1].max() if len(cerca) else -.3
        L = (.30 + .46 * np.exp(-((z - .9) / 1.9) ** 2)) * rng.uniform(.8, 1.15) * np.interp(z, [-15, -8], [.4, 1])
        h = 'cuello3' if z > 4.4 else 'cuello2' if z > 3.0 else 'cuello1' if z > 1.7 else 'pecho' if z > .2 else 'raiz' if z > -2.9 else f'cola{1 + sum(z < k for k in zc[1:5])}'
        for x in ((0,) if z < -6 else (-.05, .05) if i % 2 else (0,)):
            q.append(tubo([(x, y - .12, z), (x * 1.5, y + L * .55, z - .05), (x * 2.4, y + L, z - .1 - L * .55)], (.17, .105, .004), HUESO, h, 6, 7, PUNTA, plano=1.5, normal=(1, 0, 0)))
    for s in (1, -1, 0):
        q.append(tubo([(0, -.35, -15.0), (s * .34, -.3, -15.7), (s * .62, -.3, -16.7 - .4 * (s == 0))], (.15, .12, .004), HUESO, 'cola5', 7, 9, PUNTA))
    f.malla('Cuernos', 'Cuerno', *q)

    # Alas-brazo: antebrazo musculoso, garra de apoyo, dedos huesudos y vela rasgada.
    for s, l in LADOS:
        q = lambda *a: V(*a) * [s, 1, 1]
        hombro, codo, muneca = q(1.05, .85, 1.05), q(3.6, 1.55, .35), q(6.6, 1.75, 2.1)
        A1, A2, A3 = ('ala' + l + str(i) for i in (1, 2, 3))
        H(A1, hombro, 'pecho').hueso(A2, codo, A1).hueso(A3, muneca, A2)
        DEDOS = ['dedo' + l + str(i) for i in range(1, 5)]
        for h in DEDOS:
            H(h, muneca, A3)
        puntas = [q(15.6, 1.15, 1.5), q(14.0, .85, -3.3), q(10.4, .7, -5.7), q(6.1, .55, -5.9)]
        fin = q(.85, .10, -4.3)
        c = Molde(.14)
        c.huso(hombro, codo, .60, .42, LOMO, A1)
        c.oval(hombro + (codo - hombro) * .42 + [0, .1, .06], (1.05, .48, .50), LOMO, A1, giro=(0, s * .34, s * .28))
        c.oval(hombro + (codo - hombro) * .5 + [0, -.13, -.05], (.95, .34, .38), LOMO, A1, giro=(0, s * .34, s * .28))
        c.huso(codo, muneca, .42, .25, LOMO, A2)
        c.oval(codo + (muneca - codo) * .3 + [0, .05, .08], (1.05, .36, .36), LOMO, A2, giro=(0, -s * .49, 0))
        c.oval(codo + [0, .02, -.12], (.32, .32, .32), LOMO, A2)
        c.oval(muneca, (.35, .31, .35), LOMO, A3)
        for p, k in zip(puntas, (0, 1, 2, 3)):
            medio = muneca + (p - muneca) * .47 + [0, .42, 0]
            h = DEDOS[k]
            c.camino([muneca, medio, p], [.21, .125, .04], LOMO, h, k=.07)
            c.oval(medio, (.17, .17, .17), LOMO, h, k=.06)
        for a, b in ((.35, .32), (.05, .42), (-.25, .34)):
            c.camino([muneca, muneca + q(.16 + a * .5, .16, .40), muneca + q(.2 + a * 1.2, .05, .42 + b * .95)], [.21, .17, .125], LOMO, A3, k=.06)

        def pinta_ala(v, n, t, h):
            k = celdas(v, 9)
            z = mixto(color('#1f1b1b'), color('#51463f'), paso(-.5, .6, ruido(v, 1.6, 3)))
            return mixto(z, color('#4a382d'), .45 * paso(.2, -.6, n[:, 1])) * (.62 + .48 * paso(0, .4, k))[:, None]
        f.malla('Brazo' + l, 'Escamas', fundir(c, .058, 5200, .13, lambda v, n: .017 * (paso(0, .5, celdas(v, 9)) - .5) * paso(12, 7.5, np.abs(v[:, 0])) + .02 * ruido(v, 4, 3) * paso(8.5, 6.5, np.abs(v[:, 0])), pinta_ala, radio=.2))
        g = []
        for a, b in ((.35, .32), (.05, .42), (-.25, .34)):
            p = muneca + q(.2 + a * 1.2, .05, .42 + b * .95)
            g.append(tubo([p - q(0, 0, .05), p + q(a * .2, .1, .28), p + q(a * .34, 0, .56), p + q(a * .38, -.28, .70)], (.14, .125, .075, .005), '#1d1817', A3, 8, 10, '#5d4d40'))
        g.append(tubo([codo + q(0, .05, -.18), codo + q(.05, .18, -.8), codo + q(.02, .1, -1.4)], (.2, .13, .005), HUESO, A2, 8, 10, PUNTA, 5))
        for p, h in zip(puntas[:3], DEDOS):
            d = uno(p - muneca)
            g.append(tubo([p - d * .1, p + d * .25, p + d * .6 + [0, -.12, 0]], (.055, .045, .004), HUESO, h, 6, 6, PUNTA))
        f.malla('Garra' + l, 'Cuerno', *g)
        vela = []

        def panel(ea, eb, wa, wb, n=16, k=20, hinchado=.55, roto=1.):
            T, U = np.meshgrid(np.linspace(0, 1, k + 1), np.linspace(0, 1, n + 1), indexing='ij')
            A, B = np.array([ea(t) for t in T[:, 0]]), np.array([eb(t) for t in T[:, 0]])
            p = A[:, None] * (1 - U[..., None]) + B[:, None] * U[..., None]
            arco = 4 * U * (1 - U)
            raiz = (ea(0) * (1 - U[..., None]) + eb(0) * U[..., None])
            p = p + (raiz - p) * (arco * .23 * T ** 3)[..., None]
            p[..., 1] -= arco * hinchado * T + .03 * np.sin(U * 25 + T * 5) * T * arco
            p = p.reshape(-1, 3)
            t, u, ar = T.ravel(), U.ravel(), arco.ravel()
            vena = np.exp(-(np.mod(u * 5 + .6 * np.sin(t * 6), 1) - .5) ** 2 / .004) * .5 + .3 * np.abs(ruido(p, 2.4, 3))
            claro, oscuro = mixto(color('#6e2417'), color('#a4431f'), paso(-.3, .6, ruido(p, .9, 2))), color('#260f0f')
            z = np.clip((.2 + .8 * ar) * (.45 + .55 * t) * (1.05 - .55 * vena), 0, 1)
            tono = oscuro * (1 - z[:, None]) + claro * z[:, None]
            tri = []
            m = n + 1
            for i in range(k):
                for j in range(n):
                    a = i * m + j
                    tri += [(a, a + 1, a + m + 1), (a, a + m + 1, a + m)]
            tri = np.array(tri)
            nn = normales(p, tri)
            wa, wb = (w(t) if callable(w) else w for w in (wa, wb))
            W = {h: wa.get(h, 0) * (1 - u) + wb.get(h, 0) * u for h in {*wa, *wb}}
            # La orilla rasgada se recorta en el juego: u cambia de tramo en cada panel, v llega a 1 en el borde.
            vela.append(dict(v=p, n=nn, tri=tri, c=tono, uv=np.c_[(u + len(vela)) / 6, t * (1 if roto else .5)], w=W))
        dedo = lambda p: (lambda t: curva([muneca, muneca + (p - muneca) * .47 + [0, .42, 0], p], 41)[min(40, int(round(t * 40)))])
        d = [dedo(p) for p in puntas]
        panel(d[0], d[1], {DEDOS[0]: 1}, {DEDOS[1]: 1})
        panel(d[1], d[2], {DEDOS[1]: 1}, {DEDOS[2]: 1})
        panel(d[2], d[3], {DEDOS[2]: 1}, {DEDOS[3]: 1})
        lado = lambda t: muneca + (codo - muneca) * min(1, t * 1.6) if t < .625 else codo + (puntas[3] - codo) * ((t - .625) / .375)
        borde = lambda t: {A2: 1 - t, DEDOS[3]: t}
        panel(d[3], lado, {DEDOS[3]: 1}, lambda t: borde(np.clip((t - .625) / .375, 0, 1)), 7, 20, .12, 0)
        panel(lambda t: codo + (puntas[3] - codo) * t, lambda t: hombro + (fin - hombro) * t, borde, {A1: .35, 'raiz': .65}, 16, 20, .3)
        f.malla('Vela' + l, 'Membrana', *vela)
    return f


# ---------------------------------------------------------------- arañas gigantes
def arana():
    f = Fiera('arana')
    rng = np.random.default_rng(4)
    N, O, ROJO = '#2f2a29', '#1a1717', '#ff2a1c'
    f.hueso('raiz', (0, 0, 0)).hueso('torso', (0, .62, .15), 'raiz').hueso('abdomen', (0, .7, -.15), 'torso').hueso('cabeza', (0, .62, .5), 'torso')
    c = Molde(.09)
    c.oval((0, .66, .2), (.35, .24, .4), N, 'torso')
    c.oval((0, .8, .22), (.2, .12, .24), N, 'torso')
    c.oval((0, .74, .58), (.27, .2, .23), N, 'cabeza')
    c.oval((0, .69, .74), (.21, .085, .09), N, 'cabeza', k=.05)
    c.oval((0, 1.0, -.86), (.58, .54, .76), N, 'abdomen')
    c.oval((0, 1.18, -.62), (.4, .36, .42), N, 'abdomen')
    c.huso((0, .72, -.1), (0, .84, -.32), .11, .17, N, 'abdomen')
    for x in (-.07, .07):
        c.huso((x, .8, -1.5), (x * 1.3, .84, -1.72), .07, .025, O, 'abdomen', k=.05)
    brasas, duros, tierra = [], [], []
    for s, l in LADOS:
        f.hueso('quijada' + l, (s * .09, .56, .75), 'cabeza')
        c.camino([(s * .1, .64, .72), (s * .12, .55, .86), (s * .115, .38, .9)], [.095, .1, .07], N, 'quijada' + l, k=.05)
        duros.append(tubo([(s * .115, .39, .9), (s * .14, .28, .95), (s * .1, .17, .93), (s * .045, .1, .87)], (.052, .045, .028, .002), '#170d0d', 'quijada' + l, 9, 12, '#6e1a14'))
        # Palpos cortos junto a la boca.
        c.camino([(s * .2, .6, .66), (s * .3, .72, .86), (s * .3, .5, 1.06), (s * .25, .3, 1.1)], [.055, .055, .042, .03], N, 'cabeza', k=.04)
        for i in range(4):
            ang, largo = (.62, 1.22, 1.82, 2.45)[i], (1.08, .92, .95, 1.15)[i]
            d = V(s * sin(ang), 0, cos(ang))
            a = V(0, .62, .2) + d * [.27, 0, .3]
            rod, tob = a + d * .62 * largo + [0, .66, 0], a + d * 1.28 * largo + [0, .06, 0]
            pie = a + d * 1.62 * largo
            pie[1] = 0
            n = f'p{l}{i}'
            f.hueso(n + 'a', a, 'torso').hueso(n + 'b', rod, n + 'a').hueso(n + 'c', tob, n + 'b')
            c.camino([a - d * .05, a + (rod - a) * .3 + [0, .035, 0], a + (rod - a) * .75 + [0, .045, 0], rod], [.085, .096, .078, .06], N, n + 'a', k=.04)
            c.oval(rod, (.075, .07, .075), N, n + 'b', k=.03)
            c.camino([rod, rod + (tob - rod) * .35 + [0, .03, 0], tob], [.062, .068, .043], N, n + 'b', k=.03)
            c.oval(tob, (.054, .05, .054), O, n + 'c', k=.02)
            c.huso(tob, pie, .04, .016, O, n + 'c', k=.02)
            duros.append(tubo([pie + [0, .03, 0], pie + d * .05 + [0, .035, 0], pie + d * .09 + [0, -.0, 0]], (.018, .014, .001), '#0f0c0c', n + 'c', 6, 6, '#3b2320'))
            lado = V(-d[2], 0, d[0])
            for p0, p1, h, m in ((a, rod, n + 'a', 6), (rod, tob, n + 'b', 7), (tob, pie, n + 'c', 4)):
                for k in range(m):                      # espinas
                    t = (k + rng.uniform(.3, .9)) / m
                    g = rng.uniform(0, tau)
                    e = uno(lado * sin(g) + uno(np.cross(p1 - p0, lado)) * cos(g))
                    p, L = p0 + (p1 - p0) * t, rng.uniform(.12, .24) * (1 if h[-1] != 'c' else .55)
                    duros.append(tubo([p + e * .025, p + e * L * .55 + (p1 - p0) * .03, p + e * L + (p1 - p0) * .1], (.012, .008, .0008), '#0e0b0b', h, 4, 4, '#5a4a45'))
            for q, h, r in ((rod, n + 'b', .062), (tob, n + 'c', .047)):
                for k in range(3):                      # brasas en las coyunturas
                    g = rng.uniform(0, tau)
                    e = uno(lado * sin(g) + V(0, 1, 0) * cos(g) + d * rng.uniform(-.5, .7))
                    brasas.append(bola(q + e * r * .82, V(.013, .03, .017) * rng.uniform(.7, 1.3), ROJO, h, 7, 5, e + [.3, .2, 0]))

    def talla(v, n):
        ab = paso(-.2, -.45, v[:, 2]) * (v[:, 1] > .45)
        surco = -.02 * np.exp(-((v[:, 0]) / .03) ** 2) * paso(.75, .85, v[:, 1]) * paso(-.05, .05, v[:, 2]) * paso(.42, .3, v[:, 2])
        radios = -.012 * np.exp(-np.sin(np.arctan2(v[:, 0], v[:, 2] - .2) * 4) ** 2 / .03) * paso(.7, .8, v[:, 1]) * paso(-.2, -.05, v[:, 2]) * paso(.5, .4, v[:, 2])
        return surco + radios + .022 * ruido(v, 5, 4) * ab + .009 * ruido(v, 14, 3) - .012 * ab * paso(.6, .95, np.abs(np.sin(v[:, 2] * 8 + 2.5 * np.abs(v[:, 0]))))

    def pinta(v, n, t, h):
        q = mixto(color('#120f0f'), color('#3a322f'), paso(-.5, .7, ruido(v, 5, 4)))
        # Dorso del vientre con un dibujo pálido, como corteza partida.
        x, z = np.abs(v[:, 0]), v[:, 2] + .8
        d = np.exp(-((x - .13 - .09 * np.sin(z * 9)) / .035) ** 2) * paso(1.15, 1.35, v[:, 1]) * paso(-1.45, -1.2, v[:, 2])
        q = mixto(q, color('#8d7f70'), .7 * d * (.6 + .4 * ruido(v, 20, 2)))
        rojo = paso(.55, .9, ruido(v, 7, 3, 6)) * .55
        return mixto(q, color('#7a1812'), rojo)
    cuerpo = fundir(c, .019, 15000, .035, talla, pinta, radio=.09)
    f.malla('Cuerpo', 'Quitina', cuerpo)
    # Pelaje erizado: largo en el vientre y la cara, tupido en las patas.
    ojos = [(.106, .85, .69, .087, '#c4120c'), (.045, .752, .815, .034, '#ff5a2a'), (.128, .748, .785, .03, '#ff5a2a'), (.225, .84, .6, .042, '#c81812')]
    lejos = lambda v: np.min([np.linalg.norm(v - V(s * x, y, z), axis=1) - r for x, y, z, r, _ in ojos for s in (1, -1)], 0)
    tono = lambda p, i: mixto(color('#14100f'), color('#3a322f'), rng.random())
    punta = lambda p, i: mixto(color('#2c2523'), color('#857a70'), rng.random() ** 2.6)
    pata = lambda v: np.hypot(v[:, 0], (v[:, 2] - .2) * .9) > .42
    atras = lambda p, n: tangente(np.c_[p[:, 0] * .4, -.15 * np.ones(len(p)), -np.ones(len(p))], n)
    fuera = lambda p, n: tangente(np.c_[p[:, 0], -.9 * np.hypot(p[:, 0], p[:, 2] - .2) + .4, p[:, 2] - .2], n)
    esAb = lambda v: (v[:, 2] < -.28) & (np.abs(v[:, 0]) < .62) & (v[:, 1] > .5)
    vello = plumaje(sembrar(cuerpo, .062, lambda v, n: esAb(v) * 1., rng), atras, lambda p: rng.uniform(.13, .27, len(p)), .42, 3, .75, tono, rng, 3, puntas=punta)
    vello += plumaje(sembrar(cuerpo, .043, lambda v, n: ~esAb(v) & ~pata(v) & (lejos(v) > .02), rng), lambda p, n: tangente(np.c_[p[:, 0], .1 + 0 * p[:, 0], -.6 - 0 * p[:, 0]], n), lambda p: rng.uniform(.07, .15, len(p)), .45, 3, .7, tono, rng, 3, puntas=punta)
    vello += plumaje(sembrar(cuerpo, .037, lambda v, n: ~esAb(v) & pata(v) & (v[:, 1] > .08), rng), fuera, lambda p: rng.uniform(.07, .15, len(p)) * np.interp(p[:, 1], [0, .4], [.5, 1]), .42, 3, .8, tono, rng, 2, puntas=punta)
    f.malla('Vello', 'Vello', *vello)
    f.malla('Colmillos', 'Cuerno', *duros)
    f.malla('Ojos', 'Gotas', *[bola((s * x, y, z), r, t, 'cabeza', 18, 12) for x, y, z, r, t in ojos for s in (1, -1)])
    for s in (1, -1):
        for k in range(5):
            brasas.append(bola((s * rng.uniform(.07, .19), rng.uniform(.42, .6), .93 + rng.uniform(-.02, .03)), V(.01, .02, .01) * rng.uniform(.7, 1.4), ROJO, 'quijada' + ('I' if s > 0 else 'D'), 6, 4))
    f.malla('Brasa', 'Brasa', *brasas)
    return f


# ---------------------------------------------------------------- mandrágora
def mandragora():
    f = Fiera('mandragora')
    rng = np.random.default_rng(12)
    T = '#a4713f'
    f.hueso('raiz', (0, 0, 0)).hueso('torso', (0, -.16, 0), 'raiz').hueso('cabeza', (0, .13, 0), 'torso').hueso('boca', (0, .2, .03), 'cabeza').hueso('hojas', (0, .4, -.01), 'cabeza')
    c = Molde(.045)
    c.oval((0, -.13, .01), (.135, .135, .12), T, 'torso').oval((.02, -.02, 0), (.11, .12, .09), T, 'torso').oval((0, -.2, -.05), (.12, .09, .08), T, 'torso')
    c.oval((0, .25, 0), (.122, .135, .115), T, 'cabeza').oval((0, .33, -.01), (.1, .09, .095), T, 'cabeza')
    c.camino([(0, .37, -.01), (.012, .45, -.02), (0, .52, -.015)], [.075, .05, .042], T, ['cabeza', 'hojas'])
    c.oval((0, .118, .06), (.075, .042, .055), T, 'boca', k=.03)
    c.oval((0, .245, .118), (.026, .03, .032), T, 'cabeza', k=.02)
    raicillas = []
    for s, l in LADOS:
        c.oval((s * .062, .222, .09), (.042, .035, .034), T, 'cabeza', k=.025)
        c.huso((s * .015, .29, .113), (s * .09, .315, .078), .021, .024, T, 'cabeza', k=.02)
        c.oval((s * .118, .24, 0), (.022, .04, .028), T, 'cabeza', k=.02)
        f.hueso('brazo' + l, (s * .1, .05, 0), 'torso').hueso('codo' + l, (s * .25, -.02, .03), 'brazo' + l)
        b = [(s * .09, .05, 0), (s * .18, .045, -.01), (s * .25, -.02, .03), (s * .3, -.01, .1), (s * .33, .06, .13)]
        c.camino(b, [.044, .033, .034, .024, .021], T, ['brazo' + l, 'brazo' + l, 'codo' + l, 'codo' + l], k=.025)
        f.hueso('pierna' + l, (s * .065, -.24, 0), 'torso').hueso('rodilla' + l, (s * .1, -.36, .035), 'pierna' + l)
        q = [(s * .065, -.22, 0), (s * .1, -.3, .03), (s * .1, -.36, .045), (s * .085, -.44, .0), (s * .11, -.5, .03)]
        c.camino(q, [.062, .052, .042, .034, .032], T, ['pierna' + l, 'pierna' + l, 'rodilla' + l, 'rodilla' + l], k=.03)
        for k in range(5):                              # dedos y raicillas
            a = (k - 2) * .5
            p, d = V(*b[4]), V(s * (.35 + .5 * sin(a)), .55 * cos(a), .5 * sin(a) + .35)
            L = rng.uniform(.07, .13)
            raicillas.append(tubo([p - d * .01, p + d * L * .5 + rng.normal(0, .012, 3), p + d * L + rng.normal(0, .02, 3)], (.013, .008, .001), T, 'codo' + l, 5, 7, '#6b4426'))
        for k in range(13):
            a = rng.uniform(-1.3, 1.6)
            p, L = V(*q[4]) + [0, .0, 0], rng.uniform(.11, .27)
            d = V(s * sin(a) * .8, -.12, cos(a))
            raicillas.append(tubo([p, p + d * L * .4 + rng.normal(0, .015, 3) + [0, -.01, 0], p + d * L * .75 + rng.normal(0, .02, 3) + [0, .01, 0], p + d * L + V(rng.normal(0, .02), -.02, rng.normal(0, .02))], (.019, .012, .007, .001), T, 'rodilla' + l, 5, 9, '#5d3a20'))
    for k in range(26):                                 # pelillos de raíz por el cuerpo
        e = uno(rng.normal(0, 1, 3) * [1, .8, 1])
        p = V(0, -.1, 0) + e * [.125, .14, .1]
        raicillas.append(tubo([p, p + e * .03 + [0, -.01, 0], p + e * .05 + V(rng.normal(0, .02), -.045, rng.normal(0, .02))], (.0055, .004, .0006), '#8a5a30', 'torso', 4, 5, '#5d3a20'))
    BOCA = V(0, .160, .112)
    abierta = lambda v: np.exp(-((((v - BOCA) / [.062, .050, .062]) ** 2).sum(1)) ** 1.6)
    parpado = lambda v: sum(np.exp(-(((v[:, 0] - s * .05) / .034) ** 2 + ((v[:, 1] - .272 - .35 * (np.abs(v[:, 0]) - .05) + 6 * (np.abs(v[:, 0]) - .05) ** 2) / .0075) ** 2)) * (v[:, 2] > .04) for s in (1, -1))

    def talla(v, n):
        # Pliegues que rodean el cuerpo, más hondos en la panza y la frente.
        y = v[:, 1] + .02 * ruido(v, 9, 3) + .1 * v[:, 0] ** 2
        cuerpo = np.interp(v[:, 1], [-.5, -.25, -.05, .1, .2, .3, .45], [.5, 1, 1, .8, .35, .9, .7])
        aro = np.abs(np.sin(y * 58)) ** .55 - .7
        nudo = .012 * ruido(v, 11, 4) + .006 * (1 - 2 * np.abs(ruido(v * [1, .35, 1], 26, 2)))
        gesto = -.004 * np.abs(np.sin((np.hypot(v[:, 0], (v[:, 1] - .17) * 1.3)) * 150)) * paso(.04, .06, np.hypot(v[:, 0], v[:, 1] - .17)) * paso(.14, .1, np.hypot(v[:, 0], v[:, 1] - .17)) * (v[:, 2] > .03)
        return .0085 * aro * cuerpo * (1 - .8 * abierta(v)) + nudo * (1 - .7 * abierta(v)) + gesto - .078 * abierta(v) - .014 * parpado(v)

    def pinta(v, n, t, h):
        q = mixto(color('#7d4f29'), color('#c79a5e'), paso(-.6, .6, ruido(v, 7, 4)))
        q = mixto(q, color('#5a3519'), paso(.0, -.6, h) * .75)
        q = mixto(q, color('#5c4a28'), paso(.36, .47, v[:, 1]))
        q = mixto(q, color('#4a2d18'), paso(-.36, -.5, v[:, 1]) * .7)
        q = mixto(q, color('#120504'), np.clip(abierta(v * [1, 1, 0] + BOCA * [0, 0, 1]) * (v[:, 2] > .0) * 2.2 - .5, 0, 1))
        return mixto(q, color('#1f0f08'), np.clip(parpado(v) * 1.1, 0, .92))
    f.malla('Cuerpo', 'Raiz', fundir(c, .0078, 9000, .02, talla, pinta, radio=.035))
    for k in (0, 2, 3, 5, 6, 8):                         # dientes como astillas
        a = (k - 4) * .21
        raicillas.append(tubo([(sin(a) * .05, .214 - .006 * abs(k - 4), .076 + cos(a) * .03), (sin(a) * .048, .203 - .006 * abs(k - 4) - rng.uniform(.011, .021), .083 + cos(a) * .03)], (.0048, .0008), '#c9b083', 'cabeza', 4, 3, '#efe0b8'))
    f.malla('Raicillas', 'Raiz', *raicillas)
    # Ramas y hojas grandes que caen en penacho.
    ramas, hojas = [], []
    for k in range(13):
        a, dentro = k * 2.399, k / 12
        d = V(sin(a), 0, cos(a))
        alto = .2 + .2 * (1 - dentro)
        p = V(0, .5, -.015) + d * .018
        cod = p + d * (.05 + .07 * dentro) + [0, alto * .62, 0]
        fin = cod + d * (.05 + .08 * dentro) + [0, alto * .3, 0]
        ramas.append(tubo([p - [0, .03, 0], p + d * .02 + [0, alto * .3, 0], cod, fin], (.014, .01, .007, .003), '#56602f', 'hojas', 5, 8, '#6f8a3a'))
        for j, (q, L) in enumerate(((fin, .27), (cod, .2), (p * .4 + cod * .6, .16))):
            for lado in ((0,) if j == 0 else (-1, 1)):
                g = a + lado * 1.05 + rng.normal(0, .15)
                e = V(sin(g), 0, cos(g))
                L2 = L * rng.uniform(.85, 1.2)
                verde = mixto(color('#234f1c'), color('#4f8a2c'), rng.random())
                hojas.append(tarjeta([q, q + e * L2 * .5 + [0, L2 * .22, 0], q + e * L2 + [0, -L2 * .18, 0]], L2 * .27, (0, 1, 0), verde * .75, 'hojas', punta=verde * 1.35, n=(0, 1, 0), pasos=7, perfil=(.12, .7, 1, .95, .7, .36, .03), comba=.3, raiz=.6))
    f.malla('Ramas', 'Raiz', *ramas)
    f.malla('Hojas', 'Hojas', *hojas)
    return f


TODAS = dict(hipogrifo=hipogrifo, dragon=dragon, arana=arana, mandragora=mandragora)
if __name__ == '__main__':
    if sys.argv[1] == 'todas':
        ps = [subprocess.Popen([sys.executable, __file__, q]) for q in TODAS]
        sys.exit(any([p.wait() for p in ps]))
    for nombre in sys.argv[1].split(','):
        TODAS[nombre]().exportar()

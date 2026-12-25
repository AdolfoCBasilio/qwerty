"""Criaturas de Mundo mágico. Uso: python criaturas.py lechuza|fogoncillo|ciervo|todas
Céfiro, el dragón, las arañas y las mandrágoras están en fieras.py; los centauros, en centauro.py.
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


TODAS = dict(ciervo=ciervo, lechuza=lechuza, fogoncillo=fogoncillo)
if __name__ == '__main__':
    pedidas = list(TODAS) if sys.argv[1] == 'todas' else sys.argv[1].split(',')
    for nombre in pedidas:
        m, vistas, centro, dist = TODAS[nombre]()
        if '--ver' in sys.argv:
            m.retrato(f'{sys.argv[-1]}-{nombre}', vistas, centro=centro, dist=dist, lente=70, tam=(560, 480))
        else:
            m.exportar()

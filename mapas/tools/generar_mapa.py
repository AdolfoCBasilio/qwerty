"""Convierte lo bajado de OpenStreetMap en datos/martinez.json para el visor 3D.

Uso:  python3 bajar_osm.py      (una vez; guarda cache/osm-martinez.json)
      python3 generar_mapa.py   (rápido; se puede correr las veces que haga falta)

Unidades: METROS. x = este, z = sur. Origen = cruce Alfinio Flores Beltrán / Libramiento.
Lo real viene de OSM (calles, edificios, áreas verdes, agua, nombres).
Las casas genéricas ('casas') se GENERAN a lo largo de las calles porque en OSM casi no hay casas dibujadas.
"""
import json, math, random, re, pathlib, datetime, collections

AQUI = pathlib.Path(__file__).parent
LAT0, LON0 = 20.073197843131297, -97.0645655687855
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110574
def xz(lon, lat): return (round((lon - LON0) * KX, 1), round(-(lat - LAT0) * KZ, 1))

# ---------- límite (polígono del KML del usuario) y pines ----------
kml = (AQUI.parent / 'referencias/martinez-poligono.kml').read_text()
lim = [xz(*map(float, c.split(',')[:2])) for c in re.search(r'<Polygon>.*?<coordinates>(.*?)</coordinates>', kml, re.S).group(1).split()]
pines = []
for nom, co in re.findall(r'<Placemark>\s*<name>(.*?)</name>.*?<Point>\s*<coordinates>\s*(.*?)\s*</coordinates>', kml, re.S):
    x, z = xz(*map(float, co.split(',')[:2])); pines.append({'n': nom, 'x': x, 'z': z})

def dentro(x, z, pol):
    r = False; j = len(pol) - 1
    for i in range(len(pol)):
        xi, zi = pol[i]; xj, zj = pol[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi: r = not r
        j = i
    return r

osm = json.loads((AQUI / 'cache/osm-martinez.json').read_text())['elements']
# lugares modelados a mano (referencias/modelos.json): se sacan sus polígonos y no se dibujan como caja genérica
MOD = json.loads((AQUI.parent / 'referencias/modelos.json').read_text()); MOD.pop('_nota', None); BUL = MOD.pop('bulevar', None)
ids_mod = {}
for nom, cfg in MOD.items():
    for k, v in cfg.items():
        for i in (v if isinstance(v, list) else [v]): ids_mod[i] = (nom, k)
modelos = {nom: {} for nom in MOD}
estacionamientos = []
geo = lambda e: [xz(p['lon'], p['lat']) for p in e.get('geometry', []) if p]

def anillos(rel):
    """Une los 'outer' de una relación en anillos cerrados."""
    segs = [geo(m) for m in rel.get('members', []) if m.get('role') == 'outer' and m.get('geometry')]
    out = []
    while segs:
        r = segs.pop(0)
        cambio = True
        while cambio and r[0] != r[-1]:
            cambio = False
            for i, s in enumerate(segs):
                if s[0] == r[-1]: r += s[1:]
                elif s[-1] == r[-1]: r += s[::-1][1:]
                elif s[-1] == r[0]: r = s + r[1:]
                elif s[0] == r[0]: r = s[::-1] + r[1:]
                else: continue
                segs.pop(i); cambio = True; break
        if len(r) > 3: out.append(r)
    return out

# ---------- clasificar ----------
ANCHO = {'primary': 14, 'primary_link': 9, 'secondary': 12, 'tertiary': 10, 'tertiary_link': 8, 'unclassified': 8, 'residential': 7.5,
         'living_street': 6, 'service': 5, 'pedestrian': 5, 'track': 4, 'footway': 2.2, 'path': 2, 'steps': 2, 'corridor': 2, 'bridleway': 2.5}
VERDE = {'grass': 'pasto', 'park': 'parque', 'garden': 'jardin', 'pitch': 'cancha', 'wood': 'bosque', 'forest': 'bosque', 'orchard': 'huerta',
         'recreation_ground': 'parque', 'playground': 'cancha', 'cemetery': 'panteon', 'farmland': 'campo', 'plant_nursery': 'huerta', 'greenfield': 'pasto'}
calles, edificios, verdes, agua, rios, lugares = [], [], [], [], [], []
for e in osm:
    t = e.get('tags', {})
    if e['type'] == 'node':
        n = t.get('name')
        if not n: continue
        x, z = xz(e['lon'], e['lat'])
        tipo = t.get('place') or t.get('amenity') or t.get('shop') or 'lugar'
        lugares.append({'n': n, 't': tipo, 'x': x, 'z': z}); continue
    if e['type'] == 'relation':
        for r in anillos(e):
            if t.get('natural') == 'water': agua.append({'p': r})
            elif t.get('building'): edificios.append({'p': r, 'h': 6})
            else:
                k = VERDE.get(t.get('landuse')) or VERDE.get(t.get('leisure'))
                if k: verdes.append({'t': k, 'p': r})
        continue
    g = geo(e)
    if len(g) < 2: continue
    if e['id'] in ids_mod:
        nom, k = ids_mod[e['id']]
        if isinstance(MOD[nom][k], list): modelos[nom].setdefault(k, []).append(g)
        else: modelos[nom][k] = g
        if k != 'lote': continue
    if t.get('amenity') == 'parking' and g[0] == g[-1]: estacionamientos.append(g); continue
    if 'highway' in t and t['highway'] in ANCHO:
        c = {'c': t['highway'], 'p': g}
        if t.get('name'): c['n'] = t['name']
        if t.get('bridge') == 'yes': c['puente'] = 1
        calles.append(c)
    elif 'building' in t and g[0] == g[-1]:
        lv = t.get('building:levels')
        try: h = float(lv) * 3.2 if lv else None
        except ValueError: h = None
        if not h: h = {'church': 14, 'cathedral': 18, 'commercial': 7, 'retail': 7, 'school': 6, 'industrial': 8, 'warehouse': 8, 'hospital': 10}.get(t['building'], 5)
        b = {'p': g, 'h': round(h, 1)}
        if t.get('name'): b['n'] = t['name']
        edificios.append(b)
    elif t.get('waterway') in ('river', 'stream', 'canal'):
        rios.append({'w': 26 if t['waterway'] == 'river' else 4, 'p': g, **({'n': t['name']} if t.get('name') else {})})
    elif t.get('natural') == 'water' and g[0] == g[-1]:
        agua.append({'p': g})
    elif g[0] == g[-1]:
        k = VERDE.get(t.get('landuse')) or VERDE.get(t.get('leisure')) or ({'wood': 'bosque', 'scrub': 'pasto', 'grassland': 'pasto'}.get(t.get('natural')))
        if k: verdes.append({'t': k, 'p': g, **({'n': t['name']} if t.get('name') else {})})
        elif t.get('amenity') and t.get('name'):
            cx = sum(p[0] for p in g) / len(g); cz = sum(p[1] for p in g) / len(g)
            lugares.append({'n': t['name'], 't': t['amenity'], 'x': round(cx, 1), 'z': round(cz, 1)})

# ---------- casas generadas a lo largo de las calles ----------
random.seed(7)
CEL = 20.0
grid_calle = collections.defaultdict(list)   # segmentos por celda
for c in calles:
    hw = ANCHO[c['c']] / 2
    for (x1, z1), (x2, z2) in zip(c['p'], c['p'][1:]):
        for gx in range(int(math.floor(min(x1, x2) / CEL)) - 1, int(math.floor(max(x1, x2) / CEL)) + 2):
            for gz in range(int(math.floor(min(z1, z2) / CEL)) - 1, int(math.floor(max(z1, z2) / CEL)) + 2):
                grid_calle[(gx, gz)].append((x1, z1, x2, z2, hw))
def dseg(px, pz, x1, z1, x2, z2):
    dx, dz = x2 - x1, z2 - z1; L = dx * dx + dz * dz
    k = 0 if L == 0 else max(0, min(1, ((px - x1) * dx + (pz - z1) * dz) / L))
    return math.hypot(px - x1 - k * dx, pz - z1 - k * dz)
def choca_calle(px, pz, marg):
    for s in grid_calle[(int(math.floor(px / CEL)), int(math.floor(pz / CEL)))]:
        if dseg(px, pz, *s[:4]) < s[4] + marg: return True
    return False

# zonas donde no van casas: agua, parques/canchas/panteón, edificios reales
bloquea = [v['p'] for v in verdes if v['t'] in ('parque', 'cancha', 'panteon', 'jardin', 'bosque')] + [a['p'] for a in agua] + estacionamientos \
    + [m['lote'] for m in modelos.values() if 'lote' in m]
grid_bloq = collections.defaultdict(list)
def registra(pol, grid, extra=None):
    xs = [p[0] for p in pol]; zs = [p[1] for p in pol]
    for gx in range(int(min(xs) // CEL), int(max(xs) // CEL) + 1):
        for gz in range(int(min(zs) // CEL), int(max(zs) // CEL) + 1): grid[(gx, gz)].append(pol)
# tramo del bulevar modelado a mano: eje desde el cruce (origen) hacia Chedraui y franja sin casas genéricas
bul_eje = []
if BUL:
    segs = [(tuple(a), tuple(b)) for c in calles if c.get('n') == BUL['calle'] for a, b in zip(c['p'], c['p'][1:])]
    vec = collections.defaultdict(set)
    for a, b in segs: vec[a].add(b); vec[b].add(a)
    act = min(vec, key=lambda q: math.hypot(q[0] - 2.5, q[1] - 3.8)); bul_eje = [act]; largo = 0
    while largo < BUL['largo']:
        sig = [q for q in vec[act] if q not in bul_eje and q[1] > act[1] - 5]
        if not sig: break
        q = max(sig, key=lambda q: q[1]); largo += math.hypot(q[0] - act[0], q[1] - act[1]); bul_eje.append(q); act = q
    bul_eje = [[-1.8, -3.5]] + [list(q) for q in bul_eje]
    hw = ANCHO['tertiary'] / 2 + BUL['franja']
    for (x1, z1), (x2, z2) in zip(bul_eje, bul_eje[1:]):
        L = math.hypot(x2 - x1, z2 - z1); nx, nz = -(z2 - z1) / L * hw, (x2 - x1) / L * hw; ex, ez = (x2 - x1) / L * 3, (z2 - z1) / L * 3
        bloquea.append([[x1 - ex + nx, z1 - ez + nz], [x2 + ex + nx, z2 + ez + nz], [x2 + ex - nx, z2 + ez - nz], [x1 - ex - nx, z1 - ez - nz]])
    r = BUL['cruce_radio']; bloquea.append([[r * math.cos(a * math.pi / 8), r * math.sin(a * math.pi / 8)] for a in range(16)])
    modelos['bulevar'] = {'eje': bul_eje, 'franja': BUL['franja'], 'ancho': ANCHO['tertiary'], 'cruce_radio': r}
for p in bloquea: registra(p, grid_bloq)
for b in edificios: registra(b['p'], grid_bloq)
def bloqueado(px, pz): return any(dentro(px, pz, p) for p in grid_bloq[(int(px // CEL), int(pz // CEL))])
for r in rios:   # el río también bloquea
    hw = r['w'] / 2
    for (x1, z1), (x2, z2) in zip(r['p'], r['p'][1:]):
        for gx in range(int(math.floor(min(x1, x2) / CEL)) - 1, int(math.floor(max(x1, x2) / CEL)) + 2):
            for gz in range(int(math.floor(min(z1, z2) / CEL)) - 1, int(math.floor(max(z1, z2) / CEL)) + 2):
                grid_calle[(gx, gz)].append((x1, z1, x2, z2, hw + 6))

casas = []; grid_casa = collections.defaultdict(list)
def choca_casa(px, pz, r):
    gx, gz = int(px // CEL), int(pz // CEL)
    for i in range(gx - 1, gx + 2):
        for j in range(gz - 1, gz + 2):
            for (qx, qz, qr) in grid_casa[(i, j)]:
                if math.hypot(px - qx, pz - qz) < (r + qr) * .82: return True
    return False
CON_CASAS = {'residential', 'living_street', 'tertiary', 'secondary', 'primary', 'unclassified'}
for c in calles:
    if c['c'] not in CON_CASAS: continue
    hw = ANCHO[c['c']] / 2
    for (x1, z1), (x2, z2) in zip(c['p'], c['p'][1:]):
        L = math.hypot(x2 - x1, z2 - z1)
        if L < 4: continue
        ux, uz = (x2 - x1) / L, (z2 - z1) / L; nx, nz = -uz, ux; ang = math.atan2(uz, ux)
        s = random.uniform(2, 6)
        while s < L - 3:
            w = random.uniform(6.5, 11); d = random.uniform(8, 13)
            for lado in (1, -1):
                prof = hw + 1.5
                for fila in range(2):
                    dd = d if fila == 0 else random.uniform(7, 11)
                    off = prof + dd / 2
                    px, pz = x1 + ux * s + nx * off * lado, z1 + uz * s + nz * off * lado
                    r = math.hypot(w, dd) / 2
                    esq = [(px + ux * a * w / 2 + nx * b * dd / 2, pz + uz * a * w / 2 + nz * b * dd / 2) for a in (-1, 1) for b in (-1, 1)]
                    if not dentro(px, pz, lim) or choca_calle(px, pz, dd / 2 - .5) or any(choca_calle(ex, ez, .8) for ex, ez in esq) \
                       or bloqueado(px, pz) or choca_casa(px, pz, r):
                        break
                    if random.random() < .08: prof += dd + 2; continue   # lote baldío
                    h = random.choice((3.2, 3.2, 3.2, 3.6, 6.2, 6.4, 6.6, 9.4)) * random.uniform(.92, 1.08)
                    casas += [round(px, 1), round(pz, 1), round(w, 1), round(dd, 1), round(ang, 2), round(h, 1)]
                    grid_casa[(int(px // CEL), int(pz // CEL))].append((px, pz, r))
                    prof += dd + random.uniform(.3, 1.5)
            s += w + random.uniform(.4, 1.6)

# solo lo que toca el límite (con margen) para no cargar de más
xs = [p[0] for p in lim]; zs = [p[1] for p in lim]; M = 400
caja = (min(xs) - M, min(zs) - M, max(xs) + M, max(zs) + M)
en_caja = lambda pol: any(caja[0] < x < caja[2] and caja[1] < z < caja[3] for x, z in pol)
calles = [c for c in calles if en_caja(c['p'])]; verdes = [v for v in verdes if en_caja(v['p'])]
rios = [r for r in rios if en_caja(r['p'])]; edificios = [b for b in edificios if en_caja(b['p'])]

out = {
    'meta': {'nombre': 'Martínez de la Torre, Veracruz', 'unidades': 'metros', 'ejes': 'x = este, z = sur, y = arriba',
             'origen': {'lat': LAT0, 'lon': LON0, 'lugar': 'cruce Alfinio Flores Beltrán / Libramiento'},
             'fuente': 'Datos © OpenStreetMap contributors (ODbL). Casas genéricas generadas a lo largo de las calles.',
             'generado': datetime.date.today().isoformat(),
             'conteo': {'calles': len(calles), 'edificios_osm': len(edificios), 'casas_generadas': len(casas) // 6, 'verdes': len(verdes),
                        'agua': len(agua), 'rios': len(rios), 'lugares': len(lugares), 'pines': len(pines)}},
    'limite': lim, 'pines': pines, 'calles': calles, 'edificios': edificios, 'casas': casas,
    'verdes': verdes, 'agua': agua, 'rios': rios, 'lugares': lugares, 'estacionamientos': estacionamientos, 'modelos': modelos}
dst = AQUI.parent / 'datos/martinez.json'
dst.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
print(json.dumps(out['meta']['conteo'], ensure_ascii=False), dst.stat().st_size // 1024, 'KB')

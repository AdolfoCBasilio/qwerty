"""Taller de modelado de Mundo mágico. Requiere Blender 4.5 (o Python 3.11 con bpy==4.5.3 y numpy<2).

Las medidas se escriben como en el juego: x a la izquierda del personaje, y hacia arriba, z al frente.
Todos los huesos quedan alineados con los ejes, así el juego los gira sin conocer su pose de reposo.
"""
from math import cos, sin, tau, pi
from pathlib import Path
import bpy
import numpy as np

SALIDA = Path(__file__).resolve().parents[1] / 'assets/magia/personajes'
SALIDA.mkdir(parents=True, exist_ok=True)


def lineal(hexa):
    c = np.array([int(hexa[i:i+2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def a_blender(v):
    v = np.asarray(v, float)
    return np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)


def nuevo():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def rotar(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = cos(rx), sin(rx), cos(ry), sin(ry), cos(rz), sin(rz)
    return (np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
            @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
            @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]))


def red_superficie(f):
    """Convierte un campo de distancias en cuadriláteros: un vértice por celda cruzada."""
    dentro = f < 0
    n = np.array(f.shape) - 1
    suma, veces = np.zeros((*n, 3), np.float32), np.zeros(n, np.int16)
    cruces = []
    for eje in range(3):
        s0 = [slice(None)] * 3
        s1 = [slice(None)] * 3
        s0[eje], s1[eje] = slice(0, -1), slice(1, None)
        a, b = f[tuple(s0)], f[tuple(s1)]
        q = np.argwhere(dentro[tuple(s0)] != dentro[tuple(s1)])
        va, vb = a[tuple(q.T)], b[tuple(q.T)]
        punto = q.astype(np.float32)
        punto[:, eje] += va / (va - vb)
        u, w = (eje + 1) % 3, (eje + 2) % 3
        for du, dw in ((0, 0), (1, 0), (1, 1), (0, 1)):
            c = q.copy()
            c[:, u] -= du
            c[:, w] -= dw
            np.add.at(suma, tuple(c.T), punto)
            np.add.at(veces, tuple(c.T), 1)
        cruces.append((eje, u, w, q, va < 0))
    ids = np.full(n, -1)
    usadas = veces > 0
    ids[usadas] = np.arange(usadas.sum())
    v = suma[usadas] / veces[usadas][:, None]
    caras = []
    for eje, u, w, q, sale in cruces:
        esquinas = []
        for du, dw in ((0, 0), (1, 0), (1, 1), (0, 1)):
            c = q.copy()
            c[:, u] -= du
            c[:, w] -= dw
            esquinas.append(ids[tuple(c.T)])
        e = np.stack(esquinas, 1)
        e[~sale] = e[~sale][:, ::-1]
        caras += e.tolist()
    return v.astype(float), caras


class Molde:
    """Volúmenes que se funden entre sí, como barro. Cada uno lleva color y hueso."""

    def __init__(self, fusion=.03):
        self.k, self.piezas = fusion, []

    def huso(self, a, b, ra, rb, color, hueso, k=None):
        self.piezas.append(('h', np.array(a, float), np.array(b, float), ra, rb, lineal(color), hueso, k or self.k))
        return self

    def oval(self, c, r, color, hueso, giro=(0, 0, 0), k=None):
        self.piezas.append(('o', np.array(c, float), np.array(r, float), rotar(*giro), None, lineal(color), hueso, k or self.k))
        return self

    def camino(self, puntos, radios, color, huesos, k=None):
        for i in range(len(puntos) - 1):
            h = huesos if isinstance(huesos, str) else huesos[min(i, len(huesos) - 1)]
            self.huso(puntos[i], puntos[i + 1], radios[i], radios[i + 1], color, h, k)
        return self

    def distancia(self, p, pieza):
        if pieza[0] == 'h':
            _, a, b, ra, rb, *_ = pieza
            ab = b - a
            t = np.clip((p - a) @ ab / max(ab @ ab, 1e-9), 0, 1)
            return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
        _, c, r, giro, *_ = pieza
        q = (p - c) @ giro
        n = np.linalg.norm(q / r, axis=-1)
        return n * (n - 1) / np.maximum(np.linalg.norm(q / r ** 2, axis=-1), 1e-6)

    def malla(self, voxel, relieve=None):
        cajas = []
        for z in self.piezas:
            if z[0] == 'h':
                m = max(z[3], z[4])
                cajas += [z[1] - m, z[1] + m, z[2] - m, z[2] + m]
            else:
                cajas += [z[1] - z[2].max(), z[1] + z[2].max()]
        borde = self.k * 2 + voxel * 4
        lo, hi = np.min(cajas, 0) - borde, np.max(cajas, 0) + borde
        n = np.ceil((hi - lo) / voxel).astype(int) + 1
        ejes = [lo[i] + np.arange(n[i]) * voxel for i in range(3)]
        campo = np.empty(n, np.float32)
        yz = np.stack(np.meshgrid(ejes[1], ejes[2], indexing='ij'), -1)
        for i, x in enumerate(ejes[0]):
            p = np.concatenate([np.full(yz.shape[:2] + (1,), x), yz], -1)
            d = None
            for z in self.piezas:
                e = self.distancia(p, z)
                if d is None:
                    d = e
                else:
                    k = z[7]
                    h = np.maximum(k - np.abs(d - e), 0) / k
                    d = np.minimum(d, e) - h * h * k / 4
            campo[i] = d
        v, caras = red_superficie(campo)
        v = v * voxel + lo
        if relieve:
            v = relieve(v)
        return v, caras

    def pesos(self, v, suavidad):
        huesos = sorted({z[6] for z in self.piezas})
        d = np.full((len(v), len(huesos)), 1e3)
        tono = np.zeros((len(v), 3))
        total = np.zeros(len(v))
        todas = np.stack([self.distancia(v, z) for z in self.piezas], 1)
        cerca = todas.min(1)
        for i, z in enumerate(self.piezas):
            j = huesos.index(z[6])
            d[:, j] = np.minimum(d[:, j], todas[:, i])
            w = np.exp(-(todas[:, i] - cerca) / (suavidad * .16))
            tono += w[:, None] * z[5]
            total += w
        w = np.exp(-(d - d.min(1, keepdims=True)) / suavidad)
        w[w < .03] = 0
        # glTF admite cuatro huesos por vértice.
        orden = np.argsort(-w, 1)[:, 4:]
        np.put_along_axis(w, orden, 0, 1)
        return huesos, w / w.sum(1, keepdims=True), tono / total[:, None]


def sombreado(v, normales, fuerza=.3):
    """Luz suave desde arriba horneada en el color: da volumen aun con pocas luces."""
    return 1 - fuerza * (.5 - .5 * normales[:, 1])


def aligerar(ruta):
    """Guarda normales, colores y pesos en bytes: la mitad de descarga sin perder forma."""
    import json
    import struct
    datos = ruta.read_bytes()
    n = struct.unpack('<I', datos[12:16])[0]
    j, bina = json.loads(datos[20:20 + n]), datos[28 + n:]
    formatos = {5126: '<f4', 5123: '<u2', 5121: 'u1', 5125: '<u4', 5122: '<i2', 5120: 'i1'}
    ancho = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    papel = {}
    for m in j['meshes']:
        for q in m['primitives']:
            for k, i in q['attributes'].items():
                papel[i] = k.split('_')[0]
    # Blender deja el esqueleto acostado; enderezarlo pone los ejes de cada hueso como en el juego.
    huesos = j['skins'][0]['joints']
    inversas = j['skins'][0]['inverseBindMatrices']
    mundo = {}

    def enderezar(i, base):
        nodo = j['nodes'][i]
        x, y, z = nodo.get('translation', (0, 0, 0))
        nodo['translation'] = [x, z, -y]
        nodo.pop('rotation', None)
        mundo[i] = base + nodo['translation']
        for h in nodo.get('children', []):
            enderezar(h, mundo[i])
    raices = set(huesos) - {h for n in j['nodes'] for h in n.get('children', []) if j['nodes'].index(n) in huesos}
    for i in raices:
        enderezar(i, np.zeros(3))
    ibm = np.tile(np.eye(4, dtype='<f4').ravel(), (len(huesos), 1))
    ibm[:, 12:15] = [-mundo[i] for i in huesos]
    trozos, vistas, pos = [], [], 0
    def copiar(parte):
        nonlocal pos
        v = j['bufferViews'][parte['bufferView']]
        b = bina[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
        parte['bufferView'] = len(vistas)
        vistas.append({'buffer': 0, 'byteOffset': pos, 'byteLength': len(b)})
        b += bytes(-len(b) % 4)
        trozos.append(b)
        pos += len(b)
    for i, a in enumerate(j['accessors']):
        if 'sparse' in a:
            copiar(a['sparse']['indices'])
            copiar(a['sparse']['values'])
        if 'bufferView' not in a:
            continue
        v, c = j['bufferViews'][a['bufferView']], ancho[a['type']]
        x = np.frombuffer(bina, formatos[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
        rol, tope = papel.get(i), {5123: 65535, 5121: 255}.get(a['componentType'], 1)
        if rol == 'NORMAL':
            x = np.c_[np.round(x * 127).astype('i1'), np.zeros(len(x), 'i1')]
            a.update(componentType=5120, normalized=True)
        elif rol == 'COLOR':
            x = np.round(np.c_[x[:, :3] / tope, np.ones(len(x))] * 255).astype('u1')
            a.update(componentType=5121, normalized=True, type='VEC4')
        elif rol == 'WEIGHTS':
            w = np.round(x / tope * 255).astype(int)
            w[np.arange(len(w)), w.argmax(1)] += 255 - w.sum(1)
            x = w.astype('u1')
            a.update(componentType=5121, normalized=True)
        if i == inversas:
            x = ibm.astype('<f4')
        for k in ('min', 'max', 'byteOffset'):
            if not (rol == 'POSITION' or rol is None and k != 'byteOffset'):
                a.pop(k, None)
        a.pop('byteOffset', None)
        b = x.tobytes()
        nueva = {'buffer': 0, 'byteOffset': pos, 'byteLength': len(b)}
        if 'target' in v:
            nueva['target'] = v['target']
        if rol in ('NORMAL', 'COLOR'):
            nueva['byteStride'] = 4
        a['bufferView'] = len(vistas)
        vistas.append(nueva)
        b += bytes(-len(b) % 4)
        trozos.append(b)
        pos += len(b)
    j['bufferViews'], j['buffers'] = vistas, [{'byteLength': pos}]
    for clave in ('extensionsUsed', 'extensionsRequired'):
        j[clave] = sorted(set(j.get(clave, [])) | {'KHR_mesh_quantization'})
    t = json.dumps(j, separators=(',', ':')).encode()
    t += b' ' * (-len(t) % 4)
    bina = b''.join(trozos)
    ruta.write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(bina)) + struct.pack('<I4s', len(t), b'JSON') + t
                     + struct.pack('<I4s', len(bina), b'BIN\0') + bina)


class Modelo:
    def __init__(self, nombre):
        nuevo()
        self.nombre, self.huesos, self.objetos, self.mats = nombre, {}, [], {}

    def hueso(self, nombre, pos, padre=None):
        self.huesos[nombre] = (np.array(pos, float), padre)
        return self

    def material(self, nombre, rugosidad=.75, metal=0, doble=False, brillo=None):
        if nombre not in self.mats:
            m = bpy.data.materials.new(nombre)
            m.use_nodes = True
            b = m.node_tree.nodes['Principled BSDF']
            b.inputs['Roughness'].default_value = rugosidad
            b.inputs['Metallic'].default_value = metal
            if brillo:
                b.inputs['Emission Color'].default_value = (*lineal(brillo), 1)
                b.inputs['Emission Strength'].default_value = 1
            color = m.node_tree.nodes.new('ShaderNodeVertexColor')
            color.layer_name = 'Color'
            m.node_tree.links.new(color.outputs[0], b.inputs['Base Color'])
            m.use_backface_culling = not doble
            self.mats[nombre] = m
        return self.mats[nombre]

    def objeto(self, nombre, v, caras, tono, pesos, mat, claves=None, suave=True, sombra=.3, reducir=None):
        """pesos: nombre de un hueso, o (lista de huesos, matriz)."""
        v = np.asarray(v, float)
        malla = bpy.data.meshes.new(nombre)
        malla.from_pydata(a_blender(v).tolist(), [], [list(map(int, c)) for c in caras])
        malla.validate()
        malla.update()
        malla.shade_smooth() if suave else malla.shade_flat()
        n = np.array([q.vector[:] for q in malla.vertex_normals])
        tono = np.broadcast_to(np.asarray(tono, float), (len(v), 3)) * sombreado(v, n[:, [0, 2, 1]], sombra)[:, None]
        capa = malla.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        capa.data.foreach_set('color', np.c_[np.clip(tono, 0, 1), np.ones(len(v))].astype('f').ravel())
        malla.materials.append(mat)
        o = bpy.data.objects.new(nombre, malla)
        bpy.context.collection.objects.link(o)
        nombres, w = ([pesos], np.ones((len(v), 1))) if isinstance(pesos, str) else pesos
        for j, h in enumerate(nombres):
            g = o.vertex_groups.new(name=h)
            for valor in np.unique(np.round(w[:, j], 3)):
                if valor > 0:
                    g.add(np.flatnonzero(np.round(w[:, j], 3) == valor).tolist(), float(valor), 'REPLACE')
        if reducir and len(caras) * 2 > reducir:
            bpy.context.view_layer.objects.active = o
            q = o.modifiers.new('Reducir', 'DECIMATE')
            q.ratio = reducir / (len(caras) * 2)
            bpy.ops.object.modifier_apply(modifier=q.name)
        if claves:
            o.shape_key_add(name='Basis')
            actual = np.empty(len(o.data.vertices) * 3)
            o.data.vertices.foreach_get('co', actual)
            actual = actual.reshape(-1, 3)
            juego = np.stack([actual[:, 0], actual[:, 2], -actual[:, 1]], 1)
            for clave, f in claves.items():
                s = o.shape_key_add(name=clave)
                s.data.foreach_set('co', a_blender(f(juego.copy())).ravel())
        self.objetos.append(o)
        return o

    def fundir(self, nombre, molde, voxel, mat, suavidad=.05, reducir=None, relieve=None, color=None, claves=None, sombra=.3):
        v, caras = molde.malla(voxel)
        huesos, w, tono = molde.pesos(v, suavidad)
        if color:
            tono = color(v, tono)
        if relieve:
            v = relieve(v)
        return self.objeto(nombre, v, caras, tono, (huesos, w), mat, claves, sombra=sombra, reducir=reducir)

    def exportar(self):
        arm = bpy.data.armatures.new(self.nombre)
        esqueleto = bpy.data.objects.new(self.nombre, arm)
        bpy.context.collection.objects.link(esqueleto)
        bpy.context.view_layer.objects.active = esqueleto
        bpy.ops.object.mode_set(mode='EDIT')
        for n, (pos, padre) in self.huesos.items():
            b = arm.edit_bones.new(n)
            b.head = a_blender(pos)
            b.tail = b.head + type(b.head)((0, .05, 0))
            if padre:
                b.parent = arm.edit_bones[padre]
        bpy.ops.object.mode_set(mode='OBJECT')
        for o in self.objetos:
            faltan = {g.name for g in o.vertex_groups} - set(self.huesos)
            assert not faltan, (o.name, faltan)
            o.parent = esqueleto
            o.modifiers.new('Esqueleto', 'ARMATURE').object = esqueleto
        ruta = SALIDA / f'{self.nombre}.glb'
        bpy.ops.export_scene.gltf(filepath=str(ruta), export_format='GLB', export_yup=True, export_animations=False,
                                  export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_morph_normal=False,
                                  export_texcoords=False, export_skins=True, export_all_influences=False, export_def_bones=False)
        aligerar(ruta)
        tris = sum(len(p.vertices) - 2 for o in self.objetos for p in o.data.polygons)
        print(f'{self.nombre}: {tris} triángulos, {len(self.huesos)} huesos, {ruta.stat().st_size // 1024} KB', flush=True)

    def retrato(self, ruta, vistas=((.5, .12),), centro=(0, 1, 0), dist=4, lente=60, tam=(520, 640), ocultar=()):
        """Una hoja con varias vistas para revisar el modelo."""
        esc = bpy.context.scene
        esc.render.engine = 'CYCLES'
        esc.cycles.samples = 14
        esc.cycles.use_denoising = True
        esc.cycles.device = 'CPU'
        esc.render.resolution_x, esc.render.resolution_y = tam
        esc.view_settings.view_transform = 'Standard'
        mundo = bpy.data.worlds.new('m')
        esc.world = mundo
        mundo.use_nodes = True
        mundo.node_tree.nodes['Background'].inputs[0].default_value = (.42, .46, .55, 1)
        mundo.node_tree.nodes['Background'].inputs[1].default_value = .75
        sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN'))
        sol.data.energy = 2.6
        sol.data.angle = .2
        sol.rotation_euler = (.75, 0, .6)
        bpy.context.collection.objects.link(sol)
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
        cam.data.lens = lente
        bpy.context.collection.objects.link(cam)
        esc.camera = cam
        for o in self.objetos:
            o.hide_render = o.name in ocultar
        from mathutils import Vector
        for i, (giro, alto, *resto) in enumerate(vistas):
            c = np.array(resto[0] if resto else centro, float)
            d = resto[1] if len(resto) > 1 else dist
            ojo = c + d * np.array([sin(giro) * cos(alto), sin(alto), cos(giro) * cos(alto)])
            cam.location = a_blender(ojo)
            cam.rotation_euler = Vector(a_blender(c - ojo)).to_track_quat('-Z', 'Y').to_euler()
            esc.render.filepath = f'{ruta}-{i}.png'
            bpy.ops.render.render(write_still=True)


def mechon(puntos, radio, aplanar=.45, lados=6, pasos=7, normal=None):
    """Mechón, pluma gruesa o cuerno: tubo curvo que termina en punta."""
    p = np.array(puntos, float)
    t = np.linspace(0, 1, pasos)
    n = len(p) - 1
    from math import comb
    c = sum(comb(n, i) * ((1 - t) ** (n - i) * t ** i)[:, None] * p[i] for i in range(n + 1))
    d = np.gradient(c, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
    ref = np.array(normal if normal is not None else (0, 1, .01), float)
    v, caras = [], []
    for i in range(pasos):
        u = np.cross(d[i], ref)
        u /= np.linalg.norm(u) + 1e-9
        w = np.cross(u, d[i])
        f = t[i]
        r = radio * (1 - f ** 2.6) * (.72 + .55 * np.sin(min(1, f * 1.6) * pi)) + radio * .015
        for j in range(lados):
            a = tau * j / lados
            v.append(c[i] + u * cos(a) * r + w * sin(a) * r * aplanar)
        if i:
            b = (i - 1) * lados
            caras += [(b + j, b + (j + 1) % lados, b + lados + (j + 1) % lados, b + lados + j) for j in range(lados)]
    caras += [tuple(range(lados))[::-1], tuple(range((pasos - 1) * lados, pasos * lados))]
    return np.array(v), caras


class Suma:
    """Junta muchas piezas pequeñas en una sola malla."""

    def __init__(self):
        self.v, self.c, self.t, self.h, self.n = [], [], [], [], 0

    def mas(self, pieza, color, hueso, punta=None):
        v, caras = pieza
        self.v.append(v)
        self.c += [tuple(i + self.n for i in q) for q in caras]
        base = np.broadcast_to(lineal(color), (len(v), 3)).copy()
        if punta:
            f = np.linspace(0, 1, len(v))[:, None]
            base = base * (1 - f) + lineal(punta) * f
        self.t.append(base)
        if isinstance(hueso, str):
            hueso = {hueso: np.ones(len(v))}
        self.h.append((self.n, len(v), hueso))
        self.n += len(v)
        return self

    def datos(self):
        nombres = sorted({h for _, _, d in self.h for h in d})
        w = np.zeros((self.n, len(nombres)))
        for ini, m, d in self.h:
            for h, x in d.items():
                w[ini:ini + m, nombres.index(h)] = x
        return np.concatenate(self.v), self.c, np.concatenate(self.t), (nombres, w / w.sum(1, keepdims=True))


def bola(c, r, lados=16, aros=10, corte=None, giro=(0, 0, 0)):
    """Esfera u óvalo. corte recorta desde el polo superior, para párpados."""
    r = np.broadcast_to(np.array(r, float), 3)
    fin = pi if corte is None else corte
    g = rotar(*giro)
    v, caras = [], []
    for i in range(aros + 1):
        a = fin * i / aros
        for j in range(lados):
            b = tau * j / lados
            v.append(np.array(c) + g @ (r * [sin(a) * sin(b), cos(a), sin(a) * cos(b)]))
        if i:
            k = (i - 1) * lados
            caras += [(k + j, k + lados + j, k + lados + (j + 1) % lados, k + (j + 1) % lados) for j in range(lados)]
    return np.array(v), caras

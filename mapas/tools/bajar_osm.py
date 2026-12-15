"""Baja de OpenStreetMap (Overpass) todo lo que hay dentro del polígono del KML.
Uso: python3 bajar_osm.py  → cache/osm-martinez.json  (no va a git; se puede volver a bajar)."""
import re, json, urllib.request, urllib.parse, pathlib
AQUI = pathlib.Path(__file__).parent
kml = (AQUI.parent / 'referencias/martinez-poligono.kml').read_text()
pol = re.search(r'<Polygon>.*?<coordinates>(.*?)</coordinates>', kml, re.S).group(1).split()
pts = [tuple(map(float, c.split(',')[:2])) for c in pol]  # (lon, lat)
poly = ' '.join(f'{la} {lo}' for lo, la in pts)
q = f"""[out:json][timeout:300];
(
  way["highway"](poly:"{poly}");
  way["building"](poly:"{poly}");
  relation["building"](poly:"{poly}");
  way["landuse"](poly:"{poly}");
  way["leisure"](poly:"{poly}");
  way["natural"](poly:"{poly}");
  relation["natural"="water"](poly:"{poly}");
  relation["landuse"](poly:"{poly}");
  relation["leisure"](poly:"{poly}");
  way["waterway"](poly:"{poly}");
  way["amenity"](poly:"{poly}");
  node["amenity"]["name"](poly:"{poly}");
  node["shop"]["name"](poly:"{poly}");
  node["place"](poly:"{poly}");
  way["railway"](poly:"{poly}");
);
out body geom;"""
for url in ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter']:
    try:
        req = urllib.request.Request(url, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'qwerty-mapas/0.1'})
        d = urllib.request.urlopen(req, timeout=400).read()
        j = json.loads(d); (AQUI / 'cache/osm-martinez.json').write_bytes(d)
        print('ok', url, len(d) // 1024, 'KB', len(j['elements']), 'elementos'); break
    except Exception as e: print('falló', url, e)

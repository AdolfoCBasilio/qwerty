# Servidor local de QWERTY: abre el navegador y se apaga solo
# cuando presionas SALIR o cierras la pestaña del juego (sin señal por 15 s).
import json, pathlib
import http.server, socketserver, threading, time, webbrowser, os, socket

os.chdir(os.path.dirname(os.path.abspath(__file__)))
ultimo = [None]

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_GET(self):
        ruta, _, consulta = self.path.partition('?')
        if ruta == '/mundomagico/':
            self.send_response(302)
            self.send_header('Location', '/mundomagico')
            self.end_headers()
            return
        magia = ruta == '/mundomagico' or (ruta == '/' and 'magia' in consulta.split('&'))
        if ruta == '/mundomagico':
            self.path = '/index.html'
        local = os.path.isfile('escritorio/node_modules/three/build/three.module.js')
        if magia or (LAB and self.path.startswith('/?central') and local):
            pagina = pathlib.Path('index.html').read_bytes()
            if local:
                pagina = pagina.replace(b'https://cdn.jsdelivr.net/npm/three@0.170.0/', b'/escritorio/node_modules/three/')
            if magia:
                # Evita mezclar módulos antiguos de http.server con los de esta sesión.
                modulos = {}
                for archivo in pathlib.Path('src/magia').glob('*.js'):
                    ruta_js = '/' + archivo.as_posix()
                    modulos[ruta_js] = f'{ruta_js}?v={archivo.stat().st_mtime_ns}'
                entradas = json.dumps(modulos)[1:-1].encode()
                pagina = pagina.replace(b'"three":', entradas + b', "three":', 1)
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(pagina)))
            self.end_headers()
            self.wfile.write(pagina)
            return
        if self.path == '/latido':
            # responde con la «versión» de los archivos: si cambia, el juego se recarga solo
            ultimo[0] = time.time(); v = str(version()).encode()
            self.send_response(200); self.send_header('Content-Type', 'text/plain'); self.send_header('Content-Length', str(len(v))); self.end_headers(); self.wfile.write(v); return
        if self.path == '/salir':
            self.send_response(204); self.end_headers(); threading.Thread(target=srv.shutdown).start(); return
        super().do_GET()

def version():
    m = 0
    for raiz, _, archivos in os.walk('.'):
        if '/.' in raiz: continue
        for a in archivos:
            if a.endswith(('.html', '.js', '.css', '.png', '.jpg', '.json', '.glb')):
                m = max(m, os.path.getmtime(os.path.join(raiz, a)))
    return int(m * 1000)

def puerto_libre(p):
    while True:
        with socket.socket() as s:
            if s.connect_ex(('127.0.0.1', p)) != 0: return p
        p += 1

class S(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True
P = puerto_libre(8767)
import sys
LAB = '--laboratorio' in sys.argv
RED = '--red' in sys.argv  # --red: también se abre desde el celular en el mismo Wi-Fi (y no se cierra solo)
srv = S(('0.0.0.0' if RED else '127.0.0.1', P), H)

def vigilar():
    while True:
        time.sleep(2)
        if ultimo[0] and time.time() - ultimo[0] > 15:
            srv.shutdown(); return
if not RED and not LAB: threading.Thread(target=vigilar, daemon=True).start()

url = f'http://127.0.0.1:{P}/' + ('?central' if LAB else '')
print(f'QWERTY abierto en {url}')
print('Para cerrar usa SALIR o Ctrl+C.' if LAB else 'Para cerrar: botón SALIR en el juego o cierra la pestaña.')
def abrir_juego():
    if sys.platform == 'darwin':
        import subprocess
        if subprocess.run(['open', '-a', 'Google Chrome', url]).returncode == 0:
            return
    webbrowser.open(url)

if '--sin-navegador' not in sys.argv:
    threading.Timer(.6, abrir_juego).start()
srv.serve_forever()
print('QWERTY cerrado.')

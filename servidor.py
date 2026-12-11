# Servidor local de QWERTY: abre el navegador y se apaga solo
# cuando presionas SALIR o cierras la pestaña del juego (sin señal por 15 s).
import http.server, socketserver, threading, time, webbrowser, os, socket

os.chdir(os.path.dirname(os.path.abspath(__file__)))
ultimo = [None]

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_GET(self):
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
RED = '--red' in sys.argv  # --red: también se abre desde el celular en el mismo Wi-Fi (y no se cierra solo)
srv = S(('0.0.0.0' if RED else '127.0.0.1', P), H)

def vigilar():
    while True:
        time.sleep(2)
        if ultimo[0] and time.time() - ultimo[0] > 15:
            srv.shutdown(); return
if not RED: threading.Thread(target=vigilar, daemon=True).start()

print(f'QWERTY abierto en http://127.0.0.1:{P}/')
print('Para cerrar: botón SALIR en el juego o cierra la pestaña.')
if '--sin-navegador' not in __import__('sys').argv: threading.Timer(.6, lambda: webbrowser.open(f'http://127.0.0.1:{P}/')).start()
srv.serve_forever()
print('QWERTY cerrado.')

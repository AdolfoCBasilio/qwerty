// Copia el juego web a escritorio/juego/ y cambia lo que venía de internet por archivos incluidos.
// El juego original NO se toca. Si un cambio ya no encuentra su texto, se detiene y avisa.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const AQUI = dirname(fileURLToPath(import.meta.url)), WEB = join(AQUI, '..'), J = join(AQUI, 'juego'), N = join(AQUI, 'node_modules');
rmSync(J, { recursive: true, force: true }); mkdirSync(join(J, 'vendor'), { recursive: true });
for (const x of ['index.html', 'favicon.ico', 'manifest.webmanifest', 'src', 'assets']) cpSync(join(WEB, x), join(J, x), { recursive: true, filter: f => !f.endsWith('.DS_Store') });

mkdirSync(join(J, 'identidad')); cpSync(join(WEB, 'identidad/bit-guia.png'), join(J, 'identidad/bit-guia.png'));
// motor 3D
mkdirSync(join(J, 'vendor/three/build'), { recursive: true });
for (const f of ['three.module.js', 'three.core.js']) { try { cpSync(join(N, 'three/build', f), join(J, 'vendor/three/build', f)); } catch (e) { if (f === 'three.module.js') throw e; } }
for (const d of ['postprocessing', 'shaders', 'environments', 'geometries', 'utils', 'math', 'loaders']) cpSync(join(N, 'three/examples/jsm', d), join(J, 'vendor/three/examples/jsm', d), { recursive: true });
cpSync(join(N, 'three/LICENSE'), join(J, 'vendor/three/LICENSE'));
// multijugador
await build({ stdin: { contents: "export { createClient } from '@supabase/supabase-js'", resolveDir: AQUI }, bundle: true, format: 'esm', platform: 'browser', minify: true, outfile: join(J, 'vendor/supabase.js'), logLevel: 'error' });
// letras
let css = '';
for (const [paq, fam, pesos] of [['montserrat', 'Montserrat', [300, 500, 700, 900]], ['ibm-plex-mono', 'IBM Plex Mono', [500, 600]]]) for (const p of pesos) for (const s of ['latin', 'latin-ext']) {
  const f = `${paq}-${s}-${p}-normal.woff2`; mkdirSync(join(J, 'vendor/letras'), { recursive: true });
  cpSync(join(N, '@fontsource', paq, 'files', f), join(J, 'vendor/letras', f));
  css += `@font-face{font-family:'${fam}';font-weight:${p};src:url(letras/${f}) format('woff2');unicode-range:${s === 'latin' ? 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' : 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1EFF'}}\n`;
}
writeFileSync(join(J, 'vendor/letras.css'), css);

function cambiar(archivo, lista) {
  const f = join(J, archivo); let t = readFileSync(f, 'utf8');
  for (const [de, a] of lista) {
    const antes = t; t = typeof de === 'string' ? t.replaceAll(de, a) : t.replace(de, a);
    if (t === antes) throw new Error(`${archivo}: no encontré ${de}`);
  }
  writeFileSync(f, t);
}
cambiar('index.html', [
  [/https:\/\/fonts\.googleapis\.com\/css2[^"]+/, 'vendor/letras.css'],
  [/<link rel="preconnect"[^>]+>\n?/g, ''],
  // sin precarga: en local llega antes que el importmap y «three» no se encuentra
  [/<link rel="modulepreload"[^>]+>\n?/g, ''],
  ['https://cdn.jsdelivr.net/npm/three@0.170.0/', '/vendor/three/'],
  ["const local = ['127.0.0.1', 'localhost'].includes(location.hostname);", 'const local = true;'],
  ['if (local) { latido(); setInterval(latido, 1000); }', ''],
  ["fetch('/salir').catch(() => {}); ", ''],
  ['Ya puedes cerrar esta pestaña.', ''],
  ['</body>', `<div id="pideNombre" style="position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;background:rgba(3,6,11,.85)"><form style="display:flex;flex-direction:column;gap:14px;padding:28px;background:#070A10;border:1px solid #2A2A2F;border-radius:14px;color:#F5F8FB;font:700 18px Montserrat">¿Cómo te llamas?<input maxlength="14" style="user-select:text;-webkit-user-select:text;font:500 18px Montserrat;padding:10px 12px;background:#03060b;color:#fff;border:1px solid #2A2A2F;border-radius:8px"><button style="font:700 16px Montserrat;padding:11px;border:0;border-radius:8px;background:#D11C1C;color:#fff;cursor:pointer">ENTRAR</button></form></div>
<script>
  // los programas de escritorio no tienen prompt(): esta ventanita lo reemplaza
  window.pideNombre = () => new Promise(ok => {
    const v = document.getElementById('pideNombre'), f = v.firstElementChild, i = f.querySelector('input');
    if (document.pointerLockElement) document.exitPointerLock();
    for (const t of ['keydown', 'keyup']) i['on' + t] = e => e.stopPropagation();
    v.style.display = 'flex'; i.value = ''; i.focus();
    f.onsubmit = e => { e.preventDefault(); v.style.display = 'none'; ok(i.value); };
  });
</script>
</body>`],
]);
cambiar('src/multi.js', [
  ['https://esm.sh/@supabase/supabase-js@2', '/vendor/supabase.js'],
  [/prompt\('¿Cómo te llamas\?[^)]*\)', ''\)/, 'await window.pideNombre()'],
  ["const u = new URL(location.href); u.search = '?sala=' + sala; return u.href;", "return 'https://qwerty-three-topaz.vercel.app/?sala=' + sala;"],
]);
console.log('Juego listo en escritorio/juego/');

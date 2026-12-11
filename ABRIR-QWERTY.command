#!/bin/zsh
# Doble clic: abre QWERTY. Se cierra solo con el botón SALIR o al cerrar la pestaña del juego.
cd "${0:a:h}"
python3 servidor.py
# cierra esta ventana de Terminal al terminar
( sleep .4; osascript -e 'tell application "Terminal" to close (every window whose name contains "ABRIR-QWERTY")' >/dev/null 2>&1 ) &!
exit 0

#!/usr/bin/env bash
# Mapa del código de la app con Graphify (gratis, sin IA y sin subir el código). Para cambios grandes: qué función llama a cuál.
# Uso: bash scripts/mapa-codigo.sh explain "pintarPedido()"   ·   affected "claseIva()"   ·   path "a()" "b()"   ·   query "iva albaran"
# Se hace solo la primera vez y cada vez que cambia public/index.html. La línea L123 del mapa es la 123 de public/index.html.
set -euo pipefail
[ $# -gt 0 ] || { sed -n 2,4p "$0"; exit 1; }
APP="$(cd "$(dirname "$0")/.." && pwd)/public/index.html"
MAPA="$HOME/.cache/ferjusanz-mapa"
graphify() { uvx -q --from graphifyy==0.9.140 graphify "$@"; }
if [ ! -f "$MAPA/hecho" ] || ! cmp -s "$APP" "$MAPA/hecho"; then
  rm -rf "$MAPA"; mkdir -p "$MAPA"
  # Graphify no lee HTML: se dejan en blanco las líneas que no son código, sin quitar ninguna.
  python3 -I - "$APP" "$MAPA/index.js" <<'EOF'
import re, sys
t = open(sys.argv[1], encoding="utf-8", newline="").read()
js, fin = "", 0
for m in re.finditer(r"<script\b[^>]*>(.*?)</script>", t, re.S | re.I):
    js += "\n" * t.count("\n", fin, m.start(1)) + m[1] + ";"
    fin = m.end(1)
js += "\n" * t.count("\n", fin)
assert js.count("\n") == t.count("\n"), "las líneas del mapa no coinciden con las de index.html"
open(sys.argv[2], "w", encoding="utf-8", newline="").write(js)
EOF
  (cd "$MAPA" && graphify update .) >&2
  cp "$APP" "$MAPA/hecho"
fi
cd "$MAPA" && graphify "$@"

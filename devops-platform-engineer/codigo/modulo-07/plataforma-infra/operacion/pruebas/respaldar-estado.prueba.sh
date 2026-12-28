#!/usr/bin/env bash
# Pruebas de respaldar-estado con un terraform de mentira: códigos, permisos y estado inválido.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1
# shellcheck source=pruebas/ayuda.sh
source pruebas/ayuda.sh

d=$(mktemp -d)
trap 'rm -rf -- "${d:?}"' EXIT
mkdir "$d/bin" "$d/raiz"

# El terraform falso imprime lo que diga ESTADO_FALSO.
cat > "$d/bin/terraform" <<'FALSO'
#!/usr/bin/env bash
printf '%s\n' "$ESTADO_FALSO"
FALSO
chmod +x "$d/bin/terraform"
export PATH="$d/bin:$PATH"

./respaldar-estado.sh >/dev/null 2>&1
comprobar "sin argumentos sale con 2" 2 $?
./respaldar-estado.sh -x "$d/raiz" >/dev/null 2>&1
comprobar "opción desconocida sale con 2" 2 $?
./respaldar-estado.sh "$d/no-existe" >/dev/null 2>&1
comprobar "carpeta inexistente sale con 1" 1 $?

export ESTADO_FALSO='{"version":4,"serial":3,"resources":[]}'
fichero=$(./respaldar-estado.sh -d "$d/copias" "$d/raiz")
comprobar "estado válido sale con 0" 0 $?
comprobar "la copia existe" 1 "$(find "$d/copias" -name 'estado-*.json' | wc -l)"
comprobar "la copia es 0600" 600 "$(stat -c %a "$fichero" 2>/dev/null || stat -f %Lp "$fichero")"

export ESTADO_FALSO='esto no es json'
./respaldar-estado.sh -d "$d/copias2" "$d/raiz" >/dev/null 2>&1
comprobar "estado inválido sale con 1" 1 $?
comprobar "estado inválido no deja copia" 0 "$(find "$d/copias2" -name 'estado-*.json' 2>/dev/null | wc -l)"

terminar

#!/usr/bin/env bash
# Verifica el uso de tokens de diseño en packages/app-web.
#   1. ESLint: rechaza valores escritos a mano (bg-[#fff], p-[13px], style con hex).
#   2. Tokens huérfanos: clases lw-* usadas en src que no existen en tokens.css.
# Uso, desde la raíz del repo: bash .agents/skills/usar-tokens-diseno/scripts/verificar-tokens.sh
# Sale con código 1 si encuentra problemas.
set -uo pipefail

raiz="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "Ejecuta desde dentro del repositorio." >&2; exit 2; }
app="$raiz/packages/app-web"
tokens="$app/src/styles/tokens.css"
[ -f "$tokens" ] || { echo "No existe $tokens." >&2; exit 2; }
[ -x "$app/node_modules/.bin/eslint" ] || { echo "Falta node_modules: corre pnpm install." >&2; exit 2; }

fallo=0

echo "== Lint (valores escritos a mano)"
if (cd "$app" && ./node_modules/.bin/eslint src); then echo "OK"; else fallo=1; fi

echo "== Tokens lw-* usados que no existen en tokens.css"
definidos=$(grep -oE -- '--color-lw-[a-z-]+' "$tokens" | sed 's/^--color-//' | sort -u)
usados=$(grep -rhoE '\blw-[a-z]+(-[a-z]+)*' "$app/src" --include='*.tsx' --include='*.ts' \
  | grep -vx 'lw-tabular' | sort -u)
huerfanos=$(comm -13 <(echo "$definidos") <(echo "$usados"))
if [ -n "$huerfanos" ]; then
  echo "$huerfanos" | while read -r t; do
    echo "  $t en:"; grep -rln -- "$t" "$app/src" | sed "s|$raiz/|    |"
  done
  fallo=1
else
  echo "OK"
fi

echo "== TODO(tokens) pendientes"
grep -rn 'TODO(tokens)' "$app/src" | sed "s|$raiz/|  |" || echo "  ninguno"

exit $fallo

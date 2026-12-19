#!/usr/bin/env bash
# Crea la app de Leadway en Coolify (una sola vez). Se ejecuta en la VPS:
#   ssh coolify 'bash -s' < infra/coolify/create-app.sh
# Lee COOLIFY_TOKEN de /etc/leadway-deploy.env y agrega COOLIFY_APP_UUID al mismo archivo.
# El token nunca se imprime.
set -euo pipefail

ENV_FILE=/etc/leadway-deploy.env
COOLIFY_URL="${COOLIFY_URL:-http://localhost:8000}"
set -a; . "$ENV_FILE"; set +a
: "${COOLIFY_TOKEN:?falta COOLIFY_TOKEN en $ENV_FILE}"
if [ -n "${COOLIFY_APP_UUID:-}" ]; then echo "ya existe la app $COOLIFY_APP_UUID; no creo otra"; exit 0; fi

api() { # api MÉTODO RUTA [JSON]
  local args=(-sS -w '\n%{http_code}' -X "$1" -H "Authorization: Bearer $COOLIFY_TOKEN" -H 'Accept: application/json')
  [ $# -ge 3 ] && args+=(-H 'Content-Type: application/json' --data "$3")
  local out code
  out="$(curl "${args[@]}" "$COOLIFY_URL/api/v1$2")"
  code="${out##*$'\n'}"; out="${out%$'\n'*}"
  if [ "$code" -ge 300 ]; then echo "error $code en $1 $2: $out" >&2; return 1; fi
  printf '%s' "$out"
}

# Proyecto "Leadway" (se reutiliza si ya existe).
project_uuid="$(api GET /projects | jq -r '.[] | select(.name == "Leadway") | .uuid' | head -n 1)"
if [ -z "$project_uuid" ]; then
  project_uuid="$(api POST /projects '{"name":"Leadway","description":"Hack CChC 2026 - equipo Viserion"}' | jq -r .uuid)"
  echo "proyecto creado: $project_uuid"
fi

# Servidor local de Coolify (localhost).
server_uuid="$(api GET /servers | jq -r '[.[] | select(.ip == "host.docker.internal" or .name == "localhost")][0].uuid')"
[ -n "$server_uuid" ] && [ "$server_uuid" != null ] || { echo "no encontré el servidor localhost"; exit 1; }

app_uuid="$(api POST /applications/public "$(jq -n --arg p "$project_uuid" --arg s "$server_uuid" '{
  project_uuid: $p, server_uuid: $s, environment_name: "production",
  name: "leadway", description: "Leadway - se despliega por tags vX.Y.Z (ver infra/coolify)",
  git_repository: "https://github.com/hack-cchc-2026/viserion", git_branch: "main",
  build_pack: "dockerfile", ports_exposes: "4820",
  domains: "https://leadway.donkelab.es", is_force_https_enabled: true,
  is_auto_deploy_enabled: false, instant_deploy: false,
  health_check_enabled: true, health_check_path: "/api/health", health_check_port: "4820",
  health_check_start_period: 30,
  limits_memory: "1g"
}')" | jq -r .uuid)"
echo "app creada: $app_uuid"

api POST "/applications/$app_uuid/storages" \
  '{"type":"persistent","name":"leadway-data","mount_path":"/data"}' >/dev/null
echo "volumen persistente /data creado"

echo "COOLIFY_APP_UUID=$app_uuid" >>"$ENV_FILE"
echo "uuid guardado en $ENV_FILE"

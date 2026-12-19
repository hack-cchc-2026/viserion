#!/usr/bin/env bash
# Despliegue de Leadway por tags, ejecutado en la VPS.
#
# Producción siempre corre un tag vX.Y.Z. Cada minuto (timer de systemd) se
# despliega el tag fijado con `pin` o, si no hay, el tag más nuevo. Solo se
# despliega un commit cuyos checks de GitHub Actions estén todos en verde.
# Si Coolify ya tiene la imagen de ese commit, vuelve a ella sin recompilar.
#
#   leadway-deploy            revisa y despliega si corresponde (lo usa el timer)
#   leadway-deploy status     qué está en producción y qué se quiere desplegar
#   leadway-deploy pin vX.Y.Z fija un tag (vuelta atrás); ignora tags nuevos
#   leadway-deploy unpin      vuelve a seguir el tag más nuevo
#
# Configuración en /etc/leadway-deploy.env (solo root): COOLIFY_TOKEN, COOLIFY_APP_UUID.
set -euo pipefail

ENV_FILE="${ENV_FILE:-/etc/leadway-deploy.env}"
if [ -f "$ENV_FILE" ]; then set -a; . "$ENV_FILE"; set +a; fi

REPO="${REPO:-hack-cchc-2026/viserion}"
REPO_URL="${REPO_URL:-https://github.com/$REPO.git}"
GITHUB_API="${GITHUB_API:-https://api.github.com}"
COOLIFY_URL="${COOLIFY_URL:-http://localhost:8000}"
STATE_DIR="${STATE_DIR:-/var/lib/leadway-deploy}"
TAG_PATTERN='^v[0-9]+[.][0-9]+[.][0-9]+$'

mkdir -p "$STATE_DIR"
PIN_FILE="$STATE_DIR/pin"           # tag fijado a mano
DEPLOYED_FILE="$STATE_DIR/deployed" # "tag sha deployment_uuid fecha"
SKIPPED_FILE="$STATE_DIR/skipped"   # sha con CI en rojo, para no consultarlo de nuevo

log() { echo "$(date -u +%FT%TZ) $*"; }
die() { log "ERROR: $*" >&2; exit 1; }

lock() {
  command -v flock >/dev/null || return 0
  exec 9>"$STATE_DIR/lock"
  flock -w 60 9 || die "otra ejecución sigue en curso"
}

need_coolify() {
  : "${COOLIFY_TOKEN:?falta COOLIFY_TOKEN en $ENV_FILE}"
  : "${COOLIFY_APP_UUID:?falta COOLIFY_APP_UUID en $ENV_FILE}"
}

coolify() { # coolify MÉTODO RUTA [JSON]
  local args=(-fsS -X "$1" -H "Authorization: Bearer $COOLIFY_TOKEN" -H 'Accept: application/json')
  [ $# -ge 3 ] && args+=(-H 'Content-Type: application/json' --data "$3")
  curl "${args[@]}" "$COOLIFY_URL/api/v1$2"
}

# "tag sha" de cada tag vX.Y.Z del repo; para tags anotados usa el commit al que apuntan.
remote_tags() {
  git ls-remote --tags "$REPO_URL" 'v*' | awk '
    { name = $2; sub("^refs/tags/", "", name)
      if (name ~ /\^\{\}$/) { sub(/\^\{\}$/, "", name); peeled[name] = $1 } else { direct[name] = $1 } }
    END { for (n in direct) print n, (n in peeled ? peeled[n] : direct[n]) }' |
    awk -v re="$TAG_PATTERN" '$1 ~ re'
}

sha_of() { remote_tags | awk -v t="$1" '$1 == t { print $2 }'; }
latest_tag() { remote_tags | awk '{ print $1 }' | sort -V | tail -n 1; }
desired_tag() { if [ -s "$PIN_FILE" ]; then cat "$PIN_FILE"; else latest_tag; fi; }

# green | pending | red según los check runs de GitHub Actions del commit.
ci_state() {
  local runs total pending failed
  runs="$(curl -fsS -H 'Accept: application/vnd.github+json' \
    "$GITHUB_API/repos/$REPO/commits/$1/check-runs?per_page=100")"
  total="$(jq '.check_runs | length' <<<"$runs")"
  pending="$(jq '[.check_runs[] | select(.status != "completed")] | length' <<<"$runs")"
  failed="$(jq '[.check_runs[] | select(.status == "completed" and (.conclusion | IN("success", "skipped", "neutral") | not))] | length' <<<"$runs")"
  if [ "$total" -eq 0 ] || [ "$pending" -gt 0 ]; then echo pending
  elif [ "$failed" -gt 0 ]; then echo red
  else echo green; fi
}

# APP_VERSION la muestra la app en el footer. Se lee al arrancar el contenedor,
# así que vale tanto para un despliegue nuevo como para una vuelta atrás.
set_version() { # set_version TAG
  local body exists
  body="$(jq -nc --arg v "$1" '{key: "APP_VERSION", value: $v}')"
  exists="$(coolify GET "/applications/$COOLIFY_APP_UUID/envs" | jq '[.[] | select(.key == "APP_VERSION")] | length')"
  if [ "$exists" -gt 0 ]; then
    coolify PATCH "/applications/$COOLIFY_APP_UUID/envs" "$body" >/dev/null
  else
    coolify POST "/applications/$COOLIFY_APP_UUID/envs" "$body" >/dev/null
  fi
}

deploy() { # deploy TAG SHA
  local tag="$1" sha="$2" has_image dep
  need_coolify
  set_version "$tag"
  has_image="$(coolify GET "/applications/$COOLIFY_APP_UUID/rollback-images" |
    jq --arg s "$sha" '[.images[]?.tag | select(. == $s)] | length')"
  if [ "$has_image" -gt 0 ]; then
    log "$tag (${sha:0:7}): la imagen ya existe, vuelvo a ella sin recompilar"
    dep="$(coolify POST "/applications/$COOLIFY_APP_UUID/rollback" "{\"commit\":\"$sha\"}" | jq -r '.deployment_uuid')"
  else
    log "$tag (${sha:0:7}): compilo y despliego"
    coolify PATCH "/applications/$COOLIFY_APP_UUID" "{\"git_commit_sha\":\"$sha\"}" >/dev/null
    dep="$(coolify POST "/deploy?uuid=$COOLIFY_APP_UUID&force=false" | jq -r '.deployments[0].deployment_uuid')"
  fi
  echo "$tag $sha $dep $(date -u +%FT%TZ)" >"$DEPLOYED_FILE"
  log "despliegue en cola: $dep"
}

cmd_run() {
  local tag sha state
  tag="$(desired_tag)"
  [ -n "$tag" ] || { log "no hay tags vX.Y.Z; nada que desplegar"; return 0; }
  sha="$(sha_of "$tag")"
  [ -n "$sha" ] || die "el tag $tag no existe en $REPO"
  [ "$sha" = "$(awk '{ print $2 }' "$DEPLOYED_FILE" 2>/dev/null)" ] && return 0
  [ "$sha" = "$(cat "$SKIPPED_FILE" 2>/dev/null)" ] && return 0

  state="$(ci_state "$sha")"
  case "$state" in
    pending) log "$tag (${sha:0:7}): CI en curso, espero" ;;
    red) log "$tag (${sha:0:7}): CI en rojo, no despliego; producción sigue igual"; echo "$sha" >"$SKIPPED_FILE" ;;
    green) deploy "$tag" "$sha" ;;
  esac
}

cmd_status() {
  local dep status=""
  echo "fijado:      $(cat "$PIN_FILE" 2>/dev/null || echo '— (sigue el tag más nuevo)')"
  echo "deseado:     $(desired_tag || true)"
  echo "desplegado:  $(cat "$DEPLOYED_FILE" 2>/dev/null || echo '—')"
  dep="$(awk '{ print $3 }' "$DEPLOYED_FILE" 2>/dev/null || true)"
  if [ -n "$dep" ] && [ -n "${COOLIFY_TOKEN:-}" ]; then
    status="$(coolify GET "/deployments/$dep" | jq -r '.status' 2>/dev/null || echo 'desconocido')"
    echo "en Coolify:  $status"
  fi
}

case "${1:-run}" in
  run) lock; cmd_run ;;
  status) cmd_status ;;
  pin)
    [ -n "${2:-}" ] || die "uso: leadway-deploy pin vX.Y.Z"
    [[ "$2" =~ $TAG_PATTERN ]] || die "$2 no es un tag vX.Y.Z"
    lock
    [ -n "$(sha_of "$2")" ] || die "el tag $2 no existe en $REPO"
    echo "$2" >"$PIN_FILE"; rm -f "$SKIPPED_FILE"
    log "fijado en $2"; cmd_run ;;
  unpin) lock; rm -f "$PIN_FILE" "$SKIPPED_FILE"; log "sin tag fijado; sigo el más nuevo"; cmd_run ;;
  *) die "comando desconocido: $1 (usa run, status, pin o unpin)" ;;
esac

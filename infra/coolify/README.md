# Despliegue en Coolify

Leadway se publica en https://leadway.donkelab.es desde la VPS con Coolify. **Producción siempre corre un tag `vX.Y.Z`.** Un push a `main` solo corre CI; para publicar se crea un tag. Volver atrás es fijar un tag anterior.

El repositorio no nos da permisos de admin en GitHub (secretos ni webhooks), así que el despliegue lo dispara la propia VPS.

```text
git push origin v0.1.1 ──► GitHub Actions (ci.yml: typecheck, lint, build, imagen Docker)
                                  │
VPS: leadway-deploy.timer (cada minuto)
  └─ leadway-deploy: tag fijado, o el más nuevo; ¿todos sus checks en verde?
       ├─ Coolify ya tiene la imagen de ese commit ──► rollback (sin recompilar, segundos)
       └─ no la tiene ──► fija el commit en la app y compila el Dockerfile
                                  └──► leadway.donkelab.es
```

## Publicar y volver atrás

```sh
# Publicar: el tag debe apuntar a un commit de main con CI en verde (sin CI, el vigilante espera)
git tag v0.1.1 && git push origin v0.1.1

# En la VPS
ssh coolify leadway-deploy status        # fijado, deseado, desplegado y estado en Coolify
ssh coolify leadway-deploy pin v0.1.0    # vuelta atrás: fija v0.1.0 e ignora tags nuevos
ssh coolify leadway-deploy unpin         # vuelve a seguir el tag más nuevo
ssh coolify journalctl -u leadway-deploy -n 20   # qué decidió en cada minuto
```

| Situación | Qué pasa |
|---|---|
| Tag nuevo con CI en verde | Se despliega en el minuto siguiente a que termine el CI. |
| Tag nuevo con CI en rojo | No se despliega. Producción sigue en el tag anterior. |
| CI todavía corriendo | Espera y vuelve a mirar al minuto siguiente. |
| `pin` a un tag ya desplegado antes | Coolify vuelve a esa imagen sin recompilar. |
| `pin` a un tag nunca desplegado | Compila ese commit y lo despliega. |
| Tag que no existe o no es `vX.Y.Z` | Se rechaza y nada cambia. |
| El contenedor nuevo no arranca (por ejemplo, falla el esquema Prisma) | Coolify mantiene el contenedor anterior. |

No usar el botón Rollback de la interfaz de Coolify: el vigilante no se entera. Usar `pin`.

Antes de cada despliegue o vuelta atrás, el vigilante fija la variable `APP_VERSION` de la app con el tag. La app la muestra en la esquina del footer (en local muestra `dev`).

La base SQLite vive en el volumen `/data` y no cambia al volver atrás. Si una versión nueva cambió el esquema, la vuelta atrás puede requerir restaurar la base: los cambios de esquema van con migraciones de Prisma.

## App en Coolify

| Campo | Valor |
|---|---|
| Origen | Repositorio público `https://github.com/hack-cchc-2026/viserion`, rama `main` |
| Build pack | Dockerfile (raíz) |
| Dominio | `https://leadway.donkelab.es` |
| Puerto | 4820 |
| Almacenamiento persistente | Volumen montado en `/data` |
| Variables | `ANTHROPIC_API_KEY`. La imagen define `DATABASE_URL` y `LEADWAY_SEED_DEMO=1`. Configura `LEADWAY_SEED_DEMO=0` para desactivar la carga de datos de prueba. |
| Health check | `GET /api/health` |
| Despliegue automático | Desactivado: lo dispara el vigilante |

Al arrancar, el contenedor aplica el esquema SQLite y carga P-TAB con sus seis cuentas sintéticas antes de iniciar Next. Si P-TAB ya existe, conserva los datos de la obra y completa las cuentas que falten.

## Scheduler diario y Redis (pendiente de implementación y configuración)

El disparador diario es una propuesta OpenSpec y no está desplegado en producción. No habilitar ni presentar una corrida diaria hasta verificar el endpoint autenticado y el flujo preventivo completo, obtener revisión humana y autorizar explícitamente el despliegue.

Cuando se autorice, operar `@reagenda/scheduler` como un servicio separado con el target `scheduler` del `Dockerfile`, junto con una instancia Redis privada y persistente. BullMQ requiere Redis 5 o posterior y recomienda 6.2 o posterior (localmente se usa `redis:7.4-alpine`), AOF habilitado y un volumen duradero; no publicar su puerto a Internet. El servicio web y el scheduler deben comunicarse por la red privada de Coolify.

| Variable / servicio | Configuración requerida |
|---|---|
| Redis | Crear o asignar una instancia privada con persistencia AOF; configurar `REDIS_URL` en el scheduler con credenciales administradas fuera del repositorio. |
| `DAILY_ANALYSIS_URL` | URL privada del endpoint web `POST /api/internal/daily-analysis`. |
| `DAILY_ANALYSIS_SERVICE_TOKEN` | Secreto administrado por la persona operadora y compartido entre web y scheduler; no guardarlo en Git, imágenes, logs ni ejemplos. |
| `DAILY_ANALYSIS_TIMEOUT_MS` | Timeout HTTP en milisegundos; por defecto `300000` (5 minutos), ajustable tras medir la duración del lote. |

Coolify debe construir el target `scheduler` desde el mismo tag aprobado que web, y mantener ambos servicios y Redis dentro de una red privada. El pipeline actual documenta solo la aplicación web: la integración del target scheduler y la creación/configuración de servicios de producción quedan pendientes de autorización; no se han generado secretos ni se ha desplegado ningún componente.

## Instalar el vigilante en la VPS

El token de API de Coolify (permisos de lectura, escritura y despliegue) lo crea y guarda una persona; no pasa por GitHub.

```sh
scp infra/coolify/leadway-deploy.sh coolify:/usr/local/bin/leadway-deploy
scp infra/coolify/leadway-deploy.{service,timer} coolify:/etc/systemd/system/
ssh coolify 'install -m 600 /dev/null /etc/leadway-deploy.env && editor /etc/leadway-deploy.env'
#   COOLIFY_TOKEN=<token de API de Coolify>
#   COOLIFY_APP_UUID=<uuid de la app>
ssh coolify 'systemctl daemon-reload && systemctl enable --now leadway-deploy.timer'
```

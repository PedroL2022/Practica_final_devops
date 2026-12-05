# Manual de operaciones

## 1. Componentes en producción

| Componente | Dónde corre | Puerto |
|---|---|---|
| Aplicación | Contenedor `app` (imagen de `ghcr.io`) | 3000 |
| Base de datos | Archivo SQLite en el volumen `tareas-data`, ruta `/app/data/tareas.db` | — |
| Prometheus | Contenedor `prometheus` | 9090 |
| Frontend estático | GitHub Pages | — |

## 2. Despliegue

### Primera vez

```bash
git clone https://github.com/PedroL2022/Practica_final_devops.git
cd Practica_final_devops
docker compose up -d --build
```

### Actualizar a una versión nueva

```bash
git pull
docker compose up -d --build
```

El volumen se conserva, así que las tareas guardadas no se pierden.

### Usar la imagen publicada en lugar de construirla

```bash
docker pull ghcr.io/pedrol2022/practica_final_devops:latest
docker run -d --name app -p 3000:3000 -v tareas-data:/app/data ghcr.io/pedrol2022/practica_final_devops:latest
```

## 3. Verificación de estado

| Qué comprobar | Cómo |
|---|---|
| App viva | `curl http://localhost:3000/health` → `{"estado":"ok"}` |
| Estado del contenedor | `docker ps` → columna STATUS en `healthy` |
| Métricas | `curl http://localhost:3000/metrics` (JSON) o `/metrics/prometheus` |
| Prometheus recolectando | http://localhost:9090/targets → `app` en UP |

## 4. Monitoreo

### Logs

La app escribe un log JSON por solicitud:

```json
{"nivel":"info","metodo":"GET","ruta":"/health","estado":200,"ms":1}
```

Los errores 5xx se registran con `"nivel":"error"`.

```bash
docker compose logs -f           # todos los servicios
docker compose logs -f app       # solo la aplicación
docker compose logs --since 10m app
```

### Métricas

| Métrica | Tipo | Significado |
|---|---|---|
| `app_http_requests_total` | contador | Solicitudes recibidas |
| `app_http_errors_total` | contador | Respuestas 5xx |
| `app_tareas` | medidor | Tareas en la base de datos |
| `app_uptime_seconds` | medidor | Tiempo desde el último arranque |

En http://localhost:9090/graph se pueden consultar, por ejemplo: `rate(app_http_requests_total[1m])`.

### Alertas

Definidas en `monitoring/alerts.yml` y visibles en http://localhost:9090/alerts.

| Alerta | Condición | Severidad | Qué hacer |
|---|---|---|---|
| `AppCaida` | La app no responde a Prometheus por más de 15 s | crítica | Revisar `docker compose ps` y `docker compose logs app`; reiniciar con `docker compose restart app` |
| `ErroresDelServidor` | Hubo al menos una respuesta 5xx en el último minuto | advertencia | Revisar los logs con `"nivel":"error"` para encontrar la causa |

### Probar las alertas

1. **Errores:** abrir http://localhost:3000/simular-error (solo con `SIMULAR_ERRORES=true`, activo en `docker-compose.yml`). `ErroresDelServidor` pasa a FIRING en pocos segundos.
2. **Caída:** `docker compose stop app`. A los ~15 s `AppCaida` pasa a FIRING. Recuperar con `docker compose start app`.

> En producción real, `SIMULAR_ERRORES` debe quitarse del compose.

## 5. Respaldo y restauración de la base de datos

```bash
docker compose stop app
docker compose cp app:/app/data/tareas.db ./respaldo-tareas.db
docker compose start app
```

Se detiene la app antes de copiar para que el archivo quede consistente. Para restaurar:

```bash
docker compose stop app
docker compose cp ./respaldo-tareas.db app:/app/data/tareas.db
docker compose start app
```

## 6. Reversión a una versión anterior

Cada imagen publicada tiene una etiqueta `sha-<commit>`. Para volver a una versión anterior:

1. Buscar el commit bueno en el historial de GitHub o con `git log --oneline`.
2. Ejecutar esa imagen:
   ```bash
   docker run -d --name app -p 3000:3000 -v tareas-data:/app/data ghcr.io/pedrol2022/practica_final_devops:sha-<7 primeros caracteres del commit>
   ```
3. Para corregir `main` de forma permanente, crear un PR con `git revert <commit>`.

## 7. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `npm install` dice `Could not read package.json` | Se ejecuta en la carpeta equivocada | Entrar a la carpeta que contiene `package.json` |
| Actions muestra "Get started with GitHub Actions" y el PR no tiene checks | `.github/workflows/ci.yml` no está en la raíz del repositorio | Mover el proyecto a la raíz del repo y hacer push |
| `configure-pages` falla con `Not Found` | Pages no está activado | Settings → Pages → Source: **GitHub Actions** y relanzar el job |
| `npm ci` falla en el pipeline | `package-lock.json` no está en el repositorio | Quitarlo del `.gitignore` y subirlo |
| Pruebas con `EPERM` al borrar la BD temporal (Windows) | La conexión a SQLite sigue abierta | Cerrar la conexión en `afterEach` (ya implementado) |
| `better-sqlite3` pide Node 22 | Versión muy nueva del paquete | Mantener la v11, compatible con Node 20 |
| `docker pull` da `denied` o `unauthorized` | La imagen es privada | Package settings → Change visibility → **Public** |
| El puerto 3000 está ocupado | Otro contenedor o proceso lo usa | `docker ps` y detener el anterior, o cambiar el puerto con `-p 3001:3000` |
| Prometheus muestra el target `app` en DOWN | La app no arrancó | `docker compose logs app` |
| Pierdo las tareas al reiniciar | El contenedor se ejecutó sin volumen | Agregar `-v tareas-data:/app/data` |

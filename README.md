# Proyecto Final DevOps — Lista de tareas con pipeline CI/CD completo

![CI/CD](https://github.com/PedroL2022/Practica_final_devops/actions/workflows/ci.yml/badge.svg)

Proyecto final de **Electiva I: Introducción a DevOps** (ITLA). Es una aplicación web de lista de tareas con un pipeline DevOps completo: control de versiones, integración y entrega continua, contenedores, pruebas automatizadas, análisis estático y monitoreo con alertas. Todo con herramientas gratuitas.

**Integrante:** Pedro Julio Lantigua Martinez 2025-2022
**Profesor:** Michael Grullón
**Repositorio:** https://github.com/PedroL2022/Practica_final_devops
**Frontend estático (GitHub Pages):** https://pedrol2022.github.io/Practica_final_devops/
**Imagen Docker:** `ghcr.io/pedrol2022/practica_final_devops:latest`

## Documentación

| Documento | Contenido |
|---|---|
| [Guía de instalación](docs/guia-instalacion.md) | Cómo ejecutar la app en local, con Docker y con monitoreo |
| [Documentación del pipeline](docs/pipeline.md) | Cada etapa del CI/CD, sus permisos y cómo leer los resultados |
| [Manual de operaciones](docs/manual-operaciones.md) | Despliegue, monitoreo, alertas, respaldo, reversión y solución de problemas |

## Tecnologías

| Área | Herramienta |
|---|---|
| Frontend | HTML, CSS y JavaScript (`public/index.html`) |
| Backend | Node.js 20 + Express |
| Base de datos | SQLite (`better-sqlite3`) |
| Pruebas | Jest + Supertest (unitarias e integración) |
| Análisis estático | ESLint 9 + `npm audit` |
| Contenedores | Docker (imagen `node:20-slim`) y Docker Compose |
| CI/CD | GitHub Actions |
| Registro de imágenes | GitHub Container Registry (`ghcr.io`) |
| Monitoreo | Logs JSON + Prometheus con reglas de alerta |

## Arquitectura

```mermaid
flowchart LR
  U[Usuario] -->|HTTP :3000| A[App Node/Express]
  A --> D[(SQLite<br/>volumen /app/data)]
  P[Prometheus :9090] -->|scrape /metrics/prometheus cada 5 s| A
  P --> R[Reglas de alerta<br/>AppCaida / ErroresDelServidor]
```

## Estructura del repositorio

```
.
├── .github/workflows/ci.yml   # Pipeline CI/CD
├── monitoring/
│   ├── prometheus.yml         # Configuración de Prometheus
│   └── alerts.yml             # Reglas de alerta
├── public/index.html          # Frontend
├── src/
│   ├── app.js                 # API, métricas y manejo de errores
│   ├── db.js                  # Acceso a SQLite
│   └── server.js              # Arranque del servidor
├── tests/app.test.js          # Pruebas unitarias y de integración
├── docs/                      # Documentación
├── Dockerfile
├── docker-compose.yml         # App + Prometheus
├── eslint.config.js
└── package.json
```

## Inicio rápido

```bash
npm install
npm test          # 14 pruebas + cobertura
npm start         # http://localhost:3000
```

Con Docker y monitoreo:

```bash
docker compose up --build
```

Más detalle en la [guía de instalación](docs/guia-instalacion.md).

## API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health` | Estado de la aplicación |
| GET | `/metrics` | Métricas en JSON |
| GET | `/metrics/prometheus` | Métricas en formato Prometheus |
| GET | `/api/tareas` | Lista las tareas |
| POST | `/api/tareas` | Crea una tarea. Body: `{"titulo": "..."}` (máx. 100 caracteres) |
| PATCH | `/api/tareas/:id` | Alterna el estado completada |
| DELETE | `/api/tareas/:id` | Elimina una tarea (204) |
| GET | `/simular-error` | Provoca un error 500. Solo existe con `SIMULAR_ERRORES=true` |

## Variables de entorno

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `PORT` | `3000` | Puerto del servidor |
| `DB_FILE` | `./data/tareas.db` (`/app/data/tareas.db` en Docker) | Ruta del archivo SQLite |
| `SIMULAR_ERRORES` | _(vacía)_ | Con `true`, habilita `/simular-error` para demostrar alertas |

## Pruebas y calidad

- **14 pruebas** automatizadas: pruebas de API con base de datos en memoria y pruebas de integración con SQLite en archivo (persistencia al reiniciar y flujo completo).
- **Cobertura mínima exigida** por el pipeline: 85 % en sentencias, funciones y líneas, y 65 % en ramas. El pipeline falla si baja.
- **ESLint** con reglas `recommended`, `eqeqeq`, `no-var` y `prefer-const`.
- **`npm audit --omit=dev`** falla el pipeline ante vulnerabilidades altas en dependencias de producción.

## Pipeline en una línea

Cada push o Pull Request a `main` ejecuta lint, auditoría, pruebas con cobertura, validación del monitoreo, construcción de la imagen y prueba de humo del contenedor. En `main` además se publica la imagen en `ghcr.io` y se despliega el frontend en GitHub Pages. Detalle en [docs/pipeline.md](docs/pipeline.md).

## Flujo de trabajo del equipo

Se trabaja con ramas `feat/...` y Pull Requests hacia `main`. Un PR solo se fusiona cuando el check **Build y pruebas** está en verde.

## Evidencias

Las capturas del pipeline, de la imagen publicada y de las alertas están en [`docs/evidencias/`](docs/evidencias/).

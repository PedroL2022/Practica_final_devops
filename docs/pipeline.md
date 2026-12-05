# Documentación del pipeline CI/CD

El pipeline está definido en [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) y se ejecuta con GitHub Actions.

## Cuándo se ejecuta

| Evento | Jobs que corren |
|---|---|
| Pull Request hacia `main` | `build-test` |
| Push (merge) a `main` | `build-test`, y si pasa: `publish-image` y `deploy-pages` en paralelo |

## Diagrama

```mermaid
flowchart LR
  subgraph CI[Integración continua]
    A[Instalar<br/>npm ci] --> B[ESLint] --> C[npm audit] --> D[Pruebas +<br/>cobertura] --> E[Validar<br/>monitoreo] --> F[Build<br/>Docker] --> G[Prueba de humo<br/>/health]
  end
  G -->|solo main| H[Publicar imagen<br/>ghcr.io]
  G -->|solo main| I[Desplegar<br/>GitHub Pages]
```

## Job 1: Build y pruebas (`build-test`)

| Paso | Qué hace | Falla si |
|---|---|---|
| Instalar dependencias | `npm ci` con caché de npm | `package-lock.json` falta o no coincide con `package.json` |
| Análisis estático | `eslint .` | Hay errores de estilo o código sin usar |
| Auditoría | `npm audit --omit=dev --audit-level=high` | Hay vulnerabilidades altas en dependencias de producción |
| Pruebas con cobertura | `jest --coverage` | Una prueba falla o la cobertura baja del umbral (85 % sentencias, funciones y líneas; 65 % ramas) |
| Guardar cobertura | Sube la carpeta `coverage/` como artefacto `cobertura` | No falla, se ejecuta siempre |
| Validar monitoreo | `docker compose config` y `promtool check config` sobre `monitoring/` | El compose o las reglas de alerta tienen errores de sintaxis |
| Construir imagen | `docker build` con el `Dockerfile` | El `Dockerfile` o la instalación de dependencias fallan |
| Prueba de humo | Levanta el contenedor y consulta `/health` hasta 15 veces | El contenedor no responde |

## Job 2: Publicar imagen en ghcr.io (`publish-image`)

Solo en push a `main`, después de que `build-test` pase.

- Inicia sesión en `ghcr.io` con `GITHUB_TOKEN`, sin secretos adicionales.
- Etiqueta la imagen como `latest` y `sha-<commit>`.
- Sube la imagen a `ghcr.io/pedrol2022/practica_final_devops`.
- Permisos: `contents: read` y `packages: write`.

## Job 3: Despliegue a GitHub Pages (`deploy-pages`)

Solo en push a `main`. Publica la carpeta `public/`.

> GitHub Pages solo sirve archivos estáticos. La página muestra la interfaz, pero la API con SQLite corre en el contenedor.

Permisos: `contents: read`, `pages: write` y `id-token: write`.

## Seguridad del pipeline

- Permisos mínimos: el nivel global es solo lectura y cada job pide únicamente lo que necesita.
- No se guardan credenciales en el repositorio: la publicación usa el `GITHUB_TOKEN` temporal.
- La auditoría de dependencias evita publicar imágenes con vulnerabilidades altas conocidas.

## Cómo leer los resultados

1. Abrir la pestaña **Actions** del repositorio.
2. Elegir la ejecución y luego el job. Cada paso se despliega para ver su log.
3. Un paso en rojo indica la causa. Los errores más comunes y su solución están en el [manual de operaciones](manual-operaciones.md#solución-de-problemas).
4. El reporte de cobertura se descarga desde **Artifacts**, al final de la página de la ejecución.

## Flujo de trabajo recomendado

1. Crear una rama: `git checkout -b feat/nombre`.
2. Hacer commits pequeños y subir la rama.
3. Abrir un Pull Request hacia `main`.
4. Esperar el check **Build y pruebas** en verde.
5. Fusionar el PR. El push a `main` publica la imagen y despliega Pages.

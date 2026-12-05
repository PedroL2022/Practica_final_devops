# Guía de instalación

## Requisitos

| Herramienta | Versión | ¿Obligatoria? |
|---|---|---|
| Git | cualquiera reciente | Sí |
| Node.js | 20 o superior | Sí, para ejecutar sin Docker |
| Docker Desktop | cualquiera reciente | Solo para contenedores y monitoreo |

## 1. Obtener el código

```bash
git clone https://github.com/PedroL2022/Practica_final_devops.git
cd Practica_final_devops
```

## 2. Ejecutar en local (sin Docker)

```bash
npm install
npm test
npm start
```

Abre http://localhost:3000. Los datos se guardan en `data/tareas.db` y persisten entre reinicios.

Para verificar la calidad antes de subir cambios:

```bash
npm run lint
npm run audit:prod
```

## 3. Ejecutar con Docker

### Opción A: usar la imagen publicada por el pipeline

```bash
docker run -p 3000:3000 -v tareas-data:/app/data ghcr.io/pedrol2022/practica_final_devops:latest
```

El volumen `tareas-data` conserva la base de datos al detener el contenedor.

### Opción B: construir la imagen localmente

```bash
docker build -t tareas-devops .
docker run -p 3000:3000 -v tareas-data:/app/data tareas-devops
```

## 4. Ejecutar con monitoreo (Docker Compose)

```bash
docker compose up --build
```

| Servicio | Dirección |
|---|---|
| Aplicación | http://localhost:3000 |
| Métricas Prometheus de la app | http://localhost:3000/metrics/prometheus |
| Prometheus | http://localhost:9090 |
| Estado de los targets | http://localhost:9090/targets |
| Alertas | http://localhost:9090/alerts |

Para detener todo: `Ctrl+C` y luego `docker compose down`. Con `docker compose down -v` se borra además el volumen con la base de datos.

## 5. Verificación de la instalación

1. `http://localhost:3000/health` responde `{"estado":"ok"}`.
2. Se puede agregar, completar y borrar una tarea desde la página.
3. En http://localhost:9090/targets el target `app` aparece en **UP**.

## 6. Configuración del repositorio (solo la primera vez)

Para que el pipeline funcione completo en un repositorio nuevo:

1. **Settings → Pages → Source:** seleccionar **GitHub Actions**.
2. Hacer el repositorio **público**.
3. Después de la primera ejecución en `main`, abrir **Packages → la imagen → Package settings → Change visibility → Public**.

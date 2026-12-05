# Evidencias del proyecto

Capturas que demuestran el funcionamiento de cada parte del proyecto. Cada una indica qué requisito de la asignación respalda.

| # | Evidencia | Requisito que demuestra |
|---|---|---|
| 01 | Pull Request con checks en verde | Control de versiones, integración continua |
| 02 | Pasos del job Build y pruebas | Análisis estático, pruebas, validación del monitoreo, Docker |
| 03 | Pipeline completo en `main` | Pipeline CI/CD operativo y despliegue automatizado |
| 04 | Pruebas y cobertura | Pruebas unitarias y de integración |
| 05 | Imagen en GitHub Container Registry | Contenedores Docker, entrega continua |
| 06 | Prometheus: target en UP | Métricas básicas |
| 07 | Alerta `ErroresDelServidor` | Alertas simples |
| 08 | Alerta `AppCaida` | Alertas simples |
| 09 | Aplicación funcionando | Aplicación funcional |
| 10 | Logs JSON de la aplicación | Logs |

---

## Pipeline

### 01. Pull Request con checks en verde
El check **Build y pruebas** pasó antes de fusionar a `main`. Así se evita que código que falla llegue a la rama principal.

![Pull Request con checks en verde](01-pr-checks-verdes.png)

### 02. Pasos del job Build y pruebas
Se ven los pasos ejecutados en orden: instalación, ESLint, auditoría de dependencias, pruebas con cobertura mínima, validación del monitoreo, construcción de la imagen y prueba de humo del contenedor.

![Pasos del job Build y pruebas](02-build-test-pasos.png)

### 03. Pipeline completo en `main`
Después del merge corren los tres jobs: **Build y pruebas**, **Publicar imagen en ghcr.io** y **Despliegue a GitHub Pages**, todos en verde.

![Pipeline completo en main](03-pipeline-completo.png)

---

## Pruebas y contenedor

### 04. Pruebas y cobertura
Resultado de `npm test`: 14 pruebas pasando y la tabla de cobertura por encima de los umbrales exigidos (85 % en sentencias, funciones y líneas; 65 % en ramas).

![Pruebas y cobertura](04-cobertura-pruebas.png)

### 05. Imagen publicada en `ghcr.io`
La imagen construida por el pipeline, con las etiquetas `latest` y `sha-<commit>`, disponible en GitHub Container Registry.

![Imagen en ghcr.io](05-imagen-ghcr.png)

---

## Monitoreo y alertas

### 06. Prometheus recolectando métricas
En `/targets`, el target `app` aparece en **UP**: Prometheus lee las métricas de la aplicación cada 5 segundos.

![Targets de Prometheus](06-compose-prometheus-targets.png)

### 07. Alerta `ErroresDelServidor` en FIRING
Se provocó un error 500 a propósito en `/simular-error` y la alerta se activó.

![Alerta ErroresDelServidor](07-alerta-errores-firing.png)

### 08. Alerta `AppCaida` en FIRING
Se detuvo la aplicación con `docker compose stop app` y, tras unos 15 segundos, se activó la alerta de caída.

![Alerta AppCaida](08-alerta-app-caida-firing.png)

---

## Aplicación y logs

### 09. Aplicación funcionando
La lista de tareas en `http://localhost:3000`, con tareas creadas y completadas, guardadas en SQLite.

![Aplicación funcionando](09-app-funcionando.png)

### 10. Logs JSON
Salida de `docker compose logs app`: un registro por solicitud con método, ruta, estado y duración en milisegundos.

![Logs JSON de la aplicación](10-logs-json.png)

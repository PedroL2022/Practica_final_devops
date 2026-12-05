// Aplicación web: lista de tareas con SQLite + endpoints de salud y métricas.
const express = require('express');
const path = require('path');
const { createDb, repo } = require('./db');

const MAX_TITULO = 100;

function createApp(dbFile = ':memory:') {
  const app = express();
  const db = createDb(dbFile);
  app.locals.db = db; // expuesto para poder cerrar la conexión (tests, apagado limpio)
  const tareas = repo(db);
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  const metricas = { solicitudes: 0, errores: 0, inicio: Date.now() };

  // Registro (log) JSON de cada solicitud: base para el monitoreo.
  app.use((req, res, next) => {
    metricas.solicitudes++;
    const t0 = Date.now();
    res.on('finish', () => {
      if (res.statusCode >= 500) metricas.errores++;
      if (process.env.NODE_ENV !== 'test') console.log(JSON.stringify({ nivel: res.statusCode >= 500 ? 'error' : 'info', metodo: req.method, ruta: req.path, estado: res.statusCode, ms: Date.now() - t0 }));
    });
    next();
  });

  app.get('/health', (req, res) => res.json({ estado: 'ok' }));

  app.get('/metrics', (req, res) => res.json({
    solicitudes: metricas.solicitudes,
    errores: metricas.errores,
    tareas: tareas.contar(),
    segundosActivo: Math.round((Date.now() - metricas.inicio) / 1000)
  }));

  // Métricas en formato Prometheus (texto plano) para el monitoreo y las alertas.
  app.get('/metrics/prometheus', (req, res) => {
    res.type('text/plain; version=0.0.4').send([
      '# HELP app_http_requests_total Solicitudes HTTP recibidas.',
      '# TYPE app_http_requests_total counter',
      `app_http_requests_total ${metricas.solicitudes}`,
      '# HELP app_http_errors_total Respuestas con error de servidor (5xx).',
      '# TYPE app_http_errors_total counter',
      `app_http_errors_total ${metricas.errores}`,
      '# HELP app_tareas Tareas guardadas en la base de datos.',
      '# TYPE app_tareas gauge',
      `app_tareas ${tareas.contar()}`,
      '# HELP app_uptime_seconds Segundos desde que inició la aplicación.',
      '# TYPE app_uptime_seconds gauge',
      `app_uptime_seconds ${Math.round((Date.now() - metricas.inicio) / 1000)}`,
      ''
    ].join('\n'));
  });

  // Solo para demostrar las alertas: provoca un error 500 a propósito.
  if (process.env.SIMULAR_ERRORES === 'true') {
    app.get('/simular-error', () => { throw new Error('Error simulado para probar alertas'); });
  }

  app.get('/api/tareas', (req, res) => res.json(tareas.listar()));

  app.post('/api/tareas', (req, res) => {
    const titulo = (req.body && typeof req.body.titulo === 'string') ? req.body.titulo.trim() : '';
    if (!titulo) return res.status(400).json({ error: 'El título es obligatorio' });
    if (titulo.length > MAX_TITULO) return res.status(400).json({ error: `El título no puede superar ${MAX_TITULO} caracteres` });
    res.status(201).json(tareas.crear(titulo));
  });

  app.patch('/api/tareas/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!tareas.obtener(id)) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.json(tareas.alternar(id));
  });

  app.delete('/api/tareas/:id', (req, res) => {
    if (!tareas.borrar(Number(req.params.id))) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.status(204).end();
  });

  // Manejo de errores no controlados (cuenta como error en /metrics).
  app.use((err, req, res, next) => {
    console.error(JSON.stringify({ nivel: 'error', mensaje: err.message }));
    res.status(err.status || 500).json({ error: 'Error interno' });
  });

  return app;
}

module.exports = { createApp };

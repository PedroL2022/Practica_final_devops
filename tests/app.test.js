const request = require('supertest');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');

// ---------- Pruebas unitarias / de API (BD en memoria) ----------
describe('API de tareas', () => {
  let app;
  beforeEach(() => { app = createApp(); });

  test('GET /health responde ok', async () => {
    const r = await request(app).get('/health');
    expect(r.status).toBe(200);
    expect(r.body.estado).toBe('ok');
  });

  test('POST /api/tareas crea una tarea', async () => {
    const r = await request(app).post('/api/tareas').send({ titulo: 'Configurar pipeline' });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ id: 1, titulo: 'Configurar pipeline', completada: false });
  });

  test('POST /api/tareas sin título devuelve 400', async () => {
    const r = await request(app).post('/api/tareas').send({});
    expect(r.status).toBe(400);
  });

  test('POST /api/tareas con título demasiado largo devuelve 400', async () => {
    const r = await request(app).post('/api/tareas').send({ titulo: 'x'.repeat(101) });
    expect(r.status).toBe(400);
  });

  test('PATCH /api/tareas/:id alterna completada', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Escribir pruebas' });
    const r = await request(app).patch('/api/tareas/1');
    expect(r.body.completada).toBe(true);
  });

  test('PATCH de una tarea inexistente devuelve 404', async () => {
    const r = await request(app).patch('/api/tareas/99');
    expect(r.status).toBe(404);
  });

  test('DELETE /api/tareas/:id elimina la tarea', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Borrar' });
    const del = await request(app).delete('/api/tareas/1');
    expect(del.status).toBe(204);
    const lista = await request(app).get('/api/tareas');
    expect(lista.body).toHaveLength(0);
  });

  test('DELETE de una tarea inexistente devuelve 404', async () => {
    const r = await request(app).delete('/api/tareas/99');
    expect(r.status).toBe(404);
  });

  test('GET /metrics/prometheus expone métricas en formato Prometheus', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Medir' });
    const r = await request(app).get('/metrics/prometheus');
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toMatch(/text\/plain/);
    expect(r.text).toMatch(/app_tareas 1/);
    expect(r.text).toMatch(/# TYPE app_http_errors_total counter/);
  });

  test('/simular-error no existe si SIMULAR_ERRORES no está activo', async () => {
    const r = await request(app).get('/simular-error');
    expect(r.status).toBe(404);
  });

  test('con SIMULAR_ERRORES activo, un 500 suma al contador de errores', async () => {
    process.env.SIMULAR_ERRORES = 'true';
    const appErr = createApp();
    delete process.env.SIMULAR_ERRORES;
    const r = await request(appErr).get('/simular-error');
    expect(r.status).toBe(500);
    const m = await request(appErr).get('/metrics');
    expect(m.body.errores).toBe(1);
    appErr.locals.db.close();
  });

  test('GET /metrics cuenta solicitudes y tareas', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Medir' });
    const r = await request(app).get('/metrics');
    expect(r.body.tareas).toBe(1);
    expect(r.body.solicitudes).toBeGreaterThanOrEqual(2);
  });
});

// ---------- Pruebas de integración (SQLite real en archivo) ----------
describe('Integración con SQLite en archivo', () => {
  let dir, file, apps;
  const nuevaApp = () => { const a = createApp(file); apps.push(a); return a; };

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tareas-'));
    file = path.join(dir, 'test.db');
    apps = [];
  });
  afterEach(() => {
    // En Windows el archivo no se puede borrar mientras la BD siga abierta.
    apps.forEach(a => a.locals.db.close());
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  });

  test('los datos persisten al reiniciar la aplicación', async () => {
    const app1 = nuevaApp();
    await request(app1).post('/api/tareas').send({ titulo: 'Persistente' });

    const app2 = nuevaApp(); // "reinicio": nueva instancia, misma BD
    const r = await request(app2).get('/api/tareas');
    expect(r.body).toHaveLength(1);
    expect(r.body[0].titulo).toBe('Persistente');
  });

  test('flujo completo: crear, completar, listar y borrar', async () => {
    const app = nuevaApp();
    await request(app).post('/api/tareas').send({ titulo: 'Flujo' });
    await request(app).patch('/api/tareas/1');
    let lista = await request(app).get('/api/tareas');
    expect(lista.body[0]).toMatchObject({ titulo: 'Flujo', completada: true });
    await request(app).delete('/api/tareas/1');
    lista = await request(app).get('/api/tareas');
    expect(lista.body).toEqual([]);
  });
});

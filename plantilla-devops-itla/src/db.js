// Capa de datos: SQLite con better-sqlite3.
const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

function createDb(file = ':memory:') {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS tareas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      completada INTEGER NOT NULL DEFAULT 0
    )
  `);
  return db;
}

const aTarea = f => f && { id: f.id, titulo: f.titulo, completada: !!f.completada };

function repo(db) {
  return {
    listar: () => db.prepare('SELECT * FROM tareas ORDER BY id').all().map(aTarea),
    obtener: id => aTarea(db.prepare('SELECT * FROM tareas WHERE id = ?').get(id)),
    crear: titulo => {
      const r = db.prepare('INSERT INTO tareas (titulo) VALUES (?)').run(titulo);
      return aTarea(db.prepare('SELECT * FROM tareas WHERE id = ?').get(r.lastInsertRowid));
    },
    alternar: id => {
      db.prepare('UPDATE tareas SET completada = 1 - completada WHERE id = ?').run(id);
      return aTarea(db.prepare('SELECT * FROM tareas WHERE id = ?').get(id));
    },
    borrar: id => db.prepare('DELETE FROM tareas WHERE id = ?').run(id).changes > 0,
    contar: () => db.prepare('SELECT COUNT(*) AS n FROM tareas').get().n
  };
}

module.exports = { createDb, repo };

const { createApp } = require('./app');
const PORT = process.env.PORT || 3000;
const DB_FILE = process.env.DB_FILE || './data/tareas.db';
createApp(DB_FILE).listen(PORT, () => console.log(`Servidor escuchando en http://localhost:${PORT} (BD: ${DB_FILE})`));

# Imagen de producción (Debian slim: better-sqlite3 trae binarios precompilados)
FROM node:20-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY public ./public
# Carpeta de la base de datos (se monta como volumen para persistir)
RUN mkdir -p /app/data && chown -R node:node /app/data
ENV PORT=3000 DB_FILE=/app/data/tareas.db
VOLUME /app/data
EXPOSE 3000
USER node
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/server.js"]

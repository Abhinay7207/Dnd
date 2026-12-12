import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..');
const projectRoot = path.resolve(serverRoot, '..');

const port = Number(process.env.PORT || 3001);
const hasPostgres = Boolean(process.env.POSTGRES_URL || process.env.DATABASE_URL);
const dbPath = hasPostgres
  ? undefined
  : process.env.CARLS_DB_PATH || path.join(serverRoot, 'data', 'carls-dnd.db');
const uploadsDir = process.env.CARLS_UPLOADS_DIR || path.join(serverRoot, 'uploads');
const clientDistDir = path.join(projectRoot, 'client', 'dist');

const app = createApp({ dbPath, uploadsDir, clientDistDir });

const server = app.listen(port, () => {
  console.log(`Carl's D&D server listening on http://localhost:${port}`);
});

function shutdown() {
  try {
    app.locals.closeStreams?.();
  } catch {
    // ignore
  }
  server.close(() => {
    try {
      app.locals.store?.close?.();
    } catch {
      // ignore
    }
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

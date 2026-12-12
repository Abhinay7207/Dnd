import path from 'node:path';
import os from 'node:os';
import { createApp } from '../server/src/app.js';

const hasPostgres = Boolean(process.env.POSTGRES_URL || process.env.DATABASE_URL);
const fallbackDbPath = hasPostgres ? undefined : path.join(os.tmpdir(), 'carls-dnd-vercel.db');

const app = createApp({
  dbPath: fallbackDbPath,
  uploadsDir: path.join(os.tmpdir(), 'carls-dnd-uploads'),
});

export default app;

import * as http from 'node:http';
import * as path from 'node:path';
import { MultiDatabaseEngine } from './core/multi-engine.ts';
import { handleMultiDbRequest } from './server/multi-router.ts';
import { serveStatic } from './server/static.ts';
import { loadEnv } from './core/env.ts';

// 1. Cargar variables de entorno (Zero-Dependency)
loadEnv();

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR 
  ? path.resolve(process.cwd(), process.env.DATA_DIR) 
  : path.resolve(process.cwd(), 'data');
const PUBLIC_DIR = path.resolve(process.cwd(), 'front/api');

async function bootstrap() {
  // 2. Inicializar el Motor Multi-Base de Datos
  const multiEngine = new MultiDatabaseEngine(DATA_DIR);
  await multiEngine.init();
  
  console.log(`[Storage] Data directory: ${DATA_DIR}`);
  console.log(`[Storage] Available databases: ${multiEngine.listDatabases().join(', ')}`);

  // 3. Levantar servidor HTTP nativo
  const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    
    // Servir archivos estáticos (frontend)
    if (!url.pathname.startsWith('/api')) {
      return serveStatic(req, res, PUBLIC_DIR);
    }

    // API REST
    handleMultiDbRequest(req, res, multiEngine);
  });

  server.listen(PORT, () => {
    console.log(`[Server] REST API listening on http://localhost:${PORT}/api/`);
    console.log(`[Server] Documentation UI: http://localhost:${PORT}/`);
    console.log(`[Server] Endpoints:`);
    console.log(`         GET  /api/databases - List available databases`);
    console.log(`         *    /api/{collection} - Default database`);
    console.log(`         *    /api/db/{dbName}/{collection} - Specific database`);
  });
}

bootstrap().catch(console.error);

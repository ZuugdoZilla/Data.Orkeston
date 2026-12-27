import { IncomingMessage, ServerResponse } from 'node:http';
import { MultiDatabaseEngine } from '../core/multi-engine.ts';
import { parseBody, sendJson, parseQuery } from './utils.ts';
import { randomUUID } from 'node:crypto';

export const handleMultiDbRequest = async (
  req: IncomingMessage, 
  res: ServerResponse, 
  multiEngine: MultiDatabaseEngine
) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    const method = req.method;
    const pathParts = url.pathname.split('/').filter(Boolean);

    // Ruta: /api/databases - Listar bases de datos con sus colecciones
    if (pathParts[0] === 'api' && pathParts[1] === 'databases' && !pathParts[2]) {
      if (method === 'GET') {
        const databasesInfo = await multiEngine.getDatabasesWithCollections();
        return sendJson(res, 200, {
          databases: databasesInfo,
          usage: {
            default: '/api/{collection}',
            specific: '/api/db/{dbName}/{collection}'
          }
        });
      }
    }

    // Ruta: /api/reload - Recargar todas las bases de datos (hot reload)
    if (pathParts[0] === 'api' && pathParts[1] === 'reload' && !pathParts[2]) {
      if (method === 'POST' || method === 'GET') {
        const result = await multiEngine.reload();
        return sendJson(res, 200, {
          success: true,
          message: 'Databases reloaded',
          ...result
        });
      }
    }

    // Ruta especial: Búsqueda Global
    // GET /api/_search?q=texto&collections=col1,col2
    if (pathParts[0] === 'api' && pathParts[1] === '_search' && method === 'GET') {
      const query = url.searchParams.get('q');
      if (!query) {
        return sendJson(res, 400, { error: 'Missing query parameter: q' });
      }
      
      const collectionsParam = url.searchParams.get('collections');
      const collections = collectionsParam 
        ? collectionsParam.split(',').map(c => c.trim())
        : undefined;
      
      const results = multiEngine.searchGlobal(query, collections);
      return sendJson(res, 200, {
        query,
        results,
        totalMatches: results.reduce((sum, r) => sum + r.total, 0),
      });
    }

    // Ruta especial: Stats de una colección en una BD específica
    // GET /api/_stats/{dbName}/{collection}
    if (pathParts[0] === 'api' && pathParts[1] === '_stats' && pathParts.length >= 3) {
      const dbName = pathParts[2];
      const collection = pathParts[3];
      
      const engine = multiEngine.getDatabase(dbName);
      if (!engine) {
        return sendJson(res, 404, { 
          error: `Database '${dbName}' not found`,
          available: multiEngine.listDatabases()
        });
      }
      
      if (method === 'GET') {
        const stats = engine.getCollectionStats(collection);
        return sendJson(res, 200, stats);
      }
    }

    // Rutas: /api/db/{dbName}/{collection}/:id
    if (pathParts[0] === 'api' && pathParts[1] === 'db' && pathParts.length >= 3) {
      const dbName = pathParts[2];
      const collection = pathParts[3];
      const id = pathParts[4];

      const engine = multiEngine.getDatabase(dbName);
      if (!engine) {
        return sendJson(res, 404, { 
          error: `Database '${dbName}' not found`,
          available: multiEngine.listDatabases()
        });
      }

      if (!collection) {
        // Listar colecciones de esta DB con conteo
        if (method === 'GET') {
          const collections = await engine.getCollectionsInfo();
          return sendJson(res, 200, { collections });
        }
      }

      return handleCrud(req, res, engine, collection, id, url.searchParams, method!);
    }

    // Rutas por defecto: /api/{collection}/:id (usa DB por defecto)
    if (pathParts[0] === 'api' && pathParts.length >= 2) {
      const collection = pathParts[1];
      const id = pathParts[2];

      // Usar la base de datos por defecto
      const engine = multiEngine.getDefaultDatabase();
      if (!engine) {
        return sendJson(res, 500, { error: 'No default database configured' });
      }

      return handleCrud(req, res, engine, collection, id, url.searchParams, method!);
    }

    return sendJson(res, 404, { 
      error: 'Not Found',
      endpoints: {
        databases: 'GET /api/databases',
        default: '/api/{collection}/:id',
        specific: '/api/db/{dbName}/{collection}/:id'
      }
    });

  } catch (error: any) {
    console.error(error);
    sendJson(res, 500, { error: 'Internal Server Error', message: error.message });
  }
};

// Handler CRUD genérico
const handleCrud = async (
  req: IncomingMessage,
  res: ServerResponse,
  engine: any,
  collection: string,
  id: string | undefined,
  searchParams: URLSearchParams,
  method: string
) => {
  // GET
  if (method === 'GET') {
    if (id) {
      const item = engine.getById(collection, id);
      return item ? sendJson(res, 200, item) : sendJson(res, 404, { error: 'Not Found' });
    } else {
      const items = engine.getCollection(collection);
      const filtered = parseQuery(searchParams, items);
      return sendJson(res, 200, filtered);
    }
  }

  // POST - Siempre genera nuevo UUID (ignora id del body)
  if (method === 'POST') {
    const body = await parseBody(req);
    // Eliminar id existente y asignar nuevo UUID
    delete body.id;
    body.id = randomUUID();
    const newItem = await engine.insert(collection, body);
    return sendJson(res, 201, newItem);
  }

  // PUT (Replace)
  if (method === 'PUT' && id) {
    const body = await parseBody(req);
    const updated = await engine.update(collection, id, body, true);
    return updated ? sendJson(res, 200, updated) : sendJson(res, 404, { error: 'Not Found' });
  }

  // PATCH (Update parcial)
  if (method === 'PATCH' && id) {
    const body = await parseBody(req);
    const updated = await engine.update(collection, id, body, false);
    return updated ? sendJson(res, 200, updated) : sendJson(res, 404, { error: 'Not Found' });
  }

  // DELETE
  if (method === 'DELETE' && id) {
    const deleted = await engine.remove(collection, id);
    return deleted ? sendJson(res, 204, null) : sendJson(res, 404, { error: 'Not Found' });
  }

  return sendJson(res, 405, { error: 'Method Not Allowed' });
};

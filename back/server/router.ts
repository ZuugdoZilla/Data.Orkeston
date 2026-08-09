import { IncomingMessage, ServerResponse } from 'node:http';
import { JsonEngine } from '../core/engine.ts';
import { parseSearchParams } from '../core/search.ts';
import { parseBody, sendJson } from './utils.ts';

export const handleRequest = async (req: IncomingMessage, res: ServerResponse, engine: JsonEngine) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    const method = req.method;
    const pathParts = url.pathname.split('/').filter(Boolean);

    // Rutas Base: /api/collection/:id
    if (pathParts[0] !== 'api' || pathParts.length < 2) {
      return sendJson(res, 404, { error: 'Not Found. Try /api/:collection' });
    }

    const collection = pathParts[1];
    const id = pathParts[2]; // Puede ser undefined

    // ============================================
    // Ruta especial: Búsqueda Global
    // GET /api/_search?q=texto&collections=col1,col2
    // ============================================
    if (collection === '_search' && method === 'GET') {
      const query = url.searchParams.get('q');
      if (!query) {
        return sendJson(res, 400, { error: 'Missing query parameter: q' });
      }
      
      const collectionsParam = url.searchParams.get('collections');
      const collections = collectionsParam 
        ? collectionsParam.split(',').map(c => c.trim())
        : undefined;
      
      const results = engine.searchGlobal(query, collections);
      return sendJson(res, 200, {
        query,
        results,
        totalMatches: results.reduce((sum, r) => sum + r.total, 0),
      });
    }

    // ============================================
    // Ruta especial: Lista de colecciones
    // GET /api/_collections
    // ============================================
    if (collection === '_collections' && method === 'GET') {
      return sendJson(res, 200, engine.getCollectionsInfo());
    }

    // ============================================
    // Ruta especial: Stats de una colección
    // GET /api/_stats/:collection
    // ============================================
    if (collection === '_stats' && id && method === 'GET') {
      const stats = engine.getCollectionStats(id);
      return sendJson(res, 200, stats);
    }

    // GET
    if (method === 'GET') {
      if (id) {
        const item = engine.getById(collection, id);
        return item ? sendJson(res, 200, item) : sendJson(res, 404, { error: 'Not Found' });
      } else {
        // Usar el nuevo sistema de búsqueda avanzada
        const searchOptions = parseSearchParams(url.searchParams);
        const result = engine.search(collection, searchOptions);
        
        // Si hay paginación activa, devolver metadata
        if (searchOptions.page && searchOptions.page > 0) {
          return sendJson(res, 200, result);
        }
        
        // Compatibilidad: si no hay paginación, devolver solo los datos
        return sendJson(res, 200, result.data);
      }
    }

    // POST
    if (method === 'POST') {
      const body = await parseBody(req);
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

    // Method Not Allowed
    return sendJson(res, 405, { error: 'Method Not Allowed' });

  } catch (error: any) {
    console.error(error);
    sendJson(res, 500, { error: 'Internal Server Error' });
  }
};

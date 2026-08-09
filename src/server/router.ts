import { IncomingMessage, ServerResponse } from 'node:http';
import { JsonEngine } from '../core/engine.ts';
import { parseBody, sendJson, parseQuery } from './utils.ts';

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

    // GET
    if (method === 'GET') {
      if (id) {
        const item = engine.getById(collection, id);
        return item ? sendJson(res, 200, item) : sendJson(res, 404, { error: 'Not Found' });
      } else {
        const items = engine.getCollection(collection);
        const filtered = parseQuery(url.searchParams, items);
        return sendJson(res, 200, filtered);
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

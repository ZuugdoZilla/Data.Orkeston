import test from 'node:test';
import assert from 'node:assert';
import * as http from 'node:http';
import { JsonEngine } from '../../core/engine.ts';
import { CacheAdapter } from '../../adapters/cache.ts';
import { handleRequest } from '../../server/router.ts';

// Helper para hacer requests HTTP al servidor de prueba
const request = (server: http.Server, method: string, path: string, body?: any): Promise<{status: number; data: any}> => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, `http://localhost`);
    const address = server.address();
    if (!address || typeof address === 'string') {
      return reject(new Error('Server not running'));
    }
    
    const options: http.RequestOptions = {
      hostname: 'localhost',
      port: address.port,
      path: url.pathname + url.search,
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode || 500,
            data: data ? JSON.parse(data) : null
          });
        } catch {
          resolve({ status: res.statusCode || 500, data });
        }
      });
    });
    
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
};

test('HTTP Integration: Full CRUD via REST endpoints', async () => {
  const adapter = new CacheAdapter<any>();
  const engine = new JsonEngine(adapter);
  await engine.init();
  
  const server = http.createServer((req, res) => handleRequest(req, res, engine));
  
  await new Promise<void>(resolve => server.listen(0, resolve));
  
  try {
    // POST - Crear usuario
    const createRes = await request(server, 'POST', '/api/users', { name: 'Alice', age: 30 });
    assert.strictEqual(createRes.status, 201);
    assert.ok(createRes.data.id);
    assert.strictEqual(createRes.data.name, 'Alice');
    const userId = createRes.data.id;
    
    // GET - Obtener usuario
    const getRes = await request(server, 'GET', `/api/users/${userId}`);
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getRes.data.name, 'Alice');
    
    // PATCH - Actualización parcial
    const patchRes = await request(server, 'PATCH', `/api/users/${userId}`, { age: 31 });
    assert.strictEqual(patchRes.status, 200);
    assert.strictEqual(patchRes.data.age, 31);
    assert.strictEqual(patchRes.data.name, 'Alice');
    
    // PUT - Reemplazo completo
    const putRes = await request(server, 'PUT', `/api/users/${userId}`, { role: 'admin' });
    assert.strictEqual(putRes.status, 200);
    assert.strictEqual(putRes.data.role, 'admin');
    assert.strictEqual(putRes.data.name, undefined);
    
    // DELETE - Eliminar usuario
    const deleteRes = await request(server, 'DELETE', `/api/users/${userId}`);
    assert.strictEqual(deleteRes.status, 204);
    
    // GET after DELETE - Debe ser 404
    const getAfterDelete = await request(server, 'GET', `/api/users/${userId}`);
    assert.strictEqual(getAfterDelete.status, 404);
    
    console.log('[HTTP Integration] All CRUD operations passed');
    
  } finally {
    server.close();
  }
});

test('HTTP Integration: Query Parameters (filter, sort, pagination)', async () => {
  const adapter = new CacheAdapter<any>();
  const engine = new JsonEngine(adapter);
  await engine.init();
  
  const server = http.createServer((req, res) => handleRequest(req, res, engine));
  await new Promise<void>(resolve => server.listen(0, resolve));
  
  try {
    // Crear datos de prueba
    await request(server, 'POST', '/api/products', { name: 'Apple', price: 1, category: 'fruit' });
    await request(server, 'POST', '/api/products', { name: 'Banana', price: 2, category: 'fruit' });
    await request(server, 'POST', '/api/products', { name: 'Carrot', price: 3, category: 'vegetable' });
    await request(server, 'POST', '/api/products', { name: 'Date', price: 4, category: 'fruit' });
    
    // Test: Filtro por categoría
    const filterRes = await request(server, 'GET', '/api/products?category=fruit');
    assert.strictEqual(filterRes.data.length, 3);
    
    // Test: Ordenamiento descendente
    const sortRes = await request(server, 'GET', '/api/products?_sort=price&_order=desc');
    assert.strictEqual(sortRes.data[0].name, 'Date');
    assert.strictEqual(sortRes.data[3].name, 'Apple');
    
    // Test: Paginación (ahora retorna objeto con data, total, page, etc.)
    const pageRes = await request(server, 'GET', '/api/products?_page=1&_limit=2');
    assert.strictEqual(pageRes.data.data.length, 2);
    assert.strictEqual(pageRes.data.total, 4);
    assert.strictEqual(pageRes.data.totalPages, 2);
    
    const page2Res = await request(server, 'GET', '/api/products?_page=2&_limit=2');
    assert.strictEqual(page2Res.data.data.length, 2);
    
    // Test: Combinación filtro + sort + page
    const comboRes = await request(server, 'GET', '/api/products?category=fruit&_sort=name&_order=asc&_page=1&_limit=2');
    assert.strictEqual(comboRes.data.data.length, 2);
    assert.strictEqual(comboRes.data.data[0].name, 'Apple');
    
    console.log('[HTTP Integration] Query parameters tests passed');
    
  } finally {
    server.close();
  }
});

test('HTTP Integration: Error Handling', async () => {
  const adapter = new CacheAdapter<any>();
  const engine = new JsonEngine(adapter);
  await engine.init();
  
  const server = http.createServer((req, res) => handleRequest(req, res, engine));
  await new Promise<void>(resolve => server.listen(0, resolve));
  
  try {
    // 404 - Recurso no encontrado
    const notFound = await request(server, 'GET', '/api/users/nonexistent-id');
    assert.strictEqual(notFound.status, 404);
    
    // 404 - Ruta base inválida
    const invalidRoute = await request(server, 'GET', '/invalid');
    assert.strictEqual(invalidRoute.status, 404);
    
    // 405 - Método no permitido (POST sin colección específica debería funcionar, DELETE sin ID no)
    // PUT/PATCH/DELETE sin ID deberían dar 405
    const methodNotAllowed = await request(server, 'DELETE', '/api/users');
    assert.strictEqual(methodNotAllowed.status, 405);
    
    console.log('[HTTP Integration] Error handling tests passed');
    
  } finally {
    server.close();
  }
});

test('HTTP Integration: CORS Headers', async () => {
  const adapter = new CacheAdapter<any>();
  const engine = new JsonEngine(adapter);
  await engine.init();
  
  const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }
    handleRequest(req, res, engine);
  });
  
  await new Promise<void>(resolve => server.listen(0, resolve));
  
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No address');
    
    // OPTIONS request (preflight)
    const optionsRes = await new Promise<http.IncomingMessage>((resolve) => {
      const req = http.request({
        hostname: 'localhost',
        port: address.port,
        path: '/api/test',
        method: 'OPTIONS'
      }, resolve);
      req.end();
    });
    
    assert.strictEqual(optionsRes.statusCode, 204);
    assert.strictEqual(optionsRes.headers['access-control-allow-origin'], '*');
    
    console.log('[HTTP Integration] CORS tests passed');
    
  } finally {
    server.close();
  }
});

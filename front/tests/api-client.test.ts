/**
 * Tests de integración para el cliente API del frontend
 * Simula el comportamiento del cliente fetch
 */
import test from 'node:test';
import assert from 'node:assert';

// ============================================
// Cliente API (simulación de app.js)
// ============================================

class ApiClient {
  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
    this.lastRequest = null;
    this.mockResponses = new Map();
  }

  /**
   * Configura respuestas mock para testing
   */
  setMockResponse(path, response, status = 200) {
    this.mockResponses.set(path, { response, status });
  }

  /**
   * Construye la URL completa
   */
  buildUrl(path, params = {}) {
    let url = this.baseUrl + path;
    const queryString = Object.entries(params)
      .filter(([_, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    
    if (queryString) {
      url += '?' + queryString;
    }
    return url;
  }

  /**
   * Realiza una petición (mockeable)
   */
  async request(method, path, options = {}) {
    const { params = {}, body = null, headers = {} } = options;
    const url = this.buildUrl(path, params);
    
    this.lastRequest = {
      method,
      url,
      path,
      params,
      body,
      headers,
      timestamp: Date.now()
    };

    // Si hay mock, usarlo
    const mockKey = `${method}:${path}`;
    const simpleMockKey = path;
    const mock = this.mockResponses.get(mockKey) || this.mockResponses.get(simpleMockKey);
    
    if (mock) {
      return {
        ok: mock.status >= 200 && mock.status < 300,
        status: mock.status,
        data: mock.response
      };
    }

    throw new Error('No mock configured for: ' + mockKey);
  }

  // Métodos convenientes
  async get(path, params) {
    return this.request('GET', path, { params });
  }

  async post(path, body) {
    return this.request('POST', path, { body, headers: { 'Content-Type': 'application/json' } });
  }

  async put(path, body) {
    return this.request('PUT', path, { body, headers: { 'Content-Type': 'application/json' } });
  }

  async patch(path, body) {
    return this.request('PATCH', path, { body, headers: { 'Content-Type': 'application/json' } });
  }

  async delete(path) {
    return this.request('DELETE', path);
  }

  // API específica
  async getDatabases() {
    return this.get('/api/databases');
  }

  async getCollection(collection, params) {
    return this.get(`/api/${collection}`, params);
  }

  async getItem(collection, id) {
    return this.get(`/api/${collection}/${id}`);
  }

  async createItem(collection, data) {
    return this.post(`/api/${collection}`, data);
  }

  async updateItem(collection, id, data, replace = false) {
    if (replace) {
      return this.put(`/api/${collection}/${id}`, data);
    }
    return this.patch(`/api/${collection}/${id}`, data);
  }

  async deleteItem(collection, id) {
    return this.delete(`/api/${collection}/${id}`);
  }

  async search(query, collections) {
    const params = { q: query };
    if (collections) {
      params.collections = collections.join(',');
    }
    return this.get('/api/_search', params);
  }
}

// ============================================
// Tests
// ============================================

test('ApiClient: debe construir URLs correctamente', () => {
  const client = new ApiClient('http://localhost:3000');
  
  assert.strictEqual(
    client.buildUrl('/api/users'),
    'http://localhost:3000/api/users'
  );
  
  assert.strictEqual(
    client.buildUrl('/api/users', { _page: 1, _limit: 10 }),
    'http://localhost:3000/api/users?_page=1&_limit=10'
  );
});

test('ApiClient: debe omitir params vacíos en URL', () => {
  const client = new ApiClient();
  const url = client.buildUrl('/api/users', { 
    _page: 1, 
    empty: '', 
    nullVal: null,
    undefined: undefined 
  });
  
  assert.ok(url.includes('_page=1'));
  assert.ok(!url.includes('empty'));
  assert.ok(!url.includes('nullVal'));
});

test('ApiClient: debe registrar la última petición', async () => {
  const client = new ApiClient();
  client.setMockResponse('/api/users', []);
  
  await client.get('/api/users', { _page: 1 });
  
  assert.strictEqual(client.lastRequest.method, 'GET');
  assert.strictEqual(client.lastRequest.path, '/api/users');
  assert.deepStrictEqual(client.lastRequest.params, { _page: 1 });
});

test('ApiClient: getDatabases debe hacer GET a /api/databases', async () => {
  const client = new ApiClient();
  const mockData = {
    databases: [
      { name: 'db_test', collections: [{ name: 'users', count: 5 }] }
    ]
  };
  client.setMockResponse('/api/databases', mockData);
  
  const result = await client.getDatabases();
  
  assert.strictEqual(result.ok, true);
  assert.deepStrictEqual(result.data, mockData);
});

test('ApiClient: getCollection debe soportar parámetros de búsqueda', async () => {
  const client = new ApiClient();
  client.setMockResponse('/api/users', []);
  
  await client.getCollection('users', { 
    _page: 2, 
    _limit: 20,
    _sort: 'name',
    _order: 'desc',
    status: 'active'
  });
  
  const url = client.lastRequest.url;
  assert.ok(url.includes('_page=2'));
  assert.ok(url.includes('_limit=20'));
  assert.ok(url.includes('_sort=name'));
  assert.ok(url.includes('_order=desc'));
  assert.ok(url.includes('status=active'));
});

test('ApiClient: createItem debe hacer POST', async () => {
  const client = new ApiClient();
  const newItem = { name: 'Test', email: 'test@test.com' };
  const createdItem = { id: 'uuid-123', ...newItem };
  client.setMockResponse('POST:/api/users', createdItem, 201);
  
  const result = await client.createItem('users', newItem);
  
  assert.strictEqual(client.lastRequest.method, 'POST');
  assert.strictEqual(result.status, 201);
  assert.deepStrictEqual(result.data, createdItem);
});

test('ApiClient: updateItem con replace=true debe usar PUT', async () => {
  const client = new ApiClient();
  client.setMockResponse('PUT:/api/users/123', { id: '123', name: 'Updated' });
  
  await client.updateItem('users', '123', { name: 'Updated' }, true);
  
  assert.strictEqual(client.lastRequest.method, 'PUT');
});

test('ApiClient: updateItem con replace=false debe usar PATCH', async () => {
  const client = new ApiClient();
  client.setMockResponse('PATCH:/api/users/123', { id: '123', name: 'Updated' });
  
  await client.updateItem('users', '123', { name: 'Updated' }, false);
  
  assert.strictEqual(client.lastRequest.method, 'PATCH');
});

test('ApiClient: deleteItem debe hacer DELETE', async () => {
  const client = new ApiClient();
  client.setMockResponse('DELETE:/api/users/123', null, 204);
  
  const result = await client.deleteItem('users', '123');
  
  assert.strictEqual(client.lastRequest.method, 'DELETE');
  assert.strictEqual(result.status, 204);
});

test('ApiClient: search debe construir URL con query', async () => {
  const client = new ApiClient();
  client.setMockResponse('/api/_search', { query: 'test', results: [], totalMatches: 0 });
  
  await client.search('test');
  
  assert.ok(client.lastRequest.url.includes('q=test'));
});

test('ApiClient: search debe incluir colecciones si se especifican', async () => {
  const client = new ApiClient();
  client.setMockResponse('/api/_search', { query: 'test', results: [], totalMatches: 0 });
  
  await client.search('test', ['users', 'orders']);
  
  assert.ok(client.lastRequest.url.includes('collections=users%2Corders'));
});

test('ApiClient: debe manejar respuestas de error', async () => {
  const client = new ApiClient();
  client.setMockResponse('/api/users/invalid', { error: 'Not Found' }, 404);
  
  const result = await client.getItem('users', 'invalid');
  
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.status, 404);
});

test('ApiClient: debe lanzar error si no hay mock configurado', async () => {
  const client = new ApiClient();
  
  await assert.rejects(
    async () => await client.get('/api/unknown'),
    /No mock configured/
  );
});

// ============================================
// Tests de flujos completos
// ============================================

test('Flujo: CRUD completo de un item', async () => {
  const client = new ApiClient();
  
  // 1. Crear
  const createData = { name: 'Test User', email: 'test@test.com' };
  const createdItem = { id: 'new-uuid', ...createData };
  client.setMockResponse('POST:/api/users', createdItem, 201);
  
  const createResult = await client.createItem('users', createData);
  assert.strictEqual(createResult.status, 201);
  assert.strictEqual(createResult.data.id, 'new-uuid');
  
  // 2. Leer
  client.setMockResponse('/api/users/new-uuid', createdItem);
  const readResult = await client.getItem('users', 'new-uuid');
  assert.strictEqual(readResult.ok, true);
  assert.strictEqual(readResult.data.name, 'Test User');
  
  // 3. Actualizar
  const updatedItem = { ...createdItem, name: 'Updated User' };
  client.setMockResponse('PATCH:/api/users/new-uuid', updatedItem);
  const updateResult = await client.updateItem('users', 'new-uuid', { name: 'Updated User' });
  assert.strictEqual(updateResult.data.name, 'Updated User');
  
  // 4. Eliminar
  client.setMockResponse('DELETE:/api/users/new-uuid', null, 204);
  const deleteResult = await client.deleteItem('users', 'new-uuid');
  assert.strictEqual(deleteResult.status, 204);
});

test('Flujo: Búsqueda con paginación', async () => {
  const client = new ApiClient();
  
  // Página 1
  const page1Data = {
    data: [{ id: '1' }, { id: '2' }],
    total: 5,
    page: 1,
    limit: 2,
    totalPages: 3
  };
  client.setMockResponse('/api/users', page1Data);
  
  const page1 = await client.getCollection('users', { _page: 1, _limit: 2 });
  assert.strictEqual(page1.data.data.length, 2);
  assert.strictEqual(page1.data.totalPages, 3);
  
  // Página 2
  const page2Data = { ...page1Data, page: 2, data: [{ id: '3' }, { id: '4' }] };
  client.setMockResponse('/api/users', page2Data);
  
  const page2 = await client.getCollection('users', { _page: 2, _limit: 2 });
  assert.strictEqual(page2.data.page, 2);
});

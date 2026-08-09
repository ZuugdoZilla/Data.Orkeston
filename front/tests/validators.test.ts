/**
 * Tests de validación de datos del frontend
 */
import test from 'node:test';
import assert from 'node:assert';

// ============================================
// Validadores de datos
// ============================================

/**
 * Valida estructura de respuesta de /api/databases
 */
function validateDatabasesResponse(data) {
  const errors = [];
  
  if (!data || typeof data !== 'object') {
    errors.push('La respuesta debe ser un objeto');
    return { valid: false, errors };
  }
  
  if (!Array.isArray(data.databases)) {
    errors.push('databases debe ser un array');
    return { valid: false, errors };
  }
  
  for (let i = 0; i < data.databases.length; i++) {
    const db = data.databases[i];
    
    if (typeof db.name !== 'string') {
      errors.push(`databases[${i}].name debe ser string`);
    }
    
    if (!Array.isArray(db.collections)) {
      errors.push(`databases[${i}].collections debe ser un array`);
    } else {
      for (let j = 0; j < db.collections.length; j++) {
        const col = db.collections[j];
        if (typeof col.name !== 'string') {
          errors.push(`databases[${i}].collections[${j}].name debe ser string`);
        }
        if (typeof col.count !== 'number') {
          errors.push(`databases[${i}].collections[${j}].count debe ser number`);
        }
      }
    }
  }
  
  return { valid: errors.length === 0, errors };
}

/**
 * Valida estructura de item de colección
 */
function validateCollectionItem(item) {
  const errors = [];
  
  if (!item || typeof item !== 'object') {
    errors.push('El item debe ser un objeto');
    return { valid: false, errors };
  }
  
  if (typeof item.id !== 'string') {
    errors.push('id debe ser un string');
  }
  
  // UUID format check (simplified)
  if (item.id && !/^[a-f0-9-]{36}$/i.test(item.id)) {
    errors.push('id debe tener formato UUID');
  }
  
  return { valid: errors.length === 0, errors };
}

/**
 * Valida respuesta paginada
 */
function validatePaginatedResponse(data) {
  const errors = [];
  
  if (!data || typeof data !== 'object') {
    errors.push('La respuesta debe ser un objeto');
    return { valid: false, errors };
  }
  
  if (!Array.isArray(data.data)) {
    errors.push('data debe ser un array');
  }
  
  if (typeof data.total !== 'number') {
    errors.push('total debe ser un number');
  }
  
  if (typeof data.page !== 'number') {
    errors.push('page debe ser un number');
  }
  
  if (typeof data.limit !== 'number') {
    errors.push('limit debe ser un number');
  }
  
  if (typeof data.totalPages !== 'number') {
    errors.push('totalPages debe ser un number');
  }
  
  // Validar coherencia
  if (data.total !== undefined && data.limit !== undefined && data.totalPages !== undefined) {
    const expectedPages = Math.ceil(data.total / data.limit);
    if (data.totalPages !== expectedPages && data.total > 0) {
      errors.push(`totalPages (${data.totalPages}) no coincide con el cálculo (${expectedPages})`);
    }
  }
  
  return { valid: errors.length === 0, errors };
}

/**
 * Valida respuesta de búsqueda global
 */
function validateSearchResponse(data) {
  const errors = [];
  
  if (!data || typeof data !== 'object') {
    errors.push('La respuesta debe ser un objeto');
    return { valid: false, errors };
  }
  
  if (typeof data.query !== 'string') {
    errors.push('query debe ser un string');
  }
  
  if (!Array.isArray(data.results)) {
    errors.push('results debe ser un array');
  } else {
    for (let i = 0; i < data.results.length; i++) {
      const result = data.results[i];
      if (typeof result.collection !== 'string') {
        errors.push(`results[${i}].collection debe ser string`);
      }
      if (!Array.isArray(result.matches)) {
        errors.push(`results[${i}].matches debe ser un array`);
      }
      if (typeof result.total !== 'number') {
        errors.push(`results[${i}].total debe ser number`);
      }
    }
  }
  
  if (typeof data.totalMatches !== 'number') {
    errors.push('totalMatches debe ser un number');
  }
  
  return { valid: errors.length === 0, errors };
}

/**
 * Valida que el body del request sea JSON válido para POST/PUT/PATCH
 */
function validateRequestBody(body, method) {
  const errors = [];
  
  // GET y DELETE no necesitan body
  if (method === 'GET' || method === 'DELETE') {
    return { valid: true, errors };
  }
  
  // POST, PUT, PATCH necesitan JSON válido
  if (!body || body.trim() === '') {
    if (method === 'POST') {
      errors.push('POST requiere un body');
    }
    return { valid: errors.length === 0, errors };
  }
  
  try {
    const parsed = JSON.parse(body);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      errors.push('El body debe ser un objeto JSON');
    }
  } catch (e) {
    errors.push('JSON inválido: ' + e.message);
  }
  
  return { valid: errors.length === 0, errors };
}

// ============================================
// Tests
// ============================================

test('validateDatabasesResponse: debe validar respuesta correcta', () => {
  const validResponse = {
    databases: [
      {
        name: 'db_Test',
        collections: [
          { name: 'users', count: 10 },
          { name: 'products', count: 5 }
        ]
      }
    ],
    usage: {}
  };
  
  const result = validateDatabasesResponse(validResponse);
  assert.strictEqual(result.valid, true);
  assert.strictEqual(result.errors.length, 0);
});

test('validateDatabasesResponse: debe detectar databases no array', () => {
  const result = validateDatabasesResponse({ databases: 'not array' });
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some(e => e.includes('array')));
});

test('validateDatabasesResponse: debe detectar collection sin count', () => {
  const response = {
    databases: [
      { name: 'db', collections: [{ name: 'users' }] } // falta count
    ]
  };
  
  const result = validateDatabasesResponse(response);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some(e => e.includes('count')));
});

test('validateCollectionItem: debe validar item con UUID válido', () => {
  const item = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Test Item'
  };
  
  const result = validateCollectionItem(item);
  assert.strictEqual(result.valid, true);
});

test('validateCollectionItem: debe detectar id con formato inválido', () => {
  const item = { id: 'invalid-id', name: 'Test' };
  const result = validateCollectionItem(item);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some(e => e.includes('UUID')));
});

test('validateCollectionItem: debe detectar item sin id', () => {
  const item = { name: 'Test' };
  const result = validateCollectionItem(item);
  assert.strictEqual(result.valid, false);
});

test('validatePaginatedResponse: debe validar respuesta paginada correcta', () => {
  const response = {
    data: [{ id: '1' }, { id: '2' }],
    total: 50,
    page: 1,
    limit: 10,
    totalPages: 5
  };
  
  const result = validatePaginatedResponse(response);
  assert.strictEqual(result.valid, true);
});

test('validatePaginatedResponse: debe detectar totalPages incorrecto', () => {
  const response = {
    data: [],
    total: 50,
    page: 1,
    limit: 10,
    totalPages: 3 // Debería ser 5
  };
  
  const result = validatePaginatedResponse(response);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some(e => e.includes('totalPages')));
});

test('validateSearchResponse: debe validar respuesta de búsqueda correcta', () => {
  const response = {
    query: 'test',
    results: [
      { collection: 'users', matches: [{ id: '1' }], total: 1 }
    ],
    totalMatches: 1
  };
  
  const result = validateSearchResponse(response);
  assert.strictEqual(result.valid, true);
});

test('validateSearchResponse: debe detectar resultado sin collection', () => {
  const response = {
    query: 'test',
    results: [
      { matches: [], total: 0 } // falta collection
    ],
    totalMatches: 0
  };
  
  const result = validateSearchResponse(response);
  assert.strictEqual(result.valid, false);
});

test('validateRequestBody: GET no necesita body', () => {
  const result = validateRequestBody('', 'GET');
  assert.strictEqual(result.valid, true);
});

test('validateRequestBody: DELETE no necesita body', () => {
  const result = validateRequestBody('', 'DELETE');
  assert.strictEqual(result.valid, true);
});

test('validateRequestBody: POST requiere body', () => {
  const result = validateRequestBody('', 'POST');
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some(e => e.includes('POST')));
});

test('validateRequestBody: debe aceptar JSON válido para POST', () => {
  const result = validateRequestBody('{"name": "test"}', 'POST');
  assert.strictEqual(result.valid, true);
});

test('validateRequestBody: debe rechazar JSON inválido', () => {
  const result = validateRequestBody('{invalid}', 'POST');
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some(e => e.includes('JSON inválido')));
});

test('validateRequestBody: debe rechazar arrays como body', () => {
  const result = validateRequestBody('[1, 2, 3]', 'POST');
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some(e => e.includes('objeto JSON')));
});

test('validateRequestBody: PATCH puede tener body vacío', () => {
  const result = validateRequestBody('', 'PATCH');
  assert.strictEqual(result.valid, true);
});

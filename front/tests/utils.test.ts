/**
 * Tests unitarios para el frontend - Utilidades y helpers
 * Se ejecutan en Node.js sin DOM
 */
import test from 'node:test';
import assert from 'node:assert';

// ============================================
// Funciones extraídas/simuladas del app.js
// ============================================

/**
 * Obtiene el color del método HTTP
 */
function getMethodColor(method) {
  const colors = { 
    GET: '#3fb950', 
    POST: '#58a6ff', 
    PUT: '#d29922', 
    PATCH: '#a371f7', 
    DELETE: '#f85149' 
  };
  return colors[method] || '#e6edf3';
}

/**
 * Formatea el nombre de la base de datos para mostrar en el menú
 * Quita el prefijo "db_" o "db" y reemplaza "_" con espacios
 */
function formatDbName(name: string): string {
  if (!name) return '';
  
  // Quitar prefijo db_ o db
  let formatted = name.replace(/^db_/i, '').replace(/^db/i, '');
  
  // Reemplazar _ con espacios
  formatted = formatted.replace(/_/g, ' ');
  
  // Capitalizar primera letra de cada palabra
  formatted = formatted.replace(/\b\w/g, (char) => char.toUpperCase());
  
  return formatted.trim();
}

/**
 * Formatea un nombre para mostrar (reemplaza _ con espacios y capitaliza)
 */
function formatName(name: string): string {
  if (!name) return '';
  
  // Reemplazar _ con espacios
  let formatted = name.replace(/_/g, ' ');
  
  // Capitalizar primera letra de cada palabra
  formatted = formatted.replace(/\b\w/g, (char) => char.toUpperCase());
  
  return formatted.trim();
}

/**
 * Construye la URL de API basada en la base de datos y colección
 */
function buildApiUrl(dbName, collectionName) {
  if (!dbName || dbName === '') {
    return `/api/${collectionName}`;
  }
  return `/api/db/${dbName}/${collectionName}`;
}

/**
 * Parsea query params de una URL
 */
function parseQueryParams(queryString) {
  const params = {};
  if (!queryString) return params;
  
  const searchParams = new URLSearchParams(queryString);
  for (const [key, value] of searchParams.entries()) {
    params[key] = value;
  }
  return params;
}

/**
 * Construye query string desde objeto de parámetros
 */
function buildQueryString(params) {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  }
  const result = searchParams.toString();
  return result ? `?${result}` : '';
}

/**
 * Valida si un JSON es válido
 */
function isValidJson(str) {
  if (!str || str.trim() === '') return true; // Empty is valid (no body)
  try {
    JSON.parse(str);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Formatea JSON para visualización
 */
function formatJson(data, indent = 2) {
  try {
    if (typeof data === 'string') {
      data = JSON.parse(data);
    }
    return JSON.stringify(data, null, indent);
  } catch (e) {
    return String(data);
  }
}

/**
 * Filtra colecciones por query de búsqueda
 */
function filterCollections(databases, query) {
  if (!query || query.trim() === '') {
    return databases;
  }
  
  const lowerQuery = query.toLowerCase().trim();
  
  return databases
    .map(db => ({
      ...db,
      collections: db.collections.filter(col => 
        col.name.toLowerCase().includes(lowerQuery)
      )
    }))
    .filter(db => db.collections.length > 0);
}

/**
 * Cuenta el total de colecciones en todas las bases de datos
 */
function countTotalCollections(databases) {
  return databases.reduce((total, db) => {
    return total + (db.collections ? db.collections.length : 0);
  }, 0);
}

/**
 * Parsea el status HTTP en categoría
 */
function getStatusCategory(status) {
  if (status >= 200 && status < 300) return 'success';
  if (status >= 300 && status < 400) return 'redirect';
  if (status >= 400 && status < 500) return 'client-error';
  if (status >= 500) return 'server-error';
  return 'unknown';
}

// ============================================
// Tests
// ============================================

test('getMethodColor: debe retornar colores correctos para métodos HTTP', () => {
  assert.strictEqual(getMethodColor('GET'), '#3fb950');
  assert.strictEqual(getMethodColor('POST'), '#58a6ff');
  assert.strictEqual(getMethodColor('PUT'), '#d29922');
  assert.strictEqual(getMethodColor('PATCH'), '#a371f7');
  assert.strictEqual(getMethodColor('DELETE'), '#f85149');
});

test('getMethodColor: debe retornar color por defecto para método desconocido', () => {
  assert.strictEqual(getMethodColor('UNKNOWN'), '#e6edf3');
  assert.strictEqual(getMethodColor('OPTIONS'), '#e6edf3');
});

test('formatDbName: debe quitar prefijo db_', () => {
  assert.strictEqual(formatDbName('db_Cuentas'), 'Cuentas');
  assert.strictEqual(formatDbName('db_User_Profile'), 'User Profile');
});

test('formatDbName: debe quitar prefijo db (sin guion bajo)', () => {
  assert.strictEqual(formatDbName('dbMain'), 'Main');
});

test('formatDbName: debe reemplazar guiones bajos con espacios', () => {
  assert.strictEqual(formatDbName('db_User_Integrantes'), 'User Integrantes');
  assert.strictEqual(formatDbName('db_Periodo_Pagos'), 'Periodo Pagos');
});

test('formatDbName: debe capitalizar primera letra de cada palabra', () => {
  assert.strictEqual(formatDbName('db_user_access'), 'User Access');
  assert.strictEqual(formatDbName('db_mi_base_datos'), 'Mi Base Datos');
});

test('formatDbName: debe manejar string vacío', () => {
  assert.strictEqual(formatDbName(''), '');
});

test('formatDbName: debe manejar nombres sin prefijo db', () => {
  assert.strictEqual(formatDbName('productos'), 'Productos');
  assert.strictEqual(formatDbName('mis_datos'), 'Mis Datos');
});

test('formatName: debe reemplazar guiones bajos con espacios', () => {
  assert.strictEqual(formatName('user_profile'), 'User Profile');
  assert.strictEqual(formatName('my_collection_name'), 'My Collection Name');
});

test('formatName: debe capitalizar primera letra de cada palabra', () => {
  assert.strictEqual(formatName('users'), 'Users');
  assert.strictEqual(formatName('product_list'), 'Product List');
});

test('formatName: debe manejar string vacío', () => {
  assert.strictEqual(formatName(''), '');
});

test('formatName: debe manejar nombres sin guiones bajos', () => {
  assert.strictEqual(formatName('users'), 'Users');
  assert.strictEqual(formatName('Products'), 'Products');
});

test('buildApiUrl: debe construir URL sin nombre de base de datos', () => {
  assert.strictEqual(buildApiUrl('', 'users'), '/api/users');
  assert.strictEqual(buildApiUrl(null, 'products'), '/api/products');
  assert.strictEqual(buildApiUrl(undefined, 'orders'), '/api/orders');
});

test('buildApiUrl: debe construir URL con nombre de base de datos', () => {
  assert.strictEqual(buildApiUrl('db_Main', 'users'), '/api/db/db_Main/users');
  assert.strictEqual(buildApiUrl('test_db', 'items'), '/api/db/test_db/items');
});

test('parseQueryParams: debe parsear query string correctamente', () => {
  const params = parseQueryParams('_page=1&_limit=10&name=alice');
  assert.strictEqual(params._page, '1');
  assert.strictEqual(params._limit, '10');
  assert.strictEqual(params.name, 'alice');
});

test('parseQueryParams: debe retornar objeto vacío para string vacío', () => {
  const params = parseQueryParams('');
  assert.deepStrictEqual(params, {});
});

test('buildQueryString: debe construir query string desde objeto', () => {
  const qs = buildQueryString({ _page: 1, _limit: 10, name: 'alice' });
  assert.ok(qs.includes('_page=1'));
  assert.ok(qs.includes('_limit=10'));
  assert.ok(qs.includes('name=alice'));
  assert.ok(qs.startsWith('?'));
});

test('buildQueryString: debe omitir valores vacíos', () => {
  const qs = buildQueryString({ _page: 1, empty: '', nullVal: null });
  assert.ok(qs.includes('_page=1'));
  assert.ok(!qs.includes('empty'));
  assert.ok(!qs.includes('nullVal'));
});

test('buildQueryString: debe retornar string vacío si no hay params', () => {
  assert.strictEqual(buildQueryString({}), '');
  assert.strictEqual(buildQueryString({ empty: '' }), '');
});

test('isValidJson: debe validar JSON correcto', () => {
  assert.strictEqual(isValidJson('{"name": "test"}'), true);
  assert.strictEqual(isValidJson('[1, 2, 3]'), true);
  assert.strictEqual(isValidJson('"string"'), true);
  assert.strictEqual(isValidJson('123'), true);
  assert.strictEqual(isValidJson('true'), true);
  assert.strictEqual(isValidJson('null'), true);
});

test('isValidJson: debe rechazar JSON inválido', () => {
  assert.strictEqual(isValidJson('{invalid}'), false);
  assert.strictEqual(isValidJson('{"missing": }'), false);
  assert.strictEqual(isValidJson('{name: "no quotes"}'), false);
});

test('isValidJson: debe aceptar string vacío (no body)', () => {
  assert.strictEqual(isValidJson(''), true);
  assert.strictEqual(isValidJson('   '), true);
});

test('formatJson: debe formatear objeto a JSON con indentación', () => {
  const data = { name: 'test', value: 123 };
  const formatted = formatJson(data);
  assert.ok(formatted.includes('\n'));
  assert.ok(formatted.includes('  "name"'));
});

test('formatJson: debe parsear y formatear string JSON', () => {
  const formatted = formatJson('{"a":1,"b":2}');
  assert.ok(formatted.includes('\n'));
});

test('formatJson: debe retornar string original si no es JSON válido', () => {
  const result = formatJson('not json');
  assert.strictEqual(result, 'not json');
});

test('filterCollections: debe filtrar por nombre de colección', () => {
  const databases = [
    { name: 'db1', collections: [{ name: 'users' }, { name: 'products' }] },
    { name: 'db2', collections: [{ name: 'orders' }, { name: 'user_logs' }] }
  ];
  
  const filtered = filterCollections(databases, 'user');
  assert.strictEqual(filtered.length, 2);
  assert.strictEqual(filtered[0].collections.length, 1);
  assert.strictEqual(filtered[0].collections[0].name, 'users');
  assert.strictEqual(filtered[1].collections.length, 1);
  assert.strictEqual(filtered[1].collections[0].name, 'user_logs');
});

test('filterCollections: debe excluir bases de datos sin coincidencias', () => {
  const databases = [
    { name: 'db1', collections: [{ name: 'users' }] },
    { name: 'db2', collections: [{ name: 'products' }] }
  ];
  
  const filtered = filterCollections(databases, 'user');
  assert.strictEqual(filtered.length, 1);
  assert.strictEqual(filtered[0].name, 'db1');
});

test('filterCollections: debe retornar todo si query está vacío', () => {
  const databases = [
    { name: 'db1', collections: [{ name: 'users' }] },
    { name: 'db2', collections: [{ name: 'products' }] }
  ];
  
  const filtered = filterCollections(databases, '');
  assert.strictEqual(filtered.length, 2);
});

test('countTotalCollections: debe contar todas las colecciones', () => {
  const databases = [
    { name: 'db1', collections: [{ name: 'users' }, { name: 'products' }] },
    { name: 'db2', collections: [{ name: 'orders' }] }
  ];
  
  const total = countTotalCollections(databases);
  assert.strictEqual(total, 3);
});

test('countTotalCollections: debe manejar bases de datos vacías', () => {
  const databases = [
    { name: 'db1', collections: [] },
    { name: 'db2' } // sin collections
  ];
  
  const total = countTotalCollections(databases);
  assert.strictEqual(total, 0);
});

test('getStatusCategory: debe categorizar status HTTP correctamente', () => {
  assert.strictEqual(getStatusCategory(200), 'success');
  assert.strictEqual(getStatusCategory(201), 'success');
  assert.strictEqual(getStatusCategory(204), 'success');
  assert.strictEqual(getStatusCategory(301), 'redirect');
  assert.strictEqual(getStatusCategory(404), 'client-error');
  assert.strictEqual(getStatusCategory(400), 'client-error');
  assert.strictEqual(getStatusCategory(500), 'server-error');
  assert.strictEqual(getStatusCategory(503), 'server-error');
});

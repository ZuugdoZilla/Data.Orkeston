import test from 'node:test';
import assert from 'node:assert';
import { 
  parseSearchParams, 
  searchCollection, 
  searchGlobal 
} from '../../core/search.ts';

const mockData = [
  { id: '1', name: 'Alice', age: 30, email: 'alice@test.com', tags: ['admin', 'user'] },
  { id: '2', name: 'Bob', age: 25, email: 'bob@test.com', tags: ['user'] },
  { id: '3', name: 'Charlie', age: 35, email: 'charlie@example.com', tags: ['admin'] },
  { id: '4', name: 'Diana', age: 28, email: 'diana@test.com', tags: ['user', 'moderator'] },
  { id: '5', name: 'Eve', age: 30, email: 'eve@example.com', tags: [] },
];

// parseSearchParams Tests
test('parseSearchParams: debe parsear búsqueda de texto completo (_q)', () => {
  const params = new URLSearchParams('_q=alice');
  const options = parseSearchParams(params);
  assert.strictEqual(options.query, 'alice');
});

test('parseSearchParams: debe parsear selección de campos (_select)', () => {
  const params = new URLSearchParams('_select=name,email');
  const options = parseSearchParams(params);
  assert.deepStrictEqual(options.select, ['name', 'email']);
});

test('parseSearchParams: debe parsear ordenamiento (_sort, _order)', () => {
  const params = new URLSearchParams('_sort=age&_order=desc');
  const options = parseSearchParams(params);
  assert.strictEqual(options.sort, 'age');
  assert.strictEqual(options.order, 'desc');
});

test('parseSearchParams: debe parsear paginación (_page, _limit)', () => {
  const params = new URLSearchParams('_page=2&_limit=5');
  const options = parseSearchParams(params);
  assert.strictEqual(options.page, 2);
  assert.strictEqual(options.limit, 5);
});

test('parseSearchParams: debe parsear operadores (field_operator)', () => {
  const params = new URLSearchParams('age_gt=25&name_like=A*');
  const options = parseSearchParams(params);
  assert.strictEqual(options.operators!.length, 2);
  assert.deepStrictEqual(options.operators![0], { field: 'age', operator: 'gt', value: 25 });
  assert.deepStrictEqual(options.operators![1], { field: 'name', operator: 'like', value: 'A*' });
});

test('parseSearchParams: debe parsear operador _in como array', () => {
  const params = new URLSearchParams('age_in=25,30,35');
  const options = parseSearchParams(params);
  assert.deepStrictEqual(options.operators![0].value, ['25', '30', '35']);
});

test('parseSearchParams: debe parsear filtros de igualdad simples', () => {
  const params = new URLSearchParams('age=30&name=Alice');
  const options = parseSearchParams(params);
  assert.deepStrictEqual(options.filters, { age: '30', name: 'Alice' });
});

// searchCollection - Búsqueda de texto completo
test('searchCollection: debe buscar en todos los campos de texto', () => {
  const result = searchCollection(mockData, { query: 'alice' });
  assert.strictEqual(result.data.length, 1);
  assert.strictEqual(result.data[0].name, 'Alice');
});

test('searchCollection: debe buscar sin distinción de mayúsculas', () => {
  const result = searchCollection(mockData, { query: 'ALICE' });
  assert.strictEqual(result.data.length, 1);
});

test('searchCollection: debe buscar en arrays', () => {
  const result = searchCollection(mockData, { query: 'admin' });
  assert.strictEqual(result.data.length, 2);
});

test('searchCollection: debe buscar por email parcial', () => {
  const result = searchCollection(mockData, { query: '@test.com' });
  assert.strictEqual(result.data.length, 3);
});

// Operadores de comparación
test('searchCollection: debe filtrar con _gt (mayor que)', () => {
  const result = searchCollection(mockData, {
    operators: [{ field: 'age', operator: 'gt', value: 28 }]
  });
  assert.strictEqual(result.data.length, 3);
});

test('searchCollection: debe filtrar con _gte (mayor o igual)', () => {
  const result = searchCollection(mockData, {
    operators: [{ field: 'age', operator: 'gte', value: 30 }]
  });
  assert.strictEqual(result.data.length, 3);
});

test('searchCollection: debe filtrar con _lt (menor que)', () => {
  const result = searchCollection(mockData, {
    operators: [{ field: 'age', operator: 'lt', value: 28 }]
  });
  assert.strictEqual(result.data.length, 1);
});

test('searchCollection: debe filtrar con _lte (menor o igual)', () => {
  const result = searchCollection(mockData, {
    operators: [{ field: 'age', operator: 'lte', value: 28 }]
  });
  assert.strictEqual(result.data.length, 2);
});

// Operador _like
test('searchCollection: debe buscar con wildcard al final', () => {
  const result = searchCollection(mockData, {
    operators: [{ field: 'name', operator: 'like', value: 'A*' }]
  });
  assert.strictEqual(result.data.length, 1);
  assert.strictEqual(result.data[0].name, 'Alice');
});

test('searchCollection: debe buscar con wildcard al inicio', () => {
  const result = searchCollection(mockData, {
    operators: [{ field: 'email', operator: 'like', value: '*@example.com' }]
  });
  assert.strictEqual(result.data.length, 2);
});

// Operador _in
test('searchCollection: debe filtrar valores en lista', () => {
  const result = searchCollection(mockData, {
    operators: [{ field: 'name', operator: 'in', value: ['Alice', 'Bob'] }]
  });
  assert.strictEqual(result.data.length, 2);
});

// Operador _contains
test('searchCollection: debe buscar en arrays con _contains', () => {
  const result = searchCollection(mockData, {
    operators: [{ field: 'tags', operator: 'contains', value: 'moderator' }]
  });
  assert.strictEqual(result.data.length, 1);
  assert.strictEqual(result.data[0].name, 'Diana');
});

// Selección de campos
test('searchCollection: debe retornar solo campos seleccionados', () => {
  const result = searchCollection(mockData, { select: ['name', 'email'] });
  assert.ok('id' in result.data[0]);
  assert.ok('name' in result.data[0]);
  assert.ok('email' in result.data[0]);
  assert.ok(!('age' in result.data[0]));
});

// Ordenamiento
test('searchCollection: debe ordenar ascendente por defecto', () => {
  const result = searchCollection(mockData, { sort: 'age' });
  assert.strictEqual(result.data[0].age, 25);
  assert.strictEqual(result.data[result.data.length - 1].age, 35);
});

test('searchCollection: debe ordenar descendente', () => {
  const result = searchCollection(mockData, { sort: 'age', order: 'desc' });
  assert.strictEqual(result.data[0].age, 35);
});

// Paginación
test('searchCollection: debe paginar correctamente', () => {
  const result = searchCollection(mockData, { page: 1, limit: 2 });
  assert.strictEqual(result.data.length, 2);
  assert.strictEqual(result.total, 5);
  assert.strictEqual(result.totalPages, 3);
});

test('searchCollection: debe retornar página correcta', () => {
  const result = searchCollection(mockData, { page: 2, limit: 2, sort: 'name' });
  assert.strictEqual(result.data[0].name, 'Charlie');
  assert.strictEqual(result.data[1].name, 'Diana');
});

// searchGlobal Tests
const collections = {
  users: mockData,
  products: [
    { id: 'p1', name: 'Product Alice', price: 100 },
    { id: 'p2', name: 'Product Bob', price: 200 },
  ],
  orders: [
    { id: 'o1', customer: 'Alice', total: 150 },
  ]
};

test('searchGlobal: debe buscar en todas las colecciones', () => {
  const results = searchGlobal(collections, 'alice');
  assert.strictEqual(results.length, 3);
});

test('searchGlobal: debe buscar solo en colecciones especificadas', () => {
  const results = searchGlobal(collections, 'alice', ['users']);
  assert.strictEqual(results.length, 1);
  assert.strictEqual(results[0].collection, 'users');
});

test('searchGlobal: debe retornar array vacío si no hay coincidencias', () => {
  const results = searchGlobal(collections, 'xyz123');
  assert.strictEqual(results.length, 0);
});

test('searchGlobal: debe retornar el total de coincidencias por colección', () => {
  const results = searchGlobal(collections, 'product');
  const productResults = results.find(r => r.collection === 'products')!;
  assert.strictEqual(productResults.total, 2);
  assert.strictEqual(productResults.matches.length, 2);
});

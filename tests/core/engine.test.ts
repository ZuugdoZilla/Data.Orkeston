import test from 'node:test';
import assert from 'node:assert';
import { JsonEngine } from '../../src/core/engine.ts';
import { CacheAdapter } from '../../src/adapters/cache.ts';

test('JsonEngine: Múltiples colecciones independientes', async () => {
  const adapter = new CacheAdapter<any>();
  const engine = new JsonEngine(adapter);
  await engine.init();
  
  // Insertar en diferentes colecciones
  await engine.insert('users', { name: 'Alice' });
  await engine.insert('products', { name: 'Widget' });
  await engine.insert('orders', { total: 100 });
  
  assert.strictEqual(engine.getCollection('users').length, 1);
  assert.strictEqual(engine.getCollection('products').length, 1);
  assert.strictEqual(engine.getCollection('orders').length, 1);
  
  // Las colecciones son independientes
  await engine.remove('users', engine.getCollection('users')[0].id);
  assert.strictEqual(engine.getCollection('users').length, 0);
  assert.strictEqual(engine.getCollection('products').length, 1);
});

test('JsonEngine: IDs únicos generados automáticamente', async () => {
  const adapter = new CacheAdapter<any>();
  const engine = new JsonEngine(adapter);
  await engine.init();
  
  const ids = new Set<string>();
  
  for (let i = 0; i < 100; i++) {
    const item = await engine.insert('items', { index: i });
    ids.add(item.id);
  }
  
  // Todos los IDs deben ser únicos
  assert.strictEqual(ids.size, 100);
});

test('JsonEngine: Update no existente retorna null', async () => {
  const adapter = new CacheAdapter<any>();
  const engine = new JsonEngine(adapter);
  await engine.init();
  
  const result = await engine.update('users', 'nonexistent-id', { name: 'Test' });
  assert.strictEqual(result, null);
});

test('JsonEngine: Remove no existente retorna false', async () => {
  const adapter = new CacheAdapter<any>();
  const engine = new JsonEngine(adapter);
  await engine.init();
  
  const result = await engine.remove('users', 'nonexistent-id');
  assert.strictEqual(result, false);
});

test('JsonEngine: Colección vacía retorna array vacío', async () => {
  const adapter = new CacheAdapter<any>();
  const engine = new JsonEngine(adapter);
  await engine.init();
  
  const empty = engine.getCollection('empty-collection');
  assert.ok(Array.isArray(empty));
  assert.strictEqual(empty.length, 0);
});

test('JsonEngine: PUT vs PATCH behavior', async () => {
  const adapter = new CacheAdapter<any>();
  const engine = new JsonEngine(adapter);
  await engine.init();
  
  // Crear un item con múltiples campos
  const item = await engine.insert('data', { 
    name: 'Original', 
    value: 100, 
    metadata: { created: 'today' }
  });
  
  // PATCH: Solo actualiza campos específicos
  const patched = await engine.update('data', item.id, { value: 200 }, false);
  assert.strictEqual(patched.name, 'Original');
  assert.strictEqual(patched.value, 200);
  assert.deepStrictEqual(patched.metadata, { created: 'today' });
  
  // PUT: Reemplaza todo el objeto (excepto ID)
  const putted = await engine.update('data', item.id, { newField: 'only' }, true);
  assert.strictEqual(putted.newField, 'only');
  assert.strictEqual(putted.name, undefined);
  assert.strictEqual(putted.value, undefined);
  assert.strictEqual(putted.id, item.id); // ID se preserva
});

test('JsonEngine: Persistencia entre operaciones', async () => {
  const adapter = new CacheAdapter<any>();
  const engine = new JsonEngine(adapter);
  await engine.init();
  
  // Crear datos
  const user = await engine.insert('users', { name: 'Persistent' });
  
  // Verificar que la data persiste en el adapter
  const rawData = await adapter.read();
  assert.ok(rawData.users);
  assert.strictEqual(rawData.users.length, 1);
  assert.strictEqual(rawData.users[0].name, 'Persistent');
});

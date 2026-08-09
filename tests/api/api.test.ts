import test from 'node:test';
import assert from 'node:assert';
import { JsonEngine } from '../../src/core/engine.ts';
import { CacheAdapter } from '../../src/adapters/cache.ts';
import { parseQuery } from '../../src/server/utils.ts';

test('JsonEngine: Full API CRUD Flow', async () => {
  // Usamos el adaptador en memoria para pruebas rápidas de API
  const adapter = new CacheAdapter<any>();
  const engine = new JsonEngine(adapter);
  await engine.init();

  // 1. POST (Insert)
  const user1 = await engine.insert('users', { name: 'Alice', age: 30 });
  const user2 = await engine.insert('users', { name: 'Bob', age: 25 });
  
  assert.ok(user1.id, 'Debería generar un ID aleatorio');
  assert.strictEqual(engine.getCollection('users').length, 2);

  // 2. GET (ById)
  const fetchedUser = engine.getById('users', user1.id);
  assert.deepStrictEqual(fetchedUser, user1);

  // 3. PATCH (Update Parcial)
  const updatedUser = await engine.update('users', user1.id, { age: 31 });
  assert.strictEqual(updatedUser.age, 31);
  assert.strictEqual(updatedUser.name, 'Alice', 'El nombre no debe perderse');

  // 4. PUT (Update Replace)
  const replacedUser = await engine.update('users', user2.id, { role: 'admin' }, true);
  assert.strictEqual(replacedUser.role, 'admin');
  assert.strictEqual(replacedUser.name, undefined, 'El nombre debió ser reemplazado');

  // 5. QUERY PARAMETERS (Filtros, Sort, Page)
  await engine.insert('users', { name: 'Charlie', age: 31 });
  const allUsers = engine.getCollection('users');
  
  // Test Filter ?age=31
  const filterParams = new URLSearchParams('?age=31');
  const filtered = parseQuery(filterParams, allUsers);
  assert.strictEqual(filtered.length, 2);

  // Test Sort & Order ?_sort=age&_order=desc
  const sortParams = new URLSearchParams('?_sort=age&_order=desc');
  const sorted = parseQuery(sortParams, allUsers);
  assert.strictEqual(sorted[0].age, 31); // Alice o Charlie
  
  // Test Paginación ?_page=1&_limit=1
  const pageParams = new URLSearchParams('?_page=1&_limit=1');
  const paged = parseQuery(pageParams, allUsers);
  assert.strictEqual(paged.length, 1);

  // 6. DELETE
  const isDeleted = await engine.remove('users', user1.id);
  assert.strictEqual(isDeleted, true);
  assert.strictEqual(engine.getById('users', user1.id), null);
});

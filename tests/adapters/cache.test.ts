import test from 'node:test';
import assert from 'node:assert';
import { CacheAdapter } from '../../src/adapters/cache.ts';

test('CacheAdapter: Should write, read, and deep clone data', async () => {
  const adapter = new CacheAdapter<any>();
  await adapter.init();
  
  const payload = { users: [{ id: 1, name: 'Alice' }] };
  await adapter.write(payload);
  
  const result = await adapter.read();
  assert.deepStrictEqual(result, payload);
  assert.notStrictEqual(result, payload); // Confirma que es un clon y no la misma referencia
});

test('CacheAdapter: Should respect TTL expiration', async (t) => {
  const adapter = new CacheAdapter<any>(50); // 50ms TTL
  await adapter.init();
  await adapter.write({ status: 'ok' });
  
  const result1 = await adapter.read();
  assert.strictEqual(result1?.status, 'ok');
  
  await new Promise(resolve => setTimeout(resolve, 60)); // Esperar expiración
  
  const result2 = await adapter.read();
  assert.strictEqual(result2, null);
});

import test from 'node:test';
import assert from 'node:assert';
import { CacheAdapter } from '../../src/adapters/cache.ts';

test('CacheAdapter: Estrés - Escrituras/Lecturas rápidas', async () => {
  const adapter = new CacheAdapter<{counter: number}>();
  await adapter.init();
  
  const iterations = 10000;
  const start = Date.now();
  
  for (let i = 0; i < iterations; i++) {
    await adapter.write({ counter: i });
    await adapter.read();
  }
  
  const duration = Date.now() - start;
  console.log(`[Cache Stress] ${iterations} write/read ops in ${duration}ms (${Math.round(iterations*2*1000/duration)} ops/sec)`);
  
  const final = await adapter.read();
  assert.strictEqual(final?.counter, iterations - 1);
});

test('CacheAdapter: Deep Clone previene mutaciones externas', async () => {
  const adapter = new CacheAdapter<{data: {nested: string[]}}>();
  await adapter.init();
  
  const original = { data: { nested: ['a', 'b', 'c'] } };
  await adapter.write(original);
  
  // Mutar el objeto original después de escribir
  original.data.nested.push('MUTATED');
  
  const stored = await adapter.read();
  assert.strictEqual(stored?.data.nested.length, 3, 'La mutación externa no debe afectar el cache');
  assert.ok(!stored?.data.nested.includes('MUTATED'));
});

test('CacheAdapter: TTL exacto con margen de error mínimo', async () => {
  const ttlMs = 100;
  const adapter = new CacheAdapter<{value: number}>(ttlMs);
  await adapter.init();
  await adapter.write({ value: 42 });
  
  // Lectura inmediata - debe existir
  const immediate = await adapter.read();
  assert.strictEqual(immediate?.value, 42);
  
  // Esperar justo antes del TTL
  await new Promise(r => setTimeout(r, ttlMs - 10));
  const beforeExpiry = await adapter.read();
  assert.strictEqual(beforeExpiry?.value, 42, 'Debe existir antes del TTL');
  
  // Esperar después del TTL
  await new Promise(r => setTimeout(r, 20));
  const afterExpiry = await adapter.read();
  assert.strictEqual(afterExpiry, null, 'Debe expirar después del TTL');
});

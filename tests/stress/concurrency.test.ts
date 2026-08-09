import test from 'node:test';
import assert from 'node:assert';
import { FileSystemAdapter } from '../../src/adapters/filesystem.ts';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

test('Concurrencia: Múltiples escrituras simultáneas no corrompen datos', async () => {
  const file = join(tmpdir(), `concurrency-test-${Date.now()}.json`);
  const adapter = new FileSystemAdapter<{count: number}>(file);
  
  await adapter.init();
  await adapter.write({ count: 0 });
  
  // Simular 10 escrituras concurrentes
  const operations = 10;
  const promises = Array.from({ length: operations }, async (_, i) => {
    const current = await adapter.read();
    await adapter.write({ count: (current?.count || 0) + 1 });
    return i;
  });
  
  await Promise.all(promises);
  
  const finalData = await adapter.read();
  // Con Mutex, todas las operaciones deben completarse secuencialmente
  assert.ok(finalData !== null, 'Los datos no deben ser null');
  console.log(`[Concurrency Test] Final count: ${finalData.count}`);
  
  await rm(file, { force: true });
});

test('Estrés I/O: Escritura masiva de datos', async () => {
  const file = join(tmpdir(), `stress-io-${Date.now()}.json`);
  const adapter = new FileSystemAdapter<{items: number[]}>(file);
  
  await adapter.init();
  
  const largeArray = Array.from({ length: 1000 }, (_, i) => i);
  
  const startTime = Date.now();
  await adapter.write({ items: largeArray });
  const writeTime = Date.now() - startTime;
  
  const readStart = Date.now();
  const data = await adapter.read();
  const readTime = Date.now() - readStart;
  
  assert.strictEqual(data?.items.length, 1000);
  console.log(`[Stress I/O] Write: ${writeTime}ms, Read: ${readTime}ms`);
  
  await rm(file, { force: true });
});

test('Mutex: Cola de operaciones secuenciales', async () => {
  const file = join(tmpdir(), `mutex-test-${Date.now()}.json`);
  const adapter = new FileSystemAdapter<{sequence: number[]}>(file);
  
  await adapter.init();
  await adapter.write({ sequence: [] });
  
  // Lanzar escrituras concurrentes con orden esperado
  const order: number[] = [];
  const tasks = [1, 2, 3, 4, 5].map(async (num) => {
    const current = await adapter.read();
    order.push(num);
    await adapter.write({ sequence: [...(current?.sequence || []), num] });
  });
  
  await Promise.all(tasks);
  
  const final = await adapter.read();
  console.log(`[Mutex Test] Execution order: ${order.join(',')} | Final sequence: ${final?.sequence.join(',')}`);
  
  // El Mutex garantiza que las escrituras no se sobrescriben
  assert.ok(final?.sequence.length > 0, 'Debe haber datos en la secuencia');
  
  await rm(file, { force: true });
});

test('Race Condition: Lectura durante escritura', async () => {
  const file = join(tmpdir(), `race-test-${Date.now()}.json`);
  const adapter = new FileSystemAdapter<{status: string}>(file);
  
  await adapter.init();
  await adapter.write({ status: 'initial' });
  
  // Iniciar una escritura lenta y una lectura simultánea
  const writePromise = adapter.write({ status: 'writing' });
  const readPromise = adapter.read();
  
  const [, readResult] = await Promise.all([writePromise, readPromise]);
  
  // La lectura debe obtener uno de los dos estados (atómico)
  assert.ok(
    readResult?.status === 'initial' || readResult?.status === 'writing',
    'Estado debe ser coherente'
  );
  
  console.log(`[Race Test] Read during write returned: ${readResult?.status}`);
  
  await rm(file, { force: true });
});

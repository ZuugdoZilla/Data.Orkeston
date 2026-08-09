import test from 'node:test';
import assert from 'node:assert';
import { BrowserStorageAdapter } from '../../src/adapters/browser.ts';

test('BrowserStorageAdapter: Should fallback to memory mock and interact with localStorage', async () => {
  // Mockeamos localStorage en el entorno de Node
  const store: Record<string, string> = {};
  (global as any).window = {
    localStorage: {
      getItem: (key: string) => store[key] || null,
      setItem: (key: string, value: string) => { store[key] = value; }
    }
  };

  const adapter = new BrowserStorageAdapter<any>('test-db');
  await adapter.init(); // Debería crear un objeto vacío
  
  assert.strictEqual(store['test-db'], '{}');
  
  await adapter.write({ active: true });
  const result = await adapter.read();
  
  assert.deepStrictEqual(result, { active: true });
});

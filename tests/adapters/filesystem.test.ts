import test from 'node:test';
import assert from 'node:assert';
import { FileSystemAdapter } from '../../src/adapters/filesystem.ts';
import { rm, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

test('FileSystemAdapter: Atomic write and read', async () => {
  const file = join(tmpdir(), `test-db-${Date.now()}.json`);
  const adapter = new FileSystemAdapter<any>(file);
  
  await adapter.init();
  await adapter.write({ config: 'test' });
  
  const data = await adapter.read();
  assert.deepStrictEqual(data, { config: 'test' });
  
  // Validar archivo físico
  const fileContent = await readFile(file, 'utf-8');
  assert.strictEqual(JSON.parse(fileContent).config, 'test');
  
  await rm(file, { force: true });
});

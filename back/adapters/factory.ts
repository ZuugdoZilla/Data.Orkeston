import { FileSystemAdapter } from './filesystem.ts';
import { CacheAdapter } from './cache.ts';
import { BrowserStorageAdapter } from './browser.ts';
import { StorageAdapter } from './base.ts';

export interface AdapterOptions {
  type: 'fs' | 'cache' | 'browser';
  filepath?: string; // Para FileSystem
  ttlMs?: number;    // Para Cache
  key?: string;      // Para Browser
}

export class AdapterFactory {
  static create<T>(options: AdapterOptions): StorageAdapter<T> {
    switch (options.type) {
      case 'fs':
        if (!options.filepath) throw new Error('filepath is required for fs adapter');
        return new FileSystemAdapter<T>(options.filepath);
      case 'cache':
        return new CacheAdapter<T>(options.ttlMs);
      case 'browser':
        if (!options.key) throw new Error('key is required for browser adapter');
        return new BrowserStorageAdapter<T>(options.key);
      default:
        throw new Error(`Unknown adapter type: ${(options as any).type}`);
    }
  }
}

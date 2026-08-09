import { StorageAdapter } from './base.ts';

export class CacheAdapter<T> implements StorageAdapter<T> {
  private data: T | null = null;
  private readonly ttlMs: number | null;
  private lastUpdate: number = Date.now();

  constructor(ttlMs: number | null = null) {
    this.ttlMs = ttlMs;
  }

  async init(): Promise<void> {
    this.data = {} as T;
    this.lastUpdate = Date.now();
  }

  async read(): Promise<T | null> {
    if (this.ttlMs && (Date.now() - this.lastUpdate > this.ttlMs)) {
      this.data = null;
    }
    return this.data ? structuredClone(this.data) : null;
  }

  async write(data: T): Promise<void> {
    this.data = structuredClone(data);
    this.lastUpdate = Date.now();
  }
}

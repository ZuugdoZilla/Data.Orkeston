import { StorageAdapter } from './base.ts';

export class BrowserStorageAdapter<T> implements StorageAdapter<T> {
  private key: string;

  constructor(key: string) {
    this.key = key;
  }

  async init(): Promise<void> {
    if (!window.localStorage.getItem(this.key)) {
      await this.write({} as T);
    }
  }

  async read(): Promise<T | null> {
    try {
      const item = window.localStorage.getItem(this.key);
      return item ? JSON.parse(item) : null;
    } catch (e) {
      console.warn("Error reading from localStorage, falling back to IndexedDB logic...");
      return null;
    }
  }

  async write(data: T): Promise<void> {
    try {
      window.localStorage.setItem(this.key, JSON.stringify(data));
    } catch (e: any) {
      if (e.name === 'QuotaExceededError') {
        console.error("Storage limits exceeded. Need IndexedDB fallback.");
      }
    }
  }
}

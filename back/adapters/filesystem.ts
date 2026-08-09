import { rename, readFile, writeFile } from 'node:fs/promises';
import { StorageAdapter } from './base.ts';
import { Mutex } from '../core/mutex.ts';

export class FileSystemAdapter<T> implements StorageAdapter<T> {
  private readonly filepath: string;
  private readonly tempFilepath: string;
  private mutex: Mutex;

  constructor(filepath: string) {
    this.filepath = filepath;
    this.tempFilepath = `${filepath}.tmp`;
    this.mutex = new Mutex();
  }

  async init(): Promise<void> {
    try {
      await this.read();
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        await this.write({} as T);
      } else {
        throw error;
      }
    }
  }

  async read(): Promise<T | null> {
    try {
      const data = await readFile(this.filepath, 'utf-8');
      return JSON.parse(data) as T;
    } catch (error: any) {
      if (error.code === 'ENOENT') return null;
      throw new Error(`Error parsing JSON: ${error.message}`);
    }
  }

  async write(data: T): Promise<void> {
    return this.mutex.lock(async () => {
      const jsonStr = JSON.stringify(data, null, 2);
      await writeFile(this.tempFilepath, jsonStr, 'utf-8');
      await rename(this.tempFilepath, this.filepath);
    });
  }
}

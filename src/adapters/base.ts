export interface StorageAdapter<T> {
  init(): Promise<void>;
  read(): Promise<T | null>;
  write(data: T): Promise<void>;
}

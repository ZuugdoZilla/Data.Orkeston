import { StorageAdapter } from '../adapters/base.ts';
import { randomUUID } from 'node:crypto';
import { 
  SearchOptions, 
  SearchResult, 
  GlobalSearchResult,
  searchCollection, 
  searchGlobal 
} from './search.ts';

export class JsonEngine {
  private state: Record<string, any[]> = {};
  
  constructor(private adapter: StorageAdapter<any>) {}

  async init() {
    await this.adapter.init();
    const data = await this.adapter.read();
    this.state = data || {};
  }

  private async save() {
    await this.adapter.write(this.state);
  }

  // Obtener información de todas las colecciones
  getCollectionsInfo(): Array<{ name: string; count: number }> {
    return Object.keys(this.state).map(name => ({
      name,
      count: Array.isArray(this.state[name]) ? this.state[name].length : 0
    }));
  }

  // Obtener lista de nombres de colecciones
  getCollectionNames(): string[] {
    return Object.keys(this.state);
  }

  // Colecciones
  getCollection(collection: string) {
    if (!this.state[collection]) {
      this.state[collection] = [];
    }
    return this.state[collection];
  }

  getById(collection: string, id: string) {
    const items = this.getCollection(collection);
    return items.find(item => item.id === id) || null;
  }

  // Mutaciones
  async insert(collection: string, item: any) {
    const items = this.getCollection(collection);
    const newItem = { id: randomUUID(), ...item };
    items.push(newItem);
    await this.save();
    return newItem;
  }

  async update(collection: string, id: string, payload: any, replace: boolean = false) {
    const items = this.getCollection(collection);
    const index = items.findIndex(item => item.id === id);
    if (index === -1) return null;

    if (replace) {
      items[index] = { id, ...payload };
    } else {
      items[index] = { ...items[index], ...payload };
    }
    
    await this.save();
    return items[index];
  }

  async remove(collection: string, id: string) {
    const items = this.getCollection(collection);
    const index = items.findIndex(item => item.id === id);
    if (index === -1) return false;

    items.splice(index, 1);
    await this.save();
    return true;
  }

  // ============================================
  // Búsqueda Avanzada
  // ============================================

  /**
   * Búsqueda avanzada en una colección con filtros, operadores, paginación y ordenamiento
   */
  search(collection: string, options: SearchOptions): SearchResult<any> {
    const items = this.getCollection(collection);
    return searchCollection(items, options);
  }

  /**
   * Búsqueda global de texto en todas las colecciones o en colecciones específicas
   */
  searchGlobal(query: string, collections?: string[]): GlobalSearchResult[] {
    return searchGlobal(this.state, query, collections);
  }

  /**
   * Obtener estadísticas de una colección
   */
  getCollectionStats(collection: string): {
    count: number;
    fields: string[];
    sample: any | null;
  } {
    const items = this.getCollection(collection);
    const fields = new Set<string>();
    
    for (const item of items) {
      for (const key of Object.keys(item)) {
        fields.add(key);
      }
    }

    return {
      count: items.length,
      fields: Array.from(fields),
      sample: items[0] || null,
    };
  }
}

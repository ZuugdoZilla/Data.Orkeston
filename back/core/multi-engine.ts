import { StorageAdapter } from '../adapters/base.ts';
import { FileSystemAdapter } from '../adapters/filesystem.ts';
import { JsonEngine } from './engine.ts';
import { readdir } from 'node:fs/promises';
import { join, basename } from 'node:path';
import type { GlobalSearchResult } from './search.ts';

export interface DatabaseConfig {
  name: string;
  filepath: string;
  engine: JsonEngine;
}

export interface DatabaseInfo {
  name: string;
  displayName: string;
  collections: Array<{ name: string; count: number }>;
}

export class MultiDatabaseEngine {
  private databases: Map<string, JsonEngine> = new Map();
  private dbFilenames: Map<string, string> = new Map();
  private dataDir: string;

  constructor(dataDir: string) {
    this.dataDir = dataDir;
  }

  async init(): Promise<void> {
    // Escanear directorio de datos y cargar todos los archivos .json
    const files = await readdir(this.dataDir);
    const jsonFiles = files.filter(f => f.endsWith('.json'));

    for (const file of jsonFiles) {
      const filepath = join(this.dataDir, file);
      const dbName = this.extractDbName(file);
      
      const adapter = new FileSystemAdapter<any>(filepath);
      const engine = new JsonEngine(adapter);
      await engine.init();
      
      this.databases.set(dbName, engine);
      this.dbFilenames.set(dbName, file);
      console.log(`[MultiDB] Loaded database: ${dbName} (${file})`);
    }
  }

  // Extraer nombre de la DB del archivo (ej: db_User_Access.json -> user_access)
  private extractDbName(filename: string): string {
    return basename(filename, '.json')
      .replace(/^db_?/i, '')
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');
  }

  // Obtener todas las bases de datos con sus colecciones
  async getDatabasesWithCollections(): Promise<DatabaseInfo[]> {
    const result: DatabaseInfo[] = [];
    
    for (const [name, engine] of this.databases) {
      const filename = this.dbFilenames.get(name) || `${name}.json`;
      result.push({
        name,
        displayName: filename.replace('.json', ''),
        collections: engine.getCollectionsInfo()
      });
    }
    
    return result;
  }

  // Obtener un engine específico
  getDatabase(name: string): JsonEngine | null {
    // Buscar por nombre exacto o parcial
    const normalizedName = name.toLowerCase().replace(/[^a-z0-9_]/g, '_');
    
    if (this.databases.has(normalizedName)) {
      return this.databases.get(normalizedName)!;
    }

    // Buscar coincidencia parcial
    for (const [key, engine] of this.databases) {
      if (key.includes(normalizedName) || normalizedName.includes(key)) {
        return engine;
      }
    }

    return null;
  }

  // Obtener la base de datos por defecto (db.json -> '')
  getDefaultDatabase(): JsonEngine | null {
    return this.databases.get('') || this.databases.values().next().value || null;
  }

  // Listar todas las bases de datos disponibles
  listDatabases(): string[] {
    return Array.from(this.databases.keys());
  }

  // Agregar una nueva base de datos dinámicamente
  async addDatabase(name: string, filepath: string): Promise<JsonEngine> {
    const adapter = new FileSystemAdapter<any>(filepath);
    const engine = new JsonEngine(adapter);
    await engine.init();
    
    this.databases.set(name, engine);
    return engine;
  }

  // Recargar todas las bases de datos (hot reload)
  async reload(): Promise<{ added: string[]; removed: string[]; total: number }> {
    const oldKeys = new Set(this.databases.keys());
    
    // Limpiar todo
    this.databases.clear();
    this.dbFilenames.clear();
    
    // Volver a cargar
    await this.init();
    
    const newKeys = new Set(this.databases.keys());
    
    // Calcular diferencias
    const added = [...newKeys].filter(k => !oldKeys.has(k));
    const removed = [...oldKeys].filter(k => !newKeys.has(k));
    
    console.log(`[MultiDB] Reload complete: ${added.length} added, ${removed.length} removed`);
    
    return { added, removed, total: this.databases.size };
  }

  // Búsqueda global en todas las bases de datos
  searchGlobal(query: string, collections?: string[]): GlobalSearchResult[] {
    const results: GlobalSearchResult[] = [];
    
    for (const [dbName, engine] of this.databases) {
      const dbResults = engine.searchGlobal(query, collections);
      
      // Enriquecer resultados con nombre de BD
      for (const result of dbResults) {
        results.push({
          ...result,
          database: dbName,
          collection: result.collection
        });
      }
    }
    
    return results;
  }
}

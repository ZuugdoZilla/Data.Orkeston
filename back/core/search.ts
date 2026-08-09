/**
 * Motor de búsqueda avanzada para colecciones JSON
 * 
 * Operadores soportados:
 * - _q: Búsqueda de texto completo en todos los campos
 * - _search[field]: Búsqueda de texto en un campo específico
 * - field_gt, field_gte, field_lt, field_lte: Comparaciones numéricas/fecha
 * - field_ne: No igual a
 * - field_like: Búsqueda con patrón (soporta * como wildcard)
 * - field_in: Valor está en lista (separado por comas)
 * - field_contains: Array contiene valor
 * - _select: Seleccionar campos específicos (separados por comas)
 */

export interface SearchOptions {
  query?: string;                    // _q: búsqueda global
  filters?: Record<string, any>;     // filtros dinámicos
  operators?: OperatorFilter[];      // filtros con operadores
  select?: string[];                 // campos a retornar
  sort?: string;                     // campo de ordenamiento
  order?: 'asc' | 'desc';           // dirección del ordenamiento
  page?: number;                     // número de página (1-based)
  limit?: number;                    // límite por página
}

export interface OperatorFilter {
  field: string;
  operator: 'gt' | 'gte' | 'lt' | 'lte' | 'ne' | 'like' | 'in' | 'contains' | 'search';
  value: any;
}

export interface SearchResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface GlobalSearchResult {
  collection: string;
  matches: any[];
  total: number;
}

/**
 * Parsea los parámetros de búsqueda de URL a SearchOptions
 */
export function parseSearchParams(searchParams: URLSearchParams): SearchOptions {
  const options: SearchOptions = {
    filters: {},
    operators: [],
  };

  for (const [key, value] of searchParams.entries()) {
    // Búsqueda global de texto
    if (key === '_q') {
      options.query = value;
      continue;
    }

    // Selección de campos
    if (key === '_select') {
      options.select = value.split(',').map(s => s.trim());
      continue;
    }

    // Ordenamiento
    if (key === '_sort') {
      options.sort = value;
      continue;
    }
    if (key === '_order') {
      options.order = value as 'asc' | 'desc';
      continue;
    }

    // Paginación
    if (key === '_page') {
      options.page = parseInt(value) || 1;
      continue;
    }
    if (key === '_limit') {
      options.limit = parseInt(value) || 10;
      continue;
    }

    // Búsqueda en campo específico: _search[field]=value
    const searchMatch = key.match(/^_search\[(\w+)\]$/);
    if (searchMatch) {
      options.operators!.push({
        field: searchMatch[1],
        operator: 'search',
        value,
      });
      continue;
    }

    // Operadores: field_operator=value
    const operatorMatch = key.match(/^(\w+)_(gt|gte|lt|lte|ne|like|in|contains)$/);
    if (operatorMatch) {
      const [, field, operator] = operatorMatch;
      let parsedValue: any = value;

      // Parsear valores numéricos para comparaciones
      if (['gt', 'gte', 'lt', 'lte'].includes(operator)) {
        const numValue = parseFloat(value);
        if (!isNaN(numValue)) {
          parsedValue = numValue;
        }
      }

      // Parsear lista para _in
      if (operator === 'in') {
        parsedValue = value.split(',').map(v => v.trim());
      }

      options.operators!.push({
        field,
        operator: operator as OperatorFilter['operator'],
        value: parsedValue,
      });
      continue;
    }

    // Filtro simple de igualdad (sin prefijo _)
    if (!key.startsWith('_')) {
      options.filters![key] = value;
    }
  }

  return options;
}

/**
 * Ejecuta la búsqueda en una colección
 */
export function searchCollection<T extends Record<string, any>>(
  data: T[],
  options: SearchOptions
): SearchResult<T> {
  let result = [...data];

  // 1. Búsqueda de texto completo (_q)
  if (options.query) {
    const query = options.query.toLowerCase();
    result = result.filter(item => 
      matchesTextSearch(item, query)
    );
  }

  // 2. Aplicar filtros de igualdad exacta
  if (options.filters) {
    for (const [key, value] of Object.entries(options.filters)) {
      result = result.filter(item => String(item[key]) === value);
    }
  }

  // 3. Aplicar operadores avanzados
  if (options.operators && options.operators.length > 0) {
    for (const op of options.operators) {
      result = result.filter(item => applyOperator(item, op));
    }
  }

  // Guardar total antes de paginar
  const total = result.length;

  // 4. Ordenamiento
  if (options.sort) {
    const sortField = options.sort;
    const sortOrder = options.order || 'asc';
    result.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      
      // Manejar nulls/undefined
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return sortOrder === 'asc' ? 1 : -1;
      if (bVal == null) return sortOrder === 'asc' ? -1 : 1;

      // Comparación
      if (aVal < bVal) return sortOrder === 'desc' ? 1 : -1;
      if (aVal > bVal) return sortOrder === 'desc' ? -1 : 1;
      return 0;
    });
  }

  // 5. Paginación
  const page = options.page || 1;
  const limit = options.limit || 10;
  const totalPages = Math.ceil(total / limit);
  
  if (page > 0) {
    const start = (page - 1) * limit;
    result = result.slice(start, start + limit);
  }

  // 6. Selección de campos
  if (options.select && options.select.length > 0) {
    result = result.map(item => selectFields(item, options.select!)) as T[];
  }

  return {
    data: result,
    total,
    page,
    limit,
    totalPages,
  };
}

/**
 * Búsqueda global en múltiples colecciones
 */
export function searchGlobal(
  collections: Record<string, any[]>,
  query: string,
  collectionNames?: string[]
): GlobalSearchResult[] {
  const results: GlobalSearchResult[] = [];
  const searchQuery = query.toLowerCase();
  
  const targetCollections = collectionNames || Object.keys(collections);

  for (const name of targetCollections) {
    const data = collections[name];
    if (!Array.isArray(data)) continue;

    const matches = data.filter(item => matchesTextSearch(item, searchQuery));
    
    if (matches.length > 0) {
      results.push({
        collection: name,
        matches,
        total: matches.length,
      });
    }
  }

  return results;
}

/**
 * Verifica si un item coincide con la búsqueda de texto
 */
function matchesTextSearch(item: Record<string, any>, query: string): boolean {
  for (const value of Object.values(item)) {
    if (value == null) continue;

    if (typeof value === 'string') {
      if (value.toLowerCase().includes(query)) return true;
    } else if (typeof value === 'number') {
      if (String(value).includes(query)) return true;
    } else if (Array.isArray(value)) {
      for (const v of value) {
        if (typeof v === 'string' && v.toLowerCase().includes(query)) return true;
        if (typeof v === 'number' && String(v).includes(query)) return true;
      }
    } else if (typeof value === 'object') {
      // Búsqueda recursiva en objetos anidados
      if (matchesTextSearch(value, query)) return true;
    }
  }
  return false;
}

/**
 * Aplica un operador de filtro a un item
 */
function applyOperator(item: Record<string, any>, op: OperatorFilter): boolean {
  const itemValue = item[op.field];

  switch (op.operator) {
    case 'gt':
      return itemValue != null && itemValue > op.value;
    
    case 'gte':
      return itemValue != null && itemValue >= op.value;
    
    case 'lt':
      return itemValue != null && itemValue < op.value;
    
    case 'lte':
      return itemValue != null && itemValue <= op.value;
    
    case 'ne':
      return String(itemValue) !== op.value;
    
    case 'like': {
      if (itemValue == null) return false;
      // Convertir patrón con * a regex
      const pattern = op.value
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')  // Escapar caracteres especiales
        .replace(/\*/g, '.*')                    // * -> .*
        .replace(/\?/g, '.');                    // ? -> .
      const regex = new RegExp(`^${pattern}$`, 'i');
      return regex.test(String(itemValue));
    }
    
    case 'in': {
      if (!Array.isArray(op.value)) return false;
      return op.value.some(v => String(itemValue) === v);
    }
    
    case 'contains': {
      if (!Array.isArray(itemValue)) return false;
      return itemValue.some(v => 
        String(v).toLowerCase() === String(op.value).toLowerCase()
      );
    }
    
    case 'search': {
      if (itemValue == null) return false;
      return String(itemValue).toLowerCase().includes(String(op.value).toLowerCase());
    }
    
    default:
      return true;
  }
}

/**
 * Selecciona solo los campos especificados de un objeto
 */
function selectFields<T extends Record<string, any>>(
  item: T,
  fields: string[]
): Partial<T> {
  const result: Record<string, any> = {};
  
  // Siempre incluir id si existe
  if ('id' in item && !fields.includes('id')) {
    result.id = item.id;
  }

  for (const field of fields) {
    if (field in item) {
      result[field] = item[field];
    }
  }

  return result as Partial<T>;
}

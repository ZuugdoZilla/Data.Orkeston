# API de Búsqueda Avanzada

## Descripción General

El motor de búsqueda permite consultas avanzadas sobre colecciones JSON con soporte para:
- Búsqueda de texto completo
- Operadores de comparación
- Filtros con patrones (wildcards)
- Paginación y ordenamiento
- Selección de campos
- Búsqueda global en múltiples colecciones

---

## Endpoints

### Búsqueda en Colección
```
GET /api/{collection}?{parámetros}
```

### Búsqueda Global
```
GET /api/_search?q={texto}&collections={col1,col2}
```

### Lista de Colecciones
```
GET /api/_collections
```

### Estadísticas de Colección
```
GET /api/_stats/{collection}
```

---

## Parámetros de Búsqueda

### Búsqueda de Texto Completo

| Parámetro | Descripción | Ejemplo |
|-----------|-------------|---------|
| `_q` | Busca en todos los campos de texto | `?_q=alice` |
| `_search[campo]` | Busca en un campo específico | `?_search[email]=gmail` |

### Filtros de Igualdad

| Parámetro | Descripción | Ejemplo |
|-----------|-------------|---------|
| `campo=valor` | Igualdad exacta | `?status=active` |

### Operadores de Comparación

| Operador | Descripción | Ejemplo |
|----------|-------------|---------|
| `campo_gt` | Mayor que | `?age_gt=25` |
| `campo_gte` | Mayor o igual que | `?age_gte=25` |
| `campo_lt` | Menor que | `?age_lt=30` |
| `campo_lte` | Menor o igual que | `?age_lte=30` |
| `campo_ne` | No igual a | `?status_ne=deleted` |

### Operadores de Patrón

| Operador | Descripción | Ejemplo |
|----------|-------------|---------|
| `campo_like` | Patrón con wildcards (* y ?) | `?name_like=A*` |
| `campo_in` | Valor en lista (separado por comas) | `?status_in=active,pending` |
| `campo_contains` | Array contiene valor | `?tags_contains=admin` |

### Ordenamiento

| Parámetro | Descripción | Ejemplo |
|-----------|-------------|---------|
| `_sort` | Campo por el cual ordenar | `?_sort=createdAt` |
| `_order` | Dirección: `asc` o `desc` | `?_order=desc` |

### Paginación

| Parámetro | Descripción | Ejemplo |
|-----------|-------------|---------|
| `_page` | Número de página (1-based) | `?_page=2` |
| `_limit` | Elementos por página | `?_limit=20` |

### Selección de Campos

| Parámetro | Descripción | Ejemplo |
|-----------|-------------|---------|
| `_select` | Campos a retornar (separados por comas) | `?_select=name,email` |

---

## Ejemplos de Uso

### Búsqueda Simple
```bash
# Buscar usuarios con nombre "Alice"
GET /api/users?name=Alice

# Buscar texto en cualquier campo
GET /api/users?_q=alice@gmail.com
```

### Filtros Avanzados
```bash
# Usuarios mayores de 25 años con status activo
GET /api/users?age_gt=25&status=active

# Productos con precio entre 10 y 100
GET /api/products?price_gte=10&price_lte=100

# Usuarios con email de Gmail
GET /api/users?email_like=*@gmail.com
```

### Búsqueda en Arrays
```bash
# Usuarios con tag "admin"
GET /api/users?tags_contains=admin

# Usuarios con status "active" o "pending"
GET /api/users?status_in=active,pending
```

### Paginación y Ordenamiento
```bash
# Página 2 con 10 elementos, ordenados por fecha descendente
GET /api/orders?_page=2&_limit=10&_sort=createdAt&_order=desc
```

### Selección de Campos
```bash
# Solo retornar id, nombre y email
GET /api/users?_select=name,email
```

### Búsqueda Global
```bash
# Buscar "alice" en todas las colecciones
GET /api/_search?q=alice

# Buscar solo en colecciones específicas
GET /api/_search?q=alice&collections=users,orders
```

---

## Respuestas

### Sin Paginación
```json
[
  { "id": "1", "name": "Alice", "email": "alice@test.com" },
  { "id": "2", "name": "Bob", "email": "bob@test.com" }
]
```

### Con Paginación (`_page > 0`)
```json
{
  "data": [
    { "id": "1", "name": "Alice" }
  ],
  "total": 100,
  "page": 1,
  "limit": 10,
  "totalPages": 10
}
```

### Búsqueda Global
```json
{
  "query": "alice",
  "results": [
    {
      "collection": "users",
      "matches": [{ "id": "1", "name": "Alice" }],
      "total": 1
    },
    {
      "collection": "orders",
      "matches": [{ "id": "o1", "customer": "Alice" }],
      "total": 1
    }
  ],
  "totalMatches": 2
}
```

---

## Notas de Implementación

- La búsqueda de texto (`_q`) es case-insensitive
- Los operadores numéricos (`_gt`, `_gte`, etc.) parsean automáticamente valores numéricos
- El campo `id` siempre se incluye al usar `_select`
- La búsqueda en objetos anidados es recursiva
- Los parámetros con prefijo `_` son reservados para el sistema

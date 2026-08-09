# Data.Orkeston

Motor de almacenamiento JSON con API REST - **Zero Dependencies** en producción.

[![Node.js](https://img.shields.io/badge/Node.js-22%2B-green)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

---

## Tabla de Contenidos

- [Características](#características)
- [Instalación](#instalación)
- [Inicio Rápido](#inicio-rápido)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [API REST - Endpoints](#api-rest---endpoints)
  - [Bases de Datos](#bases-de-datos)
  - [CRUD de Colecciones](#crud-de-colecciones)
  - [Búsqueda Avanzada](#búsqueda-avanzada)
  - [Utilidades](#utilidades)
- [Agregar Nuevos JSON](#agregar-nuevos-json)
- [Variables de Entorno](#variables-de-entorno)
- [Ejemplos de Uso](#ejemplos-de-uso)
- [Testing](#testing)

---

## Características

- 🚀 **Zero Dependencies** - Sin dependencias de producción
- 📦 **Multi-Base de Datos** - Cada archivo JSON es una base de datos independiente
- 🔍 **Búsqueda Avanzada** - Filtros, operadores, paginación y texto completo
- 🔄 **Hot Reload** - Recarga bases de datos sin reiniciar el servidor
- 🌐 **CORS Habilitado** - Listo para frontend
- 📄 **UI Incluida** - Documentación visual en `/`

---

## Instalación

```bash
# Clonar repositorio
git clone <repo-url>
cd Data.Orkeston

# Instalar dependencias de desarrollo
npm install
```

---

## Inicio Rápido

```bash
# Modo desarrollo (con hot reload)
npm run dev

# Modo producción
npm run build
npm run start:dist

# Iniciar directamente
npm start
```

El servidor estará disponible en: `http://localhost:3000`

---

## Estructura del Proyecto

```
Data.Orkeston/
├── data/                    # Directorio de bases de datos JSON
│   ├── db_Cuentas.json
│   ├── db_Pagos.json
│   └── db_*.json           # Cada archivo = una base de datos
├── back/                    # Backend (servidor Node.js)
│   ├── index.ts            # Punto de entrada del servidor
│   ├── adapters/           # Adaptadores de almacenamiento
│   ├── core/
│   │   ├── engine.ts       # Motor principal
│   │   ├── multi-engine.ts # Motor multi-base de datos
│   │   └── search.ts       # Motor de búsqueda avanzada
│   ├── server/
│   │   ├── router.ts       # Rutas de colección
│   │   └── multi-router.ts # Rutas multi-DB
│   └── tests/              # Tests del backend
│       ├── adapters/       # Tests de adaptadores
│       ├── api/            # Tests de API
│       ├── core/           # Tests del motor
│       ├── integration/    # Tests de integración
│       └── stress/         # Tests de carga
├── front/                   # Frontend
│   ├── api/                # UI de documentación de API
│   │   ├── index.html
│   │   ├── app.js
│   │   └── styles.css
│   ├── custom/             # Páginas personalizadas
│   └── tests/              # Tests del frontend
│       ├── utils.test.ts
│       ├── validators.test.ts
│       └── api-client.test.ts
└── docs/                    # Documentación adicional
```

---

## API REST - Endpoints

### Base URL
```
http://localhost:3000/api
```

---

### Bases de Datos

#### Listar todas las bases de datos
```http
GET /api/databases
```

**Respuesta:**
```json
{
  "databases": [
    {
      "name": "db_Cuentas",
      "collections": [
        { "name": "cuentas", "count": 15 }
      ]
    }
  ],
  "usage": {
    "default": "/api/{collection}",
    "specific": "/api/db/{dbName}/{collection}"
  }
}
```

#### Recargar bases de datos (Hot Reload)
```http
POST /api/reload
GET /api/reload
```

---

### CRUD de Colecciones

Existen dos formas de acceder a las colecciones:

| Tipo | Ruta | Descripción |
|------|------|-------------|
| **Default** | `/api/{collection}` | Usa la primera base de datos |
| **Específica** | `/api/db/{dbName}/{collection}` | Usa una base de datos específica |

---

#### Listar todos los items
```http
GET /api/{collection}
GET /api/db/{dbName}/{collection}
```

**Respuesta:**
```json
[
  { "id": "uuid-1", "name": "Item 1" },
  { "id": "uuid-2", "name": "Item 2" }
]
```

---

#### Obtener item por ID
```http
GET /api/{collection}/{id}
GET /api/db/{dbName}/{collection}/{id}
```

**Respuesta:**
```json
{ "id": "uuid-1", "name": "Item 1", "email": "item@test.com" }
```

---

#### Crear nuevo item
```http
POST /api/{collection}
POST /api/db/{dbName}/{collection}
Content-Type: application/json

{
  "name": "Nuevo Item",
  "email": "nuevo@test.com"
}
```

**Respuesta (201):**
```json
{
  "id": "auto-generated-uuid",
  "name": "Nuevo Item",
  "email": "nuevo@test.com"
}
```

---

#### Actualizar item (Reemplazo completo)
```http
PUT /api/{collection}/{id}
PUT /api/db/{dbName}/{collection}/{id}
Content-Type: application/json

{
  "name": "Item Actualizado",
  "email": "actualizado@test.com"
}
```

---

#### Actualizar item (Parcial)
```http
PATCH /api/{collection}/{id}
PATCH /api/db/{dbName}/{collection}/{id}
Content-Type: application/json

{
  "name": "Solo actualizar nombre"
}
```

---

#### Eliminar item
```http
DELETE /api/{collection}/{id}
DELETE /api/db/{dbName}/{collection}/{id}
```

**Respuesta:** `204 No Content`

---

### Búsqueda Avanzada

#### Búsqueda de Texto Completo

| Parámetro | Descripción | Ejemplo |
|-----------|-------------|---------|
| `_q` | Busca en todos los campos | `?_q=alice` |
| `_search[campo]` | Busca en un campo específico | `?_search[email]=gmail` |

```http
GET /api/users?_q=alice
GET /api/users?_search[email]=gmail.com
```

---

#### Filtros de Igualdad

```http
GET /api/users?status=active
GET /api/users?role=admin&status=active
```

---

#### Operadores de Comparación

| Operador | Descripción | Ejemplo |
|----------|-------------|---------|
| `campo_gt` | Mayor que | `?age_gt=25` |
| `campo_gte` | Mayor o igual | `?age_gte=25` |
| `campo_lt` | Menor que | `?age_lt=30` |
| `campo_lte` | Menor o igual | `?age_lte=30` |
| `campo_ne` | No igual a | `?status_ne=deleted` |

```http
GET /api/products?price_gte=10&price_lte=100
GET /api/users?age_gt=18&status_ne=banned
```

---

#### Operadores de Patrón

| Operador | Descripción | Ejemplo |
|----------|-------------|---------|
| `campo_like` | Patrón con wildcards (`*`, `?`) | `?name_like=A*` |
| `campo_in` | Valor en lista | `?status_in=active,pending` |
| `campo_contains` | Array contiene valor | `?tags_contains=admin` |

```http
GET /api/users?email_like=*@gmail.com
GET /api/users?role_in=admin,moderator
GET /api/users?tags_contains=premium
```

---

#### Ordenamiento

| Parámetro | Descripción | Valores |
|-----------|-------------|---------|
| `_sort` | Campo para ordenar | Nombre del campo |
| `_order` | Dirección | `asc` (default), `desc` |

```http
GET /api/users?_sort=createdAt&_order=desc
GET /api/products?_sort=price&_order=asc
```

---

#### Paginación

| Parámetro | Descripción | Default |
|-----------|-------------|---------|
| `_page` | Número de página (1-based) | - |
| `_limit` | Items por página | 10 |

```http
GET /api/users?_page=2&_limit=20
```

**Respuesta con paginación:**
```json
{
  "data": [...],
  "total": 150,
  "page": 2,
  "limit": 20,
  "totalPages": 8
}
```

---

#### Selección de Campos

```http
GET /api/users?_select=name,email,avatar
```

**Respuesta:**
```json
[
  { "id": "1", "name": "Alice", "email": "alice@test.com", "avatar": "url" }
]
```

> **Nota:** El campo `id` siempre se incluye automáticamente.

---

#### Búsqueda Global (Multi-Colección)

```http
GET /api/_search?q=texto
GET /api/_search?q=texto&collections=users,orders
```

**Respuesta:**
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

### Utilidades

#### Listar colecciones de una base de datos
```http
GET /api/_collections
GET /api/db/{dbName}
```

**Respuesta:**
```json
[
  { "name": "users", "count": 150 },
  { "name": "products", "count": 45 }
]
```

#### Estadísticas de colección
```http
GET /api/_stats/{collection}
```

**Respuesta:**
```json
{
  "count": 150,
  "fields": ["id", "name", "email", "createdAt"],
  "sample": { "id": "1", "name": "Alice", ... }
}
```

---

## Agregar Nuevos JSON

### Método 1: Crear archivo manualmente

1. Crear un archivo JSON en el directorio `data/`:

```bash
touch data/db_MiNuevaDB.json
```

2. Agregar contenido inicial (objeto con colecciones):

```json
{
  "usuarios": [
    { "id": "1", "nombre": "Usuario 1" }
  ],
  "configuracion": [
    { "id": "config-1", "clave": "tema", "valor": "oscuro" }
  ]
}
```

3. Recargar bases de datos:

```bash
curl -X POST http://localhost:3000/api/reload
```

---

### Método 2: Crear vía API

1. Usar el endpoint con una nueva colección (se crea automáticamente):

```bash
curl -X POST http://localhost:3000/api/nueva_coleccion \
  -H "Content-Type: application/json" \
  -d '{"nombre": "Primer item"}'
```

> **Nota:** Esto crea la colección en la base de datos por defecto.

---

### Estructura de archivos JSON

Cada archivo JSON en `data/` debe seguir esta estructura:

```json
{
  "nombre_coleccion_1": [
    { "id": "uuid", "campo1": "valor1" },
    { "id": "uuid", "campo2": "valor2" }
  ],
  "nombre_coleccion_2": [
    { "id": "uuid", "data": "..." }
  ]
}
```

**Convenciones:**
- El nombre del archivo define el nombre de la base de datos
- Prefijo recomendado: `db_NombreDB.json`
- Cada key del objeto raíz es una colección
- Cada colección es un array de objetos
- El campo `id` se genera automáticamente si no se proporciona

---

### Ejemplo: Nueva base de datos de productos

1. Crear `data/db_Productos.json`:

```json
{
  "productos": [],
  "categorias": [],
  "inventario": []
}
```

2. Recargar:
```bash
curl http://localhost:3000/api/reload
```

3. Verificar:
```bash
curl http://localhost:3000/api/databases
```

4. Usar:
```bash
# Agregar producto
curl -X POST http://localhost:3000/api/db/db_Productos/productos \
  -H "Content-Type: application/json" \
  -d '{"nombre": "Laptop", "precio": 999.99}'

# Listar productos
curl http://localhost:3000/api/db/db_Productos/productos
```

---

## Variables de Entorno

Crear archivo `.env` en la raíz (opcional):

```env
PORT=3000
DATA_DIR=./data
```

| Variable | Descripción | Default |
|----------|-------------|---------|
| `PORT` | Puerto del servidor | `3000` |
| `DATA_DIR` | Directorio de bases de datos | `./data` |

---

## Ejemplos de Uso

### cURL

```bash
# Listar usuarios
curl http://localhost:3000/api/users

# Crear usuario
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name": "Alice", "email": "alice@test.com"}'

# Buscar usuarios mayores de 25 con email de Gmail
curl "http://localhost:3000/api/users?age_gt=25&email_like=*@gmail.com"

# Paginación con ordenamiento
curl "http://localhost:3000/api/users?_page=1&_limit=10&_sort=createdAt&_order=desc"

# Búsqueda global
curl "http://localhost:3000/api/_search?q=alice"
```

### JavaScript (Fetch)

```javascript
// Listar items
const users = await fetch('/api/users').then(r => r.json());

// Crear item
const newUser = await fetch('/api/users', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Alice', email: 'alice@test.com' })
}).then(r => r.json());

// Búsqueda avanzada
const results = await fetch('/api/users?_q=alice&_page=1&_limit=10')
  .then(r => r.json());
```

---

## Testing

```bash
# Todos los tests del backend
npm test

# Tests específicos del backend
npm run test:core      # Motor y búsqueda
npm run test:api       # Endpoints REST
npm run test:adapters  # Adaptadores de storage
npm run test:stress    # Tests de carga

# Tests de integración
npm run test:integration

# Tests del frontend
npm run test:front     # Utilidades, validadores y cliente API
```

---

## Licencia

MIT License - Ver [LICENSE](LICENSE) para más detalles.

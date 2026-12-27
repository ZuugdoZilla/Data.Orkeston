# JSON Engine REST API Documentation

## API Explorer Style Guide

Complete REST API documentation for the JSON Engine multi-database system with zero-dependency architecture.

---

## Table of Contents

1. [Base Information](#base-information)
2. [Database Operations](#database-operations)
3. [Collection Operations](#collection-operations)
4. [CRUD Operations](#crud-operations)
5. [Search Operations](#search-operations)
6. [Admin Operations](#admin-operations)

---

## Base Information

### Base URL
```
http://localhost:3000/api
```

### Authentication
None (Zero-Dependency System)

### Response Format
All responses are in JSON format with appropriate HTTP status codes.

### Error Response Format
```json
{
  "error": "Error message description",
  "details": "Additional error information (optional)"
}
```

---

## Database Operations

### Get All Databases

#### **Operation Information**

| Property | Value |
|----------|-------|
| **Operation** | Get Databases |
| **HTTP Method** | GET |
| **Endpoint** | `/api/databases` |
| **Description** | Retrieves a list of all available databases with their collections and counts |
| **Authentication** | None |

#### **API Request**

**Request URL:**
```
GET http://localhost:3000/api/databases
```

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Query Parameters:**
None

**Request Body:**
None

**Example cURL:**
```bash
curl -X GET "http://localhost:3000/api/databases" \
  -H "Content-Type: application/json"
```

#### **API Responses**

**Success Response (200 OK)**
```json
{
  "databases": [
    {
      "name": "cuentas",
      "displayName": "db_Cuentas",
      "collections": [
        {
          "name": "users",
          "count": 2
        }
      ]
    },
    {
      "name": "pagos",
      "displayName": "db_Pagos",
      "collections": [
        {
          "name": "Pagos",
          "count": 2
        }
      ]
    }
  ],
  "usage": {
    "default": "/api/{collection}",
    "specific": "/api/db/{dbName}/{collection}"
  }
}
```

| Status | Description |
|--------|-------------|
| **200** | Successfully retrieved all databases |
| **500** | Internal server error |

---

### Get Database Collections

#### **Operation Information**

| Property | Value |
|----------|-------|
| **Operation** | Get Database Collections |
| **HTTP Method** | GET |
| **Endpoint** | `/api/db/{dbName}` |
| **Description** | Retrieves all collections and their row counts for a specific database |
| **Authentication** | None |

#### **API Request**

**Request URL:**
```
GET http://localhost:3000/api/db/{dbName}
```

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `dbName` | string | Yes | Name of the database (e.g., cuentas, pagos, user_access) |

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Request Body:**
None

**Example cURL:**
```bash
curl -X GET "http://localhost:3000/api/db/cuentas" \
  -H "Content-Type: application/json"
```

#### **API Responses**

**Success Response (200 OK)**
```json
{
  "collections": [
    {
      "name": "users",
      "count": 2
    }
  ]
}
```

**Error Response (404 Not Found)**
```json
{
  "error": "Database 'invalid_db' not found",
  "available": ["cuentas", "pagos", "periodo_pagos", "user_access", "user_integrantes", "user_profile"]
}
```

| Status | Description |
|--------|-------------|
| **200** | Successfully retrieved collections |
| **404** | Database not found |
| **500** | Internal server error |

---

## Collection Operations

### Get All Records from Collection

#### **Operation Information**

| Property | Value |
|----------|-------|
| **Operation** | List Collection Records |
| **HTTP Method** | GET |
| **Endpoint** | `/api/db/{dbName}/{collection}` |
| **Description** | Retrieves all records from a specific collection with optional filtering, sorting, and pagination |
| **Authentication** | None |

#### **API Request**

**Request URL:**
```
GET http://localhost:3000/api/db/{dbName}/{collection}
```

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `dbName` | string | Yes | Database name (e.g., cuentas) |
| `collection` | string | Yes | Collection name (e.g., users) |

**Query Parameters:**

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `field` | string | Filter by exact field value | `?name=Alice` |
| `_sort` | string | Field to sort by | `?_sort=createdAt` |
| `_order` | string | Sort order: `asc` or `desc` | `?_order=desc` |
| `_page` | number | Page number (1-based) | `?_page=2` |
| `_limit` | number | Records per page | `?_limit=10` |

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Request Body:**
None

**Example cURLs:**

Simple list:
```bash
curl -X GET "http://localhost:3000/api/db/cuentas/users" \
  -H "Content-Type: application/json"
```

With filtering:
```bash
curl -X GET "http://localhost:3000/api/db/cuentas/users?name=Alice&age=30" \
  -H "Content-Type: application/json"
```

With pagination and sorting:
```bash
curl -X GET "http://localhost:3000/api/db/cuentas/users?_page=1&_limit=10&_sort=name&_order=asc" \
  -H "Content-Type: application/json"
```

#### **API Responses**

**Success Response (200 OK) - Without Pagination**
```json
[
  {
    "id": "addb8c85-f263-465c-9046-fef948e88577",
    "name": "Alice",
    "age": 30
  },
  {
    "id": "5cd84292-6a3f-4697-b76b-a0dfb862f51f",
    "name": "Bob",
    "age": 25
  }
]
```

**Success Response (200 OK) - With Pagination**
```json
{
  "data": [
    {
      "id": "addb8c85-f263-465c-9046-fef948e88577",
      "name": "Alice",
      "age": 30
    }
  ],
  "total": 100,
  "page": 1,
  "limit": 10,
  "totalPages": 10
}
```

| Status | Description |
|--------|-------------|
| **200** | Successfully retrieved records |
| **500** | Internal server error |

---

### Get Single Record by ID

#### **Operation Information**

| Property | Value |
|----------|-------|
| **Operation** | Get Record by ID |
| **HTTP Method** | GET |
| **Endpoint** | `/api/db/{dbName}/{collection}/{id}` |
| **Description** | Retrieves a single record from a collection by its unique identifier |
| **Authentication** | None |

#### **API Request**

**Request URL:**
```
GET http://localhost:3000/api/db/{dbName}/{collection}/{id}
```

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `dbName` | string | Yes | Database name |
| `collection` | string | Yes | Collection name |
| `id` | string | Yes | Record ID (UUID format) |

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Request Body:**
None

**Example cURL:**
```bash
curl -X GET "http://localhost:3000/api/db/cuentas/users/addb8c85-f263-465c-9046-fef948e88577" \
  -H "Content-Type: application/json"
```

#### **API Responses**

**Success Response (200 OK)**
```json
{
  "id": "addb8c85-f263-465c-9046-fef948e88577",
  "name": "Alice",
  "age": 30
}
```

**Error Response (404 Not Found)**
```json
{
  "error": "Not Found"
}
```

| Status | Description |
|--------|-------------|
| **200** | Record found |
| **404** | Record not found |
| **500** | Internal server error |

---

## CRUD Operations

### Create Record

#### **Operation Information**

| Property | Value |
|----------|-------|
| **Operation** | Create New Record |
| **HTTP Method** | POST |
| **Endpoint** | `/api/db/{dbName}/{collection}` |
| **Description** | Creates a new record in a collection. The system automatically generates a UUID if not provided |
| **Authentication** | None |

#### **API Request**

**Request URL:**
```
POST http://localhost:3000/api/db/{dbName}/{collection}
```

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `dbName` | string | Yes | Database name |
| `collection` | string | Yes | Collection name |

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `*` | object | Yes | Any JSON object fields (custom schema) |

**Example Request Body:**
```json
{
  "name": "Emma",
  "age": 27,
  "email": "emma@example.com"
}
```

**Example cURL:**
```bash
curl -X POST "http://localhost:3000/api/db/cuentas/users" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Emma",
    "age": 27,
    "email": "emma@example.com"
  }'
```

#### **API Responses**

**Success Response (201 Created)**
```json
{
  "id": "f37370f0-25bb-405f-a8ab-73e322936371",
  "name": "Emma",
  "age": 27,
  "email": "emma@example.com"
}
```

**Error Response (400 Bad Request)**
```json
{
  "error": "Invalid JSON"
}
```

| Status | Description |
|--------|-------------|
| **201** | Record created successfully |
| **400** | Invalid request body |
| **500** | Internal server error |

---

### Update Record (Full Replace)

#### **Operation Information**

| Property | Value |
|----------|-------|
| **Operation** | Replace Record |
| **HTTP Method** | PUT |
| **Endpoint** | `/api/db/{dbName}/{collection}/{id}` |
| **Description** | Replaces the entire record with the provided data. All fields must be provided |
| **Authentication** | None |

#### **API Request**

**Request URL:**
```
PUT http://localhost:3000/api/db/{dbName}/{collection}/{id}
```

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `dbName` | string | Yes | Database name |
| `collection` | string | Yes | Collection name |
| `id` | string | Yes | Record ID |

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `*` | object | Yes | Complete replacement object |

**Example Request Body:**
```json
{
  "name": "Emma Updated",
  "age": 28,
  "email": "emma.updated@example.com"
}
```

**Example cURL:**
```bash
curl -X PUT "http://localhost:3000/api/db/cuentas/users/f37370f0-25bb-405f-a8ab-73e322936371" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Emma Updated",
    "age": 28,
    "email": "emma.updated@example.com"
  }'
```

#### **API Responses**

**Success Response (200 OK)**
```json
{
  "id": "f37370f0-25bb-405f-a8ab-73e322936371",
  "name": "Emma Updated",
  "age": 28,
  "email": "emma.updated@example.com"
}
```

**Error Response (404 Not Found)**
```json
{
  "error": "Not Found"
}
```

| Status | Description |
|--------|-------------|
| **200** | Record replaced successfully |
| **404** | Record not found |
| **500** | Internal server error |

---

### Update Record (Partial Update)

#### **Operation Information**

| Property | Value |
|----------|-------|
| **Operation** | Partial Update Record |
| **HTTP Method** | PATCH |
| **Endpoint** | `/api/db/{dbName}/{collection}/{id}` |
| **Description** | Updates only the provided fields in a record. Other fields are preserved |
| **Authentication** | None |

#### **API Request**

**Request URL:**
```
PATCH http://localhost:3000/api/db/{dbName}/{collection}/{id}
```

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `dbName` | string | Yes | Database name |
| `collection` | string | Yes | Collection name |
| `id` | string | Yes | Record ID |

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `*` | object | No | Partial object with fields to update |

**Example Request Body:**
```json
{
  "age": 29
}
```

**Example cURL:**
```bash
curl -X PATCH "http://localhost:3000/api/db/cuentas/users/f37370f0-25bb-405f-a8ab-73e322936371" \
  -H "Content-Type: application/json" \
  -d '{
    "age": 29
  }'
```

#### **API Responses**

**Success Response (200 OK)**
```json
{
  "id": "f37370f0-25bb-405f-a8ab-73e322936371",
  "name": "Emma Updated",
  "age": 29,
  "email": "emma.updated@example.com"
}
```

**Error Response (404 Not Found)**
```json
{
  "error": "Not Found"
}
```

| Status | Description |
|--------|-------------|
| **200** | Record updated successfully |
| **404** | Record not found |
| **500** | Internal server error |

---

### Delete Record

#### **Operation Information**

| Property | Value |
|----------|-------|
| **Operation** | Delete Record |
| **HTTP Method** | DELETE |
| **Endpoint** | `/api/db/{dbName}/{collection}/{id}` |
| **Description** | Permanently deletes a record from a collection |
| **Authentication** | None |

#### **API Request**

**Request URL:**
```
DELETE http://localhost:3000/api/db/{dbName}/{collection}/{id}
```

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `dbName` | string | Yes | Database name |
| `collection` | string | Yes | Collection name |
| `id` | string | Yes | Record ID |

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Request Body:**
None

**Example cURL:**
```bash
curl -X DELETE "http://localhost:3000/api/db/cuentas/users/f37370f0-25bb-405f-a8ab-73e322936371" \
  -H "Content-Type: application/json"
```

#### **API Responses**

**Success Response (204 No Content)**
```
(empty body)
```

**Error Response (404 Not Found)**
```json
{
  "error": "Not Found"
}
```

| Status | Description |
|--------|-------------|
| **204** | Record deleted successfully |
| **404** | Record not found |
| **500** | Internal server error |

---

## Search Operations

### Global Text Search

#### **Operation Information**

| Property | Value |
|----------|-------|
| **Operation** | Global Text Search |
| **HTTP Method** | GET |
| **Endpoint** | `/api/_search` |
| **Description** | Performs a full-text search across all databases and collections |
| **Authentication** | None |

#### **API Request**

**Request URL:**
```
GET http://localhost:3000/api/_search?q={query}&collections={col1,col2}
```

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `q` | string | Yes | Search query text |
| `collections` | string | No | Comma-separated collection names to limit search scope |

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Request Body:**
None

**Example cURLs:**

Simple global search:
```bash
curl -X GET "http://localhost:3000/api/_search?q=Alice" \
  -H "Content-Type: application/json"
```

Search specific collections:
```bash
curl -X GET "http://localhost:3000/api/_search?q=Alice&collections=users,Pagos" \
  -H "Content-Type: application/json"
```

#### **API Responses**

**Success Response (200 OK)**
```json
{
  "query": "Alice",
  "results": [
    {
      "database": "cuentas",
      "collection": "users",
      "matches": [
        {
          "id": "addb8c85-f263-465c-9046-fef948e88577",
          "name": "Alice",
          "age": 30
        }
      ],
      "total": 1
    },
    {
      "database": "pagos",
      "collection": "Pagos",
      "matches": [
        {
          "id": "addb8c85-f263-465c-9046-fef948e88577",
          "name": "Alice",
          "age": 30
        }
      ],
      "total": 1
    }
  ],
  "totalMatches": 2
}
```

**Error Response (400 Bad Request)**
```json
{
  "error": "Missing query parameter: q"
}
```

| Status | Description |
|--------|-------------|
| **200** | Search completed |
| **400** | Missing required query parameter |
| **500** | Internal server error |

---

### Collection Statistics

#### **Operation Information**

| Property | Value |
|----------|-------|
| **Operation** | Get Collection Statistics |
| **HTTP Method** | GET |
| **Endpoint** | `/api/_stats/{dbName}/{collection}` |
| **Description** | Retrieves statistical information about a collection including record count, fields, and sample record |
| **Authentication** | None |

#### **API Request**

**Request URL:**
```
GET http://localhost:3000/api/_stats/{dbName}/{collection}
```

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `dbName` | string | Yes | Database name |
| `collection` | string | Yes | Collection name |

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Request Body:**
None

**Example cURL:**
```bash
curl -X GET "http://localhost:3000/api/_stats/cuentas/users" \
  -H "Content-Type: application/json"
```

#### **API Responses**

**Success Response (200 OK)**
```json
{
  "count": 3,
  "fields": [
    "id",
    "name",
    "age",
    "email"
  ],
  "sample": {
    "id": "addb8c85-f263-465c-9046-fef948e88577",
    "name": "Alice",
    "age": 30
  }
}
```

| Status | Description |
|--------|-------------|
| **200** | Statistics retrieved successfully |
| **500** | Internal server error |

---

## Admin Operations

### Reload All Databases

#### **Operation Information**

| Property | Value |
|----------|-------|
| **Operation** | Reload Databases |
| **HTTP Method** | POST, GET |
| **Endpoint** | `/api/reload` |
| **Description** | Reloads all databases from disk into memory. Useful for hot-reload scenarios |
| **Authentication** | None |

#### **API Request**

**Request URL:**
```
POST http://localhost:3000/api/reload
```

**Headers:**
```
Content-Type: application/json
Accept: application/json
```

**Request Body:**
None

**Example cURLs:**

Using POST:
```bash
curl -X POST "http://localhost:3000/api/reload" \
  -H "Content-Type: application/json"
```

Using GET:
```bash
curl -X GET "http://localhost:3000/api/reload" \
  -H "Content-Type: application/json"
```

#### **API Responses**

**Success Response (200 OK)**
```json
{
  "success": true,
  "message": "Databases reloaded",
  "added": ["new_database"],
  "removed": ["old_database"],
  "total": 7
}
```

| Status | Description |
|--------|-------------|
| **200** | Databases reloaded successfully |
| **500** | Internal server error |

---

## HTTP Status Codes Reference

| Code | Name | Description |
|------|------|-------------|
| **200** | OK | Successful GET request |
| **201** | Created | Successful POST request |
| **204** | No Content | Successful DELETE request |
| **400** | Bad Request | Invalid request parameters or body |
| **404** | Not Found | Resource not found |
| **405** | Method Not Allowed | Unsupported HTTP method |
| **500** | Internal Server Error | Server-side error |

---

## Common Error Scenarios

### Invalid JSON in Request Body
```json
{
  "error": "Invalid JSON"
}
```

### Database Not Found
```json
{
  "error": "Database 'invalid_name' not found",
  "available": ["cuentas", "pagos", "user_access"]
}
```

### Record Not Found
```json
{
  "error": "Not Found"
}
```

### Missing Required Query Parameter
```json
{
  "error": "Missing query parameter: q"
}
```

---

## Rate Limiting

No rate limiting is enforced by default in this zero-dependency system.

---

## CORS Configuration

The API allows requests from any origin:
- `Access-Control-Allow-Origin: *`
- `Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS`
- `Access-Control-Allow-Headers: Content-Type`

---

## Implementation Notes

- **Zero Dependencies**: The entire API is built with native Node.js APIs
- **Automatic UUID Generation**: Records created via POST automatically receive a UUID
- **Case Sensitivity**: Search queries are case-insensitive by default
- **Mutex Locking**: All write operations use mutex locks to prevent race conditions
- **Data Persistence**: All changes are immediately persisted to disk
- **Hot Reload**: Use `/api/reload` to refresh databases without restarting

---

## Version Information

- **API Version**: 1.0.0
- **Last Updated**: December 2026
- **Node.js Requirement**: >= 22.0.0
- **TypeScript**: 5.4.0+

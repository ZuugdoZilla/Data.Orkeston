# Actividades, Fases y Tareas (Backlog)

## Fases del Proyecto
1. **Fase 1:** Diseño & Contratos (Arquitecto, PO) - Definición de interfaces TS y OpenAPI.
2. **Fase 2:** Motor de Adaptadores TS (Dev 1) - Cache, FileSystem, DB Browser.
3. **Fase 3:** API Engine FastAPI (Dev 2) - Enrutador dinámico, middlewares.
4. **Fase 4:** Integración & Estrés (QA, Equipo) - Benchmarks y correcciones.

## Tareas por Épica
### Épica 1: Adaptadores de Almacenamiento
* Tarea 1.1: Interfaz genérica `StorageAdapter<T>`.
* Tarea 1.2: Implementar `CacheAdapter` con TTL.
* Tarea 1.3: Implementar `FileSystemAdapter` con escritura atómica.
* Tarea 1.4: Implementar `BrowserStorageAdapter` (IndexedDB/localStorage).

### Épica 2: Servidor REST FastAPI
* Tarea 2.1: Enrutador dinámico `/api/{collection}` (CRUD).
* Tarea 2.2: Middleware de paginación (`_page`, `_limit`).
* Tarea 2.3: Filtros y ordenamiento multivariable (`_sort`, `_order`).

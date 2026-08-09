# ADR-001: Arquitectura Base del Motor JSON y Servidor REST

## 1. Diseño del Patrón Adapter: Interfaz `StorageAdapter<T>`
Para garantizar un desacoplamiento total de dependencias externas, se define un contrato genérico en TypeScript. Cualquier implementación de almacenamiento (Memoria, Disco, IndexedDB) debe cumplir con la siguiente firma asíncrona:

```typescript
// src/adapters/base.ts
export interface StorageAdapter<T> {
  init(): Promise<void>;
  read(): Promise<T | null>;
  write(data: T): Promise<void>;
}
```
**Decisión:** Se utiliza un enfoque de lectura/escritura de instantáneas completas (Snapshot). El estado en vivo se mantiene en memoria, y `write()` sincroniza el estado final con el medio físico.

## 2. Manejo de Concurrencia (Lock File & Mutex)
Para prevenir la corrupción de datos ante múltiples peticiones concurrentes, implementamos un sistema híbrido:

* **Mutex en Memoria (Node.js):** Una cola de promesas asegura que solo una operación de escritura se ejecute a la vez dentro del hilo principal.
* **Escritura Atómica en Disco:** Patrón *Write-to-temp-and-rename*. 
  1. Escribe a `.json.tmp`.
  2. Renombra a `.json` (Operación atómica a nivel de Sistema Operativo usando `node:fs/promises`).

## 3. Esquema FastAPI: Arquitectura de Modelos Dinámicos
Dado que las colecciones JSON no tienen un esquema rígido predefinido, se utiliza `pydantic.create_model` para generar validaciones estáticas en tiempo de ejecución.

* **SchemaRegistry:** Infiere tipos nativos de Python (`int`, `str`, `bool`) a partir del primer objeto de la colección y genera un `BaseModel` dinámico.
* **Integración:** El enrutador de FastAPI inyecta este modelo para validar payloads `POST`/`PUT` al vuelo, retornando automáticamente un HTTP 422 si hay inconsistencias.

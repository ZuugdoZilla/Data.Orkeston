# Alcance del Loop de Desarrollo y Ciclo de QA/Arquitectura

## 1. Alcance del Loop (Iteración)
Cada iteración (Sprint de 1 semana) abarca el diseño, desarrollo, y validación de **una capacidad funcional completa** (Ej. "Completar FileSystemAdapter" o "Terminar Paginación en FastAPI"). 
* **Scope:** 
  - Codificación con unit tests iniciales (Dev).
  - Bloqueo de la feature (Code Freeze parcial).
  - Ejecución del ciclo de QA.
  - Revisión del Arquitecto para refactorización o aprobación.

## 2. Modelo de Aviso al Tester (Notificación de QA Trigger)
Cuando un desarrollador termina una historia, se genera automáticamente (o manualmente en el ticket) el siguiente formato de aviso para que el Tester inicie las pruebas:

---
**[AVISO DE PRUEBAS LISTAS]**
* **Ticket/Historia:** [ID] - [Nombre de la Historia]
* **Componente:** [TS Storage / FastAPI Server]
* **Rama/Commit:** `feature/FS-adapter-atomic`
* **Instrucciones de Despliegue Local:**
  ```bash
  npm run build && npm run start:test
  # o para FastAPI
  uvicorn api.main:app --reload
  ```
* **Endpoints/Métodos a Probar:** `adapter.write()`, `GET /api/users?_page=1`
* **Casos Críticos Esperados:** 
  1. Forzar cierre inesperado durante la escritura.
  2. Enviar peticiones concurrentes (Race conditions).
---

## 3. Revisión del Arquitecto y Generación de Nuevas Tareas
Una vez que el Tester finaliza las pruebas (aprobadas o con bugs):
1. **Reporte de QA:** El tester entrega la matriz de resultados y logs de fallos.
2. **Architect Review (Revisión del Arquitecto):**
   * Revisa el código base buscando violaciones a los principios "Zero-Dependency" o acoplamiento innecesario.
   * Analiza el reporte de rendimiento/fallos de QA.
3. **Ajuste y Nuevas Tareas:** 
   * Si hay fallos arquitectónicos (ej. el Lock de disco no sirve en Windows): El Arquitecto crea tareas de *Refactor Técnico*.
   * Si la feature es aprobada: El Arquitecto redacta las tareas técnicas para la siguiente fase del proyecto, detallando las interfaces necesarias para el siguiente desarrollador.

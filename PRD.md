# PRD — Asistente de Contratación (ATS con IA)

**Versión:** 1.0
**Fecha:** 31 de julio de 2026
**Estado:** En desarrollo
**Stack:** Next.js (App Router) · TypeScript · Tailwind CSS · Prisma · SQLite · Gemini API

---

## 1. Resumen ejecutivo

El **Asistente de Contratación** es una aplicación web tipo ATS (Applicant Tracking System) que permite a reclutadores y equipos de talento gestionar procesos de contratación de principio a fin: creación de puestos, carga y evaluación automática de hojas de vida mediante IA, filtrado por umbral de puntaje, seguimiento de candidatos a través de un pipeline y control del estado de cada puesto.

El valor diferencial es la **evaluación automática con IA**: el sistema analiza cada CV contra los requisitos del puesto y entrega un puntaje general, puntajes por dimensión (habilidades, experiencia, educación, ajuste cultural), fortalezas, debilidades, riesgos, recomendación de contratación y preguntas sugeridas para entrevista.

## 2. Problema y oportunidad

### Problema
- La revisión manual de hojas de vida consume horas por puesto y es propensa a sesgos e inconsistencia entre revisores.
- No existe una vista unificada del estado de cada proceso (qué puestos están activos, pausados, cerrados o con meta cumplida).
- El seguimiento del avance de cada candidato (revisado → preseleccionado → entrevista → oferta → contratado) se hace fuera de la herramienta (hojas de cálculo, correo), perdiendo trazabilidad.

### Oportunidad
- Automatizar el primer filtro de CVs con IA para que el equipo humano solo revise los candidatos con mayor potencial.
- Centralizar el pipeline y el estado de los puestos en una sola herramienta con vista de panel (Dashboard).

## 3. Usuarios objetivo

| Persona | Descripción | Necesidad principal |
|---|---|---|
| Reclutador | Gestiona procesos de contratación | Crear puestos, evaluar CVs, avanzar candidatos en el pipeline |
| Hiring Manager | Decide contrataciones | Ver filtro por puntaje y recomendaciones de la IA |
| Equipo de talento | Administra el portafolio de puestos | Conocer el estado de cada proceso (activo, pausado, cerrado, meta cumplida) |

*Nota: en la versión actual no existe autenticación ni roles; la aplicación es de uso interno por un solo equipo.*

## 4. Funcionalidades

### 4.1 Gestión de puestos
- Crear un puesto con título, empresa y descripción (se usa la descripción para evaluar afinidad con los CVs).
- Ver detalle del puesto con estadísticas: total de candidatos, cuántos pasan el filtro y cuántos son descartados.
- Eliminar un puesto (en cascada, elimina candidatos asociados, evaluaciones y notas del proceso).

### 4.2 Estados del puesto
- Cada puesto tiene un estado editable desde **Dashboard**, **Puestos** y **detalle del puesto**:

| Estado | Significado | Color |
|---|---|---|
| Activo | Proceso de reclutamiento en curso | Azul |
| En pausa | Proceso detenido temporalmente | Ámbar |
| Cerrado | Proceso finalizado sin contratación | Rojo |
| Meta cumplida | Se alcanzó la meta de contrataciones | Verde |

### 4.3 Evaluación de CVs con IA
- Cargar múltiples CVs (PDF / texto) por puesto desde la ruta "Evaluar CVs".
- El sistema procesa cada archivo por etapas: extracción de texto → análisis con IA → guardado de la evaluación.
- Progreso en tiempo real por candidato (procesando, analizando con IA, completado, error).
- Cada evaluación genera:
  - Puntaje general (0–100).
  - Puntaje por dimensión: habilidades, experiencia, educación y ajuste cultural.
  - Habilidades: coincidentes, críticas faltantes y adicionales.
  - Experiencia laboral y educación extraídas del CV.
  - Fortalezas y debilidades.
  - Recomendación de contratación: SI / NO / CONDICIONAL.
  - Riesgos y banderas rojas.
  - Preguntas sugeridas para entrevista.
  - Resumen ATS con palabras clave faltantes.

### 4.4 Filtro ATS
- Control deslizante de umbral de puntaje (0–100) que clasifica a los candidatos en "Pasan filtro" o "Descartados".
- Opción "Ocultar descartados" para ocultar a los candidatos por debajo del umbral.
- Estadísticas dinámicas que se actualizan al mover el umbral.

### 4.5 Pipeline de candidatos
- Cada candidato asociado a un puesto tiene un estado de pipeline: **Nuevo, Revisado, Preseleccionado, Entrevista, Oferta, Contratado, Rechazado**.
- El estado se cambia desde el listado de candidatos (desplegable) o desde el perfil del candidato (botones de acción).
- Cada estado tiene su propio color para identificación visual rápida.

### 4.6 Perfil de candidato
- Datos personales: nombre, email, teléfono, ubicación, LinkedIn, cargo actual, años de experiencia, habilidades y fuente.
- Evaluación detallada: puntaje general (anillo), gráfico radial por dimensiones, fortalezas, debilidades, riesgos, recomendación y preguntas para entrevista.
- Historial de evaluaciones del candidato en otros puestos.
- Acciones de pipeline por puesto.
- Notas internas por candidato–puesto (creación y lectura).

### 4.7 Dashboard
- Tarjetas de métricas: puestos activos (solo estado Activo), total de candidatos evaluados y última actividad.
- Lista de puestos con búsqueda por estado mediante **chips de filtro** (Todos, Activo, En pausa, Cerrado, Meta cumplida).
- Cambio de estado del puesto directamente desde la lista.
- Acceso rápido a creación de puestos y a cada puesto.

### 4.8 Lista de Puestos
- Búsqueda por texto (título o empresa) combinada con **chips de filtro por estado**.
- Cambio de estado del puesto desde la fila sin navegar al detalle.
- Vista vacía con mensaje contextual ("No hay puestos aún" vs. "No se encontraron puestos").

## 5. Requisitos de interfaz y UX

- Tema oscuro consistente con acentos azul/cian (`#1E88FF`, `#22C1FF`) y colores semánticos por estado.
- Diseño responsivo (tarjetas en grid adaptables).
- Estados de carga visibles (spinners) y manejo de errores con mensajes claros.
- Interacciones sin pérdida de contexto: cambiar estado o pipeline no debe navegar a otra página.
- Accesibilidad básica: etiquetas en formularios, contraste adecuado, foco visible en controles.

## 6. Requisitos no funcionales

- **Rendimiento:** carga de listados bajo 500 ms con conjuntos típicos (< 100 puestos, < 500 candidatos).
- **Persistencia:** SQLite vía Prisma; migraciones versionadas en `prisma/`.
- **IA:** uso de Gemini API con manejo de errores (429/503) y respaldo de mensajes claros al usuario.
- **Seguridad:** sin secretos en repositorio (variables en `.env`, `GEMINI_API_KEY`, `DATABASE_URL`); sin exposición de claves al cliente.
- **Compatibilidad:** navegadores modernos (Chrome, Edge, Firefox, Safari).

## 7. Arquitectura técnica (estado actual)

```
src/
├── app/
│   ├── page.tsx                     # Dashboard
│   ├── jobs/
│   │   ├── page.tsx                 # Lista de puestos + filtros
│   │   ├── new/page.tsx             # Crear puesto
│   │   ├── [id]/page.tsx            # Detalle: stats, filtro ATS, pipeline, estado
│   │   ├── [id]/evaluate/page.tsx   # Evaluación de CVs
│   │   └── [id]/candidates/[candidateId]/page.tsx  # Perfil del candidato
│   └── api/
│       ├── jobs/route.ts            # GET (listar + métricas), POST (crear)
│       ├── jobs/[id]/route.ts       # GET (detalle), PUT (actualizar/estado), DELETE
│       ├── candidates/[id]/route.ts # GET (perfil), PUT (estado pipeline)
│       ├── evaluate/route.ts        # Procesamiento por streaming de CVs
│       └── notes/route.ts           # Notas por candidato–puesto
├── components/                      # UI reutilizable (JobStatusSelect, ScoreRing, etc.)
└── lib/                             # Tipos, Prisma, integración Gemini
```

### Modelo de datos (Prisma)

- **Job**: título, empresa, descripción, habilidades requeridas, estado (`ACTIVE | PAUSED | CLOSED | FILLED`).
- **Candidate**: datos personales, habilidades, texto del CV.
- **Evaluation**: puntaje general, dimensiones, fortalezas/debilidades, riesgos, preguntas, resumen ATS; única por candidato–puesto.
- **CandidateJob**: relación candidato↔puesto con estado de pipeline (`NEW … REJECTED`).
- **Note**: notas internas por candidato–puesto.

## 8. Criterios de aceptación (por feature)

1. **Puestos:** crear un puesto y verlo en Dashboard y Puestos inmediatamente.
2. **Estado de puesto:** cambiar entre los 4 estados desde las 3 superficies (Dashboard, Puestos, detalle) y ver el cambio reflejado en todas.
3. **Evaluación:** subir N CVs y ver el progreso; cada candidato queda con evaluación completa y puntaje.
4. **Filtro ATS:** mover el umbral actualiza las tarjetas Pasan/Descartados; activar "Ocultar descartados" oculta a los de score menor al umbral.
5. **Pipeline:** cambiar el estado de un candidato desde la lista no navega al perfil; el cambio persiste al recargar.
6. **Búsqueda:** combinar texto y chip de estado devuelve solo resultados coincidentes.
7. **Eliminación:** eliminar un puesto pide confirmación y borra en cascada sin romper otras páginas.

## 9. Métricas de éxito

- Tiempo promedio desde la subida de CVs hasta el primer filtro (objetivo: < 5 min por lote).
- % de candidatos descartados por IA que el equipo confirma como correctos (objetivo: > 80%).
- % de puestos que llegan a "Meta cumplida" con seguimiento completo del pipeline.
- Uso activo: puestos con estado actualizado en los últimos 7 días.

## 10. Fuera de alcance (v1)

- Autenticación, roles y permisos.
- Multi-empresa / multi-tenant.
- Envío de correos (ofrecimientos, rechazos automáticos).
- Agendamiento de entrevistas.
- Integración con LinkedIn o portales de empleo.
- Analytics avanzados / exportación de reportes.

## 11. Roadmap sugerido

| Fase | Entregable |
|---|---|
| v1 (actual) | Puestos, estados, evaluación IA, filtro ATS, pipeline, perfil, notas |
| v2 | Autenticación y roles (reclutador vs. hiring manager) |
| v3 | Correos automáticos, agendamiento de entrevistas |
| v4 | Reportes y métricas exportables, integraciones externas |

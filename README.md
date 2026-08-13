# Asistente de Contratación (ATS con IA)

Aplicación web tipo ATS (Applicant Tracking System) para gestionar procesos de contratación de principio a fin: creación de puestos, carga y **evaluación automática de hojas de vida con IA** (Gemini), filtrado por umbral de puntaje, pipeline de candidatos y control del estado de cada puesto.

## Funcionalidades

- **Puestos**: creación, detalle con estadísticas y estados (`Activo`, `En pausa`, `Cerrado`, `Meta cumplida`) editables desde Dashboard, Puestos y detalle.
- **Evaluación de CVs con IA**: carga de múltiples CVs (PDF/texto) por puesto, extracción de texto, análisis con Gemini y guardado de la evaluación con progreso en tiempo real.
  - Puntaje general (0–100) y por dimensión (habilidades, experiencia, educación, ajuste cultural).
  - Habilidades coincidentes / críticas faltantes, fortalezas, debilidades, riesgos, recomendación de contratación (SI / NO / CONDICIONAL), preguntas sugeridas para entrevista y resumen ATS.
- **Filtro ATS**: umbral de puntaje deslizante que clasifica candidatos en "Pasan filtro" / "Descartados".
- **Pipeline de candidatos**: `Nuevo → Revisado → Preseleccionado → Entrevista → Oferta → Contratado / Rechazado`.
- **Perfil de candidato**: datos personales, evaluación detallada, historial en otros puestos y notas internas por candidato–puesto.
- **Dashboard** con métricas y búsqueda de puestos con chips de filtro por estado.
- **Autenticación** de usuarios con sesión JWT y creación automática de un admin inicial.

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · Prisma · PostgreSQL (SQLite en local) · Google Gemini API · JWT (jose)

## Requisitos

- Node.js 20 (ver `.nvmrc`)
- [pnpm](https://pnpm.io/)
- Una API key de Google Gemini (`GEMINI_API_KEY`)

## Setup local

```bash
pnpm install

# 1. Copiar variables de entorno
cp .env.example .env

# 2. Configurar .env (ver sección siguiente)

# 3. Sincronizar la base de datos SQLite local
pnpm db:push

# 4. Ejecutar en desarrollo
pnpm dev
```

Abrir [http://localhost:3000](http://localhost:3000). El primer login usa las credenciales de `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD`.

## Variables de entorno

| Variable | Descripción |
|---|---|
| `GEMINI_API_KEY` | API key de Google Gemini (opcional: `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3` como respaldo) |
| `GEMINI_MODEL` | Modelo de Gemini a usar (ej. `gemini-2.0-flash`) |
| `DATABASE_URL` | Cadena de conexión. Local: `file:./dev.db`; producción: PostgreSQL (Railway) |
| `SESSION_SECRET` | Secreto para firmar sesiones JWT (mín. 16 caracteres). Generar con `openssl rand -base64 32` |
| `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | Credenciales del admin inicial (se crea la primera vez que no existan usuarios) |

## Scripts

| Comando | Descripción |
|---|---|
| `pnpm dev` | Servidor de desarrollo (regenera el cliente Prisma SQLite) |
| `pnpm build` | Genera el cliente Prisma y compila para producción |
| `pnpm start` | Ejecuta la build |
| `pnpm start:prod` | Aplica migraciones y ejecuta la build (Railway) |
| `pnpm lint` | Lint con ESLint |
| `pnpm db:push` | Sincroniza el esquema SQLite local |
| `pnpm db:studio` | Prisma Studio |

## Base de datos

- **Local (desarrollo)**: SQLite con `prisma/schema.dev.prisma`.
- **Producción**: PostgreSQL con `prisma/schema.prisma` y migraciones versionadas en `prisma/migrations/`.

## Despliegue

Configurado para [Railway](https://railway.app) (`railway.json`): build con `pnpm build` y arranque con `pnpm start:prod`, healthcheck en `/api/health`. En el entorno de producción se deben configurar todas las variables de la tabla anterior, incluida la `DATABASE_URL` de PostgreSQL.

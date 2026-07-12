# FinControl

App personal de control de finanzas (Raúl + Susana). Next.js (App Router) +
Supabase, contenedorizada en Docker.

**Fase 1 (single-user):** sin Auth ni RLS — acceso vía `service_role` key.
Sin conexión a bancos: el único punto de entrada de datos financieros es CSV
subido manualmente.

## Requisitos

- Node 22+ (solo para desarrollo local sin Docker)
- Docker Desktop (para levantar la app contenedorizada)
- Proyecto en [Supabase](https://supabase.com)

## Setup

1. Copia `.env.example` a `.env` y rellena `SUPABASE_URL` y
   `SUPABASE_SERVICE_ROLE_KEY` (Dashboard de Supabase -> Project Settings ->
   API). Nunca commitear `.env`.
2. Aplica la migración SQL (`supabase/migrations/`) en el SQL Editor del
   dashboard de Supabase.

## Desarrollo local (sin Docker)

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Con Docker

```bash
docker compose up --build
```

Levanta la app en `http://localhost:3001` leyendo las variables desde `.env`
(puerto 3001 en el host para no chocar con OpositaTest, que usa 3000).

## Versión

La versión mostrada en el footer viene de `package.json` (`version`),
inyectada en build time vía `next.config.ts`. Sirve para verificar que dos
máquinas corren la misma versión desplegada.

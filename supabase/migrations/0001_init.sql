-- Propósito: esquema inicial de FinControl (titulares, entidades, activos,
-- snapshots, vencimientos). Fase 1: single-user, sin Auth/RLS.
-- Aplicar pegando este archivo completo en Supabase -> SQL Editor -> Run.

-- =========================================================
-- 1. TITULARES
-- =========================================================
create table titulares (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,                -- 'Raul', 'Susana'
  created_at timestamptz default now()
);

-- =========================================================
-- 2. ENTIDADES FINANCIERAS (catálogo: bancos, brokers, exchanges)
-- =========================================================
create table entidades (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,                 -- 'BBVA', 'Trade Republic', 'Binance'
  tipo_entidad text not null,           -- 'banco', 'broker', 'exchange', 'gestora'
  created_at timestamptz default now()
);

-- =========================================================
-- 3. ACTIVOS (catálogo maestro de productos)
-- =========================================================
create type tipo_activo as enum (
  'cuenta_corriente',
  'cuenta_ahorro',
  'deposito',
  'cartera_gestionada',
  'fondo_inversion',
  'cripto',
  'acciones',
  'plan_pensiones',
  'otro'
);

create table activos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,                 -- 'Cuenta nomina BBVA', 'Deposito 12m Openbank'
  tipo tipo_activo not null,
  entidad_id uuid references entidades(id),
  identificador text,                   -- IBAN, nº contrato, wallet address, ticker...
  titular_id uuid references titulares(id),   -- NULL si es 'conjunto' -> ver tabla puente si quieres N:M real
  es_conjunto boolean default false,    -- true = titularidad compartida Raul+Susana
  activo boolean default true,          -- false = cancelado/cerrado, se conserva histórico

  -- Campos específicos de renta fija / depósitos
  tae numeric(6,3),                     -- ej 3.250
  fecha_apertura date,
  fecha_vencimiento date,
  renovacion_automatica boolean default false,

  -- Campos específicos cripto/variable
  ticker text,

  -- Atributos dinámicos según tipo (fondo, cartera gestionada, plan pensiones...)
  -- Ej. fondo: {"isin": "ES0..", "entidad_comercializadora": "...", "categoria": "renta_variable"}
  -- Ej. cripto: {"wallet_address": "...", "red": "ERC20"}
  -- Ej. cartera_gestionada: {"gestora": "...", "perfil_riesgo": "moderado"}
  atributos jsonb default '{}',

  notas text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Si un activo puede tener MÁS de un titular (cotitularidad real N:M,
-- en vez del booleano simplificado es_conjunto), usar tabla puente:
create table activo_titulares (
  activo_id uuid references activos(id) on delete cascade,
  titular_id uuid references titulares(id) on delete cascade,
  primary key (activo_id, titular_id)
);

-- =========================================================
-- 4. SNAPSHOTS (posición en el tiempo — esto reemplaza el Google Sheet)
-- =========================================================
create table snapshots (
  id uuid primary key default gen_random_uuid(),
  activo_id uuid not null references activos(id),
  fecha date not null,                  -- fecha de la foto (ej. fin de mes)
  saldo numeric(14,2) not null,         -- valor en EUR (o moneda_original + tipo cambio si cripto)
  moneda text default 'EUR',
  saldo_original numeric(14,2),         -- si moneda distinta de EUR (ej. USDT, BTC)
  fuente text default 'manual',         -- 'manual', 'csv_import', 'api'
  archivo_origen text,                  -- nombre del CSV si aplica, para trazabilidad
  created_at timestamptz default now(),
  unique (activo_id, fecha)             -- evita duplicar snapshot del mismo mes
);

-- =========================================================
-- 5. VENCIMIENTOS / EVENTOS (para el sistema de alertas)
-- =========================================================
create table eventos_vencimiento (
  id uuid primary key default gen_random_uuid(),
  activo_id uuid not null references activos(id),
  fecha_vencimiento date not null,
  estado text default 'pendiente',      -- 'pendiente', 'renovado', 'cancelado', 'traspasado'
  aviso_enviado boolean default false,
  notas text,
  created_at timestamptz default now()
);

-- =========================================================
-- 6. RLS explícitamente desactivado (Fase 1: single-user, sin Auth)
-- Supabase activa RLS por defecto en todas las tablas nuevas del schema
-- public (política de la plataforma, no de Postgres). Lo desactivamos
-- explícitamente aquí para dejar la restricción "sin RLS" documentada en
-- el propio esquema. Nota: aunque quedara activo, service_role (el único
-- rol que usa esta app, ver lib/supabase/server.ts) siempre bypassa RLS.
-- =========================================================
alter table titulares disable row level security;
alter table entidades disable row level security;
alter table activos disable row level security;
alter table activo_titulares disable row level security;
alter table snapshots disable row level security;
alter table eventos_vencimiento disable row level security;

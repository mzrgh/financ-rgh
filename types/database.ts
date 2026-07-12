export const TIPOS_ACTIVO = [
  "cuenta_corriente",
  "cuenta_ahorro",
  "deposito",
  "cartera_gestionada",
  "fondo_inversion",
  "cripto",
  "acciones",
  "plan_pensiones",
  "otro",
] as const;

export type TipoActivo = (typeof TIPOS_ACTIVO)[number];

export const TIPOS_ENTIDAD = ["banco", "broker", "exchange", "gestora"] as const;

export type TipoEntidad = (typeof TIPOS_ENTIDAD)[number];

export type Titular = {
  id: string;
  nombre: string;
  created_at: string;
};

export type Entidad = {
  id: string;
  nombre: string;
  tipo_entidad: TipoEntidad;
  created_at: string;
};

export type Activo = {
  id: string;
  nombre: string;
  tipo: TipoActivo;
  entidad_id: string | null;
  identificador: string | null;
  titular_id: string | null;
  es_conjunto: boolean;
  activo: boolean;
  tae: number | null;
  fecha_apertura: string | null;
  fecha_vencimiento: string | null;
  renovacion_automatica: boolean;
  ticker: string | null;
  atributos: Record<string, string>;
  notas: string | null;
  created_at: string;
  updated_at: string;
};

export type ActivoConRelaciones = Activo & {
  entidad: { nombre: string } | null;
  titular: { nombre: string } | null;
};

export type Snapshot = {
  id: string;
  activo_id: string;
  fecha: string;
  saldo: number;
  moneda: string;
  saldo_original: number | null;
  fuente: string;
  archivo_origen: string | null;
  created_at: string;
};

export type SnapshotConActivo = Snapshot & {
  activo: { nombre: string; tipo: TipoActivo } | null;
};

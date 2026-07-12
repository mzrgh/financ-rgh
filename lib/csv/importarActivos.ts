import {
  ASSET_TYPE_FIELDS,
  buildCamposDinamicos,
  parseBooleanTexto,
} from "@/lib/config/assetTypeFields";
import { TIPOS_ACTIVO, TIPOS_ENTIDAD, type TipoActivo, type TipoEntidad } from "@/types/database";

// Claves dinámicas (columna o atributos) de todos los tipos de activo, sin
// duplicados, para ofrecer una única fila de cabecera en el CSV combinado.
const CLAVES_DINAMICAS = Array.from(
  new Set(Object.values(ASSET_TYPE_FIELDS).flatMap((campos) => campos.map((c) => c.key)))
);

export const COLUMNAS_CSV_ACTIVOS = [
  "entidad_nombre",
  "entidad_tipo",
  "titular_nombre",
  "es_conjunto",
  "nombre",
  "tipo",
  "identificador",
  "activo",
  "notas",
  ...CLAVES_DINAMICAS,
  // Snapshot inicial opcional (US3.0b): si se rellena saldo_inicial, se
  // genera el primer snapshot del activo en la misma importación.
  "saldo_inicial",
  "fecha_snapshot",
  "moneda",
  "saldo_original",
] as const;

export type SnapshotCsv = {
  saldo: number;
  fecha: string;
  moneda: string;
  saldo_original: number | null;
};

export type ActivoValidado = {
  entidad_nombre: string;
  entidad_tipo: TipoEntidad | null;
  titular_nombre: string;
  nombre: string;
  tipo: TipoActivo;
  identificador: string | null;
  es_conjunto: boolean;
  activo: boolean;
  notas: string | null;
  columnas: Record<string, unknown>;
  atributos: Record<string, string>;
  snapshot: SnapshotCsv | null;
};

export type FilaValidada = {
  fila: number; // número de fila para el usuario (1 = primera fila de datos, sin contar cabecera)
  datos: ActivoValidado | null;
  errores: string[];
};

function emptyToNull(valor: string | undefined): string | null {
  const limpio = valor?.trim();
  return limpio ? limpio : null;
}

const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function validarFila(raw: Record<string, string | undefined>, numeroFila: number): FilaValidada {
  const errores: string[] = [];

  const entidadNombre = emptyToNull(raw.entidad_nombre);
  if (!entidadNombre) errores.push("Falta \"entidad_nombre\"");

  const titularNombre = emptyToNull(raw.titular_nombre);
  if (!titularNombre) errores.push("Falta \"titular_nombre\"");

  const nombre = emptyToNull(raw.nombre);
  if (!nombre) errores.push("Falta \"nombre\"");

  const tipoCrudo = emptyToNull(raw.tipo);
  const tipo = tipoCrudo && (TIPOS_ACTIVO as readonly string[]).includes(tipoCrudo) ? (tipoCrudo as TipoActivo) : null;
  if (!tipoCrudo) {
    errores.push("Falta \"tipo\"");
  } else if (!tipo) {
    errores.push(`Tipo de activo no reconocido: "${tipoCrudo}" (opciones: ${TIPOS_ACTIVO.join(", ")})`);
  }

  const entidadTipoCrudo = emptyToNull(raw.entidad_tipo);
  const entidadTipo =
    entidadTipoCrudo && (TIPOS_ENTIDAD as readonly string[]).includes(entidadTipoCrudo)
      ? (entidadTipoCrudo as TipoEntidad)
      : null;
  if (entidadTipoCrudo && !entidadTipo) {
    errores.push(`Tipo de entidad no reconocido: "${entidadTipoCrudo}" (opciones: ${TIPOS_ENTIDAD.join(", ")})`);
  }

  const { valor: esConjunto, error: errorEsConjunto } = parseBooleanTexto(raw.es_conjunto ?? null, "es_conjunto", false);
  if (errorEsConjunto) errores.push(errorEsConjunto);

  const { valor: activo, error: errorActivo } = parseBooleanTexto(raw.activo ?? null, "activo", true);
  if (errorActivo) errores.push(errorActivo);

  const identificador = emptyToNull(raw.identificador);
  const notas = emptyToNull(raw.notas);

  let columnas: Record<string, unknown> = {};
  let atributos: Record<string, string> = {};
  if (tipo) {
    const dinamicos = buildCamposDinamicos(tipo, (campo) => emptyToNull(raw[campo.key]));
    columnas = dinamicos.columnas;
    atributos = dinamicos.atributos;
    errores.push(...dinamicos.errores);
  }

  let snapshot: SnapshotCsv | null = null;
  const saldoInicialCrudo = emptyToNull(raw.saldo_inicial);
  if (saldoInicialCrudo) {
    const saldo = Number(saldoInicialCrudo);
    if (Number.isNaN(saldo)) {
      errores.push(`Valor numérico inválido para "saldo_inicial": "${saldoInicialCrudo}"`);
    }

    const fechaSnapshot = emptyToNull(raw.fecha_snapshot);
    if (!fechaSnapshot) {
      errores.push("\"fecha_snapshot\" es obligatoria cuando se indica \"saldo_inicial\"");
    } else if (!FORMATO_FECHA.test(fechaSnapshot)) {
      errores.push(`Fecha inválida para "fecha_snapshot" (usa AAAA-MM-DD): "${fechaSnapshot}"`);
    }

    const saldoOriginalCrudo = emptyToNull(raw.saldo_original);
    let saldoOriginal: number | null = null;
    if (saldoOriginalCrudo) {
      saldoOriginal = Number(saldoOriginalCrudo);
      if (Number.isNaN(saldoOriginal)) {
        errores.push(`Valor numérico inválido para "saldo_original": "${saldoOriginalCrudo}"`);
      }
    }

    if (!Number.isNaN(saldo) && fechaSnapshot && FORMATO_FECHA.test(fechaSnapshot)) {
      snapshot = {
        saldo,
        fecha: fechaSnapshot,
        moneda: emptyToNull(raw.moneda) ?? "EUR",
        saldo_original: saldoOriginal,
      };
    }
  }

  if (errores.length > 0 || !entidadNombre || !titularNombre || !nombre || !tipo) {
    return { fila: numeroFila, datos: null, errores };
  }

  return {
    fila: numeroFila,
    datos: {
      entidad_nombre: entidadNombre,
      entidad_tipo: entidadTipo,
      titular_nombre: titularNombre,
      nombre,
      tipo,
      identificador,
      es_conjunto: esConjunto,
      activo,
      notas,
      columnas,
      atributos,
      snapshot,
    },
    errores: [],
  };
}

// Validación cruzada entre filas: si el mismo entidad_nombre aparece con
// entidad_tipo distintos en el CSV, es una inconsistencia del propio archivo
// (no se puede resolver eligiendo uno u otro sin preguntar al usuario).
export function validarConsistenciaEntidades(filas: FilaValidada[]): FilaValidada[] {
  const tiposPorEntidad = new Map<string, Set<TipoEntidad>>();

  for (const fila of filas) {
    if (!fila.datos?.entidad_tipo) continue;
    const clave = fila.datos.entidad_nombre.trim().toLowerCase();
    const tipos = tiposPorEntidad.get(clave) ?? new Set<TipoEntidad>();
    tipos.add(fila.datos.entidad_tipo);
    tiposPorEntidad.set(clave, tipos);
  }

  const entidadesInconsistentes = new Set(
    Array.from(tiposPorEntidad.entries())
      .filter(([, tipos]) => tipos.size > 1)
      .map(([nombre]) => nombre)
  );

  if (entidadesInconsistentes.size === 0) return filas;

  return filas.map((fila) => {
    if (!fila.datos) return fila;
    const clave = fila.datos.entidad_nombre.trim().toLowerCase();
    if (!entidadesInconsistentes.has(clave)) return fila;

    const error = `La entidad "${fila.datos.entidad_nombre}" aparece con más de un "entidad_tipo" distinto en el CSV`;
    return { fila: fila.fila, datos: null, errores: [...fila.errores, error] };
  });
}

import type { TipoActivo } from "@/types/database";

export type CampoActivo = {
  key: string;
  label: string;
  tipo: "text" | "number" | "date" | "boolean" | "select";
  // "columna": columna fija de `activos` (tae, fecha_vencimiento, ticker...).
  // "atributos": clave dentro de `activos.atributos` (jsonb).
  destino: "columna" | "atributos";
  opciones?: readonly string[];
};

// Campos dinámicos por tipo, según la tabla de la sección 3 del spec. El
// formulario de alta/edición de activos consulta este mapa para renderizar
// solo los campos relevantes al tipo seleccionado.
export const ASSET_TYPE_FIELDS: Record<TipoActivo, CampoActivo[]> = {
  cuenta_corriente: [],
  cuenta_ahorro: [],
  deposito: [
    { key: "tae", label: "TAE (%)", tipo: "number", destino: "columna" },
    { key: "fecha_apertura", label: "Fecha de apertura", tipo: "date", destino: "columna" },
    { key: "fecha_vencimiento", label: "Fecha de vencimiento", tipo: "date", destino: "columna" },
    { key: "renovacion_automatica", label: "Renovación automática", tipo: "boolean", destino: "columna" },
  ],
  cartera_gestionada: [
    { key: "gestora", label: "Gestora", tipo: "text", destino: "atributos" },
    {
      key: "perfil_riesgo",
      label: "Perfil de riesgo",
      tipo: "select",
      destino: "atributos",
      opciones: ["conservador", "moderado", "agresivo"],
    },
  ],
  fondo_inversion: [
    { key: "isin", label: "ISIN", tipo: "text", destino: "atributos" },
    { key: "entidad_comercializadora", label: "Entidad comercializadora", tipo: "text", destino: "atributos" },
    {
      key: "categoria",
      label: "Categoría",
      tipo: "select",
      destino: "atributos",
      opciones: ["renta_variable", "renta_fija", "mixto"],
    },
  ],
  cripto: [
    { key: "ticker", label: "Ticker", tipo: "text", destino: "columna" },
    { key: "wallet_address", label: "Dirección de wallet", tipo: "text", destino: "atributos" },
    { key: "red", label: "Red (ERC20, BTC...)", tipo: "text", destino: "atributos" },
    { key: "exchange_custodia", label: "Exchange de custodia", tipo: "text", destino: "atributos" },
  ],
  acciones: [
    { key: "ticker", label: "Ticker", tipo: "text", destino: "columna" },
    { key: "mercado", label: "Mercado (NYSE, BME...)", tipo: "text", destino: "atributos" },
  ],
  plan_pensiones: [
    { key: "entidad_gestora", label: "Entidad gestora", tipo: "text", destino: "atributos" },
    { key: "categoria_riesgo", label: "Categoría de riesgo", tipo: "text", destino: "atributos" },
  ],
  otro: [],
};

// Las únicas columnas fijas de `activos` que además son "dinámicas" (solo
// aplican a algunos tipos). Se limpian a null salvo que ASSET_TYPE_FIELDS
// del tipo elegido las reintroduzca con un valor.
export const COLUMNAS_DINAMICAS_FIJAS = [
  "tae",
  "fecha_apertura",
  "fecha_vencimiento",
  "renovacion_automatica",
  "ticker",
] as const;

const VALORES_BOOLEANOS_TRUE = ["true", "si", "sí", "1"];
const VALORES_BOOLEANOS_FALSE = ["false", "no", "0"];

// Interpreta texto libre (formulario o CSV) como booleano. Cadena vacía o
// ausente cae al default indicado; cualquier otro valor no reconocido es error.
export function parseBooleanTexto(
  valorCrudo: string | null,
  etiqueta: string,
  defaultSiVacio: boolean
): { valor: boolean; error: string | null } {
  if (valorCrudo === null) return { valor: defaultSiVacio, error: null };

  const normalizado = valorCrudo.trim().toLowerCase();
  if (normalizado === "") return { valor: defaultSiVacio, error: null };
  if (VALORES_BOOLEANOS_TRUE.includes(normalizado)) return { valor: true, error: null };
  if (VALORES_BOOLEANOS_FALSE.includes(normalizado)) return { valor: false, error: null };

  return {
    valor: defaultSiVacio,
    error: `Valor booleano no reconocido para "${etiqueta}": "${valorCrudo}"`,
  };
}

// Coacciona y valida el valor crudo (string) de un campo dinámico según su
// `tipo` declarado en ASSET_TYPE_FIELDS. Comparte reglas entre el formulario
// (checkbox -> "true"/null) y la importación CSV (texto libre).
export function coerceValorCampo(
  campo: CampoActivo,
  valorCrudo: string | null
): { valor: unknown; error: string | null } {
  if (campo.tipo === "boolean") {
    const { valor, error } = parseBooleanTexto(valorCrudo, campo.label, false);
    return { valor, error };
  }

  const valor = valorCrudo?.trim() || null;
  if (valor === null) return { valor: null, error: null };

  if (campo.tipo === "number") {
    const numero = Number(valor);
    if (Number.isNaN(numero)) {
      return { valor: null, error: `Valor numérico inválido para "${campo.label}": "${valorCrudo}"` };
    }
    return { valor: numero, error: null };
  }

  if (campo.tipo === "date") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      return {
        valor: null,
        error: `Fecha inválida para "${campo.label}" (usa AAAA-MM-DD): "${valorCrudo}"`,
      };
    }
    return { valor, error: null };
  }

  if (campo.tipo === "select") {
    if (campo.opciones && !campo.opciones.includes(valor)) {
      return {
        valor: null,
        error: `Valor no permitido para "${campo.label}": "${valorCrudo}" (opciones: ${campo.opciones.join(", ")})`,
      };
    }
    return { valor, error: null };
  }

  return { valor, error: null };
}

// Reparte los campos dinámicos de ASSET_TYPE_FIELDS[tipo] entre columnas
// fijas de `activos` y el jsonb `atributos`, según destino. Las columnas
// dinámicas no usadas por el tipo actual se resetean a null; `atributos`
// se reemplaza por completo (no se mergea con el valor previo).
// `obtenerValorCrudo` abstrae el origen del dato (FormData o fila de CSV).
export function buildCamposDinamicos(
  tipo: TipoActivo,
  obtenerValorCrudo: (campo: CampoActivo) => string | null
) {
  const columnas: Record<string, unknown> = Object.fromEntries(
    COLUMNAS_DINAMICAS_FIJAS.map((key) => [key, null])
  );
  const atributos: Record<string, string> = {};
  const errores: string[] = [];

  for (const campo of ASSET_TYPE_FIELDS[tipo]) {
    const { valor, error } = coerceValorCampo(campo, obtenerValorCrudo(campo));
    if (error) {
      errores.push(error);
      continue;
    }
    if (campo.destino === "columna") {
      columnas[campo.key] = valor;
    } else if (valor !== null) {
      atributos[campo.key] = String(valor);
    }
  }

  return { columnas, atributos, errores };
}

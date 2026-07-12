"use server";

import Papa from "papaparse";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import {
  validarFila,
  validarConsistenciaEntidades,
  type ActivoValidado,
  type FilaValidada,
} from "@/lib/csv/importarActivos";
import type { Entidad, Titular, TipoEntidad } from "@/types/database";

export type ResumenPrevisualizacion = {
  totalFilas: number;
  filasValidas: number;
  filasConError: number;
  entidadesNuevas: string[];
  titularesNuevos: string[];
  conSnapshot: number;
};

export type PrevisualizacionImportacion = {
  filas: FilaValidada[];
  resumen: ResumenPrevisualizacion;
};

export type ResumenImportacion = {
  entidadesCreadas: number;
  titularesCreados: number;
  activosCreados: number;
  snapshotsCreados: number;
};

function normalizar(nombre: string): string {
  return nombre.trim().toLowerCase();
}

export async function previsualizarImportacionCsv(
  formData: FormData
): Promise<PrevisualizacionImportacion> {
  const archivo = formData.get("archivo");
  if (!(archivo instanceof File)) {
    throw new Error("No se ha recibido ningún archivo CSV");
  }

  const texto = await archivo.text();
  const { data, errors: erroresParseo } = Papa.parse<Record<string, string>>(texto, {
    header: true,
    skipEmptyLines: true,
  });

  if (erroresParseo.length > 0) {
    throw new Error(`Error al parsear el CSV: ${erroresParseo[0].message}`);
  }

  let filas = data.map((fila, indice) => validarFila(fila, indice + 1));
  filas = validarConsistenciaEntidades(filas);

  const [{ data: entidadesExistentes }, { data: titularesExistentes }] = await Promise.all([
    supabaseServer.from("entidades").select("nombre").returns<Pick<Entidad, "nombre">[]>(),
    supabaseServer.from("titulares").select("nombre").returns<Pick<Titular, "nombre">[]>(),
  ]);

  const nombresEntidades = new Set((entidadesExistentes ?? []).map((e) => normalizar(e.nombre)));
  const nombresTitulares = new Set((titularesExistentes ?? []).map((t) => normalizar(t.nombre)));

  const entidadesNuevas = new Set<string>();
  const titularesNuevos = new Set<string>();

  filas = filas.map((fila) => {
    if (!fila.datos) return fila;

    const entidadEsNueva = !nombresEntidades.has(normalizar(fila.datos.entidad_nombre));
    if (entidadEsNueva) {
      entidadesNuevas.add(fila.datos.entidad_nombre);
      if (!fila.datos.entidad_tipo) {
        return {
          fila: fila.fila,
          datos: null,
          errores: [
            ...fila.errores,
            `La entidad "${fila.datos.entidad_nombre}" no existe todavía: indica "entidad_tipo" para crearla`,
          ],
        };
      }
    }

    if (!nombresTitulares.has(normalizar(fila.datos.titular_nombre))) {
      titularesNuevos.add(fila.datos.titular_nombre);
    }

    return fila;
  });

  const filasValidas = filas.filter((f) => f.datos !== null).length;

  return {
    filas,
    resumen: {
      totalFilas: filas.length,
      filasValidas,
      filasConError: filas.length - filasValidas,
      entidadesNuevas: Array.from(entidadesNuevas),
      titularesNuevos: Array.from(titularesNuevos),
      conSnapshot: filas.filter((f) => f.datos?.snapshot).length,
    },
  };
}

export async function confirmarImportacionCsv(
  activos: ActivoValidado[],
  nombreArchivo: string
): Promise<ResumenImportacion> {
  if (activos.length === 0) {
    throw new Error("No hay filas válidas para importar");
  }

  const [
    { data: entidadesExistentes, error: errorEntidades },
    { data: titularesExistentes, error: errorTitulares },
  ] = await Promise.all([
    supabaseServer.from("entidades").select("id, nombre").returns<Pick<Entidad, "id" | "nombre">[]>(),
    supabaseServer.from("titulares").select("id, nombre").returns<Pick<Titular, "id" | "nombre">[]>(),
  ]);

  if (errorEntidades) throw new Error(errorEntidades.message);
  if (errorTitulares) throw new Error(errorTitulares.message);

  const mapaEntidades = new Map((entidadesExistentes ?? []).map((e) => [normalizar(e.nombre), e.id]));
  const mapaTitulares = new Map((titularesExistentes ?? []).map((t) => [normalizar(t.nombre), t.id]));

  // Entidades nuevas: una por nombre único, usando el tipo_entidad que trajo
  // el CSV (ya validado como consistente entre filas por validarConsistenciaEntidades).
  const entidadesPorCrear = new Map<string, { nombre: string; tipo_entidad: TipoEntidad }>();
  for (const activo of activos) {
    const clave = normalizar(activo.entidad_nombre);
    if (!mapaEntidades.has(clave) && !entidadesPorCrear.has(clave) && activo.entidad_tipo) {
      entidadesPorCrear.set(clave, { nombre: activo.entidad_nombre, tipo_entidad: activo.entidad_tipo });
    }
  }

  if (entidadesPorCrear.size > 0) {
    const { data: nuevasEntidades, error } = await supabaseServer
      .from("entidades")
      .insert(Array.from(entidadesPorCrear.values()))
      .select("id, nombre")
      .returns<Pick<Entidad, "id" | "nombre">[]>();

    if (error) throw new Error(error.message);
    for (const entidad of nuevasEntidades ?? []) {
      mapaEntidades.set(normalizar(entidad.nombre), entidad.id);
    }
  }

  const titularesPorCrear = new Set<string>();
  for (const activo of activos) {
    if (!mapaTitulares.has(normalizar(activo.titular_nombre))) {
      titularesPorCrear.add(activo.titular_nombre);
    }
  }

  if (titularesPorCrear.size > 0) {
    const { data: nuevosTitulares, error } = await supabaseServer
      .from("titulares")
      .insert(Array.from(titularesPorCrear).map((nombre) => ({ nombre })))
      .select("id, nombre")
      .returns<Pick<Titular, "id" | "nombre">[]>();

    if (error) throw new Error(error.message);
    for (const titular of nuevosTitulares ?? []) {
      mapaTitulares.set(normalizar(titular.nombre), titular.id);
    }
  }

  const payloadsActivos = activos.map((activo) => {
    const entidad_id = mapaEntidades.get(normalizar(activo.entidad_nombre)) ?? null;
    const titular_id = mapaTitulares.get(normalizar(activo.titular_nombre)) ?? null;

    if (!entidad_id) throw new Error(`No se pudo resolver la entidad "${activo.entidad_nombre}"`);
    if (!titular_id) throw new Error(`No se pudo resolver el titular "${activo.titular_nombre}"`);

    return {
      nombre: activo.nombre,
      tipo: activo.tipo,
      entidad_id,
      identificador: activo.identificador,
      titular_id,
      es_conjunto: activo.es_conjunto,
      activo: activo.activo,
      notas: activo.notas,
      atributos: activo.atributos,
      ...activo.columnas,
    };
  });

  // El orden de las filas devueltas por INSERT ... RETURNING en Postgres
  // respeta el orden de los VALUES insertados, por eso podemos casar cada
  // activo creado con su fila de origen por índice.
  const { data: activosCreados, error: errorActivos } = await supabaseServer
    .from("activos")
    .insert(payloadsActivos)
    .select("id")
    .returns<{ id: string }[]>();

  if (errorActivos) throw new Error(errorActivos.message);
  if (!activosCreados || activosCreados.length !== activos.length) {
    throw new Error("No se pudieron crear todos los activos de la importación");
  }

  const payloadsSnapshots = activos
    .map((activo, indice) => {
      if (!activo.snapshot) return null;
      return {
        activo_id: activosCreados[indice].id,
        fecha: activo.snapshot.fecha,
        saldo: activo.snapshot.saldo,
        moneda: activo.snapshot.moneda,
        saldo_original: activo.snapshot.saldo_original,
        fuente: "csv_import",
        archivo_origen: nombreArchivo,
      };
    })
    .filter((s): s is NonNullable<typeof s> => s !== null);

  let snapshotsCreados = 0;
  if (payloadsSnapshots.length > 0) {
    const { error: errorSnapshots } = await supabaseServer.from("snapshots").insert(payloadsSnapshots);
    if (errorSnapshots) throw new Error(errorSnapshots.message);
    snapshotsCreados = payloadsSnapshots.length;
  }

  revalidatePath("/activos");
  revalidatePath("/titulares");
  revalidatePath("/entidades");

  return {
    entidadesCreadas: entidadesPorCrear.size,
    titularesCreados: titularesPorCrear.size,
    activosCreados: activosCreados.length,
    snapshotsCreados,
  };
}

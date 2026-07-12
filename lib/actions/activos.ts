"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { buildCamposDinamicos } from "@/lib/config/assetTypeFields";
import { TIPOS_ACTIVO } from "@/types/database";

const activoBaseSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio"),
  tipo: z.enum(TIPOS_ACTIVO),
  entidad_id: z.string().uuid().nullable(),
  identificador: z.string().trim().nullable(),
  titular_id: z.string().uuid().nullable(),
  es_conjunto: z.boolean(),
  activo: z.boolean(),
  notas: z.string().trim().nullable(),
});

function emptyToNull(value: FormDataEntryValue | null): string | null {
  if (value === null) return null;
  const trimmed = value.toString().trim();
  return trimmed === "" ? null : trimmed;
}

function buildActivoPayload(formData: FormData) {
  const base = activoBaseSchema.parse({
    nombre: formData.get("nombre"),
    tipo: formData.get("tipo"),
    entidad_id: emptyToNull(formData.get("entidad_id")),
    identificador: emptyToNull(formData.get("identificador")),
    titular_id: emptyToNull(formData.get("titular_id")),
    es_conjunto: formData.get("es_conjunto") != null,
    activo: formData.get("activo") != null,
    notas: emptyToNull(formData.get("notas")),
  });

  const { columnas, atributos, errores } = buildCamposDinamicos(base.tipo, (campo) =>
    campo.tipo === "boolean"
      ? formData.get(campo.key) != null
        ? "true"
        : null
      : emptyToNull(formData.get(campo.key))
  );

  if (errores.length > 0) throw new Error(errores.join("; "));

  return { ...base, ...columnas, atributos };
}

export async function crearActivo(formData: FormData) {
  const payload = buildActivoPayload(formData);

  const { error } = await supabaseServer.from("activos").insert(payload);

  if (error) throw new Error(error.message);

  revalidatePath("/activos");
  redirect("/activos");
}

export async function actualizarActivo(id: string, formData: FormData) {
  const payload = buildActivoPayload(formData);

  const { error } = await supabaseServer.from("activos").update(payload).eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/activos");
  redirect("/activos");
}

export async function eliminarActivo(id: string) {
  const { error } = await supabaseServer.from("activos").delete().eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/activos");
}

export async function alternarActivoActivo(id: string, activo: boolean) {
  const { error } = await supabaseServer.from("activos").update({ activo }).eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/activos");
}

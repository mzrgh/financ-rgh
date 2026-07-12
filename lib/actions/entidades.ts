"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { TIPOS_ENTIDAD } from "@/types/database";

const entidadSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio"),
  tipo_entidad: z.enum(TIPOS_ENTIDAD),
});

export async function crearEntidad(formData: FormData) {
  const data = entidadSchema.parse({
    nombre: formData.get("nombre"),
    tipo_entidad: formData.get("tipo_entidad"),
  });

  const { error } = await supabaseServer.from("entidades").insert(data);

  if (error) throw new Error(error.message);

  revalidatePath("/entidades");
}

export async function actualizarEntidad(id: string, formData: FormData) {
  const data = entidadSchema.parse({
    nombre: formData.get("nombre"),
    tipo_entidad: formData.get("tipo_entidad"),
  });

  const { error } = await supabaseServer.from("entidades").update(data).eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/entidades");
  redirect("/entidades");
}

export async function eliminarEntidad(id: string) {
  const { error } = await supabaseServer.from("entidades").delete().eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/entidades");
}

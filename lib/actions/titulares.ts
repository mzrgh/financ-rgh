"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";

const titularSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio"),
});

export async function crearTitular(formData: FormData) {
  const { nombre } = titularSchema.parse({
    nombre: formData.get("nombre"),
  });

  const { error } = await supabaseServer.from("titulares").insert({ nombre });

  if (error) throw new Error(error.message);

  revalidatePath("/titulares");
}

export async function actualizarTitular(id: string, formData: FormData) {
  const { nombre } = titularSchema.parse({
    nombre: formData.get("nombre"),
  });

  const { error } = await supabaseServer
    .from("titulares")
    .update({ nombre })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/titulares");
  redirect("/titulares");
}

export async function eliminarTitular(id: string) {
  const { error } = await supabaseServer.from("titulares").delete().eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/titulares");
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";

const snapshotSchema = z.object({
  activo_id: z.string().uuid(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (usa AAAA-MM-DD)"),
  saldo: z.coerce.number(),
  moneda: z.string().trim().min(1).default("EUR"),
  saldo_original: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.coerce.number().optional()
  ),
});

export async function crearSnapshot(formData: FormData) {
  const data = snapshotSchema.parse({
    activo_id: formData.get("activo_id"),
    fecha: formData.get("fecha"),
    saldo: formData.get("saldo"),
    moneda: formData.get("moneda"),
    saldo_original: formData.get("saldo_original"),
  });

  // Un snapshot por activo+fecha: si el usuario reenvía el mismo mes,
  // se corrige el saldo en vez de bloquear con un error de unicidad.
  const { error } = await supabaseServer
    .from("snapshots")
    .upsert(
      {
        activo_id: data.activo_id,
        fecha: data.fecha,
        saldo: data.saldo,
        moneda: data.moneda,
        saldo_original: data.saldo_original ?? null,
        fuente: "manual",
        archivo_origen: null,
      },
      { onConflict: "activo_id,fecha" }
    );

  if (error) throw new Error(error.message);

  revalidatePath("/snapshots");
}

export async function eliminarSnapshot(id: string) {
  const { error } = await supabaseServer.from("snapshots").delete().eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/snapshots");
}

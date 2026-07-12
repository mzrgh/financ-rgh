import { supabaseServer } from "@/lib/supabase/server";
import { crearActivo } from "@/lib/actions/activos";
import { ActivoForm } from "@/components/ActivoForm";
import type { Entidad, Titular } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function NuevoActivoPage() {
  const [{ data: titulares }, { data: entidades }] = await Promise.all([
    supabaseServer.from("titulares").select("*").order("nombre").returns<Titular[]>(),
    supabaseServer.from("entidades").select("*").order("nombre").returns<Entidad[]>(),
  ]);

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="mb-6 text-xl font-semibold">Nuevo activo</h1>
      <ActivoForm action={crearActivo} titulares={titulares ?? []} entidades={entidades ?? []} />
    </main>
  );
}

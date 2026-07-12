import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { actualizarActivo } from "@/lib/actions/activos";
import { ActivoForm } from "@/components/ActivoForm";
import type { Activo, Entidad, Titular } from "@/types/database";

export default async function EditarActivoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [{ data: activo }, { data: titulares }, { data: entidades }] = await Promise.all([
    supabaseServer.from("activos").select("*").eq("id", id).maybeSingle<Activo>(),
    supabaseServer.from("titulares").select("*").order("nombre").returns<Titular[]>(),
    supabaseServer.from("entidades").select("*").order("nombre").returns<Entidad[]>(),
  ]);

  if (!activo) notFound();

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="mb-6 text-xl font-semibold">Editar activo</h1>
      <ActivoForm
        action={actualizarActivo.bind(null, activo.id)}
        titulares={titulares ?? []}
        entidades={entidades ?? []}
        activo={activo}
      />
    </main>
  );
}

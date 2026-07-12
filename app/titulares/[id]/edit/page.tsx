import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { actualizarTitular } from "@/lib/actions/titulares";
import type { Titular } from "@/types/database";

export default async function EditarTitularPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: titular } = await supabaseServer
    .from("titulares")
    .select("*")
    .eq("id", id)
    .maybeSingle<Titular>();

  if (!titular) notFound();

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="mb-6 text-xl font-semibold">Editar titular</h1>

      <form action={actualizarTitular.bind(null, titular.id)} className="flex gap-2">
        <input
          name="nombre"
          defaultValue={titular.nombre}
          required
          className="flex-1 rounded border border-black/15 px-3 py-2 text-sm dark:border-white/20 dark:bg-black/20"
        />
        <button
          type="submit"
          className="rounded bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          Guardar
        </button>
      </form>
    </main>
  );
}

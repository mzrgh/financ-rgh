import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { actualizarEntidad } from "@/lib/actions/entidades";
import { TIPOS_ENTIDAD, type Entidad } from "@/types/database";

export default async function EditarEntidadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: entidad } = await supabaseServer
    .from("entidades")
    .select("*")
    .eq("id", id)
    .maybeSingle<Entidad>();

  if (!entidad) notFound();

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="mb-6 text-xl font-semibold">Editar entidad</h1>

      <form action={actualizarEntidad.bind(null, entidad.id)} className="flex gap-2">
        <input
          name="nombre"
          defaultValue={entidad.nombre}
          required
          className="flex-1 rounded border border-black/15 px-3 py-2 text-sm dark:border-white/20 dark:bg-black/20"
        />
        <select
          name="tipo_entidad"
          defaultValue={entidad.tipo_entidad}
          required
          className="rounded border border-black/15 px-3 py-2 text-sm dark:border-white/20 dark:bg-black/20"
        >
          {TIPOS_ENTIDAD.map((tipo) => (
            <option key={tipo} value={tipo}>
              {tipo}
            </option>
          ))}
        </select>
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

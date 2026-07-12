import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { crearEntidad, eliminarEntidad } from "@/lib/actions/entidades";
import { DeleteButton } from "@/components/DeleteButton";
import { TIPOS_ENTIDAD, type Entidad } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function EntidadesPage() {
  const { data: entidades, error } = await supabaseServer
    .from("entidades")
    .select("*")
    .order("nombre")
    .returns<Entidad[]>();

  if (error) throw new Error(error.message);

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="mb-6 text-xl font-semibold">Entidades</h1>

      <form
        action={crearEntidad}
        className="mb-8 flex gap-2 border-b border-black/10 pb-8 dark:border-white/10"
      >
        <input
          name="nombre"
          placeholder="Nombre"
          required
          className="flex-1 rounded border border-black/15 px-3 py-2 text-sm dark:border-white/20 dark:bg-black/20"
        />
        <select
          name="tipo_entidad"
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
          Añadir
        </button>
      </form>

      <ul className="divide-y divide-black/10 dark:divide-white/10">
        {entidades?.map((entidad) => (
          <li key={entidad.id} className="flex items-center justify-between py-3">
            <span>
              {entidad.nombre}{" "}
              <span className="text-sm text-black/50 dark:text-white/40">
                ({entidad.tipo_entidad})
              </span>
            </span>
            <div className="flex items-center gap-4">
              <Link
                href={`/entidades/${entidad.id}/edit`}
                className="text-sm text-blue-600 hover:underline dark:text-blue-400"
              >
                Editar
              </Link>
              <DeleteButton
                action={eliminarEntidad.bind(null, entidad.id)}
                confirmMessage={`¿Eliminar la entidad "${entidad.nombre}"?`}
              />
            </div>
          </li>
        ))}
        {entidades?.length === 0 && (
          <li className="py-3 text-sm text-black/50 dark:text-white/40">
            Sin entidades todavía.
          </li>
        )}
      </ul>
    </main>
  );
}

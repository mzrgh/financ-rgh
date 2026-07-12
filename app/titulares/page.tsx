import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { crearTitular, eliminarTitular } from "@/lib/actions/titulares";
import { DeleteButton } from "@/components/DeleteButton";
import type { Titular } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function TitularesPage() {
  const { data: titulares, error } = await supabaseServer
    .from("titulares")
    .select("*")
    .order("nombre")
    .returns<Titular[]>();

  if (error) throw new Error(error.message);

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="mb-6 text-xl font-semibold">Titulares</h1>

      <form
        action={crearTitular}
        className="mb-8 flex gap-2 border-b border-black/10 pb-8 dark:border-white/10"
      >
        <input
          name="nombre"
          placeholder="Nombre"
          required
          className="flex-1 rounded border border-black/15 px-3 py-2 text-sm dark:border-white/20 dark:bg-black/20"
        />
        <button
          type="submit"
          className="rounded bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          Añadir
        </button>
      </form>

      <ul className="divide-y divide-black/10 dark:divide-white/10">
        {titulares?.map((titular) => (
          <li key={titular.id} className="flex items-center justify-between py-3">
            <span>{titular.nombre}</span>
            <div className="flex items-center gap-4">
              <Link
                href={`/titulares/${titular.id}/edit`}
                className="text-sm text-blue-600 hover:underline dark:text-blue-400"
              >
                Editar
              </Link>
              <DeleteButton
                action={eliminarTitular.bind(null, titular.id)}
                confirmMessage={`¿Eliminar el titular "${titular.nombre}"?`}
              />
            </div>
          </li>
        ))}
        {titulares?.length === 0 && (
          <li className="py-3 text-sm text-black/50 dark:text-white/40">
            Sin titulares todavía.
          </li>
        )}
      </ul>
    </main>
  );
}

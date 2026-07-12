import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { eliminarActivo, alternarActivoActivo } from "@/lib/actions/activos";
import { DeleteButton } from "@/components/DeleteButton";
import type { ActivoConRelaciones } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ActivosPage() {
  const { data: activos, error } = await supabaseServer
    .from("activos")
    .select("*, entidad:entidades(nombre), titular:titulares!titular_id(nombre)")
    .order("nombre")
    .returns<ActivoConRelaciones[]>();

  if (error) throw new Error(error.message);

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Activos</h1>
        <Link
          href="/activos/new"
          className="rounded bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          Nuevo activo
        </Link>
      </div>

      <ul className="divide-y divide-black/10 dark:divide-white/10">
        {activos?.map((activo) => (
          <li key={activo.id} className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className={activo.activo ? "" : "text-black/40 line-through dark:text-white/30"}>
                {activo.nombre}{" "}
                <span className="text-sm text-black/50 dark:text-white/40">({activo.tipo})</span>
              </p>
              <p className="text-xs text-black/50 dark:text-white/40">
                {activo.entidad?.nombre ?? "sin entidad"} · {activo.titular?.nombre ?? "sin titular"}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <form action={alternarActivoActivo.bind(null, activo.id, !activo.activo)}>
                <button type="submit" className="text-sm text-black/60 hover:underline dark:text-white/50">
                  {activo.activo ? "Desactivar" : "Reactivar"}
                </button>
              </form>
              <Link
                href={`/activos/${activo.id}/edit`}
                className="text-sm text-blue-600 hover:underline dark:text-blue-400"
              >
                Editar
              </Link>
              <DeleteButton
                action={eliminarActivo.bind(null, activo.id)}
                confirmMessage={`¿Eliminar el activo "${activo.nombre}"? Esto no se puede deshacer.`}
              />
            </div>
          </li>
        ))}
        {activos?.length === 0 && (
          <li className="py-3 text-sm text-black/50 dark:text-white/40">Sin activos todavía.</li>
        )}
      </ul>
    </main>
  );
}

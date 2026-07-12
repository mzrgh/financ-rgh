import { supabaseServer } from "@/lib/supabase/server";
import { crearSnapshot, eliminarSnapshot } from "@/lib/actions/snapshots";
import { SnapshotForm } from "@/components/SnapshotForm";
import { DeleteButton } from "@/components/DeleteButton";
import type { Activo, SnapshotConActivo } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function SnapshotsPage() {
  const [{ data: activos, error: errorActivos }, { data: snapshots, error: errorSnapshots }] =
    await Promise.all([
      supabaseServer
        .from("activos")
        .select("id, nombre, tipo")
        .eq("activo", true)
        .order("nombre")
        .returns<Pick<Activo, "id" | "nombre" | "tipo">[]>(),
      supabaseServer
        .from("snapshots")
        .select("*, activo:activos(nombre, tipo)")
        .order("fecha", { ascending: false })
        .limit(50)
        .returns<SnapshotConActivo[]>(),
    ]);

  if (errorActivos) throw new Error(errorActivos.message);
  if (errorSnapshots) throw new Error(errorSnapshots.message);

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="mb-6 text-xl font-semibold">Snapshots</h1>

      <section className="mb-10 rounded border border-black/10 p-6 dark:border-white/10">
        <h2 className="mb-4 text-sm font-medium text-black/60 dark:text-white/50">
          Nuevo snapshot
        </h2>
        <SnapshotForm action={crearSnapshot} activos={activos ?? []} />
      </section>

      <section>
        <h2 className="mb-4 text-sm font-medium text-black/60 dark:text-white/50">
          Snapshots recientes
        </h2>
        <ul className="divide-y divide-black/10 dark:divide-white/10">
          {snapshots?.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p>
                  {s.activo?.nombre ?? "activo eliminado"}{" "}
                  <span className="text-sm text-black/50 dark:text-white/40">
                    ({s.activo?.tipo ?? "?"})
                  </span>
                </p>
                <p className="text-xs text-black/50 dark:text-white/40">
                  {s.fecha} · {s.saldo.toLocaleString("es-ES", { style: "currency", currency: "EUR" })}
                  {s.moneda !== "EUR" && s.saldo_original != null
                    ? ` (${s.saldo_original} ${s.moneda})`
                    : ""}{" "}
                  · {s.fuente}
                </p>
              </div>
              <DeleteButton
                action={eliminarSnapshot.bind(null, s.id)}
                confirmMessage={`¿Eliminar el snapshot del ${s.fecha}? Esto no se puede deshacer.`}
              />
            </li>
          ))}
          {snapshots?.length === 0 && (
            <li className="py-3 text-sm text-black/50 dark:text-white/40">
              Sin snapshots todavía.
            </li>
          )}
        </ul>
      </section>
    </main>
  );
}

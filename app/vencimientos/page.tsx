import { supabaseServer } from "@/lib/supabase/server";
import type { Activo } from "@/types/database";

export const dynamic = "force-dynamic";

type ActivoVencimiento = Pick<
  Activo,
  "id" | "nombre" | "tipo" | "tae" | "fecha_vencimiento" | "renovacion_automatica"
> & {
  entidad: { nombre: string } | null;
  titular: { nombre: string } | null;
};

function diasHasta(fecha: string, hoy: string): number {
  const msPorDia = 24 * 60 * 60 * 1000;
  return Math.round((new Date(fecha).getTime() - new Date(hoy).getTime()) / msPorDia);
}

export default async function VencimientosPage() {
  const { data: activos, error } = await supabaseServer
    .from("activos")
    .select(
      "id, nombre, tipo, tae, fecha_vencimiento, renovacion_automatica, entidad:entidades(nombre), titular:titulares!titular_id(nombre)"
    )
    .eq("activo", true)
    .not("fecha_vencimiento", "is", null)
    .order("fecha_vencimiento", { ascending: true })
    .returns<ActivoVencimiento[]>();

  if (error) throw new Error(error.message);

  const hoy = new Date().toISOString().slice(0, 10);

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="mb-6 text-xl font-semibold">Próximos vencimientos</h1>

      <ul className="divide-y divide-black/10 dark:divide-white/10">
        {activos?.map((a) => {
          const fecha = a.fecha_vencimiento as string;
          const dias = diasHasta(fecha, hoy);
          const vencido = dias < 0;

          return (
            <li key={a.id} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p>
                  {a.nombre}{" "}
                  <span className="text-sm text-black/50 dark:text-white/40">({a.tipo})</span>
                </p>
                <p className="text-xs text-black/50 dark:text-white/40">
                  {a.entidad?.nombre ?? "sin entidad"} · {a.titular?.nombre ?? "sin titular"}
                  {a.tae != null ? ` · TAE ${a.tae}%` : ""}
                  {a.renovacion_automatica ? " · renovación automática" : ""}
                </p>
              </div>
              <div className="text-right">
                <p className={vencido ? "font-medium text-red-600 dark:text-red-400" : "font-medium"}>
                  {fecha}
                </p>
                <p className="text-xs text-black/50 dark:text-white/40">
                  {vencido
                    ? `vencido hace ${Math.abs(dias)} día(s)`
                    : dias === 0
                      ? "vence hoy"
                      : `en ${dias} día(s)`}
                </p>
              </div>
            </li>
          );
        })}
        {activos?.length === 0 && (
          <li className="py-3 text-sm text-black/50 dark:text-white/40">
            Sin vencimientos registrados.
          </li>
        )}
      </ul>
    </main>
  );
}

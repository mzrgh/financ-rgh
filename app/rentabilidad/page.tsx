import { supabaseServer } from "@/lib/supabase/server";
import type { Activo } from "@/types/database";

export const dynamic = "force-dynamic";

type ActivoRentabilidad = Pick<Activo, "id" | "nombre" | "tipo"> & {
  entidad: { nombre: string } | null;
  titular: { nombre: string } | null;
};

type Punto = { fecha: string; saldo: number };

const formatEur = (valor: number) =>
  valor.toLocaleString("es-ES", { style: "currency", currency: "EUR" });

export default async function RentabilidadPage() {
  const [{ data: activos, error: errActivos }, { data: snapshots, error: errSnapshots }] =
    await Promise.all([
      supabaseServer
        .from("activos")
        .select("id, nombre, tipo, entidad:entidades(nombre), titular:titulares!titular_id(nombre)")
        .eq("activo", true)
        .returns<ActivoRentabilidad[]>(),
      supabaseServer
        .from("snapshots")
        .select("activo_id, fecha, saldo")
        .order("fecha", { ascending: true }),
    ]);

  if (errActivos) throw new Error(errActivos.message);
  if (errSnapshots) throw new Error(errSnapshots.message);

  const rangoPorActivo = new Map<string, { inicio: Punto; fin: Punto }>();
  for (const s of snapshots ?? []) {
    const actual = rangoPorActivo.get(s.activo_id);
    const punto = { fecha: s.fecha, saldo: s.saldo };
    if (!actual) {
      rangoPorActivo.set(s.activo_id, { inicio: punto, fin: punto });
    } else {
      actual.fin = punto;
    }
  }

  const activosPorId = new Map((activos ?? []).map((a) => [a.id, a]));

  const filas = [...rangoPorActivo.entries()]
    .map(([activoId, rango]) => ({ activo: activosPorId.get(activoId), ...rango }))
    .filter(
      (r): r is { activo: ActivoRentabilidad; inicio: Punto; fin: Punto } =>
        r.activo !== undefined && r.inicio.fecha !== r.fin.fecha
    )
    .map((r) => {
      const variacionAbs = r.fin.saldo - r.inicio.saldo;
      const variacionPct =
        r.inicio.saldo !== 0 ? (variacionAbs / Math.abs(r.inicio.saldo)) * 100 : null;
      return { ...r, variacionAbs, variacionPct };
    })
    .sort((a, b) => (b.variacionPct ?? -Infinity) - (a.variacionPct ?? -Infinity));

  const activosSinHistorico = (activos ?? []).filter((a) => {
    const rango = rangoPorActivo.get(a.id);
    return !rango || rango.inicio.fecha === rango.fin.fecha;
  });

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="mb-2 text-xl font-semibold">Rentabilidad aproximada</h1>
      <p className="mb-6 text-xs text-black/50 dark:text-white/40">
        Variación simple entre el primer y el último snapshot de cada activo. No es TWR real (no
        descuenta aportaciones/retiradas intermedias).
      </p>

      <ul className="divide-y divide-black/10 dark:divide-white/10">
        {filas.map(({ activo, inicio, fin, variacionAbs, variacionPct }) => (
          <li key={activo.id} className="flex items-center justify-between gap-4 py-3">
            <div>
              <p>
                {activo.nombre}{" "}
                <span className="text-sm text-black/50 dark:text-white/40">({activo.tipo})</span>
              </p>
              <p className="text-xs text-black/50 dark:text-white/40">
                {activo.entidad?.nombre ?? "sin entidad"} · {activo.titular?.nombre ?? "sin titular"}
                {" · "}
                {inicio.fecha} ({formatEur(inicio.saldo)}) → {fin.fecha} ({formatEur(fin.saldo)})
              </p>
            </div>
            <div className="text-right">
              <p
                className={
                  variacionAbs > 0
                    ? "font-medium text-green-600 dark:text-green-400"
                    : variacionAbs < 0
                      ? "font-medium text-red-600 dark:text-red-400"
                      : "font-medium"
                }
              >
                {variacionAbs > 0 ? "+" : ""}
                {formatEur(variacionAbs)}
              </p>
              <p className="text-xs text-black/50 dark:text-white/40">
                {variacionPct !== null ? `${variacionPct > 0 ? "+" : ""}${variacionPct.toFixed(2)}%` : "—"}
              </p>
            </div>
          </li>
        ))}
        {filas.length === 0 && (
          <li className="py-3 text-sm text-black/50 dark:text-white/40">
            Sin activos con al menos dos snapshots en fechas distintas todavía.
          </li>
        )}
      </ul>

      {activosSinHistorico.length > 0 && (
        <p className="mt-8 text-xs text-black/50 dark:text-white/40">
          Sin histórico suficiente ({activosSinHistorico.length}):{" "}
          {activosSinHistorico.map((a) => a.nombre).join(", ")}
        </p>
      )}
    </main>
  );
}

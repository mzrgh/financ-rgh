import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import type { Activo, Snapshot, Titular, TipoActivo } from "@/types/database";

export const dynamic = "force-dynamic";

type ActivoDashboard = Pick<Activo, "id" | "nombre" | "tipo" | "titular_id" | "es_conjunto">;
type SnapshotSaldo = Pick<Snapshot, "activo_id" | "fecha" | "saldo">;

const formatEur = (valor: number) =>
  valor.toLocaleString("es-ES", { style: "currency", currency: "EUR" });

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const filtroRaw = params.titular;
  const filtro = Array.isArray(filtroRaw) ? filtroRaw[0] : filtroRaw;

  const [
    { data: titulares, error: errTitulares },
    { data: activos, error: errActivos },
    { data: snapshots, error: errSnapshots },
  ] = await Promise.all([
    supabaseServer.from("titulares").select("id, nombre").order("nombre").returns<Titular[]>(),
    supabaseServer
      .from("activos")
      .select("id, nombre, tipo, titular_id, es_conjunto")
      .eq("activo", true)
      .returns<ActivoDashboard[]>(),
    supabaseServer
      .from("snapshots")
      .select("activo_id, fecha, saldo")
      .order("fecha", { ascending: false })
      .returns<SnapshotSaldo[]>(),
  ]);

  if (errTitulares) throw new Error(errTitulares.message);
  if (errActivos) throw new Error(errActivos.message);
  if (errSnapshots) throw new Error(errSnapshots.message);

  const ultimoSaldoPorActivo = new Map<string, number>();
  for (const s of snapshots ?? []) {
    if (!ultimoSaldoPorActivo.has(s.activo_id)) ultimoSaldoPorActivo.set(s.activo_id, s.saldo);
  }

  const activosFiltrados = (activos ?? []).filter((a) => {
    if (!filtro) return true;
    if (filtro === "conjunto") return a.es_conjunto;
    return !a.es_conjunto && a.titular_id === filtro;
  });

  const patrimonioTotal = activosFiltrados.reduce(
    (acc, a) => acc + (ultimoSaldoPorActivo.get(a.id) ?? 0),
    0
  );

  const activosSinSnapshot = activosFiltrados.filter((a) => !ultimoSaldoPorActivo.has(a.id));

  const desglosePorTipo = new Map<TipoActivo, number>();
  for (const a of activosFiltrados) {
    const saldo = ultimoSaldoPorActivo.get(a.id);
    if (saldo === undefined) continue;
    desglosePorTipo.set(a.tipo, (desglosePorTipo.get(a.tipo) ?? 0) + saldo);
  }
  const filasDesglose = [...desglosePorTipo.entries()].sort((a, b) => b[1] - a[1]);

  const filtros: { valor: string | undefined; etiqueta: string }[] = [
    { valor: undefined, etiqueta: "Todos" },
    ...(titulares ?? []).map((t) => ({ valor: t.id, etiqueta: t.nombre })),
    { valor: "conjunto", etiqueta: "Conjunto" },
  ];

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="mb-6 text-xl font-semibold">FinControl</h1>

      <div className="mb-8 flex flex-wrap gap-4 text-sm">
        {filtros.map((f) => {
          const esActivo = (f.valor ?? "") === (filtro ?? "");
          const href = f.valor ? `/?titular=${f.valor}` : "/";
          return (
            <Link
              key={f.etiqueta}
              href={href}
              className={
                esActivo
                  ? "font-semibold underline"
                  : "text-black/60 hover:underline dark:text-white/50"
              }
            >
              {f.etiqueta}
            </Link>
          );
        })}
      </div>

      <section className="mb-10 rounded border border-black/10 p-6 dark:border-white/10">
        <p className="text-sm text-black/60 dark:text-white/50">Patrimonio total</p>
        <p className="text-3xl font-semibold">{formatEur(patrimonioTotal)}</p>
        {activosSinSnapshot.length > 0 && (
          <p className="mt-2 text-xs text-black/50 dark:text-white/40">
            {activosSinSnapshot.length} activo(s) sin snapshot todavía (no incluidos en el
            total): {activosSinSnapshot.map((a) => a.nombre).join(", ")}
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-sm font-medium text-black/60 dark:text-white/50">
          Desglose por tipo
        </h2>
        <ul className="divide-y divide-black/10 dark:divide-white/10">
          {filasDesglose.map(([tipo, total]) => (
            <li key={tipo} className="flex items-center justify-between gap-4 py-3">
              <span>{tipo}</span>
              <div className="flex items-center gap-4">
                <span className="text-xs text-black/50 dark:text-white/40">
                  {patrimonioTotal !== 0 ? `${((total / patrimonioTotal) * 100).toFixed(1)}%` : "—"}
                </span>
                <span className="font-medium">{formatEur(total)}</span>
              </div>
            </li>
          ))}
          {filasDesglose.length === 0 && (
            <li className="py-3 text-sm text-black/50 dark:text-white/40">Sin datos todavía.</li>
          )}
        </ul>
      </section>
    </main>
  );
}

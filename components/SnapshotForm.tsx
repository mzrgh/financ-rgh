import type { Activo } from "@/types/database";

const inputClass =
  "w-full rounded border border-black/15 px-3 py-2 text-sm dark:border-white/20 dark:bg-black/20";

export function SnapshotForm({
  action,
  activos,
}: {
  action: (formData: FormData) => void;
  activos: Pick<Activo, "id" | "nombre" | "tipo">[];
}) {
  const hoy = new Date().toISOString().slice(0, 10);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Activo
        <select name="activo_id" required className={inputClass}>
          <option value="">— Selecciona un activo —</option>
          {activos.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nombre} ({a.tipo})
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Fecha
        <input type="date" name="fecha" defaultValue={hoy} required className={inputClass} />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Saldo (EUR)
        <input type="number" step="0.01" name="saldo" required className={inputClass} />
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Moneda original
          <input name="moneda" defaultValue="EUR" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Saldo en moneda original
          <input type="number" step="0.00000001" name="saldo_original" className={inputClass} />
        </label>
      </div>

      <button
        type="submit"
        className="mt-2 rounded bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
      >
        Guardar snapshot
      </button>
    </form>
  );
}

"use client";

import { useState } from "react";
import { ASSET_TYPE_FIELDS } from "@/lib/config/assetTypeFields";
import { TIPOS_ACTIVO, type Activo, type Entidad, type Titular } from "@/types/database";

const inputClass =
  "w-full rounded border border-black/15 px-3 py-2 text-sm dark:border-white/20 dark:bg-black/20";

export function ActivoForm({
  action,
  titulares,
  entidades,
  activo,
}: {
  action: (formData: FormData) => void;
  titulares: Titular[];
  entidades: Entidad[];
  activo?: Activo;
}) {
  const [tipo, setTipo] = useState<Activo["tipo"]>(activo?.tipo ?? TIPOS_ACTIVO[0]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Nombre
        <input name="nombre" defaultValue={activo?.nombre} required className={inputClass} />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Tipo
        <select
          name="tipo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value as Activo["tipo"])}
          className={inputClass}
        >
          {TIPOS_ACTIVO.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Entidad
        <select name="entidad_id" defaultValue={activo?.entidad_id ?? ""} className={inputClass}>
          <option value="">— Sin entidad —</option>
          {entidades.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nombre}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Titular
        <select name="titular_id" defaultValue={activo?.titular_id ?? ""} className={inputClass}>
          <option value="">— Sin titular —</option>
          {titulares.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nombre}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Identificador (IBAN, nº contrato, wallet...)
        <input name="identificador" defaultValue={activo?.identificador ?? ""} className={inputClass} />
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="es_conjunto"
          defaultChecked={activo?.es_conjunto ?? false}
          className="h-4 w-4"
        />
        Titularidad conjunta (Raúl + Susana)
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="activo"
          defaultChecked={activo?.activo ?? true}
          className="h-4 w-4"
        />
        Activo (desmarcar si está cancelado/cerrado)
      </label>

      {ASSET_TYPE_FIELDS[tipo].length > 0 && (
        <fieldset className="flex flex-col gap-4 border-t border-black/10 pt-4 dark:border-white/10">
          <legend className="mb-1 text-sm font-medium">Campos de {tipo}</legend>
          {ASSET_TYPE_FIELDS[tipo].map((campo) => {
            const valorColumna =
              campo.destino === "columna"
                ? activo?.[campo.key as keyof Activo]
                : activo?.atributos?.[campo.key];

            if (campo.tipo === "boolean") {
              return (
                <label key={campo.key} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name={campo.key}
                    defaultChecked={Boolean(valorColumna)}
                    className="h-4 w-4"
                  />
                  {campo.label}
                </label>
              );
            }

            if (campo.tipo === "select") {
              return (
                <label key={campo.key} className="flex flex-col gap-1 text-sm">
                  {campo.label}
                  <select
                    name={campo.key}
                    defaultValue={(valorColumna as string) ?? ""}
                    className={inputClass}
                  >
                    <option value="">— Sin especificar —</option>
                    {campo.opciones?.map((opcion) => (
                      <option key={opcion} value={opcion}>
                        {opcion}
                      </option>
                    ))}
                  </select>
                </label>
              );
            }

            return (
              <label key={campo.key} className="flex flex-col gap-1 text-sm">
                {campo.label}
                <input
                  type={campo.tipo}
                  name={campo.key}
                  defaultValue={(valorColumna as string | number) ?? ""}
                  className={inputClass}
                />
              </label>
            );
          })}
        </fieldset>
      )}

      <label className="flex flex-col gap-1 text-sm">
        Notas
        <textarea name="notas" defaultValue={activo?.notas ?? ""} rows={3} className={inputClass} />
      </label>

      <button
        type="submit"
        className="mt-2 rounded bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
      >
        Guardar
      </button>
    </form>
  );
}

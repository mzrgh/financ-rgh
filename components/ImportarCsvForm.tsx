"use client";

import { useState, useTransition } from "react";
import {
  previsualizarImportacionCsv,
  confirmarImportacionCsv,
  type PrevisualizacionImportacion,
  type ResumenImportacion,
} from "@/lib/actions/importar";

export function ImportarCsvForm() {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [previsualizacion, setPrevisualizacion] = useState<PrevisualizacionImportacion | null>(null);
  const [resumenFinal, setResumenFinal] = useState<ResumenImportacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendientePreview, iniciarPreview] = useTransition();
  const [pendienteConfirmacion, iniciarConfirmacion] = useTransition();

  function handlePrevisualizar() {
    if (!archivo) {
      setError("Selecciona un archivo CSV primero");
      return;
    }

    setError(null);
    setResumenFinal(null);
    iniciarPreview(async () => {
      try {
        const formData = new FormData();
        formData.set("archivo", archivo);
        const resultado = await previsualizarImportacionCsv(formData);
        setPrevisualizacion(resultado);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al previsualizar el CSV");
        setPrevisualizacion(null);
      }
    });
  }

  function handleConfirmar() {
    if (!previsualizacion || !archivo) return;

    const activosValidos = previsualizacion.filas
      .map((fila) => fila.datos)
      .filter((datos) => datos !== null);

    if (activosValidos.length === 0) {
      setError("No hay filas válidas para importar");
      return;
    }

    setError(null);
    iniciarConfirmacion(async () => {
      try {
        const resumen = await confirmarImportacionCsv(activosValidos, archivo.name);
        setResumenFinal(resumen);
        setPrevisualizacion(null);
        setArchivo(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al confirmar la importación");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => {
            setArchivo(e.target.files?.[0] ?? null);
            setPrevisualizacion(null);
            setResumenFinal(null);
            setError(null);
          }}
          className="text-sm"
        />
        <button
          type="button"
          onClick={handlePrevisualizar}
          disabled={!archivo || pendientePreview}
          className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-40 dark:bg-white dark:text-black"
        >
          {pendientePreview ? "Analizando…" : "Previsualizar"}
        </button>
      </div>

      {error && (
        <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}

      {resumenFinal && (
        <div className="rounded border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-300">
          <p className="font-medium">Importación completada</p>
          <ul className="mt-1 list-inside list-disc">
            <li>{resumenFinal.entidadesCreadas} entidades nuevas</li>
            <li>{resumenFinal.titularesCreados} titulares nuevos</li>
            <li>{resumenFinal.activosCreados} activos creados</li>
            <li>{resumenFinal.snapshotsCreados} snapshots iniciales creados</li>
          </ul>
        </div>
      )}

      {previsualizacion && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-black/10 px-4 py-3 text-sm dark:border-white/10">
            <div>
              <p>
                {previsualizacion.resumen.filasValidas} de {previsualizacion.resumen.totalFilas} filas válidas
                {previsualizacion.resumen.filasConError > 0 && (
                  <span className="text-red-600 dark:text-red-400">
                    {" "}
                    ({previsualizacion.resumen.filasConError} con errores)
                  </span>
                )}
              </p>
              <p className="text-black/50 dark:text-white/40">
                {previsualizacion.resumen.entidadesNuevas.length} entidades nuevas ·{" "}
                {previsualizacion.resumen.titularesNuevos.length} titulares nuevos ·{" "}
                {previsualizacion.resumen.conSnapshot} con snapshot inicial
              </p>
            </div>
            <button
              type="button"
              onClick={handleConfirmar}
              disabled={pendienteConfirmacion || previsualizacion.resumen.filasValidas === 0}
              className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-40 dark:bg-white dark:text-black"
            >
              {pendienteConfirmacion
                ? "Importando…"
                : `Confirmar importación (${previsualizacion.resumen.filasValidas})`}
            </button>
          </div>

          <div className="overflow-x-auto rounded border border-black/10 dark:border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/10 bg-black/[0.02] dark:border-white/10 dark:bg-white/[0.03]">
                <tr>
                  <th className="px-3 py-2">Fila</th>
                  <th className="px-3 py-2">Activo</th>
                  <th className="px-3 py-2">Tipo</th>
                  <th className="px-3 py-2">Entidad</th>
                  <th className="px-3 py-2">Titular</th>
                  <th className="px-3 py-2">Snapshot</th>
                  <th className="px-3 py-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {previsualizacion.filas.map((fila) => (
                  <tr key={fila.fila} className="border-b border-black/5 last:border-0 dark:border-white/5">
                    <td className="px-3 py-2">{fila.fila}</td>
                    <td className="px-3 py-2">{fila.datos?.nombre ?? "—"}</td>
                    <td className="px-3 py-2">{fila.datos?.tipo ?? "—"}</td>
                    <td className="px-3 py-2">{fila.datos?.entidad_nombre ?? "—"}</td>
                    <td className="px-3 py-2">{fila.datos?.titular_nombre ?? "—"}</td>
                    <td className="px-3 py-2">
                      {fila.datos?.snapshot
                        ? `${fila.datos.snapshot.saldo} ${fila.datos.snapshot.moneda} (${fila.datos.snapshot.fecha})`
                        : "—"}
                    </td>
                    <td className="px-3 py-2">
                      {fila.errores.length > 0 ? (
                        <span className="text-red-600 dark:text-red-400">{fila.errores.join("; ")}</span>
                      ) : (
                        <span className="text-green-600 dark:text-green-400">OK</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

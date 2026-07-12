import { ImportarCsvForm } from "@/components/ImportarCsvForm";

export default function ImportarPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Importar CSV</h1>
        <a
          href="/api/plantilla-csv"
          className="text-sm text-blue-600 hover:underline dark:text-blue-400"
        >
          Descargar plantilla
        </a>
      </div>
      <p className="mb-6 text-sm text-black/60 dark:text-white/50">
        Sube un CSV con tus entidades, titulares y activos (opcionalmente con su saldo inicial) para darlos
        de alta de una sola vez. Revisa la previsualización antes de confirmar.
      </p>
      <ImportarCsvForm />
    </main>
  );
}

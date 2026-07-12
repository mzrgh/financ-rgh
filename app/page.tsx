import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold">FinControl</h1>
      <p className="max-w-md text-sm text-black/60 dark:text-white/50">
        Control de finanzas personales — Raúl y Susana.
      </p>
      <div className="flex gap-4 text-sm">
        <Link href="/activos" className="underline">
          Ver activos
        </Link>
        <Link href="/titulares" className="underline">
          Titulares
        </Link>
        <Link href="/entidades" className="underline">
          Entidades
        </Link>
      </div>
    </main>
  );
}

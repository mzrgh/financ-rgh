import { generarPlantillaCsv } from "@/lib/csv/plantilla";

export async function GET() {
  const csv = generarPlantillaCsv();

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="fincontrol-plantilla.csv"',
    },
  });
}

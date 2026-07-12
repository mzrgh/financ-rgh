import Link from "next/link";

const links = [
  { href: "/", label: "Inicio" },
  { href: "/titulares", label: "Titulares" },
  { href: "/entidades", label: "Entidades" },
  { href: "/activos", label: "Activos" },
  { href: "/importar", label: "Importar CSV" },
  { href: "/snapshots", label: "Snapshots" },
  { href: "/vencimientos", label: "Vencimientos" },
  { href: "/rentabilidad", label: "Rentabilidad" },
];

export function Nav() {
  return (
    <nav className="border-b border-black/10 px-6 py-3 dark:border-white/10">
      <ul className="mx-auto flex max-w-3xl gap-6 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="hover:underline">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

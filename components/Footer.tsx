export function Footer() {
  const version = process.env.NEXT_PUBLIC_APP_VERSION ?? "dev";

  return (
    <footer className="mt-auto border-t border-black/10 py-3 text-center text-xs text-black/50 dark:border-white/10 dark:text-white/40">
      FinControl v{version}
    </footer>
  );
}

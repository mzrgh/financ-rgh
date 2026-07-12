-- Propósito: verificar que 0001_init.sql se aplicó correctamente.
-- Ejecutar en el SQL Editor de Supabase después de la migración.
-- Output esperado: 6 filas, todas con rowsecurity = false.

select relname as tabla, relrowsecurity as rls_activo
from pg_class
where relname in (
  'titulares', 'entidades', 'activos', 'activo_titulares',
  'snapshots', 'eventos_vencimiento'
)
order by relname;

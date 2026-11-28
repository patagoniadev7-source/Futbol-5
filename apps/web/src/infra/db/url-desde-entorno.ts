// Lee DATABASE_URL para los scripts de consola y corta con un mensaje claro si falta.
export function urlDesdeEntorno(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.error(
      [
        'Falta la variable DATABASE_URL en esta ventana.',
        '  Windows (cmd):        set "DATABASE_URL=postgresql://..."',
        '  Windows (PowerShell): $env:DATABASE_URL="postgresql://..."',
        "  Mac o Linux:          export DATABASE_URL='postgresql://...'",
      ].join('\n'),
    );
    process.exit(1);
  }
  return url;
}

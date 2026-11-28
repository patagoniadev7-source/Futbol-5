import type { Metadata, Viewport } from 'next';
import './globales.css';

export const metadata: Metadata = {
  title: { default: 'Reservas de cancha', template: '%s · Reservas de cancha' },
  description: 'Consulte la disponibilidad y reserve su turno.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0b3d2a' };

// Todas las páginas leen datos en vivo (disponibilidad, plazos).
export const dynamic = 'force-dynamic';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  );
}

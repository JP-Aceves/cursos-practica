'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { decidir, estadoActual, reabrir, suscribirse } from '@/lib/analitica/consentimiento';
import { Button } from '@/components/ui/button';

const activa = Boolean(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN);

// En el servidor no se sabe qué decidió el navegador: no se pinta nada hasta hidratar.
const enElServidor = () => 'desconocido' as const;

export function BannerCookies() {
  const estado = useSyncExternalStore(suscribirse, estadoActual, enElServidor);
  if (!activa || estado !== 'pending') return null;
  return (
    <div role="dialog" aria-label="Cookies" className="fixed inset-x-4 bottom-4 mx-auto max-w-xl rounded-lg border bg-background p-4 shadow">
      <p className="text-sm">
        Usamos cookies de analítica para saber qué partes del producto se usan y mejorarlas. Si las rechazas, solo contamos visitas
        sin guardar nada en tu navegador. <Link href="/cookies" className="underline">Más información</Link>
      </p>
      {/* Los dos botones, con el mismo estilo y en la misma capa. */}
      <div className="mt-3 flex gap-2">
        <Button type="button" variant="outline" onClick={() => decidir(false)}>
          Rechazar
        </Button>
        <Button type="button" variant="outline" onClick={() => decidir(true)}>
          Aceptar
        </Button>
      </div>
    </div>
  );
}

export function ConfigurarCookies() {
  if (!activa) return null;
  return (
    <button type="button" className="text-sm underline" onClick={reabrir}>
      Configurar cookies
    </button>
  );
}

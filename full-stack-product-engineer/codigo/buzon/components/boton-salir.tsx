'use client';

import { olvidar } from '@/lib/analitica/cliente';
import { Button } from '@/components/ui/button';

// Cerrar sesión llama a `reset()` en el navegador además de a la Server Action.
export function BotonSalir({ accion }: { accion: () => Promise<void> }) {
  return (
    <form action={accion} onSubmit={olvidar}>
      <Button type="submit" variant="outline" size="sm">
        Salir
      </Button>
    </form>
  );
}

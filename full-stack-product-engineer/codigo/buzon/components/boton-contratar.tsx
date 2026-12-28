'use client';

import { track } from '@/lib/analitica/cliente';
import { Button } from '@/components/ui/button';

// El clic es el único hecho que solo ve el navegador: la compra la confirma el webhook del servidor.
export function BotonContratar({ accion }: { accion: (form: FormData) => Promise<void> }) {
  return (
    <form action={accion} onSubmit={() => track('checkout_started', { plan: 'pro' })}>
      <input type="hidden" name="plan" value="pro" />
      <Button type="submit">Contratar Pro</Button>
    </form>
  );
}

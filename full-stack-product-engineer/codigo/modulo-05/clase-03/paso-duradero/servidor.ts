import { createServer } from 'node:http';
import { Inngest } from 'inngest';
import { serve } from 'inngest/node';

const inngest = new Inngest({ id: 'demo-paso-duradero' });

let yaFalloElSegundo = false;

// Tres pasos. El segundo falla la primera vez, a propósito: ¿se repite el primero?
const tresPasos = inngest.createFunction(
  { id: 'tres-pasos', triggers: [{ event: 'demo/tres-pasos' }] },
  async ({ event, step, attempt }) => {
    console.log(`[fuera] arranca el manejador (attempt ${attempt})`);

    const uno = await step.run('uno', () => {
      console.log('[uno] se ejecuta');
      return { pedido: event.data.pedido, cobrado: true };
    });

    const dos = await step.run('dos', () => {
      if (!yaFalloElSegundo) {
        yaFalloElSegundo = true;
        console.log('[dos] falla');
        throw new Error('el proveedor no responde');
      }
      console.log('[dos] se ejecuta bien');
      return { etiqueta: `ETQ-${uno.pedido}` };
    });

    const tres = await step.run('tres', () => {
      console.log('[tres] se ejecuta');
      return `pedido ${uno.pedido} enviado con ${dos.etiqueta}`;
    });

    return tres;
  },
);

const manejador = serve({ client: inngest, functions: [tresPasos] });
createServer(manejador).listen(3000, () => console.log('servidor en el puerto 3000'));

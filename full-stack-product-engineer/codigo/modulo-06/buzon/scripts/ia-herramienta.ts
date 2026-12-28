import { generateText, isStepCount, Output, tool } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import * as z from 'zod';
import { Clasificacion } from '../shared/sugerencias.ts';

const uso = {
  inputTokens: { total: 60, noCache: 60, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 15, text: 15, reasoning: undefined },
};

// El modelo pide primero una herramienta y, con su resultado, responde el objeto.
function crearModelo() {
  return new MockLanguageModelV4({
    doGenerate: [
      {
        content: [
          { type: 'tool-call', toolCallId: 'llamada-1', toolName: 'buscarSimilares', input: '{"titulo":"La exportación falla"}' },
        ],
        finishReason: { unified: 'tool-calls', raw: undefined },
        usage: uso,
        warnings: [],
      },
      {
        content: [
          { type: 'text', text: JSON.stringify({ categoria: 'error', urgencia: 3, resumen: 'Ya hay 2 avisos iguales' }) },
        ],
        finishReason: { unified: 'stop', raw: undefined },
        usage: uso,
        warnings: [],
      },
    ],
  });
}

const buscarSimilares = tool({
  description: 'Cuenta las sugerencias del equipo con un título parecido.',
  inputSchema: z.object({ titulo: z.string() }),
  execute: async ({ titulo }) => {
    console.log('herramienta ejecutada con:', titulo);
    return { parecidas: 2 };
  },
});

function ejecutar(modelo: MockLanguageModelV4, limite: number) {
  return generateText({
    model: modelo,
    tools: { buscarSimilares },
    stopWhen: isStepCount(limite),
    output: Output.object({ schema: Clasificacion }),
    prompt: 'Clasifica: La exportación falla',
  });
}

const modelo = crearModelo();
const hecho = await ejecutar(modelo, 3);
console.log('pasos:', hecho.steps.length, '| llamadas al modelo:', modelo.doGenerateCalls.length);
console.log('salida:', JSON.stringify(hecho.output));
console.log('tokens:', JSON.stringify(hecho.usage));

const corto = await ejecutar(crearModelo(), 1);
console.log('con isStepCount(1), pasos:', corto.steps.length);
try {
  console.log(corto.output);
} catch (error) {
  console.log('leer output lanza:', error instanceof Error ? error.name : error);
}

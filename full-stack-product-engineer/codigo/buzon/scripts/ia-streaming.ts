import { Output, simulateReadableStream, streamText } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { Clasificacion } from '../shared/sugerencias.ts';

const uso = {
  inputTokens: { total: 50, noCache: 50, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 20, text: 20, reasoning: undefined },
};

// Un modelo simulado que emite el JSON en trozos, y que puede fallar a mitad del flujo.
function modelo(trozos: string[], falloAlFinal?: Error) {
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: 'text-start' as const, id: 't1' },
          ...trozos.map((delta) => ({ type: 'text-delta' as const, id: 't1', delta })),
          ...(falloAlFinal
            ? [{ type: 'error' as const, error: falloAlFinal }]
            : [
                { type: 'text-end' as const, id: 't1' },
                {
                  type: 'finish' as const,
                  finishReason: { unified: 'stop' as const, raw: undefined },
                  logprobs: undefined,
                  usage: uso,
                },
              ]),
        ],
      }),
    }),
  });
}

const trozos = ['{"categoria": "err', 'or", "urgencia": 3, ', '"resumen": "Falla al exportar"}'];

console.log('--- flujo sano');
const sano = streamText({
  model: modelo(trozos),
  output: Output.object({ schema: Clasificacion }),
  prompt: 'clasifica',
});
for await (const parcial of sano.partialOutputStream) console.log('parcial:', JSON.stringify(parcial));
console.log('final validado:', JSON.stringify(await sano.output));

console.log('--- el flujo falla a mitad');
const roto = streamText({
  model: modelo(trozos.slice(0, 2), new Error('Overloaded')),
  output: Output.object({ schema: Clasificacion }),
  prompt: 'clasifica',
  onError: ({ error }) => console.log('onError:', error instanceof Error ? error.message : error),
});
for await (const parcial of roto.partialOutputStream) console.log('parcial:', JSON.stringify(parcial));
console.log('el bucle terminó sin excepción');
await roto.output.then(
  (valor) => console.log('output:', JSON.stringify(valor)),
  (error: unknown) => console.log('output rechazó:', error instanceof Error ? error.name : error),
);

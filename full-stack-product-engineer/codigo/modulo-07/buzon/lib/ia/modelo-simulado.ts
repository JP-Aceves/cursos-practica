import type { LanguageModel } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';

const uso = {
  inputTokens: { total: 90, noCache: 90, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 30, text: 30, reasoning: undefined },
};

// Para el servidor de desarrollo sin clave de ningún proveedor (MODELO_IA=simulado).
// Responde por palabras clave y, si el título lleva «#invalida», falla la primera vez con un
// texto que no es JSON: así se ve cómo reintenta el paso.
export function modeloSimulado(): LanguageModel {
  const yaFallaron = new Set<string>();
  return new MockLanguageModelV4({
    doGenerate: async ({ prompt }) => {
      const texto = JSON.stringify(prompt);
      const titulo = /<sugerencia>(.*?)<\/sugerencia>/.exec(texto)?.[1] ?? '';
      if (titulo.includes('#invalida') && !yaFallaron.has(titulo)) {
        yaFallaron.add(titulo);
        return {
          content: [{ type: 'text' as const, text: 'Claro, aquí tienes la clasificación que pedías.' }],
          finishReason: { unified: 'stop' as const, raw: undefined },
          usage: uso,
          warnings: [],
        };
      }
      const categoria = /falla|error|roto/i.test(titulo) ? 'error' : /lent|tarda/i.test(titulo) ? 'rendimiento' : 'otro';
      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({ categoria, urgencia: categoria === 'error' ? 3 : 1, resumen: titulo.slice(0, 120) }),
          },
        ],
        finishReason: { unified: 'stop' as const, raw: undefined },
        usage: uso,
        warnings: [],
      };
    },
  });
}

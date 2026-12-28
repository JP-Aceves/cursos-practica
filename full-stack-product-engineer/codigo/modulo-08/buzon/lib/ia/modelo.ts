import { anthropic } from '@ai-sdk/anthropic';
import type { LanguageModel } from 'ai';
import { entornoServidor } from '../../shared/env.ts';
import { modeloSimulado } from './modelo-simulado.ts';

// Proveedor y modelo, fijados en un único sitio. La clave (ANTHROPIC_API_KEY) la lee el
// paquete del proveedor del entorno del servidor: este fichero no la importa el navegador.
let simulado: LanguageModel | undefined;

export function modeloDeClasificacion(): LanguageModel {
  const nombre = entornoServidor().MODELO_IA;
  if (nombre === 'simulado') return (simulado ??= modeloSimulado());
  return anthropic(nombre);
}

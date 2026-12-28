import type { Repositorio } from "./repositorio";
import { repositorioMemoria } from "./repositorio-memoria";

// Las pantallas importan de aquí y no saben qué hay detrás.
export const repositorio: Repositorio = repositorioMemoria;

import * as z from 'zod';

const Libro = z.object({
  id: z.string(),
  titulo: z.string(),
  paginas: z.number().int().positive(),
});
type Libro = z.infer<typeof Libro>;

const crudo: unknown = JSON.parse('[{"id":"1","titulo":"Dune","paginas":"620"}]');
const resultado = z.array(Libro).safeParse(crudo);

if (!resultado.success) {
  console.log(z.prettifyError(resultado.error));
} else {
  const libros: number = resultado.data;
  console.log(libros);
}

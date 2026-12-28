import * as z from 'zod';

// Un mismo esquema para el navegador (que avisa) y para el servidor (que decide).
const Correo = z.string().trim().toLowerCase().pipe(z.email({ error: 'Escribe un correo válido' }).max(254));

export const Rol = z.enum(['admin', 'miembro']);
export type Rol = z.infer<typeof Rol>;

export const Entrada = z.object({
  email: Correo,
  clave: z.string().min(1, 'Escribe tu contraseña').max(72),
});

// bcrypt, el algoritmo de Supabase Auth, admite 72 bytes, no 72 letras: una «ñ» o una tilde ocupan dos.
const bytes = (texto: string) => new TextEncoder().encode(texto).length;

export const Registro = z.object({
  nombre: z.string().trim().min(1, 'Escribe tu nombre').max(80, 'Como máximo 80 caracteres'),
  email: Correo,
  clave: z
    .string()
    .min(10, 'La contraseña necesita al menos 10 caracteres')
    .refine((clave) => bytes(clave) <= 72, 'La contraseña es demasiado larga: como máximo 72 bytes'),
});

export const SoloCorreo = z.object({ email: Correo });

export const NombreDeEquipo = z.object({
  nombre: z.string().trim().min(1, 'Escribe el nombre del equipo').max(80, 'Como máximo 80 caracteres'),
});

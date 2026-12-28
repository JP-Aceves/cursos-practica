"use client";

import { useActionState } from "react";
import { entrar, entrarConEnlace, registrar, crearEquipo, type EstadoSesion } from "@/lib/acciones-sesion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const inicial: EstadoSesion = {};

function Mensajes({ estado }: { estado: EstadoSesion }) {
  return (
    <>
      <p role="alert" className="min-h-5 text-sm text-destructive">
        {estado.error}
      </p>
      <p role="status" className="text-sm">
        {estado.aviso}
      </p>
    </>
  );
}

export function FormularioEntrar() {
  const [estado, accion, pendiente] = useActionState(entrar, inicial);
  return (
    <form action={accion} className="grid gap-3">
      <Label htmlFor="email">Correo</Label>
      <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={estado.valores?.email} />
      <Label htmlFor="clave">Contraseña</Label>
      <Input id="clave" name="clave" type="password" autoComplete="current-password" required />
      <Mensajes estado={estado} />
      <Button type="submit" disabled={pendiente}>
        Entrar
      </Button>
    </form>
  );
}

export function FormularioEnlace() {
  const [estado, accion, pendiente] = useActionState(entrarConEnlace, inicial);
  return (
    <form action={accion} className="grid gap-3">
      <Label htmlFor="correo-enlace">Correo</Label>
      <Input id="correo-enlace" name="email" type="email" autoComplete="email" required defaultValue={estado.valores?.email} />
      <Mensajes estado={estado} />
      <Button type="submit" variant="outline" disabled={pendiente}>
        Enviarme un enlace
      </Button>
    </form>
  );
}

export function FormularioRegistro() {
  const [estado, accion, pendiente] = useActionState(registrar, inicial);
  return (
    <form action={accion} className="grid gap-3">
      <Label htmlFor="nombre">Nombre</Label>
      <Input id="nombre" name="nombre" autoComplete="name" required maxLength={80} defaultValue={estado.valores?.nombre} />
      <Label htmlFor="email">Correo</Label>
      <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={estado.valores?.email} />
      <Label htmlFor="clave">Contraseña</Label>
      <Input id="clave" name="clave" type="password" autoComplete="new-password" required minLength={10} maxLength={72} />
      <Mensajes estado={estado} />
      <Button type="submit" disabled={pendiente}>
        Crear la cuenta
      </Button>
    </form>
  );
}

export function FormularioEquipo() {
  const [estado, accion, pendiente] = useActionState(crearEquipo, inicial);
  return (
    <form action={accion} className="grid gap-3">
      <Label htmlFor="nombre-equipo">Nombre del equipo</Label>
      <Input id="nombre-equipo" name="nombre" required maxLength={80} />
      <Mensajes estado={estado} />
      <Button type="submit" disabled={pendiente}>
        Crear el equipo
      </Button>
    </form>
  );
}

"use client";

import { useOptimistic, useState, useTransition } from "react";
import { archivar, borrar, cambiarEstado } from "@/lib/acciones";
import type { EstadoSugerencia as Estado } from "@/shared/sugerencias";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function EstadoSugerencia({
  id,
  estado,
  titulo,
  puedeModerar,
}: {
  id: string;
  estado: Estado;
  titulo: string;
  puedeModerar: boolean;
}) {
  const [mostrado, mostrar] = useOptimistic(estado);
  const [confirmando, setConfirmando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();

  function marcar(nuevo: Estado) {
    setError(null);
    empezar(async () => {
      mostrar(nuevo);
      const r = await cambiarEstado(id, nuevo);
      if (!r.ok) setError(r.error);
    });
  }

  function confirmarArchivo() {
    empezar(async () => {
      const r = await archivar(id);
      if (!r.ok) setError(r.error);
      setConfirmando(false);
    });
  }

  function confirmarBorrado() {
    empezar(async () => {
      const r = await borrar(id);
      if (!r.ok) setError(r.error);
      setBorrando(false);
    });
  }

  const insignia = (
    <Badge variant={mostrado === "descartada" ? "outline" : "secondary"} aria-busy={pendiente}>
      {mostrado}
    </Badge>
  );
  // Ocultar los controles es ayuda de interfaz: quien decide es la DAL y, debajo, RLS.
  if (!puedeModerar) return insignia;

  return (
    <div className="flex items-center gap-2">
      {insignia}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="sm" aria-label={`Acciones de «${titulo}»`} />}>
          Acciones
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => marcar("planificada")}>Marcar como planificada</DropdownMenuItem>
          <DropdownMenuItem onClick={() => marcar("descartada")}>Marcar como descartada</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setConfirmando(true)}>Archivar…</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setBorrando(true)}>Borrar…</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={confirmando} onOpenChange={setConfirmando}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Archivar la sugerencia</DialogTitle>
            <DialogDescription>«{titulo}» dejará de salir en la lista.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
            <Button onClick={confirmarArchivo} disabled={pendiente}>
              Archivar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={borrando} onOpenChange={setBorrando}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Borrar la sugerencia</DialogTitle>
            <DialogDescription>«{titulo}» se borra del todo, con sus votos. No se puede deshacer.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
            <Button onClick={confirmarBorrado} disabled={pendiente}>
              Borrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <p role="alert" className="text-xs text-destructive">
        {error}
      </p>
    </div>
  );
}

"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function Error({ retry }: { retry: () => void }) {
  return (
    <Alert variant="destructive" className="grid gap-2">
      <AlertTitle>No se han podido cargar los datos</AlertTitle>
      <AlertDescription>Suele ser un fallo pasajero del almacén.</AlertDescription>
      <Button variant="outline" className="w-fit" onClick={() => retry()}>
        Reintentar
      </Button>
    </Alert>
  );
}

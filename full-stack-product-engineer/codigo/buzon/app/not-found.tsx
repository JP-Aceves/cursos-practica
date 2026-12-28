import Link from "next/link";

export default function NoEncontrada() {
  return (
    <p className="text-sm">
      Esa sugerencia no existe.{" "}
      <Link href="/" className="underline">
        Volver a la lista
      </Link>
    </p>
  );
}

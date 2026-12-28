let veces = 0;

export function ContadorSinEstado() {
  return (
    <button
      onClick={() => {
        veces++;
        console.log('veces vale', veces);
      }}
    >
      Pulsado {veces} veces
    </button>
  );
}

import { useState } from 'react';

export function Mutar() {
  const [titulos, setTitulos] = useState(['Walden']);

  function conPush() {
    titulos.push('Rayuela');
    setTitulos(titulos);
    console.log('después de push, el array tiene', titulos.length);
  }

  function conSpread() {
    setTitulos([...titulos, 'El Aleph']);
  }

  return (
    <div>
      <p>Títulos: {titulos.join(', ')}</p>
      <button onClick={conPush}>Añadir con push</button>
      <button onClick={conSpread}>Añadir con spread</button>
    </div>
  );
}

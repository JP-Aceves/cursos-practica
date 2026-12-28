import { useState } from 'react';

export function Instantanea() {
  const [cuenta, setCuenta] = useState(0);

  function sumarTresVeces() {
    setCuenta(cuenta + 1);
    setCuenta(cuenta + 1);
    setCuenta(cuenta + 1);
    console.log('justo después del setter, cuenta vale', cuenta);
  }

  function sumarTresConFuncion() {
    setCuenta((prev) => prev + 1);
    setCuenta((prev) => prev + 1);
    setCuenta((prev) => prev + 1);
  }

  return (
    <div>
      <p>Cuenta: {cuenta}</p>
      <button onClick={sumarTresVeces}>Sumar con el valor</button>
      <button onClick={sumarTresConFuncion}>Sumar con función</button>
    </div>
  );
}

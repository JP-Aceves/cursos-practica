'use client';

import { useReportWebVitals } from 'next/web-vitals';

type Informe = Parameters<typeof useReportWebVitals>[0];

const enviarMetrica: Informe = (m) => {
  const cuerpo = JSON.stringify({
    nombre: m.name, valor: m.value, nota: m.rating, tipo: m.navigationType,
  });
  if (!navigator.sendBeacon?.('/api/vitals', cuerpo)) {
    fetch('/api/vitals', { method: 'POST', body: cuerpo, keepalive: true });
  }
};

export function MedirVitals() {
  useReportWebVitals(enviarMetrica);
  return null;
}

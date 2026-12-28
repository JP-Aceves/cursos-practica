// Hora de Madrid a la que salta cada expresión de cron (en UTC) en invierno y en verano.
const expresiones = [
  { cron: '0 3 * * *', descripcion: 'cada noche', hora: 3, minuto: 0 },
  { cron: '0 6 * * 1', descripcion: 'cada lunes', hora: 6, minuto: 0 },
  { cron: '0 5 1 * *', descripcion: 'el día 1', hora: 5, minuto: 0 },
];

const aMadrid = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
  hour: '2-digit',
  minute: '2-digit',
  timeZoneName: 'short',
});

for (const { cron, descripcion, hora, minuto } of expresiones) {
  const invierno = new Date(Date.UTC(2027, 0, 15, hora, minuto));
  const verano = new Date(Date.UTC(2027, 6, 15, hora, minuto));
  console.log(`${cron.padEnd(10)} ${descripcion.padEnd(11)} invierno ${aMadrid.format(invierno)} · verano ${aMadrid.format(verano)}`);
}

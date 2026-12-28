// Ejercicio 2, resuelto con otros supuestos: un sistema de notificaciones.
const usuarios = 2_000_000;
const activosAlDia = 0.3; // fracción de usuarios que recibe algo cada día (supuesto)
const avisosPorUsuarioActivo = 4;
const bytesPorAviso = 300;
const diasDeHistorial = 90;
const horasDeAvisos = 12; // el tráfico cae en las horas en que nadie lo mira
const factorDePico = 5;

const avisosDia = usuarios * activosAlDia * avisosPorUsuarioActivo;
const porSeg = avisosDia / (horasDeAvisos * 3600);
console.log({
  avisosPorDia: avisosDia,
  mediaPorSeg: porSeg.toFixed(1),
  picoPorSeg: (porSeg * factorDePico).toFixed(0),
  historialGB: ((avisosDia * diasDeHistorial * bytesPorAviso) / 1e9).toFixed(1),
});

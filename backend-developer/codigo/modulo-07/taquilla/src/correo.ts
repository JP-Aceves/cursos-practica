// El transporte de correo. En este curso no sale ningún correo de verdad: el transporte de registro
// escribe una línea en la salida. CORREO_FALLA=0.6 hace que falle el 60 % de los envíos, para ver los reintentos.
export type Correo = { para: string; asunto: string; cuerpo: string };
export type Transporte = (correo: Correo) => Promise<void>;

export const transporteDeRegistro: Transporte = async (correo) => {
  const probabilidad = Number(process.env.CORREO_FALLA ?? 0);
  if (Math.random() < probabilidad) throw new Error('el servidor de correo no contesta');
  console.log(JSON.stringify({ t: new Date().toISOString().slice(11, 23), msg: 'correo_enviado', para: correo.para, asunto: correo.asunto }));
};

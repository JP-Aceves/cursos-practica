// auth.test.ts comprueba filas de la tabla sesiones y la cookie __Host-sid: se importa antes que nada
// para que SESIONES=redis o COOKIE_SEGURA=false del .env (los del recorrido de la clase) no lo cambien.
delete process.env.SESIONES;
delete process.env.COOKIE_SEGURA;

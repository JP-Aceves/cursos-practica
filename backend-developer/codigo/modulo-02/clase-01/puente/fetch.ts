const respuesta = await fetch('data:application/json,{"ok":true,"n":2}');
console.log(respuesta.ok, respuesta.status, await respuesta.json());

const control = new AbortController();
control.abort();
try {
  await fetch('data:text/plain,hola', { signal: control.signal });
} catch (error) {
  console.log((error as Error).name);
}

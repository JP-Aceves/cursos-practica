export function formulario(): HTMLFormElement {
  const el = document.querySelector('form');
  if (!el) throw new Error('Falta el <form>');
  return el;
}

export function campoTexto(): HTMLInputElement {
  const el = document.querySelector('#texto');
  if (!(el instanceof HTMLInputElement)) throw new Error('Falta el <input id="texto">');
  return el;
}

export function aviso(): HTMLParagraphElement {
  const el = document.querySelector('#aviso');
  if (!(el instanceof HTMLParagraphElement)) throw new Error('Falta el <p id="aviso">');
  return el;
}

export function lista(): HTMLUListElement {
  const el = document.querySelector('#lista');
  if (!(el instanceof HTMLUListElement)) throw new Error('Falta el <ul id="lista">');
  return el;
}

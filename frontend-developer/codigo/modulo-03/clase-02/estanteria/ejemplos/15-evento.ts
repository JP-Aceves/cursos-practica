const lista = document.querySelector('ul');

lista?.addEventListener('click', (evento) => {
  const boton = evento.target.closest('button');
  console.log(boton);
});

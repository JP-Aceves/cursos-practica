setTimeout(() => console.log("tarea A"), 0);
setTimeout(() => console.log("tarea B"), 0);
Promise.resolve().then(() => {
  console.log("micro 1");
  Promise.resolve().then(() => console.log("micro 3"));
});
Promise.resolve().then(() => console.log("micro 2"));
console.log("pila");

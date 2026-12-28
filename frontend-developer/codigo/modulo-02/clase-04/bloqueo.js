const inicio = Date.now();
setTimeout(() => console.log("temporizador de 10 ms tras", Math.round((Date.now() - inicio) / 100) * 100, "ms"), 10);
while (Date.now() - inicio < 500) {}
console.log("bucle terminado");

class Nota { constructor(private texto: string) {} ver() { return this.texto; } }
console.log(new Nota('hola').ver());

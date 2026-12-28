class Cuenta {
  private saldo = 0;
  ingresar(importe: number): number {
    this.saldo += importe;
    return this.saldo;
  }
}
console.log(new Cuenta().ingresar(5));

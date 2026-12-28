const { By, until } = require('selenium-webdriver');
const { BASE } = require('./LoginPage');

class CarritoPage {
  constructor(driver) {
    this.driver = driver;
  }

  async anadirPrimeroDeLaBusqueda(texto) {
    await this.driver.get(BASE + '/?q=' + texto);
    await this.driver.findElement(By.xpath('//article[1]//button')).click();
    await this.driver.sleep(1500);
  }

  async abrir() {
    await this.driver.get(BASE + '/carrito');
    await this.driver.wait(until.elementLocated(By.css('#subtotal')), 5000);
  }

  async subtotal() {
    return this.driver.findElement(By.css('#subtotal')).getText();
  }

  async confirmar() {
    await this.driver.findElement(By.xpath("//button[text()='Confirmar pedido']")).click();
    await this.driver.sleep(2000);
  }
}

module.exports = { CarritoPage };

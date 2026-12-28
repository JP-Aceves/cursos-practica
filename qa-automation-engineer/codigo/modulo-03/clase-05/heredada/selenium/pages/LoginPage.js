const { By } = require('selenium-webdriver');

const BASE = process.env.COLMADO_URL || 'http://localhost:47100';

class LoginPage {
  constructor(driver) {
    this.driver = driver;
  }

  async open() {
    await this.driver.get(BASE + '/entrar');
  }

  async login(correo, clave) {
    await this.driver.findElement(By.id('correo')).sendKeys(correo);
    await this.driver.findElement(By.id('contrasena')).sendKeys(clave);
    await this.driver.findElement(By.css('button[type=submit]')).click();
    await this.driver.sleep(2000);
  }
}

module.exports = { LoginPage, BASE };

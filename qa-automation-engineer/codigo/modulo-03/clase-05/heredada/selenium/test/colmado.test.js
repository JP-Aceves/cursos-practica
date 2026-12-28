const assert = require('node:assert');
const { Builder, By } = require('selenium-webdriver');
const { LoginPage, BASE } = require('../pages/LoginPage');
const { CarritoPage } = require('../pages/CarritoPage');

describe('Colmado', function () {
  let driver;

  before(async function () {
    driver = await new Builder().forBrowser('chrome').build();
    const login = new LoginPage(driver);
    await login.open();
    await login.login('ana@colmado.test', process.env.COLMADO_CLAVE_ANA);
  });

  after(async function () {
    await driver.quit();
  });

  it('buscar taza devuelve dos productos y la segunda ficha cuesta 14,90', async function () {
    await driver.get(BASE + '/?q=taza');
    await driver.sleep(1000);
    const productos = await driver.findElements(By.css('ul.catalogo li'));
    assert.strictEqual(productos.length, 2);
    await driver.findElement(By.xpath('(//article//a)[2]')).click();
    await driver.sleep(1000);
    const precio = await driver.findElement(By.css('p.precio')).getText();
    assert.strictEqual(precio, '14,90 €');
  });

  it('añadir una taza suma 8,90 al subtotal', async function () {
    const carrito = new CarritoPage(driver);
    await carrito.anadirPrimeroDeLaBusqueda('taza');
    await carrito.abrir();
    assert.strictEqual(await carrito.subtotal(), '8,90 €');
  });

  it('confirmar el pedido deja el estado en creado', async function () {
    const carrito = new CarritoPage(driver);
    await carrito.abrir();
    await carrito.confirmar();
    const estado = await driver.findElement(By.id('estado-pedido')).getText();
    assert.strictEqual(estado, 'creado');
  });
});

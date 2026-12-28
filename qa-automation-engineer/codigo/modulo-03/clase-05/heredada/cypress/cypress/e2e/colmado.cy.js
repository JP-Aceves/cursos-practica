describe('Colmado', () => {
  beforeEach(() => {
    cy.entrar('ana@colmado.test', Cypress.env('CLAVE_ANA'));
  });

  it('buscar taza devuelve dos productos y la segunda ficha cuesta 14,90', () => {
    cy.visit('/?q=taza');
    cy.wait(1000);
    cy.get('ul.catalogo li').should('have.length', 2);
    cy.get('article').eq(1).find('a').click();
    cy.get('p.precio').should('have.text', '14,90 €');
  });

  it('añadir una taza suma 8,90 al subtotal', () => {
    cy.intercept('POST', '/api/v1/carrito/lineas').as('anadir');
    cy.visit('/?q=taza');
    cy.get('article').first().find('button').click();
    cy.wait('@anadir');
    cy.visit('/carrito');
    cy.get('#subtotal').should('have.text', '8,90 €');
  });

  it('confirmar el pedido deja el estado en creado', () => {
    cy.visit('/carrito');
    cy.contains('button', 'Confirmar pedido').click();
    cy.get('#estado-pedido').should('have.text', 'creado');
  });
});

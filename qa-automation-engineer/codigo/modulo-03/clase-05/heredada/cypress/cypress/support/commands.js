Cypress.Commands.add('entrar', (correo, clave) => {
  cy.session(correo, () => {
    cy.visit('/entrar');
    cy.get('#correo').type(correo);
    cy.get('#contrasena').type(clave, { log: false });
    cy.get('button[type=submit]').click();
    cy.get('.sesion').should('contain', 'Sesión de');
  });
});

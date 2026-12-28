const { defineConfig } = require('cypress');

module.exports = defineConfig({
  e2e: {
    baseUrl: process.env.COLMADO_URL || 'http://localhost:47100',
    env: { CLAVE_ANA: process.env.COLMADO_CLAVE_ANA },
    defaultCommandTimeout: 8000,
  },
});

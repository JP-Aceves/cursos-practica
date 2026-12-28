# Lista de la compra

Proyecto del módulo 07 (Testing): una pantalla de entrada simulada (usuario `ana`, clave `cesta-2026`, solo de prueba) y una lista donde se añaden y se borran productos, con modo oscuro.

Contiene los tests de las cuatro clases:

- `src/lib/*.test.ts` y `src/components/*.test.tsx`: Vitest 5 con jsdom y Testing Library (clases 01 y 02). `*.browser.test.tsx` corre en Browser Mode con `npm run test:browser`.
- `e2e/`: Playwright con `webServer`, capturas de regresión visual y axe con un test de teclado (clases 03 y 04). Las referencias de las capturas son de Linux (`-chromium-linux.png`).
- `.github/workflows/tests.yml`: lint, tipos, Vitest y Playwright en cada pull request.

```
npm install
npm run lint && npm run typecheck
npm test
npx playwright install --with-deps chromium
npx playwright test --project chromium
```

Los ejemplos de `src/components/BotonFavoritoFalso.tsx` (sin test dentro de `src`) y los ejercicios están en `../clase-02`, `../clase-03` y `../clase-04`.

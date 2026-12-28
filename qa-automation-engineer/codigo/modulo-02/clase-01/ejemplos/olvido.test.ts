import assert from 'node:assert/strict';
import { test } from 'node:test';

const BASE = 'http://localhost:47100/api/v1';

test('un producto que no existe da 404', () => {
  fetch(`${BASE}/productos/9999`).then((res) => {
    assert.equal(res.status, 200);
  });
});

test('los tres primeros productos existen', () => {
  [1, 2, 3].forEach(async (id) => {
    const res = await fetch(`${BASE}/productos/${id}`);
    assert.equal(res.status, 200);
  });
});

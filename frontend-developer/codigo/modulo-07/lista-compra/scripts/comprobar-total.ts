import assert from 'node:assert'
import { calcularTotal } from '../src/lib/total.ts'

const total = calcularTotal([
  { precioCentimos: 250, cantidad: 2 },
  { precioCentimos: 100, cantidad: 3 },
])
assert.strictEqual(total, 800)
console.log('calcularTotal: bien')

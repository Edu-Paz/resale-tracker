import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getTodayLocalDate,
  isBlank,
  parseDateInput,
  validateDateNotFuture,
  validateDateOrder,
  validatePositiveValue,
  validateUrl,
  validateVisibleText,
} from './formValidation.js'

test('rejects empty and whitespace-only names', () => {
  assert.equal(isBlank(' \t\n'), true)
  assert.equal(validateVisibleText('   ', 'um nome'), 'Informe um nome com pelo menos um caractere visível.')
  assert.equal(validateVisibleText('Produto', 'um nome'), null)
})

test('requires monetary values to be finite and greater than zero', () => {
  assert.match(validatePositiveValue('-1', 'preço de compra'), /maior que zero/)
  assert.match(validatePositiveValue('0', 'preço de compra'), /maior que zero/)
  assert.match(validatePositiveValue('abc', 'preço de compra'), /maior que zero/)
  assert.match(validatePositiveValue('', 'preço de compra'), /Informe preço de compra/)
  assert.equal(validatePositiveValue('12.50', 'preço de compra'), null)
})

test('accepts valid calendar dates and rejects malformed or future dates', () => {
  assert.equal(parseDateInput('2026-02-28'), '2026-02-28')
  assert.equal(parseDateInput('2026-02-30'), null)
  assert.match(validateDateNotFuture('', 'compra', '2026-12-02'), /data válida/)
  assert.match(validateDateNotFuture('2026-12-03', 'compra', '2026-12-02'), /não pode ser futura/)
  assert.equal(validateDateNotFuture('2026-12-02', 'compra', '2026-12-02'), null)
})

test('rejects sale dates before purchase dates and uses local calendar date', () => {
  assert.match(validateDateOrder('2026-05-10', '2026-05-09', 'compra', 'venda'), /anterior à data de compra/)
  assert.equal(validateDateOrder('2026-05-10', '2026-05-10', 'compra', 'venda'), null)
  assert.match(getTodayLocalDate(), /^\d{4}-\d{2}-\d{2}$/)
})

test('preserves optional image URL validation after forms disable browser-native messages', () => {
  assert.equal(validateUrl('', 'a imagem'), null)
  assert.equal(validateUrl('https://example.com/image.jpg', 'a imagem'), null)
  assert.match(validateUrl('not a url', 'a imagem'), /endereço válido/)
})

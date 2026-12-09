import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getRoute, routes } from './appRoutes.js'

test('resolves the privacy notice as a directly addressable route', () => {
  assert.equal(getRoute(routes.privacy), 'privacy')
})

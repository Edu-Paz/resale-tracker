import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

test('uses Resalesfy branding while preserving the existing logo assets', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
  const authPage = await readFile(new URL('./pages/AuthPage.jsx', import.meta.url), 'utf8')
  const siteHeader = await readFile(new URL('./components/SiteHeader.jsx', import.meta.url), 'utf8')

  assert.match(html, /<title>Resalesfy/)
  assert.match(html, /og:site_name" content="Resalesfy"/)
  assert.doesNotMatch(html, /Revendi/)
  assert.match(authPage, /alt="Resalesfy"/)
  assert.doesNotMatch(authPage, /Revendi/)
  assert.match(siteHeader, /src="\/logo_revendi_horizontal\.svg"/)
  assert.match(siteHeader, /alt="Resalesfy/)
})

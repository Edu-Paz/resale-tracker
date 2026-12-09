import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

test('uses Resalesfy branding in the renamed image assets', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
  const authPage = await readFile(new URL('./pages/AuthPage.jsx', import.meta.url), 'utf8')
  const loginPage = await readFile(new URL('./pages/LoginPage.jsx', import.meta.url), 'utf8')
  const registerPage = await readFile(new URL('./pages/RegisterPage.jsx', import.meta.url), 'utf8')
  const siteHeader = await readFile(new URL('./components/SiteHeader.jsx', import.meta.url), 'utf8')
  const logo = await readFile(new URL('../public/logo_resalesfy_horizontal.svg', import.meta.url), 'utf8')
  const icon = await readFile(new URL('../public/icon_resalesfy.svg', import.meta.url), 'utf8')
  const ogImage = await readFile(new URL('../public/og-image.png', import.meta.url))

  assert.match(html, /<title>Resalesfy/)
  assert.match(html, /og:site_name" content="Resalesfy"/)
  assert.match(html, /icon_resalesfy\.svg/)
  assert.match(authPage, /alt="Resalesfy"/)
  assert.match(authPage, /icon_resalesfy\.svg/)
  assert.match(loginPage, /Resalesfy \/ Acesso/)
  assert.match(registerPage, /Resalesfy \/ Novo cadastro/)
  assert.match(siteHeader, /src="\/logo_resalesfy_horizontal\.svg"/)
  assert.match(siteHeader, /alt="Resalesfy/)
  assert.match(logo, />Resalesfy<\/text>/)
  assert.match(icon, /<svg/)
  assert.deepEqual([ogImage.readUInt32BE(16), ogImage.readUInt32BE(20)], [1200, 630])
})

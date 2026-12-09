import { tw } from '../tailwindClasses.js'
import AppLink from './AppLink'
import { routes } from '../routes/appRoutes'

function SiteHeader({ onNavigate, homePath, isAuthenticated, onLogout }) {
  return (
    <header className={tw("header")}>
      <div className={tw("header-container")}>
        <AppLink className={tw("logo")} href={homePath} onNavigate={onNavigate}>
          <img
            src="/logo_resalesfy_horizontal.svg"
            alt="Resalesfy — Gestão Simples, Lucro Real"
            className={tw("logo-mark")}
          />
        </AppLink>
        <nav className={tw("header-nav")} aria-label="Navegação principal">
          {isAuthenticated ? (
            <>
              <AppLink className={tw("header-link")} href={routes.items} onNavigate={onNavigate}>
                Gerenciar itens
              </AppLink>
              <AppLink className={tw("header-link")} href={routes.categories} onNavigate={onNavigate}>
                Categorias
              </AppLink>
              <button className={tw("header-button")} type="button" onClick={onLogout}>
                Sair
              </button>
            </>
          ) : (
            <>
              <AppLink className={tw("header-link")} href={routes.privacy} onNavigate={onNavigate}>
                Privacidade
              </AppLink>
              <AppLink className={tw("header-cta")} href={routes.login} onNavigate={onNavigate}>
                Entrar
              </AppLink>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

export default SiteHeader

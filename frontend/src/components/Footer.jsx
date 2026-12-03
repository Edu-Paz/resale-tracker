import { tw } from '../tailwindClasses.js'
import AppLink from './AppLink'
import { routes } from '../routes/appRoutes'
function Footer({ onNavigate }) {
  return (
    <footer className={tw("mt-auto border-t border-line py-8 text-center text-[0.8125rem] text-muted")}>
      <div className={tw("container")}>
        <p>&copy; 2026 Revendi.</p>
        <AppLink href={routes.privacy} onNavigate={onNavigate} className={tw('privacy-link')}>
          Privacidade e termos
        </AppLink>
      </div>
    </footer>
  )
}

export default Footer

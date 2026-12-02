import { tw } from '../tailwindClasses.js'
function Footer() {
  return (
    <footer className={tw("mt-auto border-t border-line py-8 text-center text-[0.8125rem] text-muted")}>
      <div className={tw("container")}>
        <p>&copy; 2026 Revendi. Todos os direitos reservados.</p>
      </div>
    </footer>
  )
}

export default Footer

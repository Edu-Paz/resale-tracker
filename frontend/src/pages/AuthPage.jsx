import { tw } from '../tailwindClasses.js'
import AuthForm from '../components/AuthForm'

const authContent = {
  login: {
    eyebrow: 'Acesso',
    title: 'Acesse sua conta',
    intro: 'Continue acompanhando suas compras, vendas e resultados.',
  },
  register: {
    eyebrow: 'Novo cadastro',
    title: 'Crie sua conta',
    intro: 'Comece a organizar suas revendas em poucos passos.',
  },
}

function AuthPage({ type, onNavigate, onAuthSuccess, sessionExpired = false }) {
  const content = authContent[type]

  return (
    <main className={tw("auth-main")}>
      <section className={tw("auth-card")} aria-labelledby="auth-title">
        <img src="/icon_resalesfy.svg" alt="Resalesfy" className={tw("auth-emblem")} />
        <p className={tw("eyebrow")}>Resalesfy / {content.eyebrow}</p>
        <h1 id="auth-title">{content.title}</h1>
        <p className={tw("auth-intro")}>{content.intro}</p>
        <AuthForm type={type} sessionExpired={sessionExpired} onNavigate={onNavigate} onAuthSuccess={onAuthSuccess} />
      </section>
    </main>
  )
}

export default AuthPage

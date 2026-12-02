import { tw } from '../tailwindClasses.js'
import AuthForm from '../components/AuthForm'

function LoginPage() {
  return (
    <main className={tw("auth-main")}>
      <section className={tw("auth-card")} aria-labelledby="login-title">
        <p className={tw("eyebrow")}>Resale Tracker / Acesso</p>
        <h1 id="login-title">Acesse sua conta</h1>
        <p className={tw("auth-intro")}>Continue acompanhando suas compras, vendas e resultados.</p>
        <AuthForm isLogin />
      </section>
    </main>
  )
}

export default LoginPage

import { tw } from '../tailwindClasses.js'
import AppLink from '../components/AppLink'
import FeatureCard from '../components/FeatureCard'
import Footer from '../components/Footer'
import { routes } from '../routes/appRoutes'

const features = [
  {
    index: '01',
    title: 'Gestão de inventário',
    description: 'Adicione, edite e remova itens do seu estoque com facilidade.',
  },
  {
    index: '02',
    title: 'Cálculo de lucro automático',
    description: 'Veja o resultado de cada venda e acompanhe seu balanço.',
  },
  {
    index: '03',
    title: 'Organização por categorias',
    description: 'Agrupe seus produtos e encontre rapidamente o que procura.',
  },
]

const steps = [
  {
    index: '1',
    title: 'Cadastre seus itens',
    description: 'Registre o custo de compra, o frete e o preço de venda de cada produto.',
  },
  {
    index: '2',
    title: 'Registre as vendas',
    description: 'Marque cada item como vendido e adicione despesas quando for necessário.',
  },
  {
    index: '3',
    title: 'Acompanhe seu lucro',
    description: 'Veja o balanço e as margens em tempo real, sem planilhas.',
  },
]

function HomePage({ onNavigate, accountDeleted = false }) {
  return (
    <>
      <main>
        {accountDeleted && (
          <p className={tw('account-deleted-notice')} role="status">
            Sua conta e os dados associados foram excluídos.
          </p>
        )}
        <section className={tw("hero")}>
          <span className={tw("hero-badge")}>Controle financeiro para revendedores</span>
          <h1>
            Otimize suas revendas e{' '}
            <span className={tw("hero-highlight")}>acompanhe seus resultados</span>
          </h1>
          <p className={tw("hero-description")}>
            Registre compras, acompanhe seu estoque e descubra o resultado de cada venda em um só lugar.
          </p>
          <div className={tw("hero-actions")}>
            <AppLink href={routes.login} className={tw("cta-button")} onNavigate={onNavigate}>
              Acessar minha conta
            </AppLink>
            <AppLink href={routes.register} className={tw("secondary-button")} onNavigate={onNavigate}>
              Criar conta
            </AppLink>
          </div>
          <p className={tw("hero-trust")}>Compras organizadas &bull; Estoque acompanhado &bull; Resultado das vendas</p>
        </section>

        <section className={tw("preview container")}>
          <h2 className={tw("section-title")}>Como o Resalesfy calcula seu lucro</h2>
          <div className={tw("preview-grid")}>
            <article className={tw("preview-item")}>
              <span className={tw("preview-label")}>Preço de venda</span>
              <span className={tw("preview-value")}>R$ 150,00</span>
            </article>
            <span className={tw("preview-op")}>&minus;</span>
            <article className={tw("preview-item")}>
              <span className={tw("preview-label")}>Custo + frete</span>
              <span className={tw("preview-value")}>R$ 98,00</span>
            </article>
            <span className={tw("preview-op")}>=</span>
            <article className={tw("preview-item preview-result")}>
              <span className={tw("preview-label")}>Lucro líquido</span>
              <span className={tw("preview-value")}>R$ 52,00</span>
            </article>
          </div>
          <p className={tw("preview-note")}>Exemplo ilustrativo. O cálculo do seu lucro é feito automaticamente a cada venda.</p>
        </section>

        <section className={tw("features container")}>
          <h2 className={tw("section-title")}>Funcionalidades principais</h2>
          <div className={tw("features-grid")}>
            {features.map((feature) => (
              <FeatureCard key={feature.index} {...feature} />
            ))}
          </div>
        </section>

        <section className={tw("steps container")}>
          <h2 className={tw("section-title")}>Comece em 3 passos</h2>
          <ol className={tw("steps-grid")}>
            {steps.map((step) => (
              <li key={step.index} className={tw("step")}>
                <span className={tw("step-number")}>{step.index}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={tw("cta-banner container")}>
          <h2>Pronto para ter o controle real das suas revendas?</h2>
          <p>Organize sua operação e acompanhe o resultado de cada item vendido.</p>
          <div className={tw("hero-actions")}>
            <AppLink href={routes.register} className={tw("cta-button")} onNavigate={onNavigate}>
              Criar conta
            </AppLink>
            <AppLink href={routes.login} className={tw("secondary-button")} onNavigate={onNavigate}>
              Já tenho conta
            </AppLink>
          </div>
        </section>
      </main>
      <Footer onNavigate={onNavigate} />
    </>
  )
}

export default HomePage

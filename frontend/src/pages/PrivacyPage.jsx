import { tw } from '../tailwindClasses.js'
import AppLink from '../components/AppLink'
import Footer from '../components/Footer'
import { routes } from '../routes/appRoutes'

function PrivacyPage({ onNavigate }) {
  return (
    <>
      <main className={tw('privacy-page')}>
        <article className={tw('privacy-content')}>
          <AppLink href={routes.home} onNavigate={onNavigate} className={tw('privacy-back-link')}>
            Voltar ao Resalesfy
          </AppLink>
          <p className={tw('eyebrow')}>Informações sobre o beta</p>
          <h1 className={tw('privacy-title')}>Privacidade e termos de uso</h1>
          <p className={tw('privacy-updated')}>
            Este aviso descreve como os dados são tratados no beta do Resalesfy.
          </p>

          <section className={tw('privacy-section')}>
            <h2>Dados tratados e finalidade</h2>
            <p>
              Para criar e proteger uma conta, o Resalesfy trata o nome de usuário e a senha, armazenada pelo serviço
              em formato protegido. Para oferecer o controle da operação, também trata nomes de itens e categorias,
              valores e datas de compra e venda, despesas informadas e, quando fornecida, a URL da imagem do item.
            </p>
            <p>
              Esses dados são usados para autenticar a conta, organizar o inventário e apresentar os resumos
              financeiros solicitados pela pessoa usuária. O serviço não precisa do nome civil nem de dados bancários
              para as funções atualmente disponíveis.
            </p>
          </section>

          <section className={tw('privacy-section')}>
            <h2>Armazenamento e fornecedores</h2>
            <p>
              O frontend é publicado no Vercel, a API no Render e os dados da aplicação são persistidos no banco
              PostgreSQL configurado para o ambiente. Esses serviços de infraestrutura podem processar dados
              técnicos necessários para entregar e operar o beta.
            </p>
            <p>
              A sessão de autenticação é mantida no armazenamento local do navegador como token. A URL de imagem
              informada é exibida pelo navegador a partir do host indicado nessa URL; esse host pode receber uma
              requisição do navegador quando a imagem for carregada.
            </p>
          </section>

          <section className={tw('privacy-section')}>
            <h2>Retenção e exclusão</h2>
            <p>
              Ao confirmar a exclusão, a conta e os dados associados são removidos imediatamente da base principal,
              incluindo categorias, itens, despesas e registros de idempotência. A remoção é definitiva no serviço
              e esses dados não podem ser recuperados pelo aplicativo.
            </p>
            <p>
              Cópias de segurança eventualmente mantidas pelos provedores não são apagadas necessariamente no mesmo
              instante: elas expiram conforme os prazos de retenção definidos por cada provedor. O prazo específico
              ainda precisa ser confirmado pelo responsável operacional.
            </p>
          </section>

          <section className={tw('privacy-section')}>
            <h2>Limites do beta e uso</h2>
            <p>
              O Resalesfy está em beta e é fornecido para avaliação. Não há neste documento compromisso de
              disponibilidade contínua, suporte com prazo definido ou política de backup garantida. Evite inserir
              dados reais ou informações sensíveis até que os responsáveis revisem as práticas operacionais e este
              aviso.
            </p>
            <p>
              A pessoa usuária é responsável por conferir os dados inseridos e manter registros próprios enquanto
              avalia o serviço. As informações exibidas auxiliam o acompanhamento da operação e não substituem
              registros contábeis ou orientação profissional.
            </p>
          </section>

          <section className={tw('privacy-section')}>
            <h2>Contato e revisão</h2>
            <p>
              Para dúvidas ou solicitações relacionadas à privacidade, entre em contato pelo{' '}
              <a
                className={tw('privacy-back-link')}
                href="https://www.linkedin.com/in/eduardo-paz-141a64157/"
                target="_blank"
                rel="noopener noreferrer"
              >
                perfil do responsável pelo Resalesfy no LinkedIn
              </a>.
            </p>
          </section>
        </article>
      </main>
      <Footer onNavigate={onNavigate} />
    </>
  )
}

export default PrivacyPage

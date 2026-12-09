# Resale Tracker

Aplicação full-stack para gestão financeira de revendedores de itens usados. O
sistema permite cadastrar produtos, organizá-los por categorias, registrar vendas
e despesas adicionais e acompanhar saldo, lucro, prejuízo e margem.

O repositório contém uma API REST em Spring Boot e uma aplicação web SPA em
React/Vite. O frontend consome a API para autenticação e para todo o gerenciamento
de inventário e resultados financeiros.

## Funcionalidades

- Cadastro e login de usuários com autenticação JWT.
- Isolamento dos dados por usuário.
- CRUD de categorias.
- CRUD de itens com imagem opcional, preço e data de compra.
- Filtro de itens por categoria, status e nome.
- Registro de venda com cálculo de custo total, lucro/prejuízo e margem.
- CRUD de despesas adicionais vinculadas a um item.
- Dashboard com resumo financeiro calculado pelo backend.
- Validação de dados e regras de negócio com respostas de erro padronizadas.
- Console H2 para desenvolvimento local.

## Arquitetura

```text
+------------------------+       HTTP/JSON        +-------------------------+
| React 19 + Vite        |  -------------------->  | Spring Boot REST API    |
| frontend               |  <--------------------  | backend                 |
| localhost:5173         |                         | localhost:8080          |
+------------------------+                         +------------+------------+
                                                               |
                                                               v
                                                    +-------------------------+
                                                    | H2 (desenvolvimento)    |
                                                    | PostgreSQL (produção)   |
                                                    +-------------------------+
```

O frontend é uma SPA com roteamento baseado na History API, componentes
funcionais e React Hooks. A API usa arquitetura em camadas: controllers, DTOs,
services, repositories e entidades JPA. O backend é a fonte de verdade para
todos os valores financeiros; o frontend apenas exibe os valores retornados.

## Stack tecnológico

### Frontend

- React 19.2.8 e React DOM 19.2.8.
- Vite 8.2.0 e `@vitejs/plugin-react` 6.0.4.
- JavaScript/JSX com ES Modules.
- ESLint 10.8.0, `eslint-plugin-react-hooks` e
  `eslint-plugin-react-refresh`.
- CSS responsivo e fontes IBM Plex Serif, IBM Plex Sans e IBM Plex Mono.
- Estado local com React Hooks e sessão persistida em `localStorage`.

### Backend

- Java 25.
- Spring Boot 4.1.0, Spring Web, Spring Security e Spring Data JPA.
- Hibernate, Jakarta Validation e Lombok.
- JWT com JJWT 0.11.5 e senhas protegidas com BCrypt.
- H2 em memória para desenvolvimento e testes.
- Driver PostgreSQL disponível para configuração de produção.
- Maven Wrapper para build e execução.

## Pré-requisitos

- Git.
- Node.js `^20.19.0` ou `>=22.12.0` (requisito do Vite 8) e npm 9 ou superior.
- JDK 25 ou superior.
- Maven não precisa ser instalado globalmente: use o Maven Wrapper incluído em
  `backend/`.
- PostgreSQL é opcional para desenvolvimento e necessário apenas se a aplicação
  for configurada para esse banco em produção.

Docker não é necessário para a configuração padrão.

## Instalação e execução

### 1. Clonar o repositório

```bash
git clone git@github.com:Edu-Paz/resale-tracker.git
cd resale-tracker
```

### 2. Iniciar o backend

Em um terminal:

```bash
cd backend
./mvnw spring-boot:run
```

No Windows:

```powershell
cd backend
mvnw.cmd spring-boot:run
```

A API ficará disponível em `http://localhost:8080`. A configuração padrão usa
H2 em memória; as tabelas e os dados de `src/main/resources/import.sql` são
recriados a cada inicialização.

### 3. Iniciar o frontend

Em outro terminal, a partir da raiz do repositório:

```bash
cd frontend
npm ci
npm run dev
```

A aplicação ficará disponível normalmente em `http://localhost:5173`. Para o
fluxo completo, mantenha frontend e backend executando simultaneamente.

## Comandos disponíveis

Execute os comandos do frontend em `frontend/` e os do backend em `backend/`.

| Projeto | Comando | Descrição |
| --- | --- | --- |
| Frontend | `npm run dev` | Inicia o Vite com hot reload. |
| Frontend | `npm run build` | Gera o build de produção em `dist/`. |
| Frontend | `npm run preview` | Serve localmente o build gerado. |
| Frontend | `npm run lint` | Executa o ESLint. |
| Frontend | `npm test` | Executa os testes automatizados do frontend. |
| Backend | `./mvnw spring-boot:run` | Inicia a API Spring Boot. |
| Backend | `./mvnw test` | Executa os testes. |
| Backend | `./mvnw clean package` | Testa, compila e gera o JAR. |
| Backend | `./mvnw clean install` | Gera e instala o artefato localmente. |

No Windows, substitua `./mvnw` por `mvnw.cmd`.

## Configuração

### Frontend

O cliente HTTP usa `http://localhost:8080` por padrão. Para apontar para outra
API, crie `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:8080
```

As rotas principais são:

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `/` | Público | Landing page. |
| `/login` | Público | Login. |
| `/cadastro` | Público | Cadastro. |
| `/usuario` | Autenticado | Visão geral e métricas financeiras. |
| `/itens` | Autenticado | Lista, busca e filtros de itens. |
| `/itens/novo` | Autenticado | Cadastro de item. |
| `/categorias` | Autenticado | Gerenciamento de categorias. |
| `/privacidade` | Público | Aviso de privacidade e informações do beta. |

O token JWT é armazenado em `localStorage` na chave
`resale-tracker-token`. As requisições protegidas enviam
`Authorization: Bearer <token>`.

### Backend e H2

O arquivo de configuração é
`backend/src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:h2:mem:testdb
spring.datasource.driverClassName=org.h2.Driver
spring.datasource.username=sa
spring.datasource.password=
spring.h2.console.enabled=true
spring.h2.console.path=/h2-console
spring.jpa.hibernate.ddl-auto=create-drop
spring.jpa.database-platform=org.hibernate.dialect.H2Dialect
spring.sql.init.mode=always
spring.jpa.defer-datasource-initialization=true
api.jwt.expiration=86400000
```

O console H2 pode ser acessado em `http://localhost:8080/h2-console` usando:

| Campo | Valor |
| --- | --- |
| JDBC URL | `jdbc:h2:mem:testdb` |
| Driver | `org.h2.Driver` |
| Usuário | `sa` |
| Senha | em branco |

Os dados são temporários e desaparecem quando a aplicação é reiniciada.
O endpoint local usa HTTP, não HTTPS: utilize `http://localhost:8080`.

### PostgreSQL e JWT em produção

O driver PostgreSQL está incluído no backend. O deploy configurado usa o
frontend Vercel (`https://resale-tracker-seven.vercel.app`) e uma API Spring
Boot no Render (`https://financial-api-rkz9.onrender.com`), conectada ao
PostgreSQL gerenciado configurado no Supabase. O banco é separado do processo
web do Render; confirme no painel do provedor que `DB_URL` aponta para a
instância persistente correta. H2 é somente para desenvolvimento e testes.

O exemplo abaixo é local e não deve ser copiado como configuração de produção.
No deploy, configure os valores no painel dos serviços, nunca em arquivos
versionados:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/resale_tracker
spring.datasource.driverClassName=org.postgresql.Driver
spring.datasource.username=seu_usuario
spring.datasource.password=sua_senha
spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
spring.jpa.hibernate.ddl-auto=validate
api.jwt.secret=uma-chave-longa-e-segura-fornecida-pelo-ambiente
api.jwt.expiration=86400000
```

Variáveis obrigatórias no Render:

| Variável | Valor/uso |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `prod`. |
| `DB_URL` | JDBC URL PostgreSQL persistente fornecida pelo provedor do banco. |
| `DB_USERNAME` | Usuário PostgreSQL do banco configurado. |
| `DB_PASSWORD` | Senha PostgreSQL, armazenada como segredo no painel. |
| `PROD_JWT_SECRET` | Segredo aleatório exclusivo, com pelo menos 32 bytes UTF-8. |

No Vercel, configure `VITE_API_URL=https://financial-api-rkz9.onrender.com`.
O perfil de produção usa `spring.jpa.hibernate.ddl-auto=validate`: Flyway aplica
as migrations em `backend/src/main/resources/db/migration/` antes de o Hibernate
validar o schema. Não altere tabelas manualmente nem use `ddl-auto=update` em
produção. Revise as migrations e confirme um backup utilizável antes de cada
release que altere o banco.

O health check do Render consulta `GET /ping`. O CORS de produção permite a
origem exata `https://resale-tracker-seven.vercel.app`; em desenvolvimento, as
origens locais ficam no perfil `dev`. Ao mudar domínio, atualize também
`backend/src/main/resources/application-prod.properties` e a diretiva
`connect-src` em `frontend/vercel.json`.

O serviço web está configurado no plano gratuito do Render e pode suspender após
inatividade, causando demora no primeiro acesso. O frontend envia pings
periódicos enquanto está aberto, mas isso não garante disponibilidade contínua
nem substitui um SLA. O histórico de disponibilidade, políticas de backup e
prazos de retenção devem ser confirmados nos painéis dos provedores; este
repositório não comprova que backups estejam habilitados nem seu prazo.

Nunca versionar credenciais, tokens, chaves JWT ou arquivos `.env`. A chave JWT
de desenvolvimento não pode ser usada em produção. Para instruções de release,
verificação, backup e rollback, siga o [checklist de lançamento](RELEASE_CHECKLIST.md).

## API REST

**Base URL:** `http://localhost:8080`

Exceto login e cadastro, todos os endpoints exigem:

```http
Authorization: Bearer <jwt>
```

### Autenticação e usuários

| Método | Endpoint | Descrição |
| --- | --- | --- |
| `POST` | `/users/register` | Cria usuário (`username`, `password`, `passwordConfirmation`). |
| `POST` | `/auth/login` | Autentica e retorna um JWT. |
| `GET` | `/users/me` | Retorna o usuário autenticado e seu saldo. |
| `GET` | `/users/me/financial-summary` | Retorna o resumo financeiro completo. |
| `GET` | `/users/{id}` | Consulta o próprio usuário. |
| `DELETE` | `/users/{id}` | Exclui a própria conta. |

### Categorias

| Método | Endpoint | Descrição |
| --- | --- | --- |
| `POST` | `/categories` | Cria uma categoria. |
| `GET` | `/categories` | Lista as categorias do usuário. |
| `PUT` | `/categories/{id}` | Atualiza uma categoria. |
| `DELETE` | `/categories/{id}` | Exclui uma categoria vazia. |

### Itens

| Método | Endpoint | Descrição |
| --- | --- | --- |
| `POST` | `/items` | Cadastra um item. |
| `GET` | `/items` | Lista itens; aceita `?categoryId={id}`. |
| `GET` | `/items/category/{categoryId}` | Lista itens de uma categoria. |
| `GET` | `/items/{itemId}` | Consulta um item. |
| `PUT` | `/items/{itemId}` | Atualiza um item. |
| `PATCH` | `/items/{itemId}/sell` | Registra a venda de um item disponível. |
| `DELETE` | `/items/{itemId}` | Exclui um item não vendido. |

### Despesas

Cada despesa pertence a exatamente um item e não pode ser transferida para outro
item.

| Método | Endpoint | Descrição |
| --- | --- | --- |
| `POST` | `/expense` | Cria uma despesa (`name`, `amount`, `itemId`). |
| `GET` | `/expense/{expenseId}` | Consulta uma despesa. |
| `GET` | `/expense/item/{itemId}` | Lista despesas de um item. |
| `PATCH` | `/expense/{expenseId}` | Atualiza nome e valor. |
| `DELETE` | `/expense/{expenseId}` | Exclui uma despesa. |

Respostas de validação e regras de negócio usam, conforme o caso, `400`,
`403`, `404`, `409` ou `422`. A criação de despesas exige o header
`Idempotency-Key` para impedir duplicação em retries. O backend aplica as
verificações de propriedade em todas as operações.

Para exemplos completos de requests, responses e DTOs, consulte
[frontend/API_REFERENCE.md](frontend/API_REFERENCE.md).

## Regras e cálculos financeiros

- Todo item começa com status `AVAILABLE`; uma venda altera o status para `SOLD`.
- O custo total é `buyPrice + despesas adicionais`.
- Lucro/prejuízo é `sellPrice - custo total`.
- Margem é `(lucro / sellPrice) * 100`.
- Saldo é `totalSales - totalPurchases - totalExpenses` e pode ser negativo.
- O valor em estoque soma compras e despesas dos itens disponíveis.
- O resumo informa investimento, compras, despesas, vendas, lucro, prejuízo,
  margem média e contagens de itens.
- Datas não podem ser futuras; a data de venda não pode ser anterior à compra.
- Preços e valores de despesas devem ser positivos.
- Categorias não podem ser duplicadas para o mesmo usuário e só podem ser
  excluídas quando não possuem itens.
- Itens vendidos não podem ser excluídos.
- Alterar despesas de um item vendido recalcula lucro, margem e resumo financeiro.
- O frontend não recalcula valores financeiros: sempre exibe os dados da API.

## Segurança

- JWT stateless com expiração padrão de 24 horas.
- Senhas armazenadas com BCrypt.
- Endpoints de login e registro são públicos; os demais exigem JWT.
- Usuários só acessam seus próprios usuários, categorias, itens e despesas.
- CORS limitado por perfil às origens locais de desenvolvimento e ao domínio Vercel configurado para produção.
- H2 Console e documentação OpenAPI ficam disponíveis apenas no perfil de desenvolvimento.
- O token de sessão é mantido em `localStorage`; a política CSP do frontend limita fontes de conteúdo permitidas, mas isso não equivale a uma auditoria independente contra XSS.
- O projeto está em beta e não declara SLA, auditoria independente ou garantias operacionais de backup/recuperação.

## Dependências frontend

Uma auditoria anterior do npm encontrou 7 vulnerabilidades somente na árvore
de desenvolvimento (3 moderadas, 3 altas e 1 crítica); a árvore runtime não
reportou vulnerabilidades. As dependências afetadas foram atualizadas para
versões compatíveis com as faixas semver existentes, sem `npm audit fix
--force`. Após a atualização, `npm audit` e `npm audit --omit=dev` reportam zero
vulnerabilidades. O workflow `.github/workflows/frontend-ci.yml` executa
instalação reproduzível, as duas auditorias, testes, lint e build em pushes e
pull requests.

## Estrutura do repositório

```text
resale-tracker/
├── backend/
│   ├── src/main/java/com/resaletracker/financialapi/
│   │   ├── config/          # Segurança, JWT e CORS
│   │   ├── controllers/     # Endpoints REST e exceções
│   │   ├── dtos/            # Contratos de entrada e saída
│   │   ├── entities/        # Entidades JPA
│   │   ├── repositories/    # Acesso a dados
│   │   └── services/        # Regras de negócio
│   ├── src/main/resources/  # application.properties e import.sql
│   ├── pom.xml
│   ├── mvnw
│   └── docs/README.md
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/      # Componentes reutilizáveis
│   │   ├── pages/           # Landing, autenticação e dashboard
│   │   ├── routes/          # Rotas da SPA
│   │   ├── services/        # API e sessão
│   │   └── tailwindClasses.js # Receitas de classes utilitárias Tailwind
│   ├── package.json
│   ├── API_REFERENCE.md
│   └── README.md
└── README.md
```

## Verificação local

```bash
cd frontend
npm ci
npm test
npm run lint
npm run build

cd ../backend
./mvnw test
./mvnw clean package
```

## Documentação adicional

- [README do frontend](frontend/README.md)
- [Documentação do backend](backend/docs/README.md)
- [Referência da API](frontend/API_REFERENCE.md)
- [Identidade visual do frontend](frontend/README_IDENTIDADE_VISUAL.md)
- [Checklist operacional de lançamento](RELEASE_CHECKLIST.md)

## Licença

Este projeto faz parte do sistema Resale Tracker.

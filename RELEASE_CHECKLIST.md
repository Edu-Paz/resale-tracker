# Checklist de prontidão para lançamento do Resalesfy

Use este checklist em cada release do beta público e mantenha-o junto ao
registro do release. Marque cada item somente depois de executá-lo. Use contas
descartáveis e dados financeiros sintéticos; nunca compartilhe credenciais ou
registros financeiros reais de usuários.

## 1. Candidato a release

- [ ] Confirmar o commit do release e revisar o diff completo.
- [ ] Executar no frontend `npm ci`, `npm test`, `npm run lint` e `npm run build`.
- [ ] Executar `./mvnw clean install` no diretório `backend/`.
- [ ] Confirmar que o build de produção contém os metadados Open Graph esperados
      e `og-image.png` (1200 × 630).
- [ ] Confirmar que o diff, bundle frontend e notas de release não contêm
      credenciais, JWTs, senhas, URLs de banco com credenciais ou dados pessoais.
- [ ] Revisar o aviso de privacidade e confirmar que o link de contato do
      LinkedIn é válido.
- [ ] Confirmar que a informação sobre retenção de backups corresponde à
      política atual do provedor; não prometer remoção imediata dos backups.

## 2. Configuração de produção

- [ ] O projeto Vercel aponta para `https://resale-tracker-seven.vercel.app`.
- [ ] `VITE_API_URL` no Vercel está definido como
      `https://financial-api-rkz9.onrender.com`; não colocar segredos em variáveis
      frontend, pois elas ficam expostas no bundle do navegador.
- [ ] O Render executa com `SPRING_PROFILES_ACTIVE=prod`.
- [ ] `DB_URL`, `DB_USERNAME` e `DB_PASSWORD` estão configurados como valores
      protegidos no Render e apontam para o PostgreSQL persistente correto.
- [ ] `PROD_JWT_SECRET` é único, tem pelo menos 32 bytes UTF-8, não é a chave de
      desenvolvimento e não aparece em logs, código ou configuração frontend.
- [ ] O CORS de produção permite apenas a origem Vercel prevista. Se qualquer
      domínio público mudar, atualizar juntos `application-prod.properties`,
      `VITE_API_URL` no Vercel e `connect-src` em `frontend/vercel.json`.
- [ ] Confirmar que H2 Console e Swagger/OpenAPI não estão disponíveis em
      produção, que `GET /ping` retorna HTTP 200 e que o health check do Render
      aponta para `/ping`.
- [ ] Confirmar que o banco é PostgreSQL persistente, separado do processo web
      do Render; não assumir que o sistema de arquivos do container persiste.

## 3. Backup, migrations e recuperação do banco

- [ ] No painel do provedor do banco, verificar se backups estão habilitados,
      seu prazo de retenção e o procedimento de restauração suportado. Registrar
      a política confirmada junto ao release; não inferi-la a partir deste repo.
- [ ] Antes de um release que altere o banco, criar ou verificar um backup
      suportado pelo provedor e confirmar que está disponível para restauração.
- [ ] Revisar migrations em `backend/src/main/resources/db/migration/`.
      Em produção, Flyway aplica as migrations e Hibernate valida o schema
      (`ddl-auto=validate`); nunca usar `ddl-auto=update` em produção.
- [ ] Quando possível, testar o procedimento de restauração em banco separado,
      não produtivo. Verificar schema restaurado e comportamento da aplicação.
- [ ] Não presumir que rollback de código reverta uma migration. Em incidentes,
      pausar gravações se necessário, preservar evidências e usar somente o
      procedimento documentado pelo provedor, após verificar o destino e obter
      autorização.

## 4. Smoke test com contas descartáveis

- [ ] Abrir o site público em HTTPS em desktop e viewport mobile.
- [ ] Atualizar diretamente `/login`, `/cadastro` e `/privacidade`; confirmar que
      as rotas da SPA carregam sem erro 404 do host.
- [ ] Criar duas contas descartáveis com dados sintéticos e verificar cadastro,
      login, logout e mensagem de falha de login.
- [ ] Em cada conta, criar, consultar, atualizar e excluir categoria e item
      disponível; verificar listas e estados vazios.
- [ ] Registrar uma venda e uma despesa válidas; confirmar totais e resumos
      retornados pelo backend. Verificar que retries de despesa não duplicam
      registros.
- [ ] Tentar valores inválidos (valores negativos/zero, nomes só com espaços,
      datas futuras e venda anterior à compra); confirmar mensagens claras e que
      nenhum dado inválido seja persistido.
- [ ] Verificar que a conta A não acessa nem altera dados da conta B. Usar apenas
      contas descartáveis e removê-las ao terminar.
- [ ] Verificar que sessões expiradas/inválidas redirecionam para login e que
      erros da API apresentam orientação acionável.
- [ ] Simular indisponibilidade da API em ambiente não produtivo ou teste
      controlado do navegador; verificar estados de carregamento/erro/retry sem
      corromper dados.
- [ ] Excluir as duas contas descartáveis e confirmar logout e remoção da base
      principal. Informar que backups do provedor podem permanecer até expirar
      segundo a política documentada.

## 5. Monitoramento e prontidão para rollback

- [ ] Verificar estado de saúde e logs de deploy do Render, além da saúde e
      conexão do banco no painel do provedor.
- [ ] Confirmar que os logs não expõem JWTs, senhas, hashes ou dados financeiros
      de usuários. Não copiar logs sensíveis em tickets ou registros públicos.
- [ ] Registrar o último deploy conhecido como estável no Vercel e no Render,
      incluindo o commit/deploy correspondente.
- [ ] Para problema no frontend, republicar o último deploy estável do Vercel.
      Para problema no backend, republicar uma versão compatível conhecida como
      estável e verificar compatibilidade com migrations antes do rollback.
- [ ] Não executar SQL destrutivo como rollback. Restaurar banco somente se
      necessário, a um destino explicitamente confirmado, com autorização e
      validação após a restauração.
- [ ] Após deploy, revisar o link público no LinkedIn Post Inspector e considerar
      o cache da prévia antiga pela plataforma.

## Status do release

Testes e builds locais aprovados não completam este checklist. Smoke tests em
produção, verificação de backup/restauração com o provedor e revisão das
configurações operacionais devem ser concluídos por operador autorizado antes
de convidar pessoas a usar o beta com dados reais. O projeto não declara SLA
nem auditoria independente de segurança.

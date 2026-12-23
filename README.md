# Gestão do prédio

Site privado para gerir frações, inquilinos, rendas, cartas anuais de atualização da renda, obras e queixas, despesas e impostos.

## No computador

1. `npm install`
2. Copiar `.env.example` para `.env.local` e preencher `APP_PASSWORD` e `SESSION_SECRET`.
3. `npm run dev` e abrir http://localhost:3000

Sem `DATABASE_URL`, os dados ficam na pasta `dados/bd`. A pasta `dados/`, os Excel e os Word não vão para o git, porque têm dados pessoais.

## No Vercel

1. Importar o repositório do GitHub.
2. Criar uma base de dados Postgres (Storage > Neon), que preenche `DATABASE_URL`.
3. Acrescentar `APP_PASSWORD` e `SESSION_SECRET` às variáveis de ambiente e voltar a publicar.
4. Entrar no site e, em Definições, carregar `dados/inicial.json` ou uma cópia de segurança mais recente.

As tabelas são criadas sozinhas na primeira visita.

## Todos os anos

1. Em outubro, abrir a tab "Coeficiente e cartas" e procurar o coeficiente do ano seguinte.
2. Confirmar os dados do Diário da República e guardar.
3. Descarregar as cartas, assinar e enviar registadas com aviso de receção.
4. Marcar as cartas como enviadas, com a data verdadeira. Pode ser aí, várias de uma vez, ou na página de cada fração.
5. Quando o inquilino pagar a nova renda, abrir a fração, abrir o aumento em "A fazer", carregar em "Começou a pagar" e escolher o mês. Só então passa a ser a renda atual.

## Durante o ano

- **Tarefas, queixas e obras:** abrir a fração no desenho e carregar em "Criar nova".
- **Despesas:** em Contas > Despesas, carregar em "Nova despesa" e escolher as faturas, ou escrever à mão.
- **Impostos:** em Contas > Impostos, carregar em "Novo imposto". Depois de pagar, abrir o imposto e carregar em "Já paguei".
- **Cópia de segurança:** em Definições. Não leva os ficheiros anexos.

O contexto completo do projeto está em [CONTEXTO.md](CONTEXTO.md), e a forma de trabalhar com o Claude em [CLAUDE.md](CLAUDE.md).

## Testes

`npm test` e `npm run typecheck`

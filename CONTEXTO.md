# Contexto do projeto

Resumo para retomar o trabalho, por uma pessoa ou pelo Claude. Atualizado a 23/12/2026. A forma de trabalhar e as decisões sobre o desenho da app estão em `CLAUDE.md`.
Não contém palavras-passe nem dados de inquilinos, e deve continuar assim.

## O que é

Site privado que substitui o Excel de gestão de um prédio em Cova da Piedade (Almada): 16 frações (8 andares, 2 lojas, 6 garagens), inquilinos, rendas, aumentos anuais com carta em Word, e despesas.

A dona do prédio não é programadora. Falar com ela em português de Portugal, por "tu" e sem termos técnicos.

## Onde está

| O quê | Onde |
|---|---|
| Site | https://app-predio-sepia.vercel.app (`app-predio.vercel.app` é de outra pessoa) |
| Código | https://github.com/Jpimenta123/app-predio (a 23/12/2026 ainda está **público** e devia ser privado; só a conta `Jpimenta123` o pode mudar); um push para `main` publica sozinho |
| Base de dados | Neon Postgres `neon-cerulean-ladder`, em Frankfurt, ligada pelo Vercel |
| Alojamento | Vercel, região `fra1` (`vercel.json`) |

Usar sempre as contas **pessoais** de GitHub e Vercel, nunca as do trabalho.

Variáveis de ambiente: `APP_PASSWORD`, `SESSION_SECRET` e a ligação à base de dados. No Vercel esta chama-se `TESTDATABASE_DATABASE_URL`, e o código aceita os dois nomes.

## Tecnologia

Next.js 16 (App Router, server actions, `proxy.ts` em vez de middleware), React 19, TypeScript, `pg` online e PGlite no computador, `docx` para as cartas, `fflate` + `pdfjs-dist` + `jsqr` para ler despesas. Antes de mexer em Next.js, ler `AGENTS.md`.

## Páginas

- **Prédio** (`/`): "A tratar" (só o que é do prédio todo: impostos e coeficiente; o de cada fração está na etiqueta e na página dela), totais e o desenho do prédio com as frações. O endereço antigo `/rendas` vem para aqui.
- **Fração** (`/fracao/[id]`): tudo sobre essa fração. "A fazer" é uma lista curta (aumento em curso, coeficiente em falta, tarefas e queixas) e cada linha abre a sua página: `/fracao/[id]/aumento`, com os três passos (coeficiente, carta, pagamento), ou `/fracao/[id]/tarefa/[oid]`. Um só botão, "Criar nova", para tarefas, queixas, obras e rendas. Depois vem o histórico com todos os inquilinos, numa linha do tempo vertical: uma linha curta por acontecimento, que abre com os detalhes e os botões. A carta e o pagamento ficam dentro da renda a que dizem respeito. No fundo, contrato, notas e novo inquilino.
- **Coeficiente e cartas** (`/aumentos?ano=`): tab do menu. Só o que é comum a todas as frações: coeficiente, cartas em grupo, marcar várias como enviadas e anular um envio em grupo.
- **Cartas** (`/cartas`): as cartas escolhidas, para ver, imprimir ou descarregar em Word. Abre-se a partir de "Coeficiente e cartas" ou do aumento de uma fração.
- **Contas** (`/contas?ano=`): rendas menos despesas e impostos pagos, só a partir de 2026, com o lucro (ou prejuízo) do ano. É uma estimativa, porque o site não regista pagamentos mensais. Despesas e Impostos são secções desta tab e partilham o ano (`contas/cabecalho.tsx`).
- **Despesas** (`/despesas?ano=`): despesas por ano, com anexos e leitura de ZIP. Linha do tempo como a da fração (`acontecimento.tsx`), da mais recente para a mais antiga; "Nova despesa" e "Total por andar" estão recolhidos.
- **Impostos** (`/impostos?ano=`): IMI, IRS, AIMI, Selo e outros, com prazos, pagamentos e anexos. Também em linha do tempo, pela data limite; "Novo imposto" e "Prazos habituais" estão recolhidos.
- **Definições** (`/definicoes`): dados do senhorio e cópia de segurança. O link está ao lado de "Sair".

Cada informação e cada ação tem um só sítio, e o que é de uma fração está na página dela: não repetir totais nem formulários noutras páginas.

## Ficheiros principais

- `lib/rendas.ts`: regras das rendas, prazos e cores. Sem base de dados, para se poder testar.
- `lib/despesas.ts`: leitura de valores, datas, código QR, tabelas e andar. Também sem base de dados.
- `lib/impostos.ts`: prestações do IMI, prazos, cores e rendas do ano.
- `lib/historico.ts`: junta rendas, cartas, obras, tarefas e queixas de uma fração por data. Sem base de dados.
- `lib/bd.ts`: tabelas (criadas e atualizadas sozinhas no arranque), leitura, exportar e importar.
- `lib/balanco.ts`: contas por ano. Rendas estimadas pela renda em vigor em cada mês; despesas pela data; impostos pela data em que foram pagos (os por pagar só aparecem em nota).
- `lib/resumo.ts`, `lib/lote.ts`: juntam os dados para as páginas.
- `lib/carta.ts`, `lib/coeficiente.ts`: texto e Word da carta; procura do coeficiente na net.
- `lib/planta.ts`: lugar de cada fração no desenho, a partir do nome ("2º Dto", "Garagem 1").
- `app/(app)/acontecimento.tsx`: a linha das linhas do tempo, usada no histórico da fração, nas despesas e nos impostos.
- `app/(app)/menu.tsx`: as tabs e as páginas que pertencem a cada uma.
- `app/acoes.ts`: tudo o que grava dados. Todas as ações confirmam a sessão.
- `lib/sessao.ts`, `lib/entrada.ts`, `proxy.ts`: a entrada no site. A sessão dura 30 dias, e mudar a palavra-passe termina as que estão abertas.
- `app/(app)/despesas/ler.ts`: abre ZIP, PDF, fotografias, Excel e CSV no browser.

## Regras importantes

**Aumentos** (art. 1077.º do Código Civil)
- Um ano desde a última renda, e a carta tem de chegar 30 dias antes.
- Uma carta atrasada empurra o aumento para o primeiro mês que cumpre o prazo.
- Arredonda sempre ao cêntimo mais próximo, como no Excel. A opção do cêntimo acima (art. 25.º do NRAU) foi retirada a pedido da dona.
- Coeficiente de 2027: 1,0256 (Aviso n.º 24199/2026/2, DR n.º 191 de 01/10/2026).
- Só se prepara um ano depois de registado o anterior.

**Pagamento da nova renda**
- Um aumento com carta só passa a renda atual depois de "Começou a pagar" (`rendas.pago_desde`).
- Rendas postas à mão, sem data de carta, contam logo na data de início.

**Cores** (`situacao` em `lib/rendas.ts`)

| Cor | Carta por enviar | Carta enviada |
|---|---|---|
| Amarelo | 45 dias ou menos para o prazo | Do mês anterior ao aumento até ao dia 8 do mês do aumento |
| Vermelho | Já não chega a tempo | A partir do dia 9 |
| Verde | – | Pagamento confirmado |

No desenho do Prédio, uma fração ocupada, sem nada por fazer e sem saída marcada leva moldura verde e "Tudo em ordem" (`emOrdem` em `lib/resumo.ts`). Uma carta por enviar, um pagamento por confirmar, um coeficiente em falta ou uma tarefa ou queixa aberta contam como por fazer: a etiqueta diz qual é e só ganha cor quando o prazo se aproxima. Não quer dizer que a renda do mês foi paga, porque o site não regista pagamentos mensais.

**Estilo** (`app/globals.css`)
- Minimalismo funcional: azul é "podes clicar"; verde, amarelo e vermelho são só para estados; o resto é neutro.
- Usar sempre os tokens do topo do ficheiro (cores, letra `--t-*`, espaço `--e1` a `--e8`). As cores `--predio-*` são só para o desenho.
- As cores `--tipo-*` dizem o tipo de acontecimento e são só para os pontos das linhas do tempo (fração e despesas). Nos impostos, o ponto tem a cor do estado.
- Só os formulários têm fundo cinza. As cartas (`.folha`) imitam o Word e não seguem os tokens.

**Despesas**
- Lê primeiro o código QR das faturas portuguesas (campos F = data, O = total) e só depois o texto. As notas de crédito ficam negativas.
- Nada é gravado sem a pessoa confirmar a lista. As repetidas são detetadas pela marca (SHA-256) do ficheiro.
- `despesas.onde` guarda o **nome** da fração, porque repor uma cópia cria ids novos. Mudar o nome da fração atualiza as despesas.
- Anexos até 4 MB, na tabela `anexos`, por causa do limite de 4,5 MB do Vercel.
- A cópia de segurança leva as despesas, os impostos, as tarefas e as queixas, mas não os ficheiros. Repor uma cópia não apaga os anexos.

**Tarefas, queixas e obras**
- Tarefas e queixas estão na tabela `ocorrencias`, ligadas à fração pelo nome (`onde`), como as despesas. As abertas aparecem em "A fazer", na página da fração, e contam na etiqueta do desenho ("1 por resolver"). As resolvidas ficam no histórico.
- Ainda não dá para editar o texto de uma tarefa ou queixa: só marcar como resolvida, reabrir ou apagar.
- Uma obra com custo é uma despesa com `onde` igual ao nome da fração: regista-se uma vez e aparece na fração e em Contas.

**Impostos**
- Agrupam-se pelo ano em que se **pagam** (`prazo`); `ano` é aquele a que respeitam. O IMI e o IRS pagam-se no ano seguinte.
- IMI: até 100 €, maio; até 500 €, maio e novembro; acima, maio, agosto e novembro. IRS até 31 de agosto, AIMI em setembro.
- Amarelo a 30 dias do prazo, vermelho depois dele, verde quando pago. Valor negativo é reembolso.
- As prestações partilham o mesmo anexo, que só se apaga quando mais nada o usa.

## Dados pessoais

`dados/`, os `.xlsx`, os `.docx` e `.env.local` estão fora do git. O Excel e o Word originais só se leem, nunca se alteram. Nos testes e exemplos, usar dados inventados.

## Trabalhar no código

```
npm run dev         # http://localhost:3000, com dados em dados/bd
npm test            # 26 testes; o das cartas originais só corre onde existir dados/cartas-originais.json
npm run typecheck
npm run build
```

Para testar sem tocar nos dados, usar outra pasta de base de dados: `BD_LOCAL=<pasta> npx next start -p 3001`.
Depois do push, confirmar que o site mudou e que as páginas sem sessão vão para `/login`.

O `http.sslVerify` do git não está definido neste computador, por isso vale o normal (ligado). Não o desligar.

## Por tratar no GitHub

- Tornar o repositório privado (ver "Onde está").
- Apagar as branches `estilo-minimalista` e `historico-apartamento`, que já estão no `main`.

## Por confirmar com a dona

- Garagem 2 e Garagem 6: as cartas de 2027 têm de estar marcadas como enviadas com a data verdadeira (03/12/2026 no Word) e chegar até 02/01/2027.
- Outras cartas já marcadas: ver se a data é a do envio, porque o site sugere o dia de hoje. A da Garagem 5 ficou com 22/12/2026.
- 2º Dto: o aumento é em abril (carta) ou em junho (Excel)?
- A leitura de despesas só foi testada com faturas inventadas.

## Ideias por fazer

Cópias de segurança automáticas (com anexos), recuperar rendas apagadas, lembretes por email, registo dos pagamentos mensais, editar uma tarefa ou queixa, guardar a carta tal como foi enviada, base de dados separada para as versões de teste do Vercel.

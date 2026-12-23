# Gestão do prédio

@AGENTS.md
@CONTEXTO.md

O `CONTEXTO.md` (acima) explica o que a app faz, as páginas, os ficheiros e as regras. Aqui está só a forma de trabalhar e o que já foi decidido.

## Como trabalhar

- Falar em português de Portugal, por "tu" e sem termos técnicos.
- Fazer os commits logo no `main`. Não criar outras branches.
- Só fazer commit quando for pedido. No fim de cada alteração, perguntar se é para guardar. O push é sempre feito pela pessoa, porque publica logo no site.
- Antes de dizer que está feito: `npm test`, `npm run build` (também confirma os tipos) e ver a página no browser, em computador e a 375 px de largura.
- Quando mudar uma página, uma regra ou o número de testes, atualizar o `CONTEXTO.md` na mesma alteração.
- Nunca pôr no git, em testes ou em exemplos dados reais de inquilinos, nem palavras-passe.

## Decisões sobre o desenho da app

Foram pedidas depois de ver a app a funcionar. Não voltar atrás sem perguntar.

- **Cada coisa num só sítio.** O menu tem Prédio, Coeficiente e cartas, e Contas; Definições está ao lado de "Sair".
- **Prédio:** só o desenho, sem modo lista. "A tratar" mostra apenas o que é do prédio todo (impostos e coeficiente). O que é de um apartamento vê-se na etiqueta dele e na sua página. Nos totais ficam só as rendas por mês e as frações vagas.
- **"Tudo em ordem"** só aparece quando não há mesmo nada por fazer no apartamento, nem sequer sem pressa.
- **Apartamento:** primeiro "A fazer", depois o histórico, cada um no seu cartão, e no fundo os dados do contrato, as notas e o novo inquilino.
- **"A fazer"** é uma lista de linhas curtas, com títulos pequenos. Carregar numa linha abre a página dessa tarefa; os passos e os formulários ficam lá e não na lista. O aumento da renda é um afazer como os outros.
- **"Criar nova"** é o único botão para acrescentar, logo abaixo do título "A fazer". Só depois se escolhe: tarefa, queixa, obra ou despesa, ou renda.
- **Histórico:** uma linha do tempo vertical e compacta, sem filtros, sempre com tudo. Cada acontecimento é um título breve que abre para mostrar os detalhes e os botões.
- **Coeficiente e cartas:** é uma tab própria. O Prédio não mostra o coeficiente; só avisa em "A tratar" quando falta.
- **Contas:** três secções, Resumo, Despesas e Impostos. Despesas e Impostos usam a mesma linha do tempo compacta, do mais recente para o mais antigo. Os formulários para acrescentar, os totais por andar e os prazos habituais ficam recolhidos.
- **Textos concretos.** Um valor diz o que é e de que período, com uma explicação curta por baixo quando for preciso ("Lucro de 2026 até hoje", e não "Fica").

## Testar sem tocar nos dados

Usar uma pasta de base de dados fora do projeto e valores inventados (`SESSION_SECRET` com mais de 32 caracteres):

```
npm run build
BD_LOCAL=<pasta de teste> APP_PASSWORD=<inventada> SESSION_SECRET=<inventado> npx next start -p 3001
```

Neste computador (Windows):

- Parar o servidor antes de cada `npm run build` e arrancá-lo depois. Se a página ainda mostrar a versão antiga, o servidor anterior ficou preso na porta: confirmar que é o nosso antes de o fechar.
- O `localhost:3001` é só a versão de teste, com dados inventados: não é igual ao site. Dizê-lo quando ficar aberto, para não se confundir com os dados verdadeiros.
- Python corre com `py -3` (com `PYTHONUTF8=1`, por causa dos acentos). O `gh` não está instalado.

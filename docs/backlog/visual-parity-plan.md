# Plano: paridade visual com o protótipo

Referência visual vigente: Design Graph `anaminese_maturity_v3`
(espelho `maturity`) **e** o standalone
`Workspace/prototipos/Anamnese de Tecnologia v3.html`. O Graph descreve
o standalone; quando divergirem, prevalece o HTML standalone. Não é
licença para copiar números de exemplo (Orbital, 13%/24%, “Integração
contínua” fixa, Chaos 1%, alvo 45%). Onde o modelo não mede, o bloco
declara lacuna.

## Problema

Quem compara o protótipo com o produto encontra **shells de conteúdo**
(listas, cartões de texto, abas) no lugar de **composições tipadas**
(grades numeradas, chart marks, matrizes autoridade×horizonte, escadas
F0–F5, dual-band de histórico). O mapa foi o primeiro erro de
inventário corrigido; a auditoria de 2026-11-22 mostrou o mesmo padrão
em Ficha, Prontidão, Fronteira, Plano, Histórico e Marcos do
walkthrough.

## Hipótese de resultado

Cada página do relatório, da administração e da entrevista usa os
mesmos blocos visuais do protótipo, preenchidos com a leitura
publicada. Célula sem cobertura continua neutra. Nenhum gráfico publica
o exemplo numérico do protótipo.

## Catálogo completo do protótipo (30 telas)

Fonte: `list_screens` em `anaminese_maturity_v3` + alts do standalone.
Pares (web)/(celular) compartilham a mesma intenção; o produto hoje é
responsivo único, não duas artes.

### Relatório (chrome de 9 itens)

| # | Tela | Componentes (Graph) | Classificação vigente |
| --- | --- | --- | --- |
| 1 | Laudo (+ variante tema escuro) | 15 | Casca + condicionado (Ondas 3–4) |
| 2 | Mapa navegável | 52 | **6a–6d feitos**; radar por perspectiva e sobreposição dos dois perfis |
| 3 | Ficha do nó | 35 | **Déficit estrutural** (não “só CSS”) |
| 4 | Prontidão para práticas avançadas | 15 | **Déficit estrutural** |
| 5 | Fronteira de aprendizado | 20 | **Escada F0–F5 feita** (listas = fallback) |
| 6 | Plano de tratamento | 17 | **Matriz autoridade×horizonte feita** |
| 7 | Walkthrough: Operação | 25 | Seções + Marcos + CaminhoStack + Alvo + **trilho 1–8** |
| 8 | Histórico e reavaliação | 24 | Feito (comparador + bands + Melhorou\|Piorou) |
| 9 | Visão por público | 17 | **DecisãoPolíticaStack tipado feito** |

### Administração (wizard 1–4)

| Tela | Notas |
| --- | --- |
| Criar projeto | Nome, motivo, autor da citação, porte, linha de reporte, setor e regra persistidos — **sem** «Salvar rascunho» / CTO de mock |
| Estrutura organizacional | Tribo/Squad/`AdicionarSquad` — produto tem cartões; polimento + rótulos |
| Convites e participação | Amostra, lote, células de participação — produto tem lote; polimento |
| Termo de uso | `TermoUsoItem` × cláusulas — aceite formal que trava convites = hipótese de domínio |

### Entrevista (web + celular)

| Tela | Intenção do protótipo | Produto / gap |
| --- | --- | --- |
| Boas-vindas | Anonimato + links (incl. **Como tratamos os dados**) | Link `/dados` quando `DataHandlingPolicy` publicada |
| Contexto | **Senioridade na profissão** + **Tempo na empresa** (`Stack2`) | SSR após perspectiva; POST via `recordSeniorityTenure` |
| Sua perspectiva | Fieldset de perspectiva | **feito:** kicker CapsBold `Sobre você · 1 de 2` |
| Pergunta de evento | Fieldset + Voltar | Fluxo existe |
| Pedido de exemplo | Field + Link | Fluxo existe |
| Aprofundamento de pressão | Fieldset | Fluxo existe |
| Pergunta de leitura | **LeituraQuadroChartMark** (figura do quadro) | Produto tem figura semanal — validar paridade do ChartMark |
| Conclusão | “Obrigado.” / respostas registradas / pode fechar | Inventário antigo pedia “compromisso de devolução” — **o protótipo não tem esse bloco**; não inventar |

## Menu — vigente

1. Laudo · 2. Mapa · 3. Ficha · 4. Prontidão · 5. Fronteira · 6. Plano ·
7. Área: Operação · 8. Histórico · 9. Visão por público.

O chrome nomeia o instrumento e o modelo da leitura (`Instrumento v21 · modelo m2`
quando o grafo é o piloto v21) e `Estimativas provisórias`. Rotas
`/walkthrough/product|engineering|organization` acessíveis, fora do menu.

## Auditoria 2026-11-22 — erros de inventário (além do mapa)

O plano classificava Ficha → Histórico como “só CSS”. O Graph e o
standalone mostram **outra composição**, no mesmo sentido em que o mapa
era dashboard e não abas.

### Laudo — tabela “o que falta” estava obsoleta

Ondas 3–4 já entregaram casca tipográfica, gauge, barra de divergência,
restrição accent, prognóstico em 2 cartões. O que ainda falta no laudo é
polimento fino / prova transversal — **não** reabrir casca como gap
principal.

### Mapa — feito (6a–6d)

Feito: lead causal, Tecnologia, 4 sistemas, method/notice,
`publishSystemSlices`, grade 4 colunas, índice 32px; Engenharia por
domínio (`publishDomainSlices` / `projectEngineeringDomains`); radars
6c (`publishPillarSlices` / `projectMapRadars`, índice 0–100); matrizes
6d com `estimate` / distancePoints / interpretação só quando o report
publica magnitudes (sem inventar de `level`). O corte por perspectiva
desenha um radar por perfil com linha própria e sobrepõe os dois com a
maior distância em pontos. Cada par marcado vira um cartão com os dois
lados e a ficha da capacidade compartilhada. A correção de escala
permanece fora: o motor não corrige a leitura.

### Ficha — déficit estrutural

| Bloco no protótipo | Produto hoje | Backend / mensagem |
| --- | --- | --- |
| Trilho numerado 1–N (serif 15) + Grid2 200px\|1fr | **feito (7a):** `report-section-num` 1–11 | Casca HTML |
| Como está: legenda estágio 0–4; nuvem de **20 pontos** (cenários); 3 colunas por perspectiva com %·faixa·Alvo | **feito (7b):** `projectStageReading` + colunas/nuvem; sem `stage-distribution` | Alvo só com `target`; séries abaixo do limiar viram `report-gap` |
| Relatos em grade tipada | **feito (7c):** `.ficha-reported-grid` / `.ficha-reported-row` com `data-kind`, label/body; kickers `report-kicker` | Só accounts de `projectReportedReadings`; limiar → `report-gap`; sem N/M, %, marks |
| O que fazer: cartão accent “Menor experimento” + Cynefin · grau A–D · forma de aprendizado + legenda A–D | **feito (7a+wire):** `ficha-experiment` + `composeFichaClose` propaga Cynefin·grau·forma da conduta do plano | Projector + rota; sem plano/action → report-gap |
| ChartMark5/6/7, Alvo, CapsBold path | Ausentes ou texto | Só publicar marcas com posterior |

### Prontidão — déficit estrutural

| Bloco | Produto | Backend |
| --- | --- | --- |
| Cartão prática: título 30px, tag Pronto/Não pronto, **P(pronto) 48px**, trilho, lead | **feito:** `readiness-card` + tag `.readiness` + `.readiness-probability` + trilho | `p_k` / band existem |
| Grade pré-requisitos: ○/● · nome · barra · % · rótulo **gargalo** (red-soft) | **feito:** `.readiness-prereq-grid` (markers/status/barra/%/gargalo) | Checklist alimenta a grade |
| Nota final: probabilidade nunca vira índice da org | Frase no hero — ok em espírito | — |

### Fronteira — escada F0–F5 (feita)

Protótipo: **escada F0–F5** (Condições humanas → Fluxo e decisão →
Práticas técnicas → Entrega → Operação confiável → Práticas avançadas)
com práticas posicionadas e stacks de condições humanas. Produto:
`projectFrontierLadder` + `.frontier-ladder` / `.frontier-rung` /
`.frontier-practice-*` / `.frontier-human-conditions` quando há mark;
legenda, fase+título por degrau, grade de práticas e
`.frontier-start-grid`; três listas Dominado / Pode aprender / Ainda
bloqueado só como fallback sem mark; place sem mark com irmãos marcados
em `.frontier-unplaced`. O losango do comportamento-chave fica na prática
quando a aresta tem nome, separado do nome da prática.

### Plano — matriz autoridade×horizonte (feita)

Protótipo: matriz **linhas = autoridade** (Direção, Gestão, …) ×
**colunas = horizonte** (0–30 · 1–3 · 3–12), contador “Ativas: N de M”,
setas de dependência, Cynefin em Grid3. Produto:
`projectTreatmentMatrix` + `.treatment-matrix` / `.treatment-matrix-row`
/ `.treatment-matrix-cell` com cartões compactos
`.treatment-matrix-card`; coluna 0–30 com “ativas agora”,
`.treatment-matrix-cell--now` e `accent-soft`; “Ativas: N de 3” conta
horizonte 0–30; sem conduta, lacuna sem matriz nem
`.treatment-horizons`. A seta liga a conduta que espera à origem publicada
e as colunas futuras dizem que começam quando a dependência mostrar resultado.

### Walkthrough Operação — semi-estrutural

Seções batem com o produto (onde / chegamos / funciona / próxima /
caminho / marcos / riscos / premissas). **Marcos = tabela Prazo \| Marco \|
Critério** (`.walk-milestones` / `.walk-milestone-row`) fechado.
**CaminhoStack** = três `article.caminho-stack` (horizontes de domínio).
**Alvo no hero** = `.walk-alvo` com `opening.reading` + `.report-gauge*`
quando o índice publica; rótulo alvo só com `target`. Gap restante:
trilho numerado. Não inventar % de índice de Operação do mock.

### Histórico — comparador visual

Protótipo: seletor “Leitura anterior”; bloco Tecnologia com **dois % +
bandas comparativas + linha de alvo**; chips de perfil; “Cada
capacidade”; grade Melhorou \| Piorou; Achados; Note Atenção. Produto:
`previousReading`/`currentReading`, `.history-compare` (bands 0–100,
alvo só com os dois guardados), `.history-change-grid` Melhorou\|Piorou
a partir de `evolution.nodes`, mais P(·), evolução e Atenção. O radar
declara a escala comprimida: o anel externo é 60%.

### Visão por público — composição

Protótipo: path CapsBold + fato; **duas colunas** DecisãoPolíticaStack
(campos Decisão pedida / Política / Investimento / Risco / Acompanhar
vs versão do time). Produto: `.audience-decision-grid` com duas
`.audience-column` (direção + time), campos em `.audience-field-stack`
(label/body separados; `report-gap` se unpublished); «A quem recorrer»
fora da grade; labels do domínio (sem «Política»). **Proibir** gravar
CTO/CFO/Orbital como copy fixa (o mock usa; o produto usa “quem autoriza”).

### Admin / entrevista — confirmações

- Contexto: labels **Senioridade na profissão** e **Tempo na empresa**
  confirmados no Graph (`Stack2`).
- Boas-vindas: **Como tratamos os dados** confirmado.
- Criar projeto: motivo, autor, porte, linha de reporte, regulação e regra
  persistidos; **sem** «Salvar rascunho» / CTO de mock.
- Conclusão: **não** exige compromisso de devolução no protótipo atual.

## Mensagem do protótipo (gramática transversal)

Copiar a **função**, nunca o caso Orbital:

1. **Orientar o olhar** — lead nomeia onde o problema se concentra + CTA.
2. **Método ≠ ranking** — ordem do modelo; eixos/células canônicos.
3. **Cobertura honestidade** — abaixo do mínimo → cinza / “Não avaliado”
   / fora do polígono; **não** zero.
4. **Agregação anônima** — &lt; N: sem linha própria; frase explícita.
5. **Divergência sem juiz** — dois lados + distância; interpreta o sistema.
6. **Problema → lugar → próximo passo** — Ver ficha / Ver prontidão / Ver plano.
7. **Aviso de uso** — sistema de trabalho; não pessoas nem bônus.
8. **Legenda tipada** — losango/faixa/alvo; eixo não avaliado ≠ zero.
9. **Ficha/Prontidão** — “menor experimento” + Cynefin + grau de evidência;
   P(pronto) nunca vira índice da organização.
10. **Fronteira** — degraus e condições humanas em paralelo; não culpa.
11. **Histórico** — mudança só com limiar de P(melhora/piora/estável);
    alvo como referência visual, não meta de bônus.
12. **Público** — mesmo achado; muda a decisão pedida, não a verdade.

## Relatório — o que falta (revisado 2026-11-22)

| Tela | Já existe | Falta (protótipo) |
| --- | --- | --- |
| Laudo | Casca 3 + gauge/barra/prognóstico 4 | Polimento; prova transversal |
| Mapa | 6a–6d + radar por perspectiva, sobreposição dos dois perfis, lista do que subiu de nível e cartão do par marcado | Correção de escala no cartão: o motor não corrige a leitura |
| Ficha | Trilha + seções textuais + stage bars | Trilho numerado; nuvem/3 colunas Como está; cartão Menor experimento (Cynefin·grau·forma); grades tipadas |
| Prontidão | Cartão 30px/48px + grade pré-requisitos (barra/%/gargalo) | Polimento visual fino |
| Fronteira | Escada F0–F5 + stacks + fallback listas | Polimento fino ChartMark6 |
| Plano | 3 horizontes + pulso + Cynefin lista | Matriz autoridade×horizonte + Ativas N/M + setas |
| Walkthrough | Seções + Marcos tabela + CaminhoStack + Alvo | Trilho |
| Histórico | Seletor + P(·) + evolução + comparador (bands+alvo) + Melhorou\|Piorou | Chips de perfil finos |
| Visão por público | Grade 2 colunas + DecisãoPolíticaStack tipado | Polimento fino (sem CTO/CFO/Orbital) |

## Administração / entrevista — inalterado em espírito

Bloqueio de domínio restante: aceite do termo que trava convites.
Senioridade/tempo (`Stack2`) persistem na participação sem sinal nem
exposição individual; SSR do Contexto (kicker CapsBold `Sobre você · 2 de 2`
+ fieldsets lado a lado em `.interview-stack2`) e kicker CapsBold da
perspectiva (`Sobre você · 1 de 2`) já estão na entrevista. Política de
dados publicada (`/dados` + link na boas-vindas) já está no produto;
motivo, porte, regulação e estágio já persistem. Visual dos radios e
fieldsets já especificado no Graph.

## Hipóteses abertas

1. ~~Casca laudo~~ · ~~Gauge/barra/prognóstico~~ · ~~Mapa 6a~~ feitos.
2. Lacuna de prova **fixture HTTP** fechada (`report-publication-traversal`
   seed com ≥2 `index_readings`); banda >50 pts permanece DEVOLVE /
   já coberta. Showcase Playwright do Histórico ainda é opcional.
3. ~~Contexto do projeto + senioridade (domínio)~~; ~~SSR Stack2 na entrevista~~;
   ~~polimento layout Stack2 (kicker + lado a lado)~~;
   ~~CapsBold perspectiva (`Sobre você · 1 de 2`)~~.
4. ~~Escada da fronteira vs listas~~: escada quando há mark; listas só
   como fallback sem posição F0–F5.
5. Matriz do plano: reusar `authority` + `horizon` já no
   `TreatmentConduct`.

## Fora deste plano

- Copiar índices/faixas/alvos do mock.
- Quatro áreas de volta no menu.
- React.
- Calibração / piloto / folhas candidatas.
- Copiar percentuais do mock para o rótulo do instrumento. O nome v21 · m2 entra porque é o grafo e o modelo vigentes.
- “Compromisso de devolução” na conclusão (não está no protótipo).

## Menor experimento e sequência

Uma tela (ou bloco) por vez, TDD do HTML: presença do bloco + ausência
de Orbital/`13%`/`24%`.

1. ~~Tokens · laudo · marcas célula · mapa 6a–6d~~.
2. ~~Ficha 7a (trilho 1–11 + Menor experimento)~~ · **Ficha 7b** (Como está nuvem/3 colunas).
3. ~~**Prontidão** cartão + grade pré-requisitos~~.
4. ~~**Fronteira** escada F0–F5~~.
5. ~~**Plano** matriz autoridade×horizonte~~.
6. ~~**Histórico** comparador visual~~.
7. ~~Walkthrough Marcos~~ · ~~Visão DecisãoPolíticaStack~~ · ~~CaminhoStack~~ · ~~Alvo~~ · ~~trilho 1–8~~.
8. Admin + entrevista (domínio primeiro).
9. Prova transversal.

## Fundação visual

| Item | Estado |
| --- | --- |
| Tokens + `:root --na` | feito |
| ChartMark célula mapa | feito (Onda 5) |
| Mapa overview 6a | feito |
| Mapa domínio 6b | feito |
| Mapa radars 6c | feito |
| Mapa matrizes 6d | feito |
| Shell nav 9 + tema | vigente |
| Anti-Orbital/13%/24% | vigente nos testes |

## Sequência de implementação

0–5 · 6a · 6b · 6c · 6d · 7a · 7b · 8 · 9 · 10 — feitos.
8. ~~Prontidão estrutural~~.
9. ~~Fronteira escada~~.
10. ~~Plano matriz~~.
11. ~~Histórico comparador~~.
12. ~~Walkthrough Marcos tabela~~ · ~~trilho 1–8~~.
13. ~~Admin + entrevista~~ (Stack2 + CapsBold perspectiva; aceite do termo = hipótese).
14. Prova transversal — **fixture HTTP** (9 rotas + histórico com
   `.history-compare`); e2e Playwright do Histórico opcional.

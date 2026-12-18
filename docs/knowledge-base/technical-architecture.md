# Arquitetura técnica vigente

## Decisão

A aplicação será um monólito modular em **Node.js com TypeScript**, usando SQLite,
API HTTP e páginas sóbrias renderizadas no servidor. JavaScript no navegador será
progressivo e usado apenas onde melhorar a interação.

## Direção inicial da stack

- Node.js em versão LTS e TypeScript em modo estrito;
- Fastify para HTTP, API e composição explícita dos módulos;
- templates server-side para as telas;
- `node:sqlite`, schema inicial idempotente e acesso isolado por serviços;
- CSS local com design tokens simples, sem depender inicialmente de um SPA;
- testes unitários para inferências e testes de integração para API/banco;
- Playwright para fluxos reais de navegador e projetos sintéticos de demonstração;
- conteúdo inicial do assessment versionado em arquivos no repositório.

Fastify e `node:sqlite` foram confirmados no primeiro corte executável. Detalhes
internos podem evoluir por ADR sem alterar o modelo de domínio.

## Domínio e fronteiras

Valores recebidos por HTTP não entram diretamente nas regras. `ProjectName`,
`OrganizationPath`, `AssessmentReason`, `ProjectDraft`, `AssessmentProfile` e
`InvitationQuantity` normalizam e protegem invariantes antes da persistência.
`AssessmentReason` exige texto após trim, com no máximo 1000 caracteres.
Operações que alteram um agregado usam a mesma função transacional para
commit/rollback atômico.

Erros conhecidos derivam de `AppError` e carregam apenas status, código e mensagem
segura. Um handler HTTP único converte erros em páginas com referência da requisição;
falhas inesperadas são registradas internamente sem apresentar stack, SQL ou segredo.

TypeScript estrito também rejeita símbolos e parâmetros não usados. Mudanças de
comportamento seguem ciclos red/green/blue com testes de domínio, integração e HTTP.

O estágio atual não preserva bancos anteriores. Um banco vazio recebe diretamente
o único schema vigente, registrado como versão 31; mudanças incompatíveis exigem
recriação explícita da base. Projetos carregam `assessment_reason` anulável (texto
do motivo na abertura; null ou vazio alimenta a lacuna do laudo),
`technology_size`, `regulated_sector` e `organization_stage` anuláveis com CHECK
(criação exige os três; null no legado mantém a prosa genérica do contexto),
`reporting_line` (`ceo`, `cfo`, `coo` ou `other`), `quote_author` e
`regulated_rule` anuláveis (o formulário exige linha e autor; a regra só quando
o setor é regulado; omissão no serviço deixa null),
`measurement_model` (`m1` ou
`m2`, padrão `m2`) e `free_text_enabled` (padrão desligado). Opções carregam
`observation_kind` (`practice`,
`visibility` ou `not_applicable`). Capturas agregadas de diagnóstico, experimentos
de transformação, rótulos cegos do piloto, entrevistas cognitivas e a fila de
texto livre (`free_text_entries` / `free_text_codings`) ficam em tabelas próprias,
sem vínculo com pessoa. O painel administrativo registra entrevistas cognitivas e
codifica texto livre com κ. Colunas de projeção, camada e restrição são
obrigatórias.
Índices e constraints garantem que um lote de origem seja reemitido no máximo uma vez.

A API administrativa usa bearer token apenas no header e compartilha os serviços
das telas. Relatórios JSON passam por sanitização para remover contagem de padrões e
campos internos. Erros HTML e JSON são produzidos por um único handler universal.

## Limites modulares

Cada módulo contém domínio, casos de uso, persistência e interface HTTP próprios.
Um módulo não acessa diretamente as tabelas internas de outro. A composição ocorre
na inicialização da aplicação e a comunicação usa contratos explícitos.

Estrutura inicial:

```text
src/
  app/
  modules/
    catalog/
    assessments/
    inference/
    measurement/
    projects/
  shared/
  web/
```

O módulo `measurement` concentra o modelo m2 (observação, posterior por
unidade, portões de camada, pooling, agregação e publicação). O
`inference-service` escolhe m1 ou m2 por `projects.measurement_model`.
Testlets distintos contam por `testletId` na ponte runtime; o aceite dos
sintéticos do showcase em m2 está coberto por teste. Em `m2`, o índice
agrega folhas com partial pooling entre unidades irmãs (prior da mãe
sem a própria unidade; ω por folha via `omegaForLeaf` / lab ICC, senão
`poolingDefault`). Fotografias de índice ficam em `index_readings`
(schema 27). O laboratório offline está em `lab/`; a recuperação E0 do
estágio (09 §3) vive em `measurement/domain/e0-recovery.ts` com aceite em
teste, e `lab/e0_recovery.py` só orquestra a mesma chamada.

`shared` será pequeno: infraestrutura realmente transversal, não regras de negócio
sem proprietário.

O questionário e a inferência não são cadeias de `if` espalhadas pelas rotas.
Definições declarativas versionadas no módulo `catalog` semeiam tabelas de versões,
nós, opções, arestas e sinais. O motor lê exclusivamente a versão publicada no
SQLite e escolhe arestas específicas por resposta antes da aresta padrão. O grafo
de domínio permanece relacional e não exige banco de grafos.

## Critérios da decisão

- um único processo, deploy e banco no estágio atual;
- baixo custo de operação e desenvolvimento local;
- regras de inferência testáveis sem servidor ou banco;
- histórico e explicabilidade preservados por versão;
- possibilidade de trocar SQLite no futuro sem antecipar uma arquitetura distribuída;
- acessibilidade, privacidade e segurança incluídas desde o primeiro fluxo.

## Primeiro corte vertical

1. Criar um projeto e sua hierarquia configurável.
2. Emitir convites anônimos não rastreáveis no relatório.
3. Responder a um pequeno cenário de entrega/observabilidade.
4. Persistir respostas e gerar sinais explicáveis.
5. Exibir consolidação apenas quando o limite mínimo de participantes for atingido.

O corte vigente implementa esses cinco passos com 92 nós, aprofundamentos
condicionais e nove perspectivas — gestão, produto, qualidade, engenharia,
plataforma/operações, arquitetura, segurança, dados e design — escolhidas durante
a entrevista. Um contexto neutro adicional registra responsabilidades exercidas,
autoridade, alcance e eventos observáveis. `assessment_edges.conditions_json`
mantém condições declarativas e `participations.work_context_json` preserva o
contexto da retomada sem gerar sinal.
O mesmo JSON preserva a trilha derivada da opção de contexto. A estimativa exibida
percorre as arestas dessa trilha, em vez de usar o primeiro sucessor do grafo amplo.
Faixas `professional_seniority` e `company_tenure` (schema 30) ficam em colunas
próprias da participação: contexto demográfico anônimo, sem sinal e sem
aparecer em painéis admin/gestor como valor individual.

O cálculo ordinal agrega primeiro por pessoa, aplica partial pooling fraco em
recortes pequenos e publica intervalo beta-binomial de 90%. Sinais contraditórios
reduzem confiança sem criar condicionais nas rotas. O radar usa SVG acessível,
marcadores focáveis, resumos em hover/foco e links nativos somente para capacidades
avaliadas. O polígono liga só os eixos com cobertura; o eixo não avaliado fica
de fora e não entra como zero. O perfil dos domínios de uma área usa esse
mesmo radar: domínio sem cobertura aparece em cinza, sem índice.
Capacidades sem cobertura usam marcador neutro e não oferecem navegação. A apresentação não recalcula a inferência nem depende de
framework de frontend.

O HTML renderizado no servidor segue divulgação progressiva. A first screen
é o laudo (`diagnostic-report-v2`): motivo em citação ou lacuna, leitura
geral com frase de mecanismo (`.report-mechanism`), até três achados em
grade de três colunas (`.report-findings`), divergências nos dois lados,
restrição principal em cartão `.report-constraint` (métrica lateral só se
o laudo trouxer), conduta 0–30 dias em grade Experimento|Dono provável|Critério de sucesso,
prognóstico em dois cartões (Sem tratamento | Com tratamento), cada lado publicado
como tecnologia em 6 meses, com gap ou números/gauge só quando publicados,
lacunas e exames em duas colunas, e rodapé em duas colunas (estimativas | aviso de uso).
O chrome do relatório nomeia o instrumento e o modelo da leitura (`Instrumento v21 · modelo m2`
quando o grafo vigente é o piloto v21 e o modelo é m2). A coluna de quem autoriza
declara leitura de 3 minutos. A legenda da fronteira inclui a aresta que bloqueia
e o losango do comportamento-chave. Na prática, o losango acompanha o
comportamento nomeado e fica separado do nome da prática; aresta sem nome
não ganha losango.
A abertura da entrevista nomeia o último deploy, o último incidente e a última meta
não atingida, e diz que a pausa vale no celular ou no computador. O contador do plano
é ativas de 3, o teto por autoridade. Na ficha, o domínio complexo lê sondar, observar, ajustar. Seções 1–8 no trilho;
note de aviso com borda ink e amostra no hero. Índice/faixa publicados
desenham `.report-gauge` (trilho, banda accent-soft, marcador); sem
publicação o mesmo encaixe fica em lacuna. Divergência desenha barra +
“pontos de distância” só com magnitudes opcionais no item; senão permanece
texto ou gap. Cartões `.report-finding` e itens `.report-other` com padrão
sociotécnico publicado carregam `data-finding-pattern` para ancoragem
estável no HTML (achados além dos três primeiros entram em “outros” com
o mesmo gancho).
A maturidade técnica, a maturidade organizacional e o alvo de contexto
aparecem só com a faixa que a publicação do índice incluiu. Quando as
duas faixas estão separadas, ou só se encontram no extremo, o laudo diz
que a diferença é provável. Trecho em comum, ou o mesmo ponto, não ganha
essa frase. Quando o índice técnico publicado é maior que o
organizacional, o laudo nomeia o perfil «técnica à frente da organização»
e diz que investir só em ferramenta tende a aumentar a fila. Índices
iguais, técnica atrás, ou um recorte só, não ganham esse nome. Recorte
ausente continua lacuna e não herda o índice geral. Porte, regulação e
estágio não são campos vazios.
No prognóstico publicado, faixas com trecho em comum, ou o mesmo ponto,
dizem que a sobreposição é direção, não promessa. Faixas separadas, ou
que só se encontram no extremo, não ganham essa frase.
Onde o modelo vigente (`m2` por padrão; `m1` só quando o instrumento o
declara) não mede índice, faixa, alvo ou prognóstico, o bloco declara a
lacuna com o rótulo correto do modelo. Não publica o exemplo numérico do
protótipo. O laudo não acrescenta classificação ordinal paralela. Na ficha,
com distribuição 0–4 publicada, detail/radar/`de 4` não competem com os
pesos. O manage não arquiva «Leituras por público»; a visão por público é
a página `audiences`. A navegação lateral segue o protótipo, nesta ordem:
laudo, mapa, ficha do primeiro achado publicado (ou da capacidade aberta),
prontidão, fronteira, plano, walkthrough de Operação, histórico e visão
por público. Produto,
Engenharia e Organização permanecem no mapa e nas rotas de walkthrough,
fora desse menu. O walkthrough usa
`projectAreaWalkthrough` (`area-walkthrough-v1`) com as oito seções. A
abertura traz a frase do estado e, com índice publicado,
`opening.reading` (`index`, `band`, `coverage`, `target?`) desenhado no
hero como `.walk-alvo` (índice grande, meta faixa/cobertura, gauge
`.report-gauge*` reutilizado, rótulo `alvo N%` só com target); sem
publicação, permanece a lacuna (`chipGap` / `.report-gap`). A próxima
fase é um degrau e não sobe quando a fronteira bloqueia. O caminho 30,
90 e 180 publica três `article.caminho-stack` (kicker de horizonte,
`.caminho-stack-action` quando há ação, `.report-gap` quando falta
conduta ou expect). As oito seções usam o mesmo trilho
`report-section-num` do laudo/ficha (1–8). Os marcos saem tipados
(`WalkthroughMilestone`) e a view desenha a tabela `.walk-milestones`
(Prazo \| Marco \| Critério) com `.walk-milestone-row`; sem
conduta/pulso, `.report-gap`. Riscos e premissas fecham o percurso.
O histórico compara a leitura mais recente com uma anterior. O seletor
só entra quando há mais de uma anterior. Com o par, a página publica
`previousReading`/`currentReading` (label, índice, faixa e alvo opcional)
e desenha `.history-compare` com percentuais, faixas e trilho dual
(`.history-compare-bands`) na escala 0–100; a linha de alvo
(`.history-compare-target`) só entra quando as duas fotografias
guardaram alvo. Quando a mesma capacidade tem posterior nas duas
leituras, `.history-profile` sobrepõe os dois perfis na mesma escala
comprimida (anel externo em 60%):
o radar mostra o formato e a tabela guarda valor, faixa e a marca da
conta de estágio. Capacidade sem par fica de fora. A grade `.history-change-grid` lista Melhorou e Piorou
a partir de `evolution.nodes` (advanced/regressed). Melhorou vazio diz
“Nenhuma capacidade com avanço provável.” Piorou vazio diz “Todas
avançaram.” só quando toda capacidade comparada avançou; sem essa
leitura, a coluna não afirma o avanço. Achado encerrado vazio diz
“Nenhum achado encerrado.” Achado novo vazio diz “Nenhum achado novo
continua aberto.” Sem evolução, as colunas ficam com lacuna e não
inventam folhas. Folha com posterior nas
duas fotografias publica avançou, regrediu, estável ou incerto; sem essa
posterior, a página declara a lacuna. O chip de alvo aparece só quando
as duas leituras guardadas incluem alvo; sem alvo numa delas, a página
compara estágio e folha e não mostra percentual de alvo. A nota de
atenção diz que outras mudanças no período também explicam o resultado.
A visão por público reescreve cada achado publicado, um por vez. A view
publica `.audience-decision-grid` com duas `.audience-column` (direção e
time) e campos em `.audience-field-stack` (label/body; `report-gap` se
unpublished). A direção recebe a decisão, o risco de não agir, o
investimento, o que acompanhar e quando parar. O time recebe o que muda
na semana, como fazer e o que registrar. “A quem recorrer” fica fora da
grade e nomeia papéis. O acompanhamento não vira meta de bônus.

A página de fronteira projeta `projectFrontierBrief` a partir das
folhas com posterior de estágio publicada (`frontierLeaves` / mesmo
critério de `leavesForReadinessPage`): dominado, pode aprender agora e
ainda bloqueado. Nível pontual não inventa distribuição nem faixa.
A marca F0–F5 aparece só quando a folha tem posterior de sofisticação;
sem essa posterior, a faixa permanece textual. Quando ao menos uma
place publica mark, `projectFrontierLadder` agrupa as places em seis
degraus F0–F5 (Condições humanas → Práticas avançadas) e a view renderiza
`.frontier-ladder` / `.frontier-rung`; place sem mark fica em
`.frontier-unplaced`. Sem nenhum mark, a página mantém as três listas
como fallback. “Comece por” é um degrau desbloqueado. Condição humana
(aresta social ou cognitiva) entra no degrau F0 (`.frontier-human-conditions`)
quando a escada está ativa, ou em paralelo no fallback, com link para a
prontidão. A escada usa legenda de status, degraus com fase+título e
rodapé `.frontier-start-grid` (Comece por | Em paralelo | Ainda não). Cada prática do
catálogo publica cartão com probabilidade em %, grade de pré-requisitos
(marker/status/barra/%/gargalo) e a conduta só quando o pré-requisito
essencial tem posterior de estágio com pelo menos 5 respondentes; sem
essa leitura, a página mantém a lacuna. Nível pontual não vira `p_k`,
0% nem “Pronto”. A probabilidade de pronto não é índice da organização.
O status segue o pré-requisito essencial mais fraco; a média não
decide. Degrau bloqueado na fronteira não entra como próximo passo da
prontidão. Achado de prática avançada no laudo abre essa página; a ficha
de capacidade fica para a capacidade publicada. O mapa tem quatro sistemas — Produto,
Engenharia, Operação e Organização — e três cortes: por capacidade, por
estrutura e por perspectiva. As células saem do domínio (`map-matrix`):
unidade abaixo do limiar, ou disciplina sem cobertura temática, publica
“sem cobertura”; disciplina coberta sem índice publica “índice não
publicado”; disciplina coberta com `index` opcional na entrada vira
`estimate` (`{index}%`, faixa/cobertura no title/aria quando vierem).
A rota do mapa só repassa `index`/`band` se o report já os publicar —
não inventa a partir de `level`. A perspectiva abaixo do limiar não
ganha linha nem radar. Cada perspectiva com linha própria ganha um
radar na mesma ordem de eixos da matriz, com a primeira capacidade no
topo. Eixo sem índice publicado fica pontilhado, diz “sem cobertura” e
não entra no polígono. Os dois perfis com a maior distância publicada
em pontos se sobrepõem, com a quantidade de pessoas de cada um. Cada
coluna com os dois lados vira um cartão: os dois relatos, a frase só
quando os índices publicam, o índice e a faixa só quando aquela leitura
os publica, e o link da ficha só quando os dois lados leem a mesma
capacidade. Tamanho diferente de grupo não escreve correção de escala:
o motor não corrige a leitura. Média
sem índice não vira ponto. Divergência traz os dois relatos e não declara quem está
certo; `distancePoints` e interpretação sistêmica entram só quando
ambos os lados publicam magnitude opcional. Nenhuma célula publica 0. Sistema observado abre as disciplinas; sistema não atravessado
diz “entrevista não atravessou” e não lista disciplinas. A legenda
mostra estimativa e faixa quando o índice está publicado, e o alvo só
quando o modelo inclui o alvo. A ficha abre com a trilha do mapa
(`projectFichaTrail`): Tecnologia e os ancestrais da área são links; o
nome da capacidade aberta não é link. O chip da ficha nomeia o sistema
que contém o nó (`projectFichaArea`); o domínio dentro do sistema não
vira chip. Nó fora do mapa não ganha chip. O item de menu da ficha leva
o nome do nó e, quando o mapa publica o sistema, o nome desse sistema
(`Integração contínua · Engenharia`). Sem sistema, o item fica só com o
nó. Sem leitura guardada desta capacidade, a tendência diz «É a primeira
medição.» Uma leitura de outra capacidade não conta. Com a capacidade
já guardada, a ficha não publica essa frase nem inventa a tendência. Quando a
referência da capacidade publica o estágio adaptativo, a ficha lista essas
três frases — comportamento, efeito e sob pressão — antes de “Como está”.
Prática compatível e ferramenta não entram. Sem referência, a lista não
aparece. O corpo da ficha sai de
`ficha-node` e `renderNodeCard` numera as seções 1–11 com
`report-section-num` (mesmo trilho do laudo): o que a capacidade abrange
e o que ela trata, sem nome de ferramenta; a seção “Como está” publica a
posterior 0–4 da folha como leitura `projectStageReading` (índice
E[S]/4·100, faixa `credibleBand`, nuvem de 20 cenários por maior resto)
em colunas `ficha-perspective-columns` com `ficha-stage-cloud` — uma
coluna por série elegível ou “Combinado” sem séries; alvo só quando o
input traz `target`; sem barras `stage-distribution`; senão a frase
“ainda não publicamos”; perspectiva e unidade abaixo do limiar não
ganham série própria; o quadrante sofisticação × apropriação só com as
duas leituras, e a conduta do quadrante “as pessoas querem; o meio não
ajuda” começa pelo meio. Com o quadrante publicado, a ficha mostra a
figura dos quatro cantos (Ferramenta sem uso, Prática madura, Ausente,
Cultura sem ferramenta), com o canto atual marcado; sem as duas leituras
a figura não aparece. “O que já funciona”
só entra quando a leitura do laudo é de preservação. O relato da ficha
(`projectReportedReadings`) publica perspectiva e time com cobertura
acima do limiar, sem índice percentual, em grade tipada
`.ficha-reported-grid` / `.ficha-reported-row` (`data-kind`,
`.ficha-reported-label`, `.ficha-reported-body`) com kickers
`report-kicker` «Por perspectiva» / «Por time» — sem % nem marks
inventados. Quando o achado publica apoio, população, um perfil conhecido
e um título, `projectReportedFacts` acrescenta «k de n relatos» e a fonte
«grupo, no evento …» em `.ficha-reported-facts`. Sem esses três, a linha
não aparece. A conta não sai da amostra da perspectiva nem do time. Quem ficou abaixo do limiar não ganha linha própria:
as respostas entram só no total (`report-gap`). Lugar, ação, critério, lacuna e referência saem de `projectFichaClose`
via `composeFichaClose` na rota da capacidade: texto publicado vira
cartão; campo vazio vira a lacuna, sem o caso de exemplo do protótipo.
A seção “Por que provavelmente acontece” usa `projectFichaCauses` nos
achados do recorte: até três causas, da confiança mais alta à mais baixa,
com a escala já publicada (sustentação forte, sustentação moderada,
hipótese a verificar). Abaixo de 0,50 a causa não entra. O a favor e o
contra são as listas do achado; identificador cru não entra, e alternativa
sem esses lados não vira causa. Sem contra publicado, a frase é a mesma
do detalhe: nenhuma evidência contrária específica atingiu o limiar.
Sem causa no limiar, permanece “Ainda não há causa publicada neste nó.”
Na mesma seção, `projectFichaArchetype` mostra o arquétipo quando dois elos
da biblioteca estão nos padrões do recorte: o nome com “Arquétipo (padrão
provável)”, a estrutura publicada e “Sem tratamento” com o prognóstico.
A ordem é a da biblioteca, a mesma de `primaryArchetypeFor`. Sem dois elos,
o bloco não aparece. A biblioteca não publica o ciclo que alivia separado
do ciclo que piora, então a ficha não desenha esses dois ciclos.
A ação publicada vira `ficha-experiment` com kicker “Menor experimento”;
Cynefin, grau A–D e forma de aprendizado vêm da conduta correspondente
em `projectTreatmentPlan` (mesmas labels do plano/walkthrough) e só
entram quando essa conduta as publica — sem inventar meta nem
legenda A–D sem grau. Relações são as arestas publicadas do nó
(evidencia, amplifica, bloqueia, depende-de); o cartão mostra o outro
lado e o tipo. Tipo sem aresta naquele nó fica de fora. Nó sem aresta
mantém a lacuna de que o grafo não ligou aquele nó. O plano de tratamento
(`projectTreatmentPlan`) publica o cartão com ação, dono, critério,
linha Cynefin e grau A–D. O horizonte sai da dependência e do modo de
aprendizado: o que destrava agora fica em 0–30 dias, o que espera um
pré-requisito fica em 1–3 meses e o que só cabe depois da fronteira fica
em 3–12 meses. Conduta dependente não é experimento de 30 dias. O laudo
recebe a mesma dependência do portfólio e a seção de 30 dias só lista
horizonte 0–30. A tela do plano (`projectTreatmentMatrix` +
`.treatment-matrix`) agrupa active ∪ waiting ∪ deferred em linhas de
autoridade × colunas de horizonte, com “Ativas: N de 3” contando só
horizonte 0–30 por autoridade; o header 0–30 lê “ativas agora”, e os
headers 1–3 e 3–12 dizem que a coluna começa quando a dependência mostrar
resultado. Conduta cujo texto é “depende de” uma ação publicada ganha seta
(`.treatment-matrix-arrow`) até o cartão de origem, com a frase de que
espera o resultado dessa origem. Origem ausente do plano não ganha seta.
A coluna usa `.treatment-matrix-cell--now` com fundo `accent-soft` (demais com
`sunk`) e cartões compactos `.treatment-matrix-card` (borda accent em
0–30; Cynefin/evidência em pills; notas longas em `<details>`); sem
conduta publicada, não há matriz nem as três colunas antigas. A autoridade da conduta no plano mapeia
`portfolio-leadership`, `organizational-governance` e `cross-team` para
a linha Direção; `team` para Times; `architecture`/`platform` para
Especialistas; o restante para Gestão. “depende de” fica no cartão. O pulso só aparece com item-âncora.
Organização deixou de ser faixa. O chrome do
relatório, da entrevista e da administração usa os tokens claro/escuro do
protótipo, Newsreader e IBM Plex Sans. A página manage (`manage-workspace`)
empilha o laudo no chrome do relatório e, abaixo, a operação do piloto no
shell administrativo embutido (`admin--embedded`), sem segunda barra de
marca nem cabeçalho solto fora do chrome. A entrevista SSR
(`interview-view`) abre com anonimato, minutos estimados e pausa. Quando a
política de dados está publicada (`DataHandlingPolicy` / `publishedDataHandlingPolicy`),
as boas-vindas expõem o link «Como tratamos os dados» para `publicPath` `/dados`;
sem publicação o link some. A página `GET /dados` renderiza o conteúdo versionado
escapado (anonimato, limiar de 5, sem uso individual), sem aceite, sem retenção
inventada em dias/LGPD e sem alterar participações. Começar não
gera sinal e não muda o nó de entrada do grafo; o reconhecimento fica
gravado só para o link de retomada não repetir a abertura. Cada nó
publicado traz o motivo do passo: perspectiva e contexto não pontuam,
evento separa prática de “não observo”, exemplo limita o texto e pede
para não citar nomes, aprofundamento só quando o nó é probe, leitura
  trata o quadro como estímulo e renderiza área empilhada a partir de
`LiteracyItem.series` (fills `--accent`/`--ochre`/`--ink3`/`--na`,
figcaption e bordas `--rule`; `aria-label` no SVG = stimulus). A série não
aparece no laudo nem em `LiteracyPublication`. A conclusão lembra o
limiar de 5 e que o percurso não reabre. No celular a entrevista empilha.
Senioridade na profissão e tempo na empresa persistem no domínio
(`ProfessionalSeniority` / `CompanyTenure`, colunas da participação, schema 30),
sem sinal e sem listagem individual no admin. Na entrevista, a perspectiva
(`respondent-context`) publica kicker CapsBold `Sobre você · 1 de 2` via
`projectInterviewStep` / `.interview-kicker`, sem Stack2. O passo Contexto
(SSR Stack2) aparece depois: `renderInterviewStack2` publica kicker CapsBold
`Sobre você · 2 de 2` e os dois fieldsets canônicos em `.interview-stack2`
(`display:flex; flex-wrap:wrap; gap:24px`, cada fieldset `flex: 1 1 260px`);
`POST /respond/:token/context` grava via `recordSeniorityTenure`. A
administração SSR (`admin-view`) usa os quatro passos — projeto, estrutura,
convites e termo — na criação e no painel. A estrutura lista unidades em
cartão, com adicionar abaixo e remover enquanto não há convite nem
participação. O lote publica estado, a amostra agregada abaixo do mínimo
e o texto do lembrete; o produto não envia a mensagem nem grava envio.
O termo traz as cinco cláusulas no nome da organização e diz que o aceite
formal ainda não é gravado. O motivo da avaliação é obrigatório na criação do
projeto (`AssessmentReason` / coluna `assessment_reason`) e alimenta a citação
do laudo. Com `quote_author`, o autor é «{quem}, na abertura do projeto»; sem
autor, permanece «Na abertura do projeto»; null ou vazio no motivo mantém a
lacuna. Porte, regulação e estágio da organização
(`TechnologySize` / `RegulatedSector` / `OrganizationStage`) são obrigatórios na
criação, persistem nas colunas com CHECK e alimentam o `context` do laudo via
`laudoContextFromOrgProfile` (nome, porte, contexto do estágio, linha de reporte
quando houver, setor ou a regra gravada, e a quantidade de times folha). Não
alteram prontidão, alvo nem índice. Acesso,
showcase e erros usam o mesmo sistema visual. Radar não é a leitura principal.
A página da disciplina começa por uma linha do recorte (o que não
é); depois vêm a dor daquele nível, o efeito que ela gera acima,
onde mais isso chega, a ação e o teste. Folha sem finding não lista
buracos da entrevista. Rótulos de folha são substantivos (Acesso a capacidades), não o
estado desejado.
Um eixo com “?” no radar significa cobertura temática insuficiente — a
entrevista não atravessou dois padrões daquela disciplina — e não pede mais
pessoas nem declara fragilidade. Unidades
distintivas ocupam uma linha, com link para a cobertura do time, e não
reimprimem o cartão. Briefings por público são cartões com o pedido de
decisão, não listas de âncoras; convites, hipóteses e calibração ficam no
rodapé administrativo, fechados. O drill-down de área projeta `area-chapter-v1`: uma linha do recorte,
o dossiê da dor no nome local, todas as intersecções publicadas
daquele recorte, as crianças e o radar. A página da disciplina
continua cortando o cruzamento em no máximo três arestas. Não há framework de frontend nem radar de
quinze eixos. IDs de navegação pertencem apenas ao
relatório global, evitando âncoras duplicadas nos recortes de unidade. O limitador de palco
exclui cloud aninhada salvo quando resta só esse elo. Hipóteses do home ficam
amarradas ao limitador. Probabilidades, ordinal exato, cobertura percentual, versão,
calibração e revisão cognitiva ficam em elementos `details`. O home coloca decisão
e mapa antes da administração de convites, também recolhida. Divergências correlatas
são compostas num único resumo de fronteira.
Essa separação muda a linguagem e a hierarquia visual, não os contratos ou regras
do motor. A rota apenas projeta o desfecho já decidido; não infere causa nem escolhe
solução por texto. O catálogo de orientação vive em `solution-guidance.ts`; a
composição do desfecho em `report-outcome.ts`.
Contratos de investigação e preservação ficam em `capability-narrative.ts`. A
prosa de discriminação descreve o efeito observado e o que ainda não dá para
dizer; não usa “as respostas mostram que” nem “ainda competem”. A
triangulação agrega sinais por perfil e folha declarada em `detail_capabilities`;
não tenta converter capacidades amplas em folhas por nome ou regex.

`guidanceStatus` separa contratos causais explícitos de orientação de fonte ainda
incompleta. `GroupRecommendationEngine` considera somente os explícitos e consome
métrica e critério do mesmo contrato; o roteamento histórico por regex foi removido.
Assim autoria de conteúdo não cria uma segunda regra escondida dentro do ranqueador.

`CausalKnowledgeGraph` é a única composição entre comportamento, efeito, hipótese,
evidência, contradição, intervenção e fundamento. `problem-system.ts` mantém
bibliotecas declarativas com os papéis `symptoms`, `hypotheses` e `amplifiers`;
elas alimentam tanto o agrupamento do panorama quanto as alternativas do finding.
A projeção pública remove identificadores internos, preserva a versão
`causal-catalog-v11` e aparece no cartão e no detalhe sem recalcular o posterior.
Famílias `CausalFamily` (noisy-OR) entram no `inference-service` junto com o
motor legado por padrão.
`SociotechnicalPattern` valida decisão e consequência observadas antes de compor
um ciclo, mantém reforço como hipótese e separa racionalidade local, efeito,
incentivo, fronteira decisória e comportamento compensatório. A projeção é
omitida quando essas evidências não existem; não há fallback narrativo que invente
causalidade.

`technical-practice-library.ts` contém contratos declarativos das seis famílias
técnicas vigentes. `CausalKnowledgeGraph` registra apenas que um padrão pode
habilitar um contrato; `technicalDirectionFor` materializa a direção depois de
validar padrão, mecanismo, prescrição e `SolutionReadiness`. Rotas e HTML apenas
projetam o objeto pronto e não contêm regras de elegibilidade.

`finding-narrative.ts` é a única regra de ordem e linguagem resumida do cartão
principal. Sua versão `finding-narrative-v1` produz seções tipadas; a rota associa
cada seção à marcação HTML e mantém detalhes metodológicos em divulgação
progressiva. O projetor não consulta banco, não ranqueia e não altera posterior,
contenção, autoridade ou prescrição.

`TransformationPortfolioPlanner`, no mesmo módulo de domínio, é a única regra de
sequenciamento. Ele consome a projeção pública do finding e produz
`transformation-portfolio-v1` para organização e recortes elegíveis. A interface e
a API não mantêm tabelas ou condicionais próprias de ordenação; achados
investigativos são separados antes do ranqueamento e políticas de intervenção por
mecanismo centralizam pré-condições e risco deslocado.

`AudienceReportProjector` é a única projeção por autoridade. Ele vive no domínio de
inferência, recebe findings e portfólio prontos e não depende de HTTP ou HTML. A API
serializa suas projeções; as rotas apenas traduzem os mesmos objetos para briefings
e leitura local. Não existem motores, catálogos ou prioridades específicos por
público.

`projectFrontInventory` produz `front-inventory-v1` a partir dos mesmos
findings e dos packs de família. A rota só renderiza as linhas. O briefing
de política no recorte de medo usa o mesmo catálogo; não cria um segundo
motor nem nomeia pessoa.

O módulo `inference` contém um sistema probabilístico especialista, sem LLM e sem
serviço distribuído. Hipóteses, priors, probabilidades condicionais, observabilidade
das perguntas e política são publicados com versão imutável no SQLite. O catálogo
`causal-catalog-v11` publica `CausalFamily` noisy-OR para todos os sistemas
diagnósticos (`late-integration` + migração dos demais; `unknown` → λ₀).
O caminho legado por padrão ainda atualiza em log-espaço e consome uma
evidência por grupo correlacionado.
O módulo `assessments` pede ao seletor adaptativo um aprofundamento somente depois
do tronco obrigatório; no máximo cinco probes adicionais são escolhidos por
utilidade em bits/minuto com restrições (06). Snapshots dessa decisão
permanecem privados.

`CapabilityTaxonomy` organiza as capacidades medidas em ramos recursivos dos oito
pilares. `OrganizationalAreaProjector` consome as mesmas 29 folhas e os findings
e desenha o mapa em quatro sistemas (Produto, Engenharia, Operação e
Organização), sem recalcular nível nem reparentar o motor. Um sistema acende com folha
publicada ou finding, mesmo quando o pilar correspondente não fecha duas crianças.
O drill-down de área usa `/areas/:id`; folhas continuam em `/capabilities/:id`.
Radares de recorte de unidade ainda consomem `capabilityGroups`. A UI não
recalcula níveis. No mapa, células `unpublished` usam `.coverage-cell`
(accent + radius 4px), `uncovered` permanece hachura `--na` com o texto
“sem cobertura”, `estimate` mostra o percentual publicado e o calor
`.structure-heat--*` na escala 0–20, 20–40, 40–60 e 60% ou mais
(a legenda diz “0% a 60% ou mais”), divergência marca `◆` com outline ink
(`.report-matrix td.divergence-cell` alinha à esquerda sobre a tabela;
pts em `.divergence-distance` ≤12px; interpretação em title/aria ou
`.divergence-interpretation`, sem `<p>` empilhado), e a legenda
estrutural mostra `covered-swatch` e `coverage-swatch` — sem inventar
percentual. O lead estrutural convida a passar o mouse para
ver faixa e cobertura. Unidade com respostas e abaixo de 5 não ganha
linha: a lista “O que subiu de nível” nomeia a unidade e o pai imediato,
e diz que as respostas entram no índice da área. Sem respostas, ou sem
pai no caminho, a unidade não entra nessa lista. Acima das abas, o `projectMapOverview` publica
lead causal (path do achado: “O problema se concentra em {sistema › domínio}. Abra um bloco para descer até a capacidade.”). A trilha mostra Tecnologia e, quando o primeiro trecho do path é um sistema, esse sistema fica aberto, com a marca “aberto”. Os outros sistemas não ganham a marca. Índice Tecnologia quando o índice global
publica, e quatro cartões de sistema com `publishSystemSlices` (índice
só se a faixa do sistema publicar); método e aviso de uso vêm no
overview. Em seguida, `projectEngineeringDomains` lista os grupos de
Engenharia na ordem do modelo com `publishDomainSlices` — índice/faixa
só se o domínio publicar; senão “Não avaliado” (não zero). Em seguida,
`projectMapRadars` monta dois radars (5 domínios de Engenharia e 8
pilares via `publishPillarSlices`), com polígono só para eixos
publicados (≥3). O anel externo é 60%: o raio é `min(1, índice/60)` e
a página declara a escala comprimida. Acima de 60% fica no anel. O
rótulo continua o índice publicado. Eixo não avaliado fica fora do
polígono e não vale zero. O radar de recorte de unidade
(`renderCapabilityRadar`) permanece em estágio 0–4.

`capability-reference.ts` mantém o catálogo comparativo imutável
`capability-reference-v19`. `CapabilityReference` rejeita base de avaliação nominal,
estágios ausentes e dimensões observacionais incompletas. A linha de base do
instrumento publica quantidade de referências e quantas pertencem à taxonomia. O
catálogo cobre descoberta/validação, feedback técnico repetível, release e feedback,
autonomia de plataforma, competência técnica, segurança de software, evolutibilidade, aprendizado organizacional, ownership, governança habilitadora, liderança, colaboração, direção de produto, gestão de portfólio, gestão do trabalho, planejamento/refinamento, integração contínua, design sustentável, estratégia de qualidade, alinhamento ao domínio, decisões arquiteturais e o meta-sistema organizacional; inferência e relatório ainda não
consomem essas rubricas nesta versão.

`capability-reference-coverage.ts` produz a projeção auditável
`capability-reference-coverage-v1` a partir de `details`, `layer`, `pattern`, tipo
do nó e variantes de perspectiva. Ela não usa regex de conteúdo para atribuir uma
capacidade e não altera sinal, peso, inferência ou relatório. A linha de base expõe
a matriz completa para que uma lacuna de autoria não seja confundida com baixa
capacidade da organização avaliada.

O grafo `evidence-anamnesis-pilot-v20` associa o aprendizado da decisão entre
fronteiras ao alinhamento de domínio e às decisões arquiteturais, e explicita o mesmo prazo em mudanças de
impactos distintos para observar se a proteção responde ao risco, sem criar
pergunta, sinal ou causa. As vinte e duas referências vigentes atingem
cobertura mínima na matriz; esse estado mede somente suficiência estrutural do
instrumento, não maturidade, acurácia ou calibração empírica.

A taxonomia do motor possui oito pilares. Na home, plataforma e segurança não
rivalizam com Engenharia: são disciplinas dentro dela. Operação/confiabilidade,
plataforma/experiência e segurança/risco continuam ramos separados no motor,
embora um mesmo sinal possa afetar folhas de todos eles. `SolutionReadiness` é derivado de
evidência positiva agregada do recorte; não altera a nota da capacidade nem o
posterior causal. O finding sanitizado carrega capacidade de solução e prontidão
junto ao experimento.

O showcase da POC é uma apresentação do produto, não um índice de inspeção.
`/showcase` lê as três bandas semeadas e mostra o resultado de cada
uma lado a lado: menos madura, intermediária e madura. Gera essas
três organizações de 18 pessoas em duas unidades e semeia os três
contrastes (fronteira, segurança≠governança, baixa prática) para a
barra de inspeção, sem abri-los no deck.
O servidor de demonstração semeia as jornadas no SQLite pelo mesmo
caminho de `ParticipationService.answer`. O Playwright percorre o
produto ao vivo — criar projeto, gerar convites, abrir o link e
concluir uma entrevista — depois lê os relatórios e confere o deck
vivo. O E2E permanece em um worker porque o seed escreve um único
SQLite. Instrumento e calibração ficam dentro de Operação do piloto, fechados.
A barra de qualidade fica nos
testes de domínio: pilares publicados ou folhas fortes, limitador sem contradição,
leitura distinta entre as bandas, briefing de diretoria e ação de área quando há
problema, e os `lookFor` dos seis casos de validação. Os seis contrastes da onda 6 permanecem o protocolo de validação humana
no painel; não são mais gerados como projetos isolados de entrevista curta.

O deck compara as três situações em grade: título, descrição suave,
problema e caminho. Essa verificação é coerência sintética, nunca
acurácia.
`npm run showcase` recria o SQLite, semeia as organizações e
serve a porta 3217. `demo:test-server` faz o mesmo seed para o E2E;
`demo:serve` reabre a mesma base. O catálogo `capability-narrative.ts` continua o único contrato
de prosa para investigação e preservação.

`/showcase/archetypes` é rota irmã: coleta projetos cujos nomes batem
com `ORG_ARCHETYPES` e opcionalmente lê
`SHOWCASE_ARCHETYPE_MANIFEST` (default
`/private/tmp/maturity-assessment-archetype-showcase.json`) só para
`adminPath` — o secret fica no `href`, como o manifesto POC.
`npm run showcase:archetypes` semeia A/B com `runArchetypeCohort` em
`/private/tmp/maturity-assessment-archetype-showcase-*.sqlite` e serve
a porta 3218. Não usa `runOrganizationalSynthetic` e não altera o
deck `/showcase`.

Persona sintética opcional na coorte de arquétipo: `DecisionClient`
(sync) e `LayaSystemOneClient.chooseAsync` (`POST {baseUrl}/v1/systemone`,
corpo Jev/Laya `questions.pick` tipo `choice`). Ambiente local: venv
`.venv-laya`, `laya-serve` (porta default 8000) e
`export LAYA_BASE_URL=http://127.0.0.1:8000`. O CLI
`simulate:archetype` injeta o client quando a URL passa na allowlist
loopback HTTP; `--no-laya` força o caminho determinístico. Sem
`LAYA_BASE_URL` / sem `decisionClient` / com `--no-laya` a coorte
permanece 100% `optionForArchetype` (determinística). Zero-shot tipado
é fraco: resposta inválida, erro HTTP ou abstain caem no fallback
determinístico; não calibra e não decide estágio, causa, conduta nem
próximo nó. O monólito TypeScript não embute Python nem depende de
`laya` no `package.json`.

Agendamento local da coorte real-flow usa exatamente
`npm run simulate:cohort` no diretório do repositório (substitua
`REPO_ROOT`). O mesmo script aceita `--archetype` (alias
`npm run simulate:archetype`) para a coorte de arquétipo em
`:memory:`. O exemplo de crontab está em
`scripts/cron/real-flow-cohort.crontab.example`; em macOS, launchd
pode invocar o comando legado. Stdout/stderr vão para
`/private/tmp/maturity-assessment-real-flow-*.log`. A entrada não
carrega secrets e não engole falha com `|| true`.

Banco, guia, manifesto e porta do E2E podem ser isolados com `E2E_DATABASE_PATH`,
`E2E_SHOWCASE_GUIDE`, `SHOWCASE_MANIFEST` e `E2E_PORT`; `SHOWCASE_PUBLIC_URL` define a origem gravada
nos links preservados para inspeção. Assim uma nova execução não precisa tocar em
um showcase manual já aberto.

O painel administrativo possui um preflight distinto do gate de calibração para um
piloto cognitivo inicial de oito pessoas. Ele conta apenas convites ativos e
participações concluídas por unidade final. Oito pessoas numa única unidade
sustentam uma leitura agregada inicial; dividir quatro e quatro entre duas squads
não sustenta comparação local porque nenhuma alcança o limiar de anonimato de cinco.
Duas unidades comparáveis exigem pelo menos cinco participantes em cada uma. O
preflight nunca declara calibração: priors e posterior continuam provisórios até o
gate empírico próprio ser atendido.

`DiagnosticSamplePlanner` publica o gate do experimento real: 18 pessoas em duas
unidades com trilhas complementares. O painel mostra progresso de convites e
respostas contra esse alvo, separado da checagem de linguagem (8) e da calibração
(50–100). O sintético organizacional `organizational-synthetic` usa o mesmo plano,
com respostas coerentes por unidade — não rotaciona alternativas frágeis entre
pessoas — para produzir visão global, briefing de diretoria e ações de área.

O registro cognitivo usa `cognitive-validation-v1` e observa compreensão, recuperação
de evento, encaixe e sobreposição, termo artificial, resposta desejável, autonomia
reconhecida, utilidade, segurança e explicação do fundamento. Esses registros não
possuem participação nem identidade. Cobertura sintética nunca satisfaz o mínimo de
cinco entrevistas humanas por perspectiva.
Cada entrevista pode ser associada a um dos seis contrastes por
`showcase_case_id`, sem identidade ou vínculo com participação. O painel projeta
cobertura por contraste e perspectiva e mantém o gate bloqueado enquanto houver
contraste sem observação, perspectiva abaixo do mínimo ou problema de linguagem,
autonomia, utilidade, segurança ou fundamento ainda aberto. Registros antigos sem
contraste continuam úteis à calibração geral, mas não contam para esse gate.
Cada registro carrega `graph_version` e `protocol_version`; projeções consideram
somente a combinação vigente, impedindo que entrevistas de instrumentos diferentes
sejam somadas silenciosamente.

O serviço de inferência projeta sinais versionados do catálogo em uma ou mais folhas
da taxonomia. Essa projeção preserva o padrão de origem e permite efeitos cruzados
sem duplicar respostas. Cada folha calcula nível pela evidência ordinal independente,
confiança por pessoas, padrões, precisão e concordância, e cobertura pela quantidade
de padrões distintos; a classificação ignora folhas que ainda não
atingiram a cobertura mínima.

Na versão vigente, cada sinal do próprio catálogo contém obrigatoriamente as folhas
afetadas, a camada de evidência e o tipo de restrição. O catálogo não completa esses
campos por regex ou pelo nome do padrão. A inferência não possui leitura ou backfill
para formatos históricos.

`auditInstrumentVersion` compõe a auditoria editorial com uma linha de base
determinística da versão publicada. `npm run audit:instrument` expõe percursos e
duração típica por perspectiva, distribuição de tipos de nó, tamanho do tronco
comum, variantes, probes causais, saídas de visibilidade e dívida dos fundamentos e
contratos de direção. Os cinco fixtures de lacuna — time full-cycle sem SRE,
segurança tardia, ambiente inseguro, parque desconhecido e ferramenta homologada
inutilizável — caracterizam trabalho futuro e não fabricam expectativa a partir do
recomendador.

`ObservedEvent`, no módulo `catalog`, é um value object de autoria para a próxima
versão do instrumento. Ele valida fatos ordenados, responsabilidade observável e
condição de revisão e rejeita narrativa abstrata. O tipo não é persistido nem
consumido pela inferência vigente e deliberadamente não possui causa, capacidade ou
pontuação.

`TeamClassification` encapsula a escala e a regra de elo limitante. O serviço de
inferência calcula classificações locais e aplica a menor classificação descendente
somente entre recortes já liberados pelas proteções de anonimato.

## Agregação hierárquica segura

Uma consulta recursiva calcula participantes concluídos em cada subárvore. O motor
só publica o recorte quando a unidade alcança o limiar e cada partição não vazia
(filhos e participantes diretamente associados) também alcança o mínimo. Se um
irmão pequeno permitir dedução por subtração, a cadeia relacionada é suprimida.

Findings por unidade não mostram contagem do padrão nem distribuição de opções.
Eles apresentam apenas padrões que atingiram a confiança mínima e a intervenção
correspondente.

## Links e proteção contra respostas repetidas

- O identificador público do projeto não autoriza responder.
- Cada convite usa um token criptograficamente aleatório de alta entropia.
- O banco guarda `hash(token)`, estado, validade e rodada; a URL contém o token.
- O consumo é atômico no SQLite para impedir duas conclusões concorrentes.
- Uma sessão pode retomar resposta parcial sem criar uma segunda participação.
- Convites concluídos não podem iniciar nova participação.
- Ao reabrir um convite concluído, a aplicação mostra somente que a participação já
  foi registrada; não recupera nem apresenta respostas.
- Tokens são removidos de logs, telemetria, referrers e páginas posteriores.
- Respostas e convites ficam logicamente separados e não são correlacionados nos
  relatórios administrativos.

Cookies, IP e fingerprint de navegador não serão usados como controle principal:
são frágeis, podem bloquear pessoas legítimas e criam riscos de privacidade. Como
defesa complementar, poderão existir rate limit e detecção agregada de abuso sem
compor qualquer inferência de capacidade.

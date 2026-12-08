# Modelo de domínio e módulos

## Conceitos principais

- **AssessmentTemplate:** versão publicável do instrumento.
- **Project:** espaço criado por um responsável para configurar, compartilhar e
  acompanhar uma aplicação do assessment para um time; na abertura exige
  `AssessmentReason` (motivo persistido em `assessment_reason`), que alimenta a
  citação do laudo ou a lacuna se a coluna estiver null/vazia, e os enums
  `TechnologySize`, `RegulatedSector` e `OrganizationStage` (colunas
  `technology_size`, `regulated_sector`, `organization_stage`), mais
  `ReportingLine`, `QuoteAuthor` e `RegulatedRule` (colunas `reporting_line`,
  `quote_author`, `regulated_rule`). Alimentam o contexto e a citação do laudo
  via `laudoContextFromOrgProfile` e `laudoComplaintFromAssessmentReason`, sem
  ligar a prontidão ou alvo. A regra do setor só é gravada quando o setor é
  regulado.
- **OrganizationUnit:** nó configurável de uma hierarquia, com tipo e nome locais;
  pode representar organização, tribo, cluster, time, squad ou outra estrutura.
- **Capability:** comportamento ou resultado que queremos compreender.
- **CapabilityReference:** rubrica versionada de alta performance para uma
  capacidade; define propósito, estágios 0–4 por comportamento e efeito, reação
  sob pressão, evidências, condições, regressões e limites. Práticas e famílias de
  ferramentas ficam separadas e não compõem pontuação nominal.
- **Scenario:** contexto apresentado ao respondente.
- **Question:** interação dentro de um cenário.
- **Option:** escolha com sinais e trade-offs, nunca uma “alternativa correta” nua.
- **Signal:** evidência positiva, negativa, ambígua ou de bloqueio.
- **InferenceRule:** combina sinais para sustentar uma hipótese com confiança.
- **AssessmentRun:** rodada de um template dentro de um projeto.
- **Invitation:** credencial individual, aleatória, com validade e uso controlado;
  autoriza uma participação sem precisar aparecer no relatório.
- **InvitationBatch:** agregado administrativo de convites de uma unidade, sem perfil
  imposto pelo criador;
  permite estados coletivos, revogação e uma reemissão sem identificar pessoas.
- **Participation:** sessão anônima associada a um convite, separada das respostas;
  pode guardar faixas `ProfessionalSeniority` e `CompanyTenure` (colunas
  `professional_seniority`, `company_tenure`) sem misturá-las ao
  `work_context_json`.
- **DataHandlingPolicy:** publicação versionada do que a entrevista promete sobre
  tratamento de dados (`version`, `title`, `sections[{heading,body}]`,
  `publicPath` `/dados`). Conteúdo canônico via `publishedDataHandlingPolicy`;
  a boas-vindas só mostra o link quando a publicação existe. Não grava aceite e
  não modela retenção operacional completa.
- **ProfessionalSeniority** / **CompanyTenure:** faixas anônimas do Stack2
  (4 labels de senioridade na profissão e 3 de tempo na empresa). Persistidas
  na participação, sem sinal em `assessment_signals`, sem efeito em índice,
  prontidão ou alvo, e sem exposição individual em superfícies admin/gestor.
  A entrevista SSR coleta o par no passo Contexto (após a perspectiva) via
  `recordSeniorityTenure`, com kicker `Sobre você · 2 de 2` e fieldsets lado a
  lado em `.interview-stack2`. Recortes no relatório por faixa ficam fora.
  A perspectiva (`respondent-context`) publica kicker CapsBold
  `Sobre você · 1 de 2` e não renderiza Stack2.
- **RespondentContext:** perspectiva, responsabilidades exercidas, autoridade,
  alcance, eventos observáveis e trilha de entrevista, com minimização de PII. O contexto seleciona
  arestas e não produz sinal de capacidade.
- **ObservedEvent:** contrato de autoria para a anamnese centrada em evento;
  preserva família, recência, gatilho, responsabilidade observável, autoridade,
  alcance, fatos ordenados e condição de revisão, sem carregar causa, capacidade,
  sinal ou pontuação. As cinco reconstruções iniciais já alteram o percurso publicado.
- **Profile:** lente configurável sobre responsabilidades, visibilidade e decisões;
  seleciona cenários, mas não cria uma escala de capacidade por cargo.
- **Response:** resposta bruta e metadados consentidos.
- **CapabilityFamily:** caminho de trabalho exigido pelo evento. Os cinco
  packs publicados são origem/promoção da versão, acesso em nuvem,
  incidente/reversão, cerimônia com efeito e clima/liderança. Não é marca
  e não vira eixo do radar.
- **Finding:** hipótese explicável, evidências, contradições e confiança;
  capacidade principal, efeitos por sistema e uma ação por contenção visível.
  Relatos opostos entre quem observou o mesmo evento são adoção desigual, não
  inconclusivo.
- **DiagnosticContext:** mecanismo de restrição, contenção, evidência faltante,
  impactos e severidade qualitativa associados ao finding.
- **DiagnosticSystem:** biblioteca versionada que distingue sintomas, hipóteses
  causais e amplificadores relacionados, sem substituir os padrões nem afirmar
  causa comum.
- **CausalAnalysis:** projeção pública da hipótese mais sustentada, alternativas,
  evidência favorável e contrária, lacuna, limitação e versão do conhecimento.
- **Recommendation:** experimento ou ação ligada a um finding e suas dependências.
- **AssessmentNode/Edge:** grafo versionado de cenários, perguntas, condições e
  encerramentos possíveis. Arestas podem declarar `reinforces` para amarrar um
  fato a hipótese já aberta em outro ramo.
- **ProblemPattern:** hipótese de problema ligada a sinais, impactos e bloqueios.
- **EvidenceFacet:** perspectiva de um perfil sobre uma capacidade compartilhada,
  usada para triangulação sem identificar o participante.
- **PilotLabel:** julgamento cego de causa por disciplina avaliadora, sem vínculo
  com participação, convite ou resposta.
- **DiagnosticSamplePlan:** plano versionado de amostra por gate (linguagem,
  unidade, comparação, diagnóstico organizacional, triangulação, calibração).
  Declara total de pessoas, distribuição por unidade e trilha, pilares observáveis
  e o que permanece não avaliado. Não trata quantidade de eixos como precisão.
- **OrganizationalAreaMap:** projeção de apresentação `organizational-areas-v2`
  sobre as 29 folhas. Quatro sistemas: Produto, Engenharia, Operação e
  Organização. Engenharia abre entrega, qualidade de software, arquitetura,
  plataforma e segurança. Organização reúne responsabilidade, governança,
  liderança, colaboração e aprendizado. O campo `band` aponta para esse
  sistema. Não reparenta `CapabilityTaxonomy` nem cria folha. Os capítulos
  do relatório executivo são essa mesma projeção — não uma segunda
  árvore “Desenvolvimento / Plataforma / Organização”. Sistema ou disciplina
  aparece se houver folha publicada ou finding. Abrir a área projeta
  `area-chapter-v1`: uma linha do recorte, dossiê da dor no nome
  local e todas as intersecções cujo finding do outro lado já foi
  publicado. Fundamento de incidente se lê sem o jargão da fonte.
  Rótulo de folha é
  substantivo. A página da disciplina publica uma linha do recorte,
  a dor daquele nível, o efeito distinto que essa dor gera acima,
  a ação e o teste.
- **PocSyntheticOrg:** organização sintética de 18 pessoas em duas unidades.
  Três bandas (opaco, reativo, adaptativo) e três contrastes de apresentação
  (fronteira de times; segurança distinta de governança; baixa prática de
  engenharia). O opaco atravessa Produto, Engenharia e Organização com o
  mesmo evento e nomes locais. Cada caso declara
  `lookFor` executivo. O contraste `engineering-practice` também declara
  `expect` machine-checkable (outcomeKinds, padrões obrigatórios/grupos OR,
  mínimo de padrões distintos, forbidden, divergência entre unidades e
  sistemas observados) para prova de domínio/inferência sem HTML. Valida
  coerência do produto e alimenta o deck em `/showcase`; não calibra o
  posterior nem substitui entrevista real. A coorte `runRealFlowCohort`
  percorre o mesmo expect pelo fluxo de produto (criar projeto → convites
  → claim → answer → report), sem chamar o seed sintético. Aceita
  `optionOverrides` opcional (`nodeId` → `optionId` global na coorte) para
  prova de sensibilidade sem alterar a política do caso.
- **RealFlowCohort:** orquestração de domínio que monta uma coorte completa
  só com APIs/serviços de produto sobre um `Database` temporário e reusa a
  política de opções do caso rotulado; prova o expect de
  `engineering-practice` sem wrapper do seed. Overrides por nó substituem
  a opção sintética quando presentes. O CLI `npm run simulate:cohort`
  expõe a mesma orquestração sem Playwright nem seed de showcase.
- **OrgArchetype:** lente de estrutura (`bureaucratic` | `digital-native`) e
  modo de entrega (`fixed-scope-batch` | `continuous-flow`) para simular
  tipos de organização sem calibrar o posterior. Ids canônicos:
  `bureaucratic-fixed-scope` (A) e `digital-native-continuous` (B). Cada
  arquétipo declara `expect` machine-checkable; `optionForArchetype` aplica
  política determinística (discriminadores em `team-pressure`,
  `ready-to-release`, `improvement-loop`); `runArchetypeCohort` percorre
  create → interview → report como `runRealFlowCohort`, sem seed sintético
  nem `SyntheticCaseId`. `OrgArchetypeLevel` (`junior` | `pleno` |
  `senior`) é lente opcional de observação/autoridade — não nota de
  maturidade: `junior` escolhe `cannot-observe` em
  `improvement-cause`, `blocked-cause` e `deployment-probe` quando a
  opção existe; `pleno`/`senior` e omitir `level` usam a prática do
  arquétipo; discriminadores A/B não mudam por nível. O mesmo CLI
  (`scripts/run-real-flow-cohort.ts`, alias `npm run simulate:archetype`)
  aceita `--archetype` e `--level` opcional; JSON com `archetypeId`
  (+ `level` se pedido), sem `caseId`/`overridesApplied`; exclusão
  mútua com `--case`/`--override`. A superfície
  `/showcase/archetypes` (seed `npm run showcase:archetypes`) apresenta
  A/B lado a lado sem misturar com o deck POC. Não confundir com
  `systemic-archetypes-v1` (hipótese de realimentação no laudo).
- **ItemReview:** entrevista cognitiva sobre um nó (compreensão, correspondência da
  interpretação, encaixe e sobreposição de alternativas, recuperação de um evento,
  termo confuso, viés de opção ouro, uso de “não observo”, reconhecimento da
  autonomia, utilidade e segurança da orientação e explicação do fundamento).
  Pode referenciar o contraste do showcase validado, sem carregar identidade,
  convite, participação ou resposta; essa referência alimenta somente cobertura
  e bloqueios da validação humana.
  A versão do grafo e a versão do protocolo são obrigatórias para não misturar
  coortes cognitivas de instrumentos diferentes.

## Módulos do monólito

1. `identity`: acesso e papéis.
2. `catalog`: capacidades, cenários, perguntas, versões e referências.
3. `assessments`: campanhas, participantes e aplicação do questionário.
4. `inference`: sinais, regras, confiança e geração de findings.
5. `reporting`: visualizações, divergências e recomendações.
6. `knowledge`: glossário, fontes, decisões e histórico do modelo.

Cada módulo será dono de suas regras e tabelas. Integrações internas passam por
interfaces de aplicação/eventos internos, mantendo um único deploy e um único
banco enquanto os limites continuam explícitos.

## Projeto, compartilhamento e participação única

O criador abre um `Project` e recebe um link de gestão protegido. Para responder,
há dois tipos diferentes de link:

- **link do projeto:** página de entrada e instruções; não concede uma participação;
- **link de convite:** token único criado para uma pessoa, válido para uma rodada e
  consumido ao iniciar/concluir conforme a política definida.

Um mesmo link público compartilhado com todos não impede respostas repetidas.
Portanto, cada participante recebe um convite diferente. O sistema armazena apenas
o hash do token, nunca o token em texto puro. Tokens devem ser aleatórios, expirar,
poder ser revogados e não aparecer em logs.

Para conciliar anonimato e prevenção de duplicidade, identidade de convite e
conteúdo das respostas ficam separados. O relatório sabe que um convite respondeu,
mas não expõe qual conjunto de respostas pertence a qual convite. O administrador
vê estados agregados como “emitido”, “iniciado” e “concluído”, não respostas por
participante.

Esse mecanismo impede reutilização acidental ou simples do mesmo convite, mas não
prova identidade humana. Garantias maiores exigiriam e-mail, SSO ou outro dado de
identidade, reduzindo anonimato. Essa escolha deve ser configurável e transparente.

Após concluir, o token passa a servir apenas para mostrar uma confirmação neutra.
Reabrir o mesmo link nunca exibe respostas, resultados, percurso ou alternativas
selecionadas e não permite iniciar novamente. A retomada só existe enquanto a
participação estiver incompleta.

Convites são emitidos em lotes. O criador vê unidade, quantidade e estado
do lote, nunca a relação entre link e resposta. Revogar afeta somente links ainda
não usados; participações iniciadas permanecem anônimas e válidas. Cada participante
escolhe uma perspectiva ampla na primeira etapa; essa resposta apenas roteia a
entrevista e não gera sinal de capacidade. Reemissão cria
novos segredos, ocorre no máximo uma vez por lote de origem e não recupera tokens.

## Requisitos de explicabilidade

Todo finding precisa informar:

- quais respostas e sinais o sustentam;
- quais sinais o contradizem;
- confiança e lacunas;
- contexto e bloqueios que alteram a interpretação;
- versão do template e da regra usada;
- capacidade principal e capacidades afetadas;
- mecanismo, contenção, autoridade decisória, impactos, severidade e evidência ainda faltante;
- estado da prescrição: pronta para experimento ou suspensa para investigação.
- hipóteses concorrentes, evidência favorável e contrária, limitação e versão da
  biblioteca causal, sem expor identificadores internos.
- ciclo sociotécnico somente quando decisão e consequência foram observadas,
  preservando incentivo, fronteira decisória, compensação, evidência contrária,
  lacuna, escopo e reforço como hipótese.
- direção técnica condicionada, com prática, técnica, habilitador, família de
  ferramenta opcional, pré-condições, limites, custo/risco e experimento como
  conceitos separados; ausência nominal não produz direção.
- `FindingNarrative`, projeção versionada que ordena a leitura sem alterar o
  finding: decisão, situação, valor só com evidência, recorte pela autoridade
  e teste no primeiro plano; fundamento e evidência sob demanda. Omite playbook em investigação e
  preserva força local e regressão de padrões virtuosos. `audienceAsk` projeta
  a mesma restrição para diretoria, gerência e tecnologia.

Recorrência e contenção são invariantes diferentes. A primeira informa onde o
padrão apareceu; a segunda informa onde a restrição pode ser removida. O domínio
classifica o portfólio por contenção — organizacional, compartilhado, local ou
indeterminado — e nunca promove um relato local por prevalência isolada.

`TransformationPortfolio` é uma projeção versionada dos mesmos findings, não um
segundo recomendador. Cada passo preserva padrão, contenção e autoridade e declara
fase, dependências, pré-condições, incompatibilidades, custo, risco,
reversibilidade e possível deslocamento de risco. Findings com prescrição
investigativa ficam em `conditioned`: o problema continua visível, mas não entra na
sequência até que mecanismo, contenção e autoridade sejam discriminados.

`AudienceReportProjector` produz `audience-report-v1` a partir dos mesmos findings
e do mesmo `TransformationPortfolio`. A projeção organizacional separa decisões e
restrições compartilhadas; a técnica seleciona restrições sistêmicas; a local
separa ação própria, restrição recebida e escalada; a especialista preserva o
contrato completo. A visão por público (`projectAudienceReadings`) reescreve o
mesmo achado para a direção e para o time, com papéis e sem meta de bônus.
Projeções carregam referências sem criar uma nova identidade de
problema ou uma regra alternativa de recomendação.

`projectFrontInventory` produz `front-inventory-v1`: uma linha por frente
de apresentação, com mecanismo, suporte coletivo ainda provisório e ação da
contenção. O briefing de política no recorte de medo e o fork de desenho
organizacional saem do mesmo catálogo de família, sem nomear pessoa.

# Evoluções futuras

## Decisões adiadas após o primeiro corte

- autenticação do criador, recuperação de acesso e eventual SSO;
- política definitiva de retenção e exclusão de respostas;
- configuração do limiar de anonimato sem permitir redução insegura;
- editor administrativo ou continuidade da autoria por arquivos versionados;
- envio de convites por e-mail/identidade versus distribuição manual;
- proteção contra ataques de interseção em futuros filtros combináveis por perfil,
  tempo ou outras dimensões; a hierarquia simples já usa supressão por partição;
- política para texto livre, que permanece fora do primeiro corte;

A sequência pós-auditoria (higiene, três estados observacionais, conteúdo
aplicável, piloto, ciclo de transformação) está no
[`instrument-evolution-plan.md`](instrument-evolution-plan.md). Os itens abaixo
permanecem como hipóteses não sequenciadas ou de plataforma e pesquisa.

## Instrumento e experiência

- simulações com consequências visíveis e ramificações com múltiplos checkpoints;
- banco de cenários por papel, contexto, tamanho e tipo de organização;
- alinhar rótulos das folhas e classes de solução ao vocabulário que Continuous
  Delivery, Team Topologies, SRE, DDD, Lean e Well-Architected realmente
  propagam (tronco, paved path, SLO, bounded context, custo de atraso), sem
  transformar a entrevista em prova de jargão; hipótese, ainda não compromisso;
- validar a linguagem dos ramos de dados, design, arquitetura e segurança com cada
  disciplina antes de aplicar o instrumento em organização real;
- modo facilitado para workshops, além da coleta individual;
- entrevistas qualitativas associadas a uma campanha;
- aprofundar folhas que ainda possuam apenas o mínimo publicável de dois padrões,
  guiado por poder discriminativo e calibração empírica;
- editor visual do grafo com simulação de percursos e validação antes de publicar;
- versões multilíngues revisadas semanticamente, não apenas traduzidas;
- acessibilidade validada com usuários e tecnologias assistivas;
- feedback ao respondente sem revelar alternativas supostamente “certas”;
- o aceite formal do termo de uso antes de liberar convites; motivo, porte,
  regulação e estágio já persistem; hipótese, ainda não compromisso — a tela
  informa o pacto, não grava aceite e não trava os convites;
- fechar os restos visuais do protótipo: gráfico semanal de exemplo,
  SSR de senioridade/tempo na entrevista e aceite formal; hipótese, ainda
  não compromisso — o domínio das faixas Stack2 já persiste; o que já
  entrou está no [`plano de paridade visual`](visual-parity-plan.md).

## Modelo de inferência

- hipótese ainda não comprometida: no recorte global, qualquer gap de perspectiva
  força desfecho “discriminar”. Validar no piloto se isso esconde um experimento
  já isolado no limitador ou se triangular a divergência deve mesmo preceder a
  correção;
- saturação de evidência por tamanho da organização, quantidade de produtos e
  geografia, além dos gates vigentes de 8/10/18/45/50–100;
- executar o
  [`roadmap de piloto`](probabilistic-inference-roadmap.md) com entrevistas e
  rótulos reais; o gate e as métricas já estão no produto;
- análise longitudinal para identificar mudança sustentada;
- benchmarks apenas com amostras comparáveis e proteção contra ranking simplista;
- revisão humana e contestação de findings;
- detecção de questões com baixo poder discriminativo ou viés por grupo/contexto.
- hipótese ainda não comprometida: validar com casos rotulados se as frentes
  diagnósticas explícitas agrupam padrões que realmente pedem decisão coordenada;
  até lá, a aproximação por capacidade permanece apenas organização de leitura.
- hipótese ainda não comprometida: comparar famílias observacionais pré-declaradas
  (por exemplo, construção, produto e habilitação) quando perfis raros não atingirem
  cinco respostas individualmente. Validar utilidade e risco de reidentificação antes
  de substituir ou complementar a triangulação por perfil.

## Pilares e referências

- aprofundar cada ramo com subcapacidades navegáveis somente quando houver sinais
  independentes, sem transformar práticas, frameworks ou ferramentas em nota; a
  taxonomia executiva de oito pilares e a prontidão de solução já são vigentes;
- calibrar empiricamente o mínimo vigente de dois padrões independentes por folha;
- aprofundar DORA sem reduzir o diagnóstico às quatro métricas;
- incorporar as cinco métricas DORA vigentes como resultados por aplicação/serviço,
  sem derivar categoria DORA apenas de respostas comportamentais;
- SRE: SLOs, error budgets, incidentes, toil, capacidade e aprendizado;
- Well-Architected e cloud: trade-offs, resiliência, custo, segurança e operação;
- separar eficiência de performance, custo e sustentabilidade em folhas próprias
  quando cada uma possuir sinais comportamentais independentes suficientes;
- DDD e arquitetura evolutiva: aprofundar fitness functions e mais de um limite
  visível na mesma jornada, sem perguntar o nome do modelo;
- Team Topologies: aprofundar modos de interação além da espera entre dois grupos
  e da carga cognitiva já observadas;
- Tuckman e dinâmica de times sem transformar estágios em classificação rígida;
- TOGAF e governança adaptativa, observando tempo de decisão e valor dos controles;
- segurança de software: aprofundar supply chain e resposta a vulnerabilidades além
  do achado em mudança comum já observado;
- produto, discovery, experimentação e conexão entre resultados técnicos e cliente;
- sustentabilidade, FinOps e eficiência de recursos quando forem relevantes.

## IA como objeto avaliado

Este tópico trata de comportamentos da organização avaliada. Não descreve o motor
de inferência do produto.

- onde IA participa de discovery, código, revisão, testes, operação e incidentes;
- qualidade da supervisão, rastreabilidade e validação de saídas;
- impacto em lead time, retrabalho, risco, aprendizagem e concentração de conhecimento;
- políticas de dados, propriedade intelectual, acesso e modelos autorizados;
- diferença entre adoção nominal de IA e melhoria observável de capacidade;
- risco de automação ampliar gargalos ou enfraquecer entendimento do sistema.
- criar nós de contexto sem pontuação e deep dives comportamentais sobre uso real,
  revisão, autonomia, aprendizagem, segurança de dados e consequências da IA;

## Relatórios e recomendações

- ampliar os experimentos vigentes com custo, dependências, riscos,
  incompatibilidades de contexto e reversibilidade específicos por intervenção;
- persistir a versão do recomendador e todos os candidatos considerados, além dos
  fatores já apresentados na justificativa, sem armazenar identificação individual;
- calibrar a classificação por elo limitante e a relação entre sinais cruzados,
  cobertura e confiança sem convertê-la em ranking de times;
- aprofundar a cadeia de evidências vigente até as perguntas agregadas sem permitir
  inferência de participantes;
- exportação controlada e relatórios para públicos com diferentes níveis de detalhe;
- acompanhamento de ações sem transformar o assessment em ferramenta punitiva.

## Plataforma e integrações

- editor administrativo com revisão e publicação de templates;
- importação opcional de evidências de CI/CD, incidentes e observabilidade;
- integração com provedores de identidade sem comprometer anonimato analítico;
- canais de distribuição de convites, códigos de acesso e recuperação segura;
- políticas configuráveis de convite: uso único, retomada, expiração e reemissão;
- múltiplas organizações e isolamento de dados;
- importação configurável de hierarquias organizacionais;
- PostgreSQL quando concorrência, escala ou operação justificarem a migração;
- trilha de auditoria, retenção configurável e exclusão de dados;
- ampliar a API administrativa do MVP para uma API pública versionada e webhooks
  com escopos mínimos;
- execução on-premises para organizações com restrições regulatórias.

## Pesquisa e governança do próprio modelo

- conselho/revisão multidisciplinar das perguntas e inferências;
- registro de fontes, versões e grau de evidência de cada capacidade;
- testes com diferentes funções, culturas e níveis hierárquicos;
- processo de depreciação de perguntas e regras;
- documentação de incidentes de interpretação e correções do instrumento;
- política explícita contra uso para avaliação individual de desempenho.

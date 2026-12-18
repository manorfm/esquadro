import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAUSE_AGAINST_GAP, projectFichaCauses } from '../src/modules/inference/domain/diagnostic-report.js';
import { projectFichaClose, projectHowItIs, projectNodeDefinition, projectPreserve, projectReportedReadings } from '../src/modules/inference/domain/ficha-node.js';
import { renderNodeCard } from '../src/modules/projects/diagnostic-report-view.js';

const analysis = {
  knowledgeVersion: 'causal-catalog-v11',
  hypothesis: 'A espera nasce na aprovação.',
  alternatives: ['Outra causa sem lado próprio.'],
  evidenceFor: ['O lote espera a fila de aprovação.'],
  evidenceAgainst: ['Um lote seguiu sem essa fila.'],
  missingEvidence: 'Falta o tempo de espera.',
  limitations: 'Não autoriza ampliar a solução.',
};

test('até três causas, da mais à menos sustentada, com a favor e contra publicados', () => {
  const causes = projectFichaCauses([
    { pattern: 'baixa', cause: 'Causa fraca.', confidence: 0.55, causalAnalysis: { ...analysis, evidenceFor: ['A favor da fraca.'], evidenceAgainst: [] } },
    { pattern: 'forte', cause: 'Causa forte.', confidence: 0.92, causalAnalysis: analysis },
    { pattern: 'media', cause: 'Causa moderada.', confidence: 0.74, causalAnalysis: { ...analysis, evidenceFor: ['id-interno', 'A favor da moderada.'], evidenceAgainst: ['Contra a moderada.'] } },
    { pattern: 'quarta', cause: 'Causa que não cabe.', confidence: 0.95, causalAnalysis: analysis },
    { pattern: 'fora', cause: 'Causa abaixo do limiar.', confidence: 0.49, causalAnalysis: analysis },
    { pattern: 'vazia', cause: '  ', confidence: 0.99, causalAnalysis: analysis },
  ]);

  assert.deepEqual(causes.map((item) => item.cause), ['Causa que não cabe.', 'Causa forte.', 'Causa moderada.']);
  assert.deepEqual(causes.map((item) => item.support), ['Sustentação forte', 'Sustentação forte', 'Sustentação moderada']);
  assert.deepEqual(causes[1]?.favor, ['O lote espera a fila de aprovação.']);
  assert.deepEqual(causes[1]?.against, ['Um lote seguiu sem essa fila.']);
  assert.deepEqual(causes[2]?.favor, ['A favor da moderada.']);
  assert.deepEqual(causes[2]?.against, ['Contra a moderada.']);
  assert.equal(causes.some((item) => item.cause.includes('Outra causa')), false);
  assert.deepEqual(projectFichaCauses([{ pattern: 'baixa', cause: 'Causa fraca.', confidence: 0.5, causalAnalysis: { ...analysis, evidenceFor: [], evidenceAgainst: [] } }]).map((item) => item.support), ['Hipótese a verificar']);
});

test('a ficha mostra as causas publicadas e a lacuna quando nenhuma passa', () => {
  const causes = projectFichaCauses([
    { pattern: 'forte', cause: 'A espera nasce na aprovação.', confidence: 0.91, causalAnalysis: analysis },
    { pattern: 'media', cause: 'O limite não cabe no time.', confidence: 0.7, causalAnalysis: { ...analysis, evidenceFor: [], evidenceAgainst: [] } },
  ]);
  const card = (items: typeof causes) => renderNodeCard({
    title: 'Fluxo de trabalho',
    trail: [],
    definition: projectNodeDefinition('work-management'),
    how: projectHowItIs({}),
    reported: projectReportedReadings({ capabilityIds: ['work-management'], minimum: 5, samples: [], units: [] }),
    preserve: projectPreserve('correct'),
    close: projectFichaClose({ cause: 'Esta frase única não substitui a lista.' }),
    causes: items,
  });
  const html = card(causes);
  const section = html.slice(html.indexOf('Por que provavelmente acontece'), html.indexOf('Onde se resolve'));
  assert.match(section, /class="ficha-causes"/);
  assert.match(section, /A espera nasce na aprovação\./);
  assert.match(section, /Sustentação forte/);
  assert.match(section, /A favor/);
  assert.match(section, /O lote espera a fila de aprovação\./);
  assert.match(section, /Contra/);
  assert.match(section, /Um lote seguiu sem essa fila\./);
  assert.match(section, /O limite não cabe no time\./);
  assert.match(section, /Hipótese a verificar|Sustentação moderada/);
  assert.match(section, new RegExp(CAUSE_AGAINST_GAP.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(section, /Esta frase única não substitui a lista|id-interno|Outra causa/);

  const quiet = card([]);
  const quietSection = quiet.slice(quiet.indexOf('Por que provavelmente acontece'), quiet.indexOf('Onde se resolve'));
  assert.match(quietSection, /Ainda não há causa publicada/);
  assert.doesNotMatch(quietSection, /ficha-causes|A favor|Contra/);
});

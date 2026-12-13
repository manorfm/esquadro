import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matureBehaviors, MATURE_BEHAVIOR_HEADING } from '../src/modules/inference/domain/capability-reference.js';
import { projectFichaClose, projectHowItIs, projectNodeDefinition, projectPreserve, projectReportedReadings } from '../src/modules/inference/domain/ficha-node.js';
import { OrganizationalAreaProjector, projectFichaTrail } from '../src/modules/inference/domain/organizational-areas.js';
import { renderNodeCard } from '../src/modules/projects/diagnostic-report-view.js';

test('a lista madura é o estágio adaptativo publicado, não a prática compatível', () => {
  assert.equal(MATURE_BEHAVIOR_HEADING, 'Como uma organização madura se comporta aqui');
  assert.deepEqual(matureBehaviors('work-management'), [
    'Feedback sobre tempo de fluxo, espera, retrabalho, bloqueios e resultado modifica continuamente limites, políticas e capacidade.',
    'O sistema conclui valor com sustentabilidade e remove causas recorrentes sem deslocar fila ou risco para outra etapa.',
    'Sob pressão, exceções permanecem observáveis e seu efeito ajusta o fluxo antes do próximo caso equivalente.',
  ]);
  assert.equal(matureBehaviors('delivery'), undefined);
});

test('a ficha lista o comportamento maduro fora de como está e omite quando não há referência', () => {
  const map = OrganizationalAreaProjector.empty();
  const card = {
    title: 'Fluxo de trabalho',
    trail: projectFichaTrail({
      map,
      capabilityId: 'work-management',
      capabilityLabel: 'Fluxo de trabalho',
      mapHref: '/report/map',
      areaBase: '/areas',
    }),
    definition: projectNodeDefinition('work-management'),
    how: projectHowItIs({}),
    reported: projectReportedReadings({ capabilityIds: ['work-management'], minimum: 5, samples: [], units: [] }),
    preserve: projectPreserve('correct'),
    close: projectFichaClose({}),
  };
  const behaviors = matureBehaviors('work-management');
  assert.ok(behaviors);
  const html = renderNodeCard({ ...card, mature: behaviors });
  const mature = html.slice(html.indexOf('ficha-mature'), html.indexOf('Como está'));
  assert.match(mature, /Como uma organização madura se comporta aqui/);
  assert.match(mature, /Feedback sobre tempo de fluxo/);
  assert.match(mature, /conclui valor com sustentabilidade/);
  assert.match(mature, /exceções permanecem observáveis/);
  assert.doesNotMatch(mature, /Gestão de fluxo com limites de trabalho/);
  assert.doesNotMatch(html.slice(html.indexOf('Como está')), /Como uma organização madura se comporta aqui/);

  const quiet = renderNodeCard(card);
  assert.doesNotMatch(quiet, /ficha-mature|Como uma organização madura se comporta aqui/);
});

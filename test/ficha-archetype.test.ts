import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectFichaArchetype, type FichaArchetype } from '../src/modules/inference/domain/systemic-archetypes.js';
import { projectFichaClose, projectHowItIs, projectNodeDefinition, projectPreserve, projectReportedReadings } from '../src/modules/inference/domain/ficha-node.js';
import { renderNodeCard } from '../src/modules/projects/diagnostic-report-view.js';

test('o arquétipo da ficha só sai com dois elos e usa o primeiro da biblioteca', () => {
  assert.equal(projectFichaArchetype(['controle-sem-feedback']), undefined);
  const match = projectFichaArchetype(['controle-sem-feedback', 'integracao-tardia', 'seguranca-tardia', 'aprovacao-sem-evidencia-decisoria']);
  assert.deepEqual(match, {
    label: 'Consertos que falham',
    structure: 'A correção rápida gera efeito colateral que piora o problema.',
    prognosisWithoutTreatment: 'O controle cresce e o problema também.',
  });
});

test('a ficha mostra o nome, a estrutura e o prognóstico publicados', () => {
  const archetype = projectFichaArchetype(['controle-sem-feedback', 'integracao-tardia']);
  assert.ok(archetype);
  const card = (item: FichaArchetype | undefined) => renderNodeCard({
    title: 'Fluxo de trabalho',
    trail: [],
    definition: projectNodeDefinition('work-management'),
    how: projectHowItIs({}),
    reported: projectReportedReadings({ capabilityIds: ['work-management'], minimum: 5, samples: [], units: [] }),
    preserve: projectPreserve('correct'),
    close: projectFichaClose({}),
    ...(item ? { archetype: item } : {}),
  });
  const html = card(archetype);
  const section = html.slice(html.indexOf('Por que provavelmente acontece'), html.indexOf('Onde se resolve'));
  assert.match(section, /class="ficha-archetype"/);
  assert.match(section, /Arquétipo \(padrão provável\): Consertos que falham\./);
  assert.match(section, /A correção rápida gera efeito colateral que piora o problema\./);
  assert.match(section, /Sem tratamento: O controle cresce e o problema também\./);
  assert.doesNotMatch(section, /alivia no curto prazo|com atraso|travado por processo/);

  const quiet = card(undefined);
  const quietSection = quiet.slice(quiet.indexOf('Por que provavelmente acontece'), quiet.indexOf('Onde se resolve'));
  assert.doesNotMatch(quietSection, /ficha-archetype|Consertos que falham/);
});

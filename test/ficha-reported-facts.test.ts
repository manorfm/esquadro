import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectReportedFacts } from '../src/modules/inference/domain/finding-narrative.js';
import { projectFichaClose, projectHowItIs, projectNodeDefinition, projectPreserve, type ReportedReadings } from '../src/modules/inference/domain/ficha-node.js';
import { renderNodeCard } from '../src/modules/projects/diagnostic-report-view.js';

const evidence = {
  supportingParticipants: 4,
  applicablePopulation: 8,
  contradictingParticipants: 0,
  patterns: ['espera'],
  layers: ['practice'],
  profiles: ['management'],
};

test('o fato só sai quando há relatos, grupo e evento publicados', () => {
  assert.deepEqual(projectReportedFacts([{
    title: 'A espera se repete',
    recommendationEvidence: evidence,
  }]), [{ reports: 4, applicable: 8, group: 'Gestão', event: 'A espera se repete' }]);

  assert.deepEqual(projectReportedFacts([{
    title: 'A espera se repete',
    recommendationEvidence: { ...evidence, profiles: ['management', 'engineering'] },
  }]).map((fact) => fact.group), ['Gestão · Engenharia']);

  assert.deepEqual(projectReportedFacts([
    { title: 'A espera se repete' },
    { title: 'A espera se repete', recommendationEvidence: { ...evidence, supportingParticipants: 9 } },
    { title: 'A espera se repete', recommendationEvidence: { ...evidence, applicablePopulation: 0 } },
    { title: '  ', recommendationEvidence: evidence },
    { title: 'A espera se repete', recommendationEvidence: { ...evidence, profiles: ['cto'] } },
  ]), []);
});

test('a ficha escreve k de n relatos com a fonte e não inventa a conta', () => {
  const readings: ReportedReadings = {
    perspectives: [],
    units: [],
    withheld: [],
    gap: 'Ainda não há relato publicado neste nó.',
    facts: [{ reports: 4, applicable: 8, group: 'Gestão', event: 'A espera se repete' }],
  };
  const html = renderNodeCard({
    title: 'Fluxo de trabalho',
    trail: [],
    definition: projectNodeDefinition('work-management'),
    how: projectHowItIs({}),
    reported: readings,
    preserve: projectPreserve('correct'),
    close: projectFichaClose({}),
  });
  const section = html.slice(html.indexOf('O que as pessoas relataram'), html.indexOf('Por que provavelmente acontece'));
  assert.match(section, /class="ficha-reported-facts"/);
  assert.match(section, /4 de 8 relatos/);
  assert.match(section, /Gestão, no evento A espera se repete/);
  assert.doesNotMatch(section, /Em 4 de 8 relatos|Ainda não há relato publicado/);

  const quiet = renderNodeCard({
    title: 'Fluxo de trabalho',
    trail: [],
    definition: projectNodeDefinition('work-management'),
    how: projectHowItIs({}),
    reported: { perspectives: [], units: [], withheld: [], gap: 'Ainda não há relato publicado neste nó.' },
    preserve: projectPreserve('correct'),
    close: projectFichaClose({}),
  });
  assert.doesNotMatch(quiet, /ficha-reported-facts|de \d+ relatos/);
  assert.match(quiet, /Ainda não há relato publicado neste nó/);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fichaTrend, FIRST_MEASUREMENT } from '../src/modules/inference/domain/reading-history.js';
import { projectFichaClose, projectHowItIs, projectNodeDefinition, projectPreserve, projectReportedReadings } from '../src/modules/inference/domain/ficha-node.js';
import { OrganizationalAreaProjector, projectFichaTrail } from '../src/modules/inference/domain/organizational-areas.js';
import { renderNodeCard } from '../src/modules/projects/diagnostic-report-view.js';

test('sem série anterior a tendência diz que é a primeira medição', () => {
  assert.equal(FIRST_MEASUREMENT, 'É a primeira medição.');
  assert.equal(fichaTrend({ capabilityId: 'work-management', readings: [] }), FIRST_MEASUREMENT);
  assert.equal(fichaTrend({
    capabilityId: 'work-management',
    readings: [{ context: { capabilities: [{ id: 'continuous-integration' }] } }],
  }), FIRST_MEASUREMENT);
  assert.equal(fichaTrend({
    capabilityId: 'work-management',
    readings: [{}, { context: { capabilities: [{ id: 'work-management' }] } }],
  }), undefined);
});

test('a ficha mostra a tendência só quando não há série anterior', () => {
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
  const first = renderNodeCard({ ...card, trend: FIRST_MEASUREMENT });
  assert.match(first, /class="ficha-trend"/);
  assert.match(first, /É a primeira medição/);
  const later = renderNodeCard(card);
  assert.doesNotMatch(later, /ficha-trend|É a primeira medição/);
});

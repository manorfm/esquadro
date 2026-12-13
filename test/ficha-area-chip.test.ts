import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectFichaClose, projectHowItIs, projectNodeDefinition, projectPreserve, projectReportedReadings } from '../src/modules/inference/domain/ficha-node.js';
import { OrganizationalAreaProjector, projectFichaArea, projectFichaTrail } from '../src/modules/inference/domain/organizational-areas.js';
import { renderNodeCard } from '../src/modules/projects/diagnostic-report-view.js';

const map = OrganizationalAreaProjector.empty();

test('o chip da ficha é o sistema que contém o nó, não o domínio', () => {
  assert.deepEqual(projectFichaArea({ map, capabilityId: 'continuous-integration' }), { id: 'engineering', label: 'Engenharia' });
  assert.deepEqual(projectFichaArea({ map, capabilityId: 'delivery' }), { id: 'engineering', label: 'Engenharia' });
  assert.equal(projectFichaArea({ map, capabilityId: 'nao-existe' }), undefined);
});

test('a ficha mostra o chip da área e omite quando o nó não está no mapa', () => {
  const area = projectFichaArea({ map, capabilityId: 'continuous-integration' });
  assert.ok(area);
  const html = renderNodeCard({
    title: 'Integração contínua',
    trail: projectFichaTrail({
      map,
      capabilityId: 'continuous-integration',
      capabilityLabel: 'Integração contínua',
      mapHref: '/report/map',
      areaBase: '/areas',
    }),
    area,
    definition: projectNodeDefinition('continuous-integration'),
    how: projectHowItIs({}),
    reported: projectReportedReadings({ capabilityIds: ['continuous-integration'], minimum: 5, samples: [], units: [] }),
    preserve: projectPreserve('correct'),
    close: projectFichaClose({}),
  });
  assert.match(html, /class="ficha-area-chip"/);
  assert.match(html, /Engenharia/);
  assert.doesNotMatch(html, /ficha-area-chip[^<]*Entrega/);
  assert.doesNotMatch(html, /Orbital|\b13%\b|\b24%/);

  const quiet = renderNodeCard({
    title: 'Integração contínua',
    trail: projectFichaTrail({
      map,
      capabilityId: 'continuous-integration',
      capabilityLabel: 'Integração contínua',
      mapHref: '/report/map',
      areaBase: '/areas',
    }),
    definition: projectNodeDefinition('continuous-integration'),
    how: projectHowItIs({}),
    reported: projectReportedReadings({ capabilityIds: ['continuous-integration'], minimum: 5, samples: [], units: [] }),
    preserve: projectPreserve('correct'),
    close: projectFichaClose({}),
  });
  assert.doesNotMatch(quiet, /ficha-area-chip/);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  projectEngineeringDomains,
  projectMapOverview,
  projectMapRadars,
  type MapOverview,
} from '../src/modules/inference/domain/map-matrix.js';
import { OrganizationalAreaProjector } from '../src/modules/inference/domain/organizational-areas.js';
import { renderMapPage } from '../src/modules/projects/diagnostic-report-view.js';

const map = OrganizationalAreaProjector.empty();

const gapOverview: MapOverview = {
  lead: 'Ainda não há achado publicado para localizar o problema no mapa.',
  technology: { published: false, gap: 'Menos de 5 respondentes neste recorte.' },
  systems: map.systems.map((system) => ({
    id: system.id,
    label: system.label,
    status: 'entrevista não atravessou',
    gap: 'Sem índice publicado neste sistema.',
  })),
  method: 'Sistemas na ordem do modelo, não por resultado.',
  notice: 'Este diagnóstico descreve o sistema de trabalho. Não use para avaliar pessoas.',
};

function page(overview: MapOverview): string {
  return renderMapPage({
    map,
    cut: 'cap',
    areaBase: '/areas',
    capabilityBase: '/capabilities',
    overview,
    engineeringDomains: projectEngineeringDomains({ map }),
    mapRadars: projectMapRadars({ map }),
  });
}

test('o sistema do achado fica aberto e os outros não ganham a marca', () => {
  const overview = projectMapOverview({
    map,
    findings: [{ path: 'Engenharia › Entrega › Fluxo de trabalho', title: 'Espera' }],
  });
  assert.equal(overview.openSystem?.id, 'engineering');
  assert.equal(overview.openSystem?.label, 'Engenharia');

  const unknown = projectMapOverview({
    map,
    findings: [{ path: 'Entrega › Fluxo', title: 'Fora de sistema' }],
  });
  assert.equal(unknown.openSystem, undefined);

  const none = projectMapOverview({ map, findings: [] });
  assert.equal(none.openSystem, undefined);
});

test('a trilha mostra Tecnologia e o sistema aberto, com a marca só nele', () => {
  const overview = projectMapOverview({
    map,
    findings: [{ path: 'Engenharia › Entrega', title: 'Espera' }],
  });
  const html = page(overview);
  const trail = html.match(/class="map-trail"[\s\S]*?<\/nav>/)?.[0] ?? '';
  assert.match(trail, /Tecnologia/);
  assert.match(trail, /Engenharia/);
  assert.doesNotMatch(trail, /aberto/);
  const systems = html.match(/class="map-overview-systems"[\s\S]*?<\/div>/)?.[0] ?? '';
  assert.equal([...systems.matchAll(/data-open="true"/g)].length, 1);
  assert.match(systems, /Engenharia <span class="map-open-mark">aberto<\/span>/);
  assert.doesNotMatch(systems, /Produto <span class="map-open-mark">/);
  const tiles = html.match(/class="area-map"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.match(tiles, /data-area="engineering"[^>]*data-open="true"/);
  assert.doesNotMatch(tiles, /data-area="product"[^>]*data-open="true"/);

  const closed = page(gapOverview);
  assert.match(closed, /class="map-trail"/);
  assert.match(closed, /Tecnologia/);
  assert.doesNotMatch(closed, /map-open-mark|data-open="true"/);
  assert.doesNotMatch(html, /Orbital|\b13%\b|\b24%/);
});

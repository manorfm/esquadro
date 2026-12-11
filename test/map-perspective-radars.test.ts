import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectEngineeringDomains, projectMapRadars, projectPerspectiveMatrix, type MapOverview } from '../src/modules/inference/domain/map-matrix.js';
import { OrganizationalAreaProjector } from '../src/modules/inference/domain/organizational-areas.js';
import { renderMapPage } from '../src/modules/projects/diagnostic-report-view.js';

const columns = [
  { id: 'flow', label: 'Fluxo', leafIds: ['work-management'] },
  { id: 'delivery', label: 'Entrega', leafIds: ['release-feedback'] },
  { id: 'ops', label: 'Operação', leafIds: ['incident-management'] },
  { id: 'learn', label: 'Aprendizado', leafIds: ['organizational-learning'] },
];

const samples = [
  {
    label: 'Gestão',
    completed: 6,
    readings: [
      { capabilityId: 'work-management', signals: 4, mean: 1.2, index: 70 },
      { capabilityId: 'release-feedback', signals: 4, mean: 0.2, index: 40 },
      { capabilityId: 'incident-management', signals: 3, mean: 0, index: 50 },
      { capabilityId: 'organizational-learning', signals: 2, mean: 1.4 },
    ],
  },
  {
    label: 'Engenharia',
    completed: 8,
    readings: [
      { capabilityId: 'work-management', signals: 4, mean: -0.4, index: 70 },
      { capabilityId: 'release-feedback', signals: 4, mean: -1.1, index: 18 },
      { capabilityId: 'incident-management', signals: 3, mean: 0, index: 50 },
      { capabilityId: 'organizational-learning', signals: 3, mean: 0, index: 44 },
    ],
  },
  {
    label: 'Dados',
    completed: 3,
    readings: [
      { capabilityId: 'work-management', signals: 2, mean: 0, index: 10 },
    ],
  },
];

const emptyMap = OrganizationalAreaProjector.empty();
const gapOverview: MapOverview = {
  lead: 'Ainda não há achado publicado para localizar o problema no mapa.',
  technology: { published: false, gap: 'Menos de 5 respondentes neste recorte.' },
  systems: [],
  method: 'Sistemas na ordem do modelo, não por resultado.',
  notice: 'Este diagnóstico descreve o sistema de trabalho. Não use para avaliar pessoas.',
};

test('radar por perspectiva usa a ordem da matriz e não transforma média em índice', () => {
  const matrix = projectPerspectiveMatrix({ minimum: 5, columns, samples });
  assert.equal(matrix.radars?.length, 2);
  assert.deepEqual(matrix.radars?.map((radar) => radar.label), ['Gestão', 'Engenharia']);
  assert.deepEqual(matrix.radars?.[0]?.axes.map((axis) => axis.label), ['Fluxo', 'Entrega', 'Operação', 'Aprendizado']);
  const learn = matrix.radars?.[0]?.axes.find((axis) => axis.id === 'learn');
  assert.equal(learn?.state, 'unevaluated');
  assert.equal(learn && 'index' in learn ? learn.index : undefined, undefined);
  assert.equal(matrix.overlay?.distancePoints, 22);
  assert.equal(matrix.overlay?.columnLabel, 'Entrega');
  assert.equal(matrix.overlay?.higher.label, 'Gestão');
  assert.equal(matrix.overlay?.lower.label, 'Engenharia');
  assert.equal(matrix.radars?.some((radar) => radar.label === 'Dados'), false);
});

test('corte por perspectiva desenha um radar por perfil e sobrepõe os dois que mais divergem', () => {
  const perspectives = projectPerspectiveMatrix({ minimum: 5, columns, samples });
  const html = renderMapPage({
    map: emptyMap,
    cut: 'per',
    areaBase: '/areas',
    capabilityBase: '/capabilities',
    overview: gapOverview,
    engineeringDomains: projectEngineeringDomains({ map: emptyMap }),
    mapRadars: projectMapRadars({ map: emptyMap }),
    perspectives,
  });
  const radars = html.match(/class="perspective-radars"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.match(radars, /class="[^"]*\bperspective-radar\b/);
  assert.equal([...radars.matchAll(/class="perspective-radar"/g)].length, 2);
  assert.match(radars, /Gestão/);
  assert.match(radars, /6 pessoas/);
  assert.match(radars, /Engenharia/);
  assert.match(radars, /8 pessoas/);
  assert.doesNotMatch(radars, /Dados/);
  assert.match(radars, /Aprendizado<tspan[^>]*>sem cobertura/);
  assert.match(radars, /radar-spoke-dotted/);
  assert.doesNotMatch(radars, />0%</);
  const overlay = html.match(/class="perspective-overlay"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.match(overlay, /Gestão \(6 pessoas\) e Engenharia \(8 pessoas\) divergem 22 pontos em Entrega/);
  assert.match(overlay, /radar-result-higher/);
  assert.match(overlay, /radar-result-lower/);
  assert.doesNotMatch(html, /Orbital|\b13%\b|\b24%/);
});

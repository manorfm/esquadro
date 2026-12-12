import assert from 'node:assert/strict';
import { test } from 'node:test';
import { disciplineColumns, projectEngineeringDomains, projectMapRadars, projectStructureMatrix, type MapOverview } from '../src/modules/inference/domain/map-matrix.js';
import { OrganizationalAreaProjector } from '../src/modules/inference/domain/organizational-areas.js';
import { renderMapPage } from '../src/modules/projects/diagnostic-report-view.js';

const emptyMap = OrganizationalAreaProjector.empty();
const columns = disciplineColumns(emptyMap);
const gapDomains = projectEngineeringDomains({ map: emptyMap });
const gapRadars = projectMapRadars({ map: emptyMap });

const gapOverview: MapOverview = {
  lead: 'Ainda não há achado publicado para localizar o problema no mapa.',
  technology: { published: false, gap: 'Menos de 5 respondentes neste recorte.' },
  systems: [
    { id: 'product', label: 'Produto', status: 'entrevista não atravessou', gap: 'Sem índice publicado neste sistema.' },
    { id: 'engineering', label: 'Engenharia', status: 'entrevista não atravessou', gap: 'Sem índice publicado neste sistema.' },
    { id: 'operations', label: 'Operação', status: 'entrevista não atravessou', gap: 'Sem índice publicado neste sistema.' },
    { id: 'organization', label: 'Organização', status: 'entrevista não atravessou', gap: 'Sem índice publicado neste sistema.' },
  ],
  method: 'Sistemas na ordem do modelo, não por resultado.',
  notice: 'Este diagnóstico descreve o sistema de trabalho. Não use para avaliar pessoas.',
};

test('unidade abaixo de 5 sobe ao pai e não ganha linha', () => {
  const matrix = projectStructureMatrix({
    minimum: 5,
    columns,
    units: [
      { path: 'Produto/Plataforma', completed: 3, capabilities: [{ id: 'work-management', coverage: 1, index: 41 }] },
      { path: 'Org/Gama', completed: 2, capabilities: [] },
      { path: 'Org/Engenharia/Nuvem', completed: 4, capabilities: [] },
      { path: 'Org/Delta', completed: 9, capabilities: [{ id: 'work-management', coverage: 1 }] },
      { path: 'Org/Vazio', completed: 0, capabilities: [] },
      { path: 'SemPai', completed: 2, capabilities: [] },
    ],
  });
  assert.deepEqual(matrix.rows.map((row) => row.label), ['Delta']);
  assert.deepEqual(matrix.rolledUp, [
    { label: 'Plataforma', parent: 'Produto', completed: 3 },
    { label: 'Gama', parent: 'Org', completed: 2 },
    { label: 'Nuvem', parent: 'Engenharia', completed: 4 },
  ]);
  assert.equal(matrix.withheld, 'As respostas entram no índice da área e não ganham linha.');
  assert.equal(JSON.stringify(matrix.rows).includes('41'), false);
});

test('a lista nomeia a unidade e o pai, e some quando ninguém subiu', () => {
  const structure = projectStructureMatrix({
    minimum: 5,
    columns,
    units: [
      { path: 'Org/Gama', completed: 2, capabilities: [] },
      { path: 'Org/Delta', completed: 5, capabilities: [{ id: 'work-management', coverage: 1 }] },
    ],
  });
  const html = renderMapPage({
    map: emptyMap,
    cut: 'est',
    areaBase: '/areas',
    capabilityBase: '/capabilities',
    overview: gapOverview,
    engineeringDomains: gapDomains,
    mapRadars: gapRadars,
    structure,
  });
  assert.match(html, /O que subiu de nível/);
  assert.match(html, /Gama, em Org/);
  assert.match(html, /As respostas entram no índice da área e não ganham linha/);
  assert.match(html, /Delta \(5\)/);
  assert.doesNotMatch(html, /Gama \(2\)/);
  assert.doesNotMatch(html, /Orbital|\b13%\b|\b24%/);

  const eligibleOnly = projectStructureMatrix({
    minimum: 5,
    columns,
    units: [{ path: 'Org/Delta', completed: 9, capabilities: [] }],
  });
  const quiet = renderMapPage({
    map: emptyMap,
    cut: 'est',
    areaBase: '/areas',
    capabilityBase: '/capabilities',
    overview: gapOverview,
    engineeringDomains: gapDomains,
    mapRadars: gapRadars,
    structure: eligibleOnly,
  });
  assert.doesNotMatch(quiet, /O que subiu de nível/);
  assert.doesNotMatch(quiet, /entram no índice da área/);

  const onlyRolled = renderMapPage({
    map: emptyMap,
    cut: 'est',
    areaBase: '/areas',
    capabilityBase: '/capabilities',
    overview: gapOverview,
    engineeringDomains: gapDomains,
    mapRadars: gapRadars,
    structure: projectStructureMatrix({
      minimum: 5,
      columns,
      units: [{ path: 'Org/Gama', completed: 2, capabilities: [] }],
    }),
  });
  assert.match(onlyRolled, /Gama, em Org/);
  assert.doesNotMatch(onlyRolled, /Nenhuma unidade com leitura publicada/);
});

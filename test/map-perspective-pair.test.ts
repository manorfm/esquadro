import assert from 'node:assert/strict';
import { test } from 'node:test';
import { disciplineColumns, projectEngineeringDomains, projectMapRadars, projectPerspectiveMatrix, type MapOverview } from '../src/modules/inference/domain/map-matrix.js';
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

function page(samples: Parameters<typeof projectPerspectiveMatrix>[0]['samples']): string {
  return renderMapPage({
    map: emptyMap,
    cut: 'per',
    areaBase: '/areas',
    capabilityBase: '/capabilities',
    overview: gapOverview,
    engineeringDomains: gapDomains,
    mapRadars: gapRadars,
    perspectives: projectPerspectiveMatrix({ minimum: 5, columns, samples }),
  });
}

function pairBlock(html: string): string {
  const start = html.indexOf('class="perspective-pairs"');
  if (start < 0) return '';
  const end = html.indexOf('class="report-matrix-block"', start);
  return html.slice(start, end < 0 ? undefined : end);
}

test('cada par marcado vira um cartão com os dois lados e a ficha da capacidade compartilhada', () => {
  const matrix = projectPerspectiveMatrix({
    minimum: 5,
    columns,
    samples: [
      { label: 'Gestão', completed: 6, readings: [{ capabilityId: 'work-management', signals: 4, mean: 1.4, index: 40, band: [30, 50] }] },
      { label: 'Engenharia', completed: 8, readings: [{ capabilityId: 'work-management', signals: 4, mean: -1.2, index: 18 }] },
      { label: 'Dados', completed: 3, readings: [{ capabilityId: 'work-management', signals: 2, mean: 1.1, index: 70 }] },
    ],
  });
  assert.equal(matrix.pairs?.length, 1);
  const card = matrix.pairs?.[0];
  assert.equal(card?.columnLabel, 'Entrega');
  assert.equal(card?.capabilityId, 'work-management');
  assert.match(card?.left ?? '', /Gestão descreve um sistema mais folgado/);
  assert.match(card?.right ?? '', /Engenharia descreve a restrição no mesmo recorte/);
  assert.match(card?.phrase ?? '', /Gestão vê mais folga/);
  assert.deepEqual(card?.looser, [{ label: 'Gestão', completed: 6, index: 40, band: [30, 50] }]);
  assert.deepEqual(card?.tighter, [{ label: 'Engenharia', completed: 8, index: 18 }]);

  const html = page(matrix ? [
    { label: 'Gestão', completed: 6, readings: [{ capabilityId: 'work-management', signals: 4, mean: 1.4, index: 40, band: [30, 50] }] },
    { label: 'Engenharia', completed: 8, readings: [{ capabilityId: 'work-management', signals: 4, mean: -1.2, index: 18 }] },
  ] : []);
  const block = pairBlock(html);
  assert.match(block, /Entrega/);
  assert.match(block, /Gestão descreve um sistema mais folgado/);
  assert.match(block, /Engenharia descreve a restrição no mesmo recorte/);
  assert.match(block, /Gestão vê mais folga/);
  assert.match(block, /Gestão, 6 pessoas · 40% · faixa 30–50%/);
  assert.match(block, /Engenharia, 8 pessoas · 18%/);
  assert.doesNotMatch(block, /Engenharia, 8 pessoas[^<]*faixa/);
  assert.match(block, /href="\/capabilities\/work-management"/);
  assert.match(block, /Ver ficha/);
  assert.doesNotMatch(html, /corrigida|diferença de escala/);
  assert.doesNotMatch(html, /Dados/);
});

test('sem índice não há frase de pontos, sem capacidade única não há ficha, e tamanhos iguais também não alegam correção', () => {
  const textual = page([
    { label: 'Gestão', completed: 6, readings: [{ capabilityId: 'work-management', signals: 4, mean: 1.4 }] },
    { label: 'Engenharia', completed: 6, readings: [{ capabilityId: 'work-management', signals: 4, mean: -1.2 }] },
  ]);
  const textualBlock = pairBlock(textual);
  assert.match(textualBlock, /Gestão descreve um sistema mais folgado/);
  assert.doesNotMatch(textualBlock, /vê mais folga/);
  assert.doesNotMatch(textualBlock, /faixa|%/);
  assert.match(textualBlock, /href="\/capabilities\/work-management"/);
  assert.doesNotMatch(textual, /corrigida|diferença de escala/);

  const split = page([
    { label: 'Gestão', completed: 6, readings: [{ capabilityId: 'work-management', signals: 4, mean: 1.4 }] },
    { label: 'Engenharia', completed: 8, readings: [{ capabilityId: 'continuous-integration', signals: 4, mean: -1.2 }] },
  ]);
  const splitBlock = pairBlock(split);
  assert.match(splitBlock, /Entrega/);
  assert.doesNotMatch(splitBlock, /Ver ficha|href=/);
  assert.doesNotMatch(split, /corrigida|diferença de escala/);
});

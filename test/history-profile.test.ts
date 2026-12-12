import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectHistoryComparison, type IndexReading } from '../src/modules/inference/domain/reading-history.js';
import { renderHistoryPage } from '../src/modules/projects/diagnostic-report-view.js';
import type { StageDistribution } from '../src/modules/measurement/domain/measurement-params.js';

const peaked = (stage: 0 | 1 | 2 | 3 | 4): StageDistribution => (
  [0, 1, 2, 3, 4].map((item) => (item === stage ? 1 : 0)) as unknown as StageDistribution
);

function reading(partial: Pick<IndexReading, 'id' | 'label' | 'index' | 'band'> & Partial<IndexReading>): IndexReading {
  return { ...partial };
}

const previous = reading({
  id: 'antes',
  label: 'Março',
  index: 30,
  band: [20, 40],
  distribution: peaked(1),
  context: {
    findingPatterns: [],
    units: [],
    capabilities: [
      { id: 'flow', label: 'Fluxo', distribution: peaked(1) },
      { id: 'delivery', label: 'Entrega', distribution: peaked(2) },
      { id: 'ops', label: 'Operação', distribution: peaked(3) },
    ],
  },
});

const current = reading({
  id: 'agora',
  label: 'Outubro',
  index: 60,
  band: [50, 70],
  distribution: peaked(3),
  context: {
    findingPatterns: [],
    units: [],
    capabilities: [
      { id: 'flow', label: 'Fluxo', distribution: peaked(3) },
      { id: 'delivery', label: 'Entrega', distribution: peaked(2) },
      { id: 'ops', label: 'Operação', distribution: peaked(1) },
      { id: 'learn', label: 'Aprendizado', distribution: peaked(2) },
    ],
  },
});

test('perfil sobreposto usa o índice da posterior compartilhada e omite eixo sem par', () => {
  const page = projectHistoryComparison({ readings: [previous, current] });
  assert.equal(page.profile?.axes.length, 3);
  assert.deepEqual(page.profile?.axes.map((axis) => axis.id), ['flow', 'delivery', 'ops']);
  assert.equal(page.profile?.axes[0]?.previous.index, 25);
  assert.deepEqual(page.profile?.axes[0]?.previous.band, [25, 25]);
  assert.equal(page.profile?.axes[0]?.current.index, 75);
  assert.equal(page.profile?.axes[0]?.state, 'advanced');
  assert.equal(page.profile?.axes[1]?.state, 'stable');
  assert.equal(page.profile?.axes[2]?.state, 'regressed');
  assert.match(page.profile?.scale ?? '', /anel externo é 60%/);
  assert.equal(page.profile?.axes.some((axis) => axis.id === 'learn'), false);
});

test('radar do histórico mostra o formato e deixa valor e faixa na tabela', () => {
  const page = projectHistoryComparison({ readings: [previous, current] });
  const html = renderHistoryPage(page);
  const profile = html.match(/class="history-profile"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.match(profile, /anel externo é 60%/);
  assert.match(profile, /O radar mostra o formato/);
  const svg = profile.match(/<svg[\s\S]*?<\/svg>/)?.[0] ?? '';
  assert.match(svg, /radar-result-previous/);
  assert.match(svg, /radar-result-current/);
  assert.match(svg, />Fluxo</);
  assert.doesNotMatch(svg, /%/);
  assert.match(profile, /Fluxo/);
  assert.match(profile, /25%/);
  assert.match(profile, /faixa 25–25%/);
  assert.match(profile, /75%/);
  assert.match(profile, /Avançou/);
  assert.doesNotMatch(profile, /Aprendizado/);
  assert.doesNotMatch(html, /Orbital|\b13%\b|\b24%/);

  const alone = projectHistoryComparison({
    readings: [
      reading({ id: 'antes', label: 'Março', index: 20, band: [10, 30], distribution: peaked(1) }),
      reading({ id: 'agora', label: 'Outubro', index: 70, band: [60, 80], distribution: peaked(3) }),
    ],
  });
  assert.equal(alone.profile, undefined);
  assert.doesNotMatch(renderHistoryPage(alone), /class="history-profile"/);
});

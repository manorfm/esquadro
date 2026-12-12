import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectDiagnosticLaudo, toolInvestmentProfile } from '../src/modules/inference/domain/diagnostic-report.js';
import { OrganizationalAreaProjector } from '../src/modules/inference/domain/organizational-areas.js';
import type { OutcomeFinding } from '../src/modules/inference/domain/report-outcome.js';
import type { IndexPublication } from '../src/modules/inference/domain/stage-posterior.js';
import { renderLaudo } from '../src/modules/projects/diagnostic-report-view.js';

const phrase = 'Perfil: técnica à frente da organização. Investir só em ferramenta tende a aumentar a fila.';

const peaked = (stage: 0 | 1 | 2 | 3 | 4): [number, number, number, number, number] => {
  const distribution = [0, 0, 0, 0, 0] as [number, number, number, number, number];
  distribution[stage] = 1;
  return distribution;
};

const finding: OutcomeFinding = {
  kind: 'correction',
  pattern: 'espera',
  detailCapability: 'work-management',
  title: 'Espera',
  cause: 'fila',
  intervention: 'limitar o trabalho em curso',
  confidence: 0.9,
  priority: 0.8,
};

function page(leaves: Array<{ id: string; distribution: [number, number, number, number, number] }>): string {
  const index: IndexPublication = {
    published: true,
    index: 50,
    band: [40, 60],
    coverage: 0.8,
    leaves,
  };
  const laudo = projectDiagnosticLaudo({
    outcome: {
      kind: 'correct',
      kindLabel: 'Precisa de correção',
      limiterLabel: 'Fluxo',
      reading: 'espera',
      nextStepTitle: '',
      nextStepBody: '',
      finding,
    },
    findings: [finding],
    organizationalAreas: OrganizationalAreaProjector.empty(),
    index,
  });
  return renderLaudo(laudo, { capabilityBase: '/c', reportBase: '/r' });
}

test('técnica à frente da organização nomeia o perfil e a fila da ferramenta', () => {
  assert.equal(
    toolInvestmentProfile({ index: 75, band: [70, 80] }, { index: 25, band: [20, 30] }),
    phrase,
  );
  assert.equal(
    toolInvestmentProfile({ index: 25, band: [25, 25] }, { index: 25, band: [25, 25] }),
    undefined,
  );
  assert.equal(
    toolInvestmentProfile({ index: 20, band: [10, 30] }, { index: 40, band: [30, 50] }),
    undefined,
  );
  assert.equal(toolInvestmentProfile({ index: 75, band: [70, 80] }, undefined), undefined);
});

test('laudo mostra a consequência da ferramenta só quando a técnica publicada está à frente', () => {
  const ahead = page([
    { id: 'product-direction', distribution: peaked(3) },
    { id: 'continuous-integration', distribution: peaked(3) },
    { id: 'reliability-practice', distribution: peaked(3) },
    { id: 'team-ownership', distribution: peaked(1) },
  ]);
  assert.match(ahead, /Perfil: técnica à frente da organização\. Investir só em ferramenta tende a aumentar a fila\./);
  assert.doesNotMatch(ahead, /travado por processo/);

  const tied = page([
    { id: 'product-direction', distribution: peaked(1) },
    { id: 'team-ownership', distribution: peaked(1) },
  ]);
  assert.doesNotMatch(tied, /Investir só em ferramenta/);

  const onlyTechnical = page([
    { id: 'product-direction', distribution: peaked(3) },
  ]);
  assert.doesNotMatch(onlyTechnical, /Investir só em ferramenta/);
  assert.doesNotMatch(ahead, /Orbital|\b13%\b|\b24%/);
});

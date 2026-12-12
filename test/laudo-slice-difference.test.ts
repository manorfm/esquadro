import assert from 'node:assert/strict';
import { test } from 'node:test';
import { probableSliceDifference, projectDiagnosticLaudo } from '../src/modules/inference/domain/diagnostic-report.js';
import { OrganizationalAreaProjector } from '../src/modules/inference/domain/organizational-areas.js';
import type { OutcomeFinding } from '../src/modules/inference/domain/report-outcome.js';
import type { IndexPublication } from '../src/modules/inference/domain/stage-posterior.js';
import { renderLaudo } from '../src/modules/projects/diagnostic-report-view.js';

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

function htmlFor(leaves: Array<{ id: string; distribution: [number, number, number, number, number] }>): string {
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

test('faixas separadas ou só no extremo tornam a diferença provável', () => {
  const phrase = 'As faixas quase não se tocam. A diferença entre técnica e organização é provável.';
  assert.equal(
    probableSliceDifference({ index: 75, band: [70, 80] }, { index: 25, band: [20, 30] }),
    phrase,
  );
  assert.equal(
    probableSliceDifference({ index: 30, band: [20, 40] }, { index: 50, band: [40, 60] }),
    phrase,
  );
  assert.equal(
    probableSliceDifference({ index: 40, band: [20, 50] }, { index: 55, band: [40, 70] }),
    undefined,
  );
  assert.equal(
    probableSliceDifference({ index: 25, band: [25, 25] }, { index: 25, band: [25, 25] }),
    undefined,
  );
  assert.equal(probableSliceDifference({ index: 75, band: [70, 80] }, undefined), undefined);
});

test('laudo mostra a diferença provável só quando as duas faixas quase não se tocam', () => {
  const apart = htmlFor([
    { id: 'product-direction', distribution: peaked(3) },
    { id: 'continuous-integration', distribution: peaked(3) },
    { id: 'reliability-practice', distribution: peaked(3) },
    { id: 'team-ownership', distribution: peaked(1) },
  ]);
  assert.match(apart, /As faixas quase não se tocam\. A diferença entre técnica e organização é provável\./);
  assert.match(apart, /Maturidade técnica 75%/);
  assert.match(apart, /Maturidade organizacional 25%/);

  const together = htmlFor([
    { id: 'product-direction', distribution: peaked(1) },
    { id: 'team-ownership', distribution: peaked(1) },
  ]);
  assert.match(together, /Maturidade técnica 25%/);
  assert.match(together, /Maturidade organizacional 25%/);
  assert.doesNotMatch(together, /diferença entre técnica e organização é provável/);
  assert.doesNotMatch(apart, /Orbital|\b13%\b|\b24%/);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  prognosisOverlapDirection,
  projectDiagnosticLaudo,
  type DiagnosticLaudo,
  type LaudoPublishedReading,
} from '../src/modules/inference/domain/diagnostic-report.js';
import { OrganizationalAreaProjector } from '../src/modules/inference/domain/organizational-areas.js';
import type { OutcomeFinding } from '../src/modules/inference/domain/report-outcome.js';
import { renderLaudo } from '../src/modules/projects/diagnostic-report-view.js';

const phrase = 'Faixas que se sobrepõem são direção, não promessa.';

const side = (index: number, band: [number, number]): LaudoPublishedReading => ({
  index,
  band,
  coverage: 0.7,
});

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

function page(prognosis: DiagnosticLaudo['prognosis']): string {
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
  });
  return renderLaudo({ ...laudo, prognosis }, { capabilityBase: '/c', reportBase: '/r' });
}

test('faixas com trecho em comum no prognóstico são direção, não promessa', () => {
  assert.equal(prognosisOverlapDirection(side(40, [25, 55]), side(60, [50, 75])), phrase);
  assert.equal(prognosisOverlapDirection(side(25, [25, 25]), side(25, [25, 25])), phrase);
  assert.equal(prognosisOverlapDirection(side(30, [20, 40]), side(55, [50, 70])), undefined);
  assert.equal(prognosisOverlapDirection(side(41, [25, 50]), side(58, [50, 75])), undefined);
});

test('prognóstico publicado mostra a frase só quando as faixas se sobrepõem', () => {
  const overlap = page({
    withoutTreatment: side(40, [25, 55]),
    withTreatment: side(60, [50, 75]),
  });
  assert.match(overlap, /Faixas que se sobrepõem são direção, não promessa\./);
  assert.match(overlap, /Sem tratamento/);
  assert.match(overlap, /Com tratamento/);

  const apart = page({
    withoutTreatment: side(30, [20, 40]),
    withTreatment: side(55, [50, 70]),
  });
  assert.doesNotMatch(apart, /Faixas que se sobrepõem/);
  assert.match(apart, /30%/);
  assert.match(apart, /55%/);

  const gap = page({ gap: 'Prognóstico em seis meses exige duas distribuições do índice. Esta leitura ainda não as publica. É uma direção provável, não é uma promessa.' });
  assert.doesNotMatch(gap, /Faixas que se sobrepõem/);
  assert.doesNotMatch(overlap, /Orbital|\b13%\b|\b24%/);
});

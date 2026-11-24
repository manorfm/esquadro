/**
 * Wire Cynefin · grau · forma na ficha a partir da conduta (CONTRATO_OK).
 * SUT: composeFichaClose (mesma composição da rota GET …/capabilities/:capabilityId).
 * Esperados vêm de projectTreatmentPlan — não passar metas literais em projectFichaClose.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectTreatmentPlan } from '../src/modules/inference/domain/diagnostic-report.js';
import {
  projectHowItIs,
  projectNodeDefinition,
  projectPreserve,
  projectReportedReadings,
} from '../src/modules/inference/domain/ficha-node.js';
import type { OutcomeFinding } from '../src/modules/inference/domain/report-outcome.js';
import {
  cynefinLine,
  evidenceGradeReading,
  learningModeReading,
  type TreatmentConduct,
} from '../src/modules/inference/domain/treatment-contract.js';
import { renderNodeCard } from '../src/modules/projects/diagnostic-report-view.js';
import { composeFichaClose } from '../src/modules/projects/project-routes.js';

const NODE_ID = 'release-feedback';

const publishedFinding = (): OutcomeFinding => ({
  kind: 'correction',
  pattern: 'empacotamento-manual',
  detailCapability: NODE_ID,
  title: 'Empacotamento manual',
  cause: 'artefato montado à mão',
  intervention: 'Automatizar o empacotamento no pipeline',
  confidence: 0.9,
  priority: 0.8,
  foundation: { source: 'Continuous Delivery', principle: 'mesmo artefato', why: 'variação' },
  prescription: { status: 'ready', reason: 'ok' },
  experiment: {
    action: 'Automatizar o empacotamento no pipeline',
    owner: 'Time de entrega',
    metric: 'artefato único',
    reviewHorizon: '30 dias',
    successCriterion: 'mesmo artefato sobe em cada ambiente',
  },
});

function renderFicha(close: ReturnType<typeof composeFichaClose>): string {
  return renderNodeCard({
    title: 'Liberação',
    trail: [],
    definition: projectNodeDefinition(NODE_ID),
    how: projectHowItIs({}),
    reported: projectReportedReadings({
      capabilityIds: [NODE_ID],
      minimum: 5,
      samples: [],
      units: [],
    }),
    preserve: projectPreserve('correct'),
    close,
  });
}

function sectionHtml(html: string, title: string): string {
  const blocks = [...html.matchAll(/<section class="report-block">([\s\S]*?)<\/section>/g)].map((m) => m[1]!);
  const block = blocks.find((body) => body.includes(title));
  assert.ok(block, `seção "${title}" não encontrada`);
  return block!;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function conductFor(finding: OutcomeFinding): TreatmentConduct {
  const plan = projectTreatmentPlan([finding]);
  const action = finding.experiment?.action || finding.intervention;
  const conduct = [...plan.active, ...plan.waiting, ...plan.deferred].find((item) => item.action === action);
  assert.ok(conduct, 'conduta do plano não encontrada para a action do finding');
  return conduct!;
}

function assertAntiMock(html: string): void {
  assert.doesNotMatch(html, /\bOrbital\b/);
  assert.doesNotMatch(html, /\b13%/);
  assert.doesNotMatch(html, /\b24%/);
  assert.doesNotMatch(html, /\b45%/);
}

test('wire: finding com action publica ficha-experiment com Cynefin, grau e forma iguais à conduta', () => {
  const finding = publishedFinding();
  const conduct = conductFor(finding);
  assert.ok(conduct.cynefin);
  assert.ok(conduct.evidenceGrade);
  assert.ok(conduct.learningMode);

  const html = renderFicha(composeFichaClose({ nodeId: NODE_ID, primary: finding, findings: [finding] }));
  const section = sectionHtml(html, 'O que fazer');

  assert.match(section, /class="ficha-experiment"/);
  assert.match(section, /Menor experimento/);
  assert.match(section, new RegExp(escapeRegExp(conduct.action)));

  assert.match(section, /Cynefin/);
  assert.match(section, new RegExp(escapeRegExp(cynefinLine(conduct.cynefin!))));
  assert.match(section, /Grau de evidência/);
  assert.match(section, new RegExp(`\\b${conduct.evidenceGrade}\\b`));
  assert.match(section, /Forma de aprendizado/);
  assert.match(section, new RegExp(escapeRegExp(learningModeReading[conduct.learningMode!])));

  for (const grade of ['A', 'B', 'C', 'D'] as const) {
    assert.match(section, new RegExp(escapeRegExp(evidenceGradeReading[grade])));
  }

  assertAntiMock(html);
});

test('wire: sem finding/action → report-gap sem inventar metas', () => {
  const html = renderFicha(composeFichaClose({ nodeId: NODE_ID }));
  const section = sectionHtml(html, 'O que fazer');

  assert.match(section, /report-gap/);
  assert.match(section, /Sem conduta publicada/);
  assert.doesNotMatch(section, /ficha-experiment/);
  assert.doesNotMatch(section, /Menor experimento/);
  assert.doesNotMatch(section, /Cynefin/);
  assert.doesNotMatch(section, /Grau de evidência/);
  assert.doesNotMatch(section, /Forma de aprendizado/);
  for (const grade of ['A', 'B', 'C', 'D'] as const) {
    assert.doesNotMatch(section, new RegExp(escapeRegExp(evidenceGradeReading[grade])));
  }

  assertAntiMock(html);
});

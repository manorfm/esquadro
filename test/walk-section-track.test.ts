/**
 * Walkthrough trilho numerado 1–8 (CONTRATO_OK).
 * Cada h2 das 8 seções leva report-section-num; hero sem número.
 * Não exige walk-track nem CSS Grid2 novo.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OrganizationalAreaProjector } from '../src/modules/inference/domain/organizational-areas.js';
import {
  projectAreaWalkthrough,
  type AreaWalkthrough,
} from '../src/modules/inference/domain/area-walkthrough.js';
import type { OutcomeFinding } from '../src/modules/inference/domain/report-outcome.js';
import type { TreatmentConduct } from '../src/modules/inference/domain/treatment-contract.js';
import { renderWalkthrough } from '../src/modules/projects/diagnostic-report-view.js';

const SECTION_TITLES = [
  'Onde estamos',
  'Como chegamos aqui',
  'O que já funciona',
  'Próxima fase',
  'Caminho',
  'Marcos',
  'Riscos de regressão',
  'Premissas a revisar',
] as const;

const ANTI_MOCK = /Orbital|13%|24%|45%|38%/;

const ready = (pattern: string, title: string, detailCapability: string): OutcomeFinding => ({
  kind: 'correction',
  pattern,
  detailCapability,
  title,
  cause: title,
  intervention: 'Difundir a capacidade sem herói.',
  confidence: 0.88,
  priority: 0.8,
  prescription: { status: 'ready', reason: 'Mecanismo discriminado.' },
  experiment: {
    action: 'Difundir a capacidade sem herói.',
    owner: 'Quem autoriza o recorte',
    metric: 'pessoas distintas investigam',
    reviewHorizon: 'no próximo incidente',
    successCriterion: '≥ 4 pessoas diferentes investigaram',
  },
});

const conducts: TreatmentConduct[] = [
  {
    action: 'Escrever runbook dos incidentes frequentes',
    owner: 'Time de operação',
    success: 'runbooks usados no próximo evento',
    horizon: '0-30',
    authority: 'team',
  },
  {
    action: 'Plantão com rodízio semanal',
    owner: 'Gestão',
    success: 'rodízio cobrindo uma semana inteira',
    horizon: '1-3',
    authority: 'management',
  },
];

function operationsWalk(): AreaWalkthrough {
  const findings = [
    ready('conhecimento-concentrado', 'Investigar depende de poucas pessoas', 'incident-management'),
  ];
  const capabilities = [
    { id: 'incident-management', label: 'Incidentes', level: 1, confidence: 0.8, evidence: 4, hasContradiction: false, coverage: 1 },
  ];
  const map = OrganizationalAreaProjector.project({ capabilities, findings });
  const operations = map.systems.find((system) => system.id === 'operations')!;
  return projectAreaWalkthrough({
    area: operations,
    findings,
    capabilities,
    organizationalAreas: map,
    outcomeKind: 'correct',
    conducts,
    pulse: [{ prompt: 'Quem investigou o último problema?', leafId: 'incident-management' }],
    index: {
      published: true,
      index: 40,
      band: [30, 50],
      coverage: 70,
      target: 60,
    },
  });
}

test('walkthrough numera seções 1–8 com report-section-num na ordem canônica', () => {
  const html = renderWalkthrough(operationsWalk());

  const hero = /<header class="report-hero">[\s\S]*?<\/header>/.exec(html)?.[0] ?? '';
  assert.ok(hero);
  assert.doesNotMatch(hero, /report-section-num/);

  const blocks = [...html.matchAll(/<section class="report-block">([\s\S]*?)<\/section>/g)].map((m) => m[1]!);
  assert.equal(blocks.length, 8);
  for (const [i, expected] of SECTION_TITLES.entries()) {
    const heading = /<h2[^>]*>([\s\S]*?)<\/h2>/.exec(blocks[i]!)?.[1] ?? '';
    assert.match(heading, new RegExp(`<span class="report-section-num" aria-hidden="true">${i + 1}</span>`));
    assert.match(heading, new RegExp(expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }

  assert.doesNotMatch(html, ANTI_MOCK);
});

/**
 * Walkthrough CaminhoStack (CONTRATO_OK).
 * View tipada: article.caminho-stack ×3; Alvo/trilho fora deste ciclo.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OrganizationalAreaProjector } from '../src/modules/inference/domain/organizational-areas.js';
import {
  projectAreaWalkthrough,
  type AreaWalkthrough,
  type WalkthroughPulse,
} from '../src/modules/inference/domain/area-walkthrough.js';
import type { OutcomeFinding } from '../src/modules/inference/domain/report-outcome.js';
import type { TreatmentConduct } from '../src/modules/inference/domain/treatment-contract.js';
import { renderWalkthrough } from '../src/modules/projects/diagnostic-report-view.js';
import { layout } from '../src/shared/html.js';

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

function operationsBase(input: {
  conducts: TreatmentConduct[];
  pulse?: WalkthroughPulse[];
}): AreaWalkthrough {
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
    conducts: input.conducts,
    pulse: input.pulse ?? [],
  });
}

function caminhoSection(html: string): string {
  const titleEnd = html.indexOf(' Caminho</h2>');
  assert.ok(titleEnd >= 0, 'seção Caminho ausente');
  const start = html.lastIndexOf('<h2', titleEnd);
  assert.ok(start >= 0, 'seção Caminho ausente');
  const end = html.indexOf('<h2', start + 1);
  return html.slice(start, end < 0 ? undefined : end);
}

function caminhoStacks(html: string): string[] {
  return [...html.matchAll(
    /<article[^>]*class="[^"]*\bcaminho-stack\b[^"]*"[^>]*>[\s\S]*?<\/article>/g,
  )].map((m) => m[0]!);
}

const HORIZONS = ['30 dias', '90 dias', '180 dias'] as const;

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
  {
    action: 'Comunidade de investigação entre times',
    owner: 'Operação',
    success: 'investigação compartilhada sem herói fixo',
    horizon: '3-12',
    authority: 'team',
  },
];

const ANTI_MOCK = /E1|D1|Orbital|13%|24%|45%|38%/;

test('caminho publica 3 article.caminho-stack com horizontes e action', () => {
  const walk = operationsBase({ conducts });
  assert.equal(walk.trail.length, 3);
  const section = caminhoSection(renderWalkthrough(walk));
  const stacks = caminhoStacks(section);
  assert.equal(stacks.length, 3, `esperava 3 article.caminho-stack, veio ${stacks.length}`);
  assert.doesNotMatch(section, /<ol[^>]*class="[^"]*\bwalk-trail\b/);
  for (const horizon of HORIZONS) {
    const stack = stacks.find((item) => item.includes(horizon));
    assert.ok(stack, `stack ausente para ${horizon}`);
    assert.match(stack!, /class="[^"]*\bcaminho-stack-action\b/);
  }
  assert.ok(stacks.some((s) => s.includes(conducts[0]!.action)));
  assert.ok(stacks.some((s) => s.includes(conducts[1]!.action)));
  assert.ok(stacks.some((s) => s.includes(conducts[2]!.action)));
});

test('horizonte sem conduta — report-gap sem action inventada', () => {
  const walk = operationsBase({ conducts: [conducts[0]!] });
  const section = caminhoSection(renderWalkthrough(walk));
  const stacks = caminhoStacks(section);
  assert.equal(stacks.length, 3);
  const short = stacks.find((item) => item.includes('30 dias'));
  assert.ok(short);
  assert.match(short!, /class="[^"]*\bcaminho-stack-action\b/);
  assert.ok(short!.includes(conducts[0]!.action));
  for (const horizon of ['90 dias', '180 dias'] as const) {
    const stack = stacks.find((item) => item.includes(horizon));
    assert.ok(stack, `stack ausente para ${horizon}`);
    assert.match(stack!, /class="[^"]*\breport-gap\b/);
    assert.doesNotMatch(stack!, /class="[^"]*\bcaminho-stack-action\b/);
    assert.equal(stack!.includes(conducts[1]!.action), false);
    assert.equal(stack!.includes(conducts[2]!.action), false);
  }
});

test('conduta sem expect — action + report-gap', () => {
  const bare: TreatmentConduct = {
    action: 'Escrever runbook dos incidentes frequentes',
    owner: 'Time de operação',
    success: '',
    horizon: '0-30',
    authority: 'team',
  };
  const walk = operationsBase({ conducts: [bare] });
  const step = walk.trail.find((item) => item.horizon === '30 dias');
  assert.ok(step?.action);
  assert.ok(step?.gap);
  assert.equal(step?.expect, undefined);
  const section = caminhoSection(renderWalkthrough(walk));
  const stack = caminhoStacks(section).find((item) => item.includes('30 dias'));
  assert.ok(stack, 'article.caminho-stack do horizonte 30 dias ausente');
  assert.match(stack!, /class="[^"]*\bcaminho-stack-action\b/);
  assert.ok(stack!.includes(bare.action));
  assert.match(stack!, /class="[^"]*\breport-gap\b/);
});

test('expect publicado aparece no stack', () => {
  const walk = operationsBase({ conducts: [conducts[0]!] });
  const step = walk.trail.find((item) => item.horizon === '30 dias');
  assert.equal(step?.expect, conducts[0]!.success);
  assert.equal(step?.gap, undefined);
  const section = caminhoSection(renderWalkthrough(walk));
  const stack = caminhoStacks(section).find((item) => item.includes('30 dias'));
  assert.ok(stack, 'article.caminho-stack do horizonte 30 dias ausente');
  assert.ok(stack!.includes(conducts[0]!.success));
  assert.doesNotMatch(stack!, /class="[^"]*\breport-gap\b/);
});

test('trail sempre 3; conducts vazios → 3 stacks com gap', () => {
  const walk = operationsBase({ conducts: [] });
  assert.equal(walk.trail.length, 3);
  for (const horizon of HORIZONS) {
    const step = walk.trail.find((item) => item.horizon === horizon);
    assert.ok(step?.gap);
    assert.equal(step?.action, undefined);
  }
  const section = caminhoSection(renderWalkthrough(walk));
  const stacks = caminhoStacks(section);
  assert.equal(stacks.length, 3);
  for (const stack of stacks) {
    assert.match(stack, /class="[^"]*\breport-gap\b/);
    assert.doesNotMatch(stack, /class="[^"]*\bcaminho-stack-action\b/);
  }
  assert.doesNotMatch(section, /<ol[^>]*class="[^"]*\bwalk-trail\b/);
});

test('labels domínio — anti mock Orbital', () => {
  const walk = operationsBase({ conducts });
  assert.deepEqual(
    walk.trail.map((item) => item.horizon),
    [...HORIZONS],
  );
  const section = caminhoSection(renderWalkthrough(walk));
  const stacks = caminhoStacks(section);
  assert.equal(stacks.length, 3);
  for (const horizon of HORIZONS) {
    assert.ok(stacks.some((item) => item.includes(horizon)));
  }
  assert.doesNotMatch(section, ANTI_MOCK);
  assert.doesNotMatch(section, /walk-alvo|walk-track/i);
});

test('CSS caminho-stack flex 1 1 0; wrap só em 980px via layout()', () => {
  const served = layout('Caminho', '');
  const stackRule = [
    ...served.matchAll(/\.caminho-stack\s*\{([^}]+)\}/g),
  ][0]?.[1]?.replace(/\s+/g, ' ') ?? '';
  assert.match(stackRule, /flex:\s*1\s+1\s+0/);
  assert.doesNotMatch(stackRule, /flex:\s*1\s+1\s+12rem/);
  const rowRule = [
    ...served.matchAll(/\.caminho-stack-row\s*\{([^}]+)\}/g),
  ][0]?.[1]?.replace(/\s+/g, ' ') ?? '';
  assert.match(rowRule, /flex-wrap:\s*nowrap/);
  assert.doesNotMatch(rowRule, /flex-wrap:\s*wrap/);
  const wrapAt = served.search(/\.caminho-stack-row\{flex-wrap:\s*wrap\}/);
  assert.ok(wrapAt >= 0, 'wrap de .caminho-stack-row ausente');
  const mediaAt = served.lastIndexOf('@media(max-width:980px)', wrapAt);
  assert.ok(mediaAt >= 0, 'wrap fora de @media(max-width:980px)');
  const nextMedia = served.indexOf('@media', mediaAt + 1);
  assert.ok(nextMedia < 0 || wrapAt < nextMedia, 'wrap deve ficar no bloco 980px');
  const mobileBasisAt = served.search(/\.caminho-stack\{flex:\s*1\s+1\s+12rem\}/);
  assert.ok(mobileBasisAt >= 0, 'basis 12rem de .caminho-stack ausente no mobile');
  assert.ok(mobileBasisAt > mediaAt, 'basis 12rem deve ficar no @media 980px');
  assert.ok(nextMedia < 0 || mobileBasisAt < nextMedia, 'basis 12rem fora do bloco 980px');
});

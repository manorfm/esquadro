/**
 * Walkthrough Alvo no hero (CONTRATO_OK).
 * Domínio: opening.reading tipado; view: .walk-alvo + .report-gauge* no hero.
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

type OpeningReading = {
  index: number;
  band: [number, number];
  coverage: number;
  target?: number;
};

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
  conducts?: TreatmentConduct[];
  pulse?: WalkthroughPulse[];
  index?: Parameters<typeof projectAreaWalkthrough>[0]['index'];
  findingTitle?: string;
}): AreaWalkthrough {
  const title = input.findingTitle ?? 'Investigar depende de poucas pessoas';
  const findings = [
    ready('conhecimento-concentrado', title, 'incident-management'),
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
    conducts: input.conducts ?? [{
      action: 'Escrever runbook dos incidentes frequentes',
      owner: 'Time de operação',
      success: 'runbooks usados no próximo evento',
      horizon: '0-30',
      authority: 'team',
    }],
    pulse: input.pulse ?? [],
    ...(input.index !== undefined ? { index: input.index } : {}),
  });
}

function heroOf(html: string): string {
  const start = html.indexOf('<header class="report-hero"');
  assert.ok(start >= 0, 'header.report-hero ausente');
  const end = html.indexOf('</header>', start);
  assert.ok(end > start, 'fechamento do hero ausente');
  return html.slice(start, end + '</header>'.length);
}

function walkAlvoOf(html: string): string {
  const hero = heroOf(html);
  const match = /<[^>]*class="[^"]*\bwalk-alvo\b[^"]*"[^>]*>[\s\S]*?(?=<header|<\/header>|$)/.exec(hero)
    ?? /class="[^"]*\bwalk-alvo\b[^"]*"[\s\S]*/.exec(hero);
  assert.ok(match, '.walk-alvo ausente no hero');
  return match[0]!;
}

function readingOf(walk: AreaWalkthrough): OpeningReading {
  assert.equal('gap' in walk.opening, false, 'opening gap quando esperava reading');
  const opening = walk.opening as { reading?: OpeningReading };
  assert.ok(opening.reading, 'opening.reading ausente');
  return opening.reading!;
}

const publishedWithTarget = {
  published: true as const,
  index: 40,
  band: [30, 50] as [number, number],
  coverage: 70,
  target: 60,
};

const publishedWithoutTarget = {
  published: true as const,
  index: 40,
  band: [30, 50] as [number, number],
  coverage: 70,
};

const ANTI_MOCK = /Orbital|13%|24%|45%|38%/;

test('hero .walk-alvo com reading+target', () => {
  const walk = operationsBase({ index: publishedWithTarget });
  const reading = readingOf(walk);
  assert.equal(reading.index, 40);
  assert.deepEqual(reading.band, [30, 50]);
  assert.equal(reading.coverage, 70);
  assert.equal(reading.target, 60);

  const html = renderWalkthrough(walk);
  const hero = heroOf(html);
  assert.match(hero, /class="[^"]*\bwalk-alvo\b/);
  const card = walkAlvoOf(html);
  assert.match(card, /40%/);
  assert.match(card, /faixa\s*30\s*[–-]\s*50%/);
  assert.match(card, /cobertura\s*70%/);
  assert.match(card, /class="[^"]*\breport-gauge\b/);
  assert.match(card, /class="[^"]*\breport-gauge-track\b/);
  assert.match(card, /class="[^"]*\breport-gauge-band\b/);
  assert.match(card, /class="[^"]*\breport-gauge-marker\b/);
  assert.match(card, /report-gauge-band[^>]*style="[^"]*left:\s*30%/);
  assert.match(card, /report-gauge-band[^>]*style="[^"]*width:\s*20%/);
  assert.match(card, /report-gauge-marker[^>]*style="[^"]*left:\s*40%/);
  assert.match(card, /alvo\s*60%/);
});

test('publicado sem target — cartão sem rótulo alvo', () => {
  const walk = operationsBase({ index: publishedWithoutTarget });
  const reading = readingOf(walk);
  assert.equal(reading.index, 40);
  assert.deepEqual(reading.band, [30, 50]);
  assert.equal(reading.coverage, 70);
  assert.equal(reading.target, undefined);

  const html = renderWalkthrough(walk);
  const hero = heroOf(html);
  assert.match(hero, /class="[^"]*\bwalk-alvo\b/);
  const card = walkAlvoOf(html);
  assert.match(card, /40%/);
  assert.match(card, /faixa\s*30\s*[–-]\s*50%/);
  assert.match(card, /cobertura\s*70%/);
  assert.match(card, /class="[^"]*\breport-gauge\b/);
  assert.match(card, /class="[^"]*\breport-gauge-track\b/);
  assert.match(card, /class="[^"]*\breport-gauge-band\b/);
  assert.match(card, /class="[^"]*\breport-gauge-marker\b/);
  assert.doesNotMatch(card, /alvo\s*\d/);
  assert.doesNotMatch(html, /alvo\s*45/);
});

test('sem index — sem .walk-alvo', () => {
  const walk = operationsBase({});
  assert.equal('gap' in walk.opening, false);
  if (!('gap' in walk.opening)) {
    assert.equal('reading' in walk.opening && (walk.opening as { reading?: unknown }).reading !== undefined, false);
    assert.match(walk.opening.chipGap ?? '', /quando o modelo publicar/);
  }
  const html = renderWalkthrough(walk);
  const hero = heroOf(html);
  assert.doesNotMatch(hero, /class="[^"]*\bwalk-alvo\b/);
  assert.match(hero, /class="[^"]*\breport-gap\b/);
});

test('valores = fixture, anti Orbital', () => {
  const walk = operationsBase({ index: publishedWithTarget });
  const reading = readingOf(walk);
  assert.equal(reading.index, 40);
  assert.deepEqual(reading.band, [30, 50]);
  assert.equal(reading.coverage, 70);
  assert.equal(reading.target, 60);

  const html = renderWalkthrough(walk);
  const hero = heroOf(html);
  const card = walkAlvoOf(html);
  assert.match(card, /40%/);
  assert.match(card, /30/);
  assert.match(card, /50%/);
  assert.match(card, /70%/);
  assert.match(card, /60%/);
  assert.doesNotMatch(hero, ANTI_MOCK);
  assert.doesNotMatch(html, ANTI_MOCK);
});

test('escape no state/área do hero', () => {
  const walk = operationsBase({
    index: publishedWithTarget,
    findingTitle: 'Estado <script>alert(1)</script> XSS',
  });
  walk.areaLabel = 'Operação <script>x</script>';
  const html = renderWalkthrough(walk);
  const hero = heroOf(html);
  assert.doesNotMatch(hero, /<script>/);
  assert.match(hero, /&lt;script&gt;/);
});

test('não exige walk-track', () => {
  const walk = operationsBase({ index: publishedWithTarget });
  const html = renderWalkthrough(walk);
  assert.doesNotMatch(html, /walk-track/);
});

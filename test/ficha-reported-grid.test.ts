/**
 * Ficha 7c — Relatos em grade tipada.
 * CONTRATO_OK (quality-reviewer 9838454d): composição visual de
 * projectReportedReadings + renderReported → `.ficha-reported-grid`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  projectFichaClose,
  projectHowItIs,
  projectNodeDefinition,
  projectPreserve,
  projectReportedReadings,
  type ReportedReadings,
} from '../src/modules/inference/domain/ficha-node.js';
import { renderNodeCard } from '../src/modules/projects/diagnostic-report-view.js';

function minimalCard(reported: ReportedReadings) {
  return {
    title: 'Gestão do trabalho',
    trail: [],
    definition: projectNodeDefinition('work-management'),
    how: projectHowItIs({}),
    reported,
    preserve: projectPreserve('correct'),
    close: projectFichaClose({}),
  };
}

function sectionHtml(html: string, title: string): string {
  const blocks = [...html.matchAll(/<section class="report-block">([\s\S]*?)<\/section>/g)].map((m) => m[1]!);
  const block = blocks.find((body) => body.includes(title));
  assert.ok(block, `seção "${title}" não encontrada`);
  return block!;
}

function publishedReadings(): ReportedReadings {
  return projectReportedReadings({
    capabilityIds: ['work-management'],
    minimum: 5,
    samples: [
      { label: 'Gestão', completed: 6, readings: [{ capabilityId: 'work-management', signals: 4, mean: 1.2 }] },
      { label: 'Engenharia', completed: 4, readings: [{ capabilityId: 'work-management', signals: 2, mean: -1.4 }] },
    ],
    units: [
      { label: 'Pagamentos', completed: 6, observed: true },
      { label: 'Conciliação', completed: 3, observed: true },
    ],
  });
}

test('C1: ≥1 account → grade tipada com row data-kind, label e body; kickers sem h3+lista p', () => {
  const readings = publishedReadings();
  assert.ok(readings.perspectives.length >= 1);
  assert.ok(readings.units.length >= 1);

  const section = sectionHtml(renderNodeCard(minimalCard(readings)), 'O que as pessoas relataram');

  assert.match(section, /class="[^"]*\bficha-reported-grid\b/);
  assert.match(section, /class="[^"]*\bficha-reported-row\b[^"]*"[^>]*data-kind="perspective"/);
  assert.match(section, /class="[^"]*\bficha-reported-row\b[^"]*"[^>]*data-kind="unit"/);
  assert.match(section, /class="[^"]*\bficha-reported-label\b/);
  assert.match(section, /class="[^"]*\bficha-reported-body\b/);

  const perspective = readings.perspectives[0]!;
  assert.match(section, new RegExp(perspective.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(section, new RegExp(perspective.body.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(section, /Pagamentos/);

  assert.match(section, /class="[^"]*\breport-kicker\b[^"]*"[^>]*>Por perspectiva</);
  assert.match(section, /class="[^"]*\breport-kicker\b[^"]*"[^>]*>Por time</);
  assert.doesNotMatch(section, /<h3>\s*Por perspectiva\s*<\/h3>\s*(?:<p><strong>[\s\S]*?<\/strong>[\s\S]*?<\/p>\s*)+/);
  assert.doesNotMatch(section, /<h3>\s*Por time\s*<\/h3>\s*(?:<p><strong>[\s\S]*?<\/strong>[\s\S]*?<\/p>\s*)+/);
});

test('C2: abaixo do limiar → sem row; só report-gap', () => {
  const readings = projectReportedReadings({
    capabilityIds: ['work-management'],
    minimum: 5,
    samples: [
      { label: 'Engenharia', completed: 4, readings: [{ capabilityId: 'work-management', signals: 2, mean: -1.4 }] },
    ],
    units: [{ label: 'Conciliação', completed: 3, observed: true }],
  });
  assert.equal(readings.perspectives.length, 0);
  assert.equal(readings.units.length, 0);
  assert.equal(readings.gap, null);
  assert.ok(readings.withheld.length >= 1);

  const section = sectionHtml(renderNodeCard(minimalCard(readings)), 'O que as pessoas relataram');
  assert.doesNotMatch(section, /class="[^"]*\bficha-reported-row\b/);
  assert.doesNotMatch(section, /class="[^"]*\bficha-reported-grid\b/);
  assert.match(section, /class="[^"]*\breport-gap\b/);
  assert.match(section, /entram só no total/);
});

test('C3: readings.gap → só report-gap; sem grid', () => {
  const readings = projectReportedReadings({
    capabilityIds: ['delivery'],
    minimum: 5,
    samples: [],
    units: [],
  });
  assert.ok(readings.gap);

  const section = sectionHtml(renderNodeCard(minimalCard(readings)), 'O que as pessoas relataram');
  assert.match(section, /class="[^"]*\breport-gap\b/);
  assert.match(section, /Ainda não há relato publicado neste nó/);
  assert.doesNotMatch(section, /class="[^"]*\bficha-reported-grid\b/);
  assert.doesNotMatch(section, /class="[^"]*\bficha-reported-row\b/);
});

test('C4: anti Orbital / % no body / «Em N de M» / ChartMark', () => {
  const readings = publishedReadings();
  for (const account of [...readings.perspectives, ...readings.units]) {
    assert.doesNotMatch(account.body, /%/);
    assert.doesNotMatch(account.body, /\bOrbital\b/);
    assert.doesNotMatch(account.body, /Em \d+ de \d+/);
    assert.doesNotMatch(account.body, /ChartMark/i);
  }

  const section = sectionHtml(renderNodeCard(minimalCard(readings)), 'O que as pessoas relataram');
  assert.doesNotMatch(section, /\bOrbital\b/);
  assert.doesNotMatch(section, /Em \d+ de \d+ relatos/);
  assert.doesNotMatch(section, /ChartMark/i);
  assert.doesNotMatch(section, /class="[^"]*\bficha-reported-body\b[^"]*"[^>]*>[^<]*%/);
  assert.doesNotMatch(section, /<p><strong>[^<]+<\/strong>[^<]*%/);
});

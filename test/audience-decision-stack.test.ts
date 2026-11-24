import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  audienceBonus,
  type AudienceField,
  type AudienceReading,
} from '../src/modules/inference/domain/diagnostic-report.js';
import { renderAudiencePage } from '../src/modules/projects/diagnostic-report-view.js';
import { layout } from '../src/shared/html.js';

const FORBIDDEN_INLINE_FIELD = /<p[^>]*>\s*<strong>[^<]+\.<\/strong>/;

function field(label: string, body: string, published = true): AudienceField {
  return { label, body, published };
}

function reading(overrides: Partial<AudienceReading> = {}): AudienceReading {
  return {
    path: 'Engenharia › Entrega › Integração',
    pathPublished: true,
    title: 'Aprovação trata riscos diferentes com o mesmo rito',
    fact: 'O rito trata riscos diferentes do mesmo jeito.',
    direction: [
      field('Decisão pedida', 'Autorizar exceção para a mudança de baixo risco.'),
      field('Risco de não agir', 'O controle cresce e o problema também.'),
      field('Investimento', 'Custo moderado: tempo de quem já opera o fluxo.'),
      field('O que acompanhar', 'tempo até a mudança seguir. Não use como meta de bônus.'),
      field('Quando parar', 'deslocar risco para outro ponto do fluxo.'),
    ],
    team: [
      field('O que muda', 'A restrição não se resolve no time. Depois da autorização, o que muda é o rito.'),
      field('Como fazer', 'Separar o caso comum do caso que ainda precisa de julgamento.'),
      field('O que registrar', 'Registre o tempo até a mudança. Isso alimenta a próxima leitura; não avalia ninguém.'),
    ],
    roles: 'Governança organizacional. Responsável pela política com executores do fluxo.',
    rolesPublished: true,
    bonus: audienceBonus,
    ...overrides,
  };
}

function decisionGrid(html: string): string {
  const match = html.match(
    /<[^>]*class="[^"]*\baudience-decision-grid\b[^"]*"[^>]*>([\s\S]*?)<\/(?:div|section)>/,
  );
  assert.ok(match, 'esperava .audience-decision-grid');
  return match[0]!;
}

function fieldStacks(html: string): string[] {
  return [...html.matchAll(
    /<[^>]*class="[^"]*\baudience-field-stack\b[^"]*"[^>]*>[\s\S]*?<\/(?:div|article|section|dl|li)>/g,
  )].map((m) => m[0]!);
}

test('grade duas colunas direção/time', () => {
  const html = renderAudiencePage([reading()]);
  assert.match(html, /class="[^"]*\baudience-decision-grid\b/);
  const grid = decisionGrid(html);
  const columns = [...grid.matchAll(/class="[^"]*\baudience-column\b/g)];
  assert.equal(columns.length, 2);
  assert.match(html, /A quem recorrer/);
  assert.doesNotMatch(grid, /A quem recorrer/);
});

test('DecisãoPolíticaStack tipado', () => {
  const html = renderAudiencePage([reading()]);
  const grid = decisionGrid(html);
  const stacks = fieldStacks(grid);
  assert.ok(stacks.length >= 8, `esperava stacks publicados na grade, veio ${stacks.length}`);
  for (const stack of stacks) {
    assert.match(stack, /class="[^"]*\baudience-field-label\b/);
    assert.match(stack, /class="[^"]*\baudience-field-body\b/);
  }
  assert.doesNotMatch(grid, FORBIDDEN_INLINE_FIELD);
});

test('labels domínio (sem Política)', () => {
  const html = renderAudiencePage([reading()]);
  assert.match(html, /Decisão pedida/);
  assert.match(html, /Risco de não agir/);
  assert.match(html, /Investimento/);
  assert.match(html, /O que acompanhar/);
  assert.match(html, /Quando parar/);
  assert.match(html, /O que muda/);
  assert.match(html, /Como fazer/);
  assert.match(html, /O que registrar/);
  assert.doesNotMatch(html, /Política/);
  assert.match(html, /Para quem autoriza\./);
  assert.match(html, /Para quem executa no recorte\./);
});

test('lacuna no stack', () => {
  const html = renderAudiencePage([
    reading({
      direction: [
        field('Decisão pedida', 'Autorizar exceção para a mudança de baixo risco.'),
        field('Risco de não agir', 'O risco entra quando o arquétipo publicar.', false),
        field('Investimento', 'Custo moderado: tempo de quem já opera o fluxo.'),
        field('O que acompanhar', 'tempo até a mudança seguir.'),
        field('Quando parar', 'deslocar risco para outro ponto do fluxo.'),
      ],
    }),
  ]);
  const stacks = fieldStacks(html);
  const gapStack = stacks.find((stack) => /Risco de não agir/.test(stack));
  assert.ok(gapStack, 'esperava .audience-field-stack para o campo unpublished');
  assert.match(gapStack!, /report-gap/);
});

test('recorrer + bonus', () => {
  const html = renderAudiencePage([reading()]);
  assert.match(html, /A quem recorrer/);
  assert.match(html, /Acompanhamento/);
  assert.match(html, new RegExp(audienceBonus.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('anti-mock', () => {
  const html = renderAudiencePage([reading()]);
  assert.doesNotMatch(html, /Orbital/);
  assert.doesNotMatch(html, /\bCTO\b/);
  assert.doesNotMatch(html, /\bCFO\b/);
  assert.doesNotMatch(html, /\b13%\b/);
  assert.doesNotMatch(html, /\b24%\b/);
  assert.doesNotMatch(html, /\b45%\b/);
  assert.doesNotMatch(html, /\b38%\b/);
  assert.doesNotMatch(html, /Para CTO, CFO/);
});

test('vazio', () => {
  const html = renderAudiencePage([]);
  assert.match(html, /class="[^"]*\breport-gap\b[^"]*"[^>]*>[\s\S]*Nenhum achado publicado/);
  assert.doesNotMatch(html, /class="[^"]*\baudience-decision-grid\b/);
  assert.doesNotMatch(html, /class="[^"]*\baudience-field-stack\b/);
});

test('CSS audience-decision-grid vira 1 coluna em max-width 980px', () => {
  const served = layout('Visão por público', '');
  assert.match(
    served,
    /@media\(max-width:980px\)\{[^}]*\.audience-decision-grid[^}]*grid-template-columns:\s*1fr/,
  );
});

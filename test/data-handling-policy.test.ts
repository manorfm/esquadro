import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app/create-app.js';
import { projectInterviewWelcome } from '../src/modules/assessments/domain/interview-step.js';
import {
  DataHandlingPolicy,
  publishedDataHandlingPolicy,
} from '../src/modules/assessments/domain/data-handling-policy.js';
import { renderDataHandlingPolicy } from '../src/modules/assessments/data-handling-view.js';
import { renderInterviewWelcome } from '../src/modules/assessments/interview-view.js';
import { createDatabase } from '../src/shared/database.js';
import { DomainValidationError } from '../src/shared/errors.js';

const POLICY_LINK_LABEL = 'Como tratamos os dados';

test('DataHandlingPolicy publica version title sections e publicPath /dados', () => {
  for (const invalid of [
    { version: '', title: 'Política', sections: [{ heading: 'A', body: 'B' }] },
    { version: '1', title: '', sections: [{ heading: 'A', body: 'B' }] },
    { version: '1', title: 'Política', sections: [] },
  ] as const) {
    assert.throws(() => DataHandlingPolicy.create(invalid), DomainValidationError);
  }

  const policy = DataHandlingPolicy.create({
    version: '1',
    title: 'Como tratamos os dados',
    sections: [
      { heading: 'Anonimato', body: 'Respostas anônimas.' },
      { heading: 'Limiar', body: 'Resultados com 5 ou mais pessoas.' },
    ],
  });
  assert.equal(policy.version, '1');
  assert.equal(policy.title, 'Como tratamos os dados');
  assert.equal(policy.publicPath, '/dados');
  assert.equal(policy.sections.length, 2);
  assert.equal(policy.sections[0]!.heading, 'Anonimato');
  assert.equal(policy.sections[0]!.body, 'Respostas anônimas.');

  const published = publishedDataHandlingPolicy();
  assert.equal(published.publicPath, '/dados');
  assert.ok(published.version.trim());
  assert.ok(published.title.trim());
  assert.ok(published.sections.length > 0);
  for (const section of published.sections) {
    assert.ok(section.heading.trim());
    assert.ok(section.body.trim());
  }
});

test('boas-vindas omitem link sem publicação e expõem Como tratamos os dados com href /dados', () => {
  const base = { ...projectInterviewWelcome(18), action: '/respond/token/intro' };

  const withoutPublication = renderInterviewWelcome(base);
  assert.doesNotMatch(withoutPublication, /Como tratamos os dados/);
  assert.doesNotMatch(withoutPublication, /href="\/dados"/);
  assert.match(withoutPublication, /Começar/);
  assert.match(withoutPublication, /anônimas/);
  assert.match(withoutPublication, /pausar e voltar/);

  const published = publishedDataHandlingPolicy();
  const withPublication = renderInterviewWelcome({
    ...base,
    policyUrl: published.publicPath,
  });
  assert.match(withPublication, new RegExp(`href="${published.publicPath}"`));
  assert.match(withPublication, new RegExp(`<a[^>]*href="/dados"[^>]*>\\s*${POLICY_LINK_LABEL}\\s*</a>`));
  assert.match(withPublication, /Começar/);
  assert.match(withPublication, /anônimas/);
  assert.match(withPublication, /pausar e voltar/);
});

test('GET /dados devolve HTML escapado sem Orbital CTO percentuais', async () => {
  const fixture = DataHandlingPolicy.create({
    version: 'fixture',
    title: 'Título A & B <script>',
    sections: [{ heading: 'X < Y & Z', body: 'corpo com <tag> & ampersand' }],
  });
  const rendered = renderDataHandlingPolicy(fixture);
  assert.match(rendered, /&amp;/);
  assert.match(rendered, /&lt;/);
  assert.doesNotMatch(rendered, /<script>/);
  assert.doesNotMatch(rendered, /<tag>/);

  const db = createDatabase(':memory:');
  const app = await createApp(db);
  const response = await app.inject({ method: 'GET', url: '/dados' });
  assert.equal(response.statusCode, 200);
  assert.match(String(response.headers['content-type'] ?? ''), /text\/html/);
  const published = publishedDataHandlingPolicy();
  assert.match(response.body, new RegExp(escapeRegExp(published.title)));
  for (const section of published.sections) {
    assert.match(response.body, new RegExp(escapeRegExp(section.heading)));
    assert.match(response.body, new RegExp(escapeRegExp(section.body)));
  }
  assert.doesNotMatch(response.body, /Orbital|CTO|13%|24%/);
  await app.close();
  db.close();
});

test('política afirma anonimato uso nao individual e limiar de 5 sem retencao inventada', () => {
  const published = publishedDataHandlingPolicy();
  const corpus = [published.title, ...published.sections.flatMap((section) => [section.heading, section.body])].join('\n');
  assert.match(corpus, /anônim/i);
  assert.match(corpus, /5/);
  assert.match(corpus, /5 ou mais|agregad|individual/i);
  assert.match(corpus, /Sem uso individual|não.*avaliar.*pessoas|não.*individual/i);
  assert.doesNotMatch(corpus, /\d+\s*dias/i);
  assert.doesNotMatch(corpus, /exclusão sob demanda|excluir sob demanda/i);
  assert.doesNotMatch(corpus, /artigo\s*\d+|LGPD\s*art/i);

  const html = renderDataHandlingPolicy(published);
  assert.match(html, /anônim/i);
  assert.match(html, /5/);
  assert.doesNotMatch(html, /\d+\s*dias/i);
  assert.doesNotMatch(html, /LGPD\s*art|artigo\s*\d+/i);
});

test('pagina e welcome nao pedem aceite nem alteram participations', async () => {
  const published = publishedDataHandlingPolicy();
  const welcome = renderInterviewWelcome({
    ...projectInterviewWelcome(18),
    action: '/respond/token/intro',
    policyUrl: published.publicPath,
  });
  const page = renderDataHandlingPolicy(published);
  for (const html of [welcome, page]) {
    assert.doesNotMatch(html, /checkbox|Li e aceito|Aceitar/);
    assert.doesNotMatch(html, /type="checkbox"/i);
  }

  const db = createDatabase(':memory:');
  const app = await createApp(db);
  const count = () => Number((db.prepare('SELECT COUNT(*) AS total FROM participations').get() as { total: number }).total);
  const before = count();
  const response = await app.inject({ method: 'GET', url: '/dados' });
  assert.equal(response.statusCode, 200);
  assert.equal(count(), before);
  assert.doesNotMatch(response.body, /checkbox|Li e aceito|Aceitar/);
  await app.close();
  db.close();
});

test('politica e welcome com link nao incluem Senioridade nem Tempo na empresa', () => {
  const published = publishedDataHandlingPolicy();
  const welcome = renderInterviewWelcome({
    ...projectInterviewWelcome(18),
    action: '/respond/token/intro',
    policyUrl: published.publicPath,
  });
  const page = renderDataHandlingPolicy(published);
  for (const html of [welcome, page]) {
    assert.doesNotMatch(html, /Senioridade|Tempo na empresa/);
  }
});

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

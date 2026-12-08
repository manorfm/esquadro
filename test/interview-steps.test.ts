import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app/create-app.js';
import { createDatabase } from '../src/shared/database.js';
import { CatalogService } from '../src/modules/catalog/catalog-service.js';
import { ProjectService } from '../src/modules/projects/project-service.js';
import { InvitationService } from '../src/modules/assessments/invitation-service.js';
import { freeTextStrategy } from '../src/modules/catalog/item-catalog.js';
import { graph } from '../src/modules/catalog/assessment-graph.js';
import { projectInterviewStep, projectInterviewWelcome } from '../src/modules/assessments/domain/interview-step.js';
import { renderInterviewComplete, renderInterviewWelcome } from '../src/modules/assessments/interview-view.js';

test('a abertura publica anonimato, tempo e pausa sem o caso de exemplo', () => {
  const welcome = projectInterviewWelcome(18);
  assert.match(welcome.anonymity, /anônimas/);
  assert.match(welcome.anonymity, /5 ou mais/);
  assert.match(welcome.cases, /último deploy/);
  assert.match(welcome.cases, /último incidente/);
  assert.match(welcome.cases, /última meta não atingida/);
  assert.match(welcome.pause, /pausar e voltar/);
  assert.match(welcome.pause, /celular ou no computador/);
  assert.equal(welcome.duration, 'Cerca de 18 minutos.');
  assert.equal(welcome.start, 'Começar');
  const html = renderInterviewWelcome({ ...welcome, action: '/respond/token/intro' });
  assert.match(html, /Começar/);
  assert.match(html, /sistema de trabalho/);
  assert.doesNotMatch(html, /Orbital|Senioridade|Tempo na empresa/);
});

const PERSPECTIVE_KICKER = 'Sobre você · 1 de 2';
const CONTEXT_KICKER = 'Sobre você · 2 de 2';

function interviewKicker(html: string): string {
  return html.match(/class="interview-kicker">\s*([^<]+?)\s*</)?.[1] ?? '';
}

async function openThroughIntro() {
  const db = createDatabase(':memory:');
  new CatalogService(db);
  const app = await createApp(db);
  const projects = new ProjectService(db);
  const created = projects.create(
    'Perspectiva CapsBold',
    'Org/Time',
    'Motivo de fixture para o diagnóstico.',
    '51-200',
    'yes',
    'digital',
  );
  const project = projects.authorize(created.publicId, created.adminSecret)!;
  const unitId = projects.listUnits(String(project.id)).find((unit) => unit.isLeaf)!.id;
  const batch = new InvitationService(db).createBatch(String(project.id), unitId, 1);
  const claim = await app.inject({ method: 'GET', url: `/invite/${batch.tokens[0]}` });
  const resume = claim.headers.location!;
  await app.inject({ method: 'POST', url: `${resume}/intro` });
  return { db, app, resume };
}

test('projectInterviewStep respondent-context kicker 1 de 2', () => {
  const perspective = projectInterviewStep({ id: 'respondent-context' });
  assert.equal(perspective.kind, 'perspective');
  assert.equal(perspective.kicker, PERSPECTIVE_KICKER);
  assert.notEqual(perspective.kicker, 'Sobre você');
  assert.notEqual(perspective.kicker, 'Contexto');
  assert.doesNotMatch(perspective.kicker, /\bOrbital\b/);

  const reading = projectInterviewStep({ id: 'literacy-wip-chart', type: 'scenario' });
  assert.equal(reading.kind, 'reading');
  assert.equal(reading.kicker, 'Leitura de quadro');
});

test('perspectiva ainda roteia sem pontuar', () => {
  const perspective = projectInterviewStep({ id: 'respondent-context' });
  const context = projectInterviewStep({ id: 'work-context', type: 'context' });
  assert.equal(perspective.kind, 'perspective');
  assert.equal(context.kind, 'context');
  assert.match(perspective.why, /não gera pontuação/);
  assert.match(context.why, /não gera pontuação/);
  assert.doesNotMatch(graph.find((node) => node.id === 'respondent-context')!.scenario, /último caso semelhante/);
  assert.doesNotMatch(`${perspective.why} ${context.why}`, /Senioridade|Tempo na empresa/);
});

test('cada passo do grafo diz por que está ali e o aprofundamento só existe no probe', () => {
  const perspective = projectInterviewStep({ id: 'respondent-context' });
  const context = projectInterviewStep({ id: 'work-context', type: 'context' });
  assert.equal(perspective.kind, 'perspective');
  assert.equal(context.kind, 'context');
  assert.match(perspective.why, /não gera pontuação/);
  assert.match(context.why, /não gera pontuação/);
  assert.doesNotMatch(graph.find((node) => node.id === 'respondent-context')!.scenario, /último caso semelhante/);
  assert.doesNotMatch(`${perspective.why} ${context.why}`, /Senioridade|Tempo na empresa/);

  const event = projectInterviewStep({ id: 'urgent-change', type: 'scenario' });
  assert.equal(event.kind, 'event');
  assert.match(event.why, /mais recente/);

  const example = projectInterviewStep({ id: freeTextStrategy.id });
  assert.equal(example.kind, 'example');
  assert.equal(example.maxChars, freeTextStrategy.maxChars);
  assert.match(example.why, /nomes/);

  assert.equal(projectInterviewStep({ id: 'deployment-probe', type: 'probe' }).kind, 'pressure');
  assert.equal(projectInterviewStep({ id: 'release-validation', type: 'probe' }).kind, 'pressure');
  assert.notEqual(projectInterviewStep({ id: 'urgent-change', type: 'scenario' }).kind, 'pressure');

  const reading = projectInterviewStep({ id: 'literacy-wip-chart', type: 'scenario' });
  assert.equal(reading.kind, 'reading');
  assert.equal(reading.kicker, 'Leitura de quadro');
  assert.match(reading.why, /estímulo/);
});

test('perspectiva publica kicker CapsBold Sobre você · 1 de 2', async () => {
  const { db, app, resume } = await openThroughIntro();
  const perspective = await app.inject({ method: 'GET', url: resume });
  assert.equal(perspective.statusCode, 200);
  assert.equal(perspective.body.includes('class="interview-choice"'), true);

  const kicker = interviewKicker(perspective.body);
  assert.equal(kicker, PERSPECTIVE_KICKER, `kicker atual="${kicker}"`);
  assert.notEqual(kicker, 'Sobre você');
  assert.notEqual(kicker, 'Contexto');
  assert.doesNotMatch(perspective.body, /\bOrbital\b/);
  assert.equal(perspective.body.includes('Senioridade na profissão'), false);
  assert.equal(perspective.body.includes('Tempo na empresa'), false);
  assert.doesNotMatch(perspective.body, /class="[^"]*\binterview-stack2\b/);
  assert.match(perspective.body, /não gera pontuação/);

  await app.close();
  db.close();
});

test('após perspectiva Contexto mantém Sobre você · 2 de 2', async () => {
  const { db, app, resume } = await openThroughIntro();
  const perspective = await app.inject({ method: 'GET', url: resume });
  assert.equal(perspective.statusCode, 200);
  assert.equal(perspective.body.includes('class="interview-choice"'), true);

  const answered = await app.inject({
    method: 'POST',
    url: resume,
    payload: { optionId: 'engineering' },
  });
  assert.equal(answered.statusCode, 302);

  const contextStep = await app.inject({ method: 'GET', url: resume });
  assert.equal(contextStep.statusCode, 200);
  const kicker = interviewKicker(contextStep.body);
  assert.equal(kicker, CONTEXT_KICKER, `kicker atual="${kicker}"`);
  assert.notEqual(kicker, PERSPECTIVE_KICKER);
  assert.equal(contextStep.body.includes('Senioridade na profissão'), true);
  assert.equal(contextStep.body.includes('Tempo na empresa'), true);
  assert.match(contextStep.body, /class="[^"]*\binterview-stack2\b/);

  await app.close();
  db.close();
});

test('a conclusão avisa o limiar e que o percurso não reabre', () => {
  const html = renderInterviewComplete();
  assert.match(html, /5 ou mais/);
  assert.match(html, /percurso não reabre/);
  assert.doesNotMatch(html, /Orbital/);
});

test('o convite abre na boas-vindas e só depois na pergunta', async () => {
  const db = createDatabase(':memory:');
  new CatalogService(db);
  const app = await createApp(db);
  const projects = new ProjectService(db);
  const created = projects.create('Entrevista', 'Org/Time', 'Motivo de fixture para o diagnóstico.', '51-200', 'yes', 'digital');
  const project = projects.authorize(created.publicId, created.adminSecret)!;
  const unitId = projects.listUnits(String(project.id)).find((unit) => unit.isLeaf)!.id;
  const batch = new InvitationService(db).createBatch(String(project.id), unitId, 1);
  const claim = await app.inject({ method: 'GET', url: `/invite/${batch.tokens[0]}` });
  const resume = claim.headers.location!;
  const opening = await app.inject({ method: 'GET', url: resume });
  assert.equal(opening.statusCode, 200);
  assert.equal(opening.body.includes('Começar'), true);
  assert.equal(opening.body.includes('class="interview-choice"'), false);
  assert.equal(opening.body.includes('anônimas'), true);
  const started = await app.inject({ method: 'POST', url: `${resume}/intro` });
  assert.equal(started.statusCode, 302);
  const question = await app.inject({ method: 'GET', url: resume });
  assert.equal(question.body.includes('class="interview-choice"'), true);
  assert.equal(question.body.includes('não gera pontuação'), true);
  assert.doesNotMatch(question.body, /Senioridade na profissão|Tempo na empresa/);
  assert.equal(opening.body.includes('.interview-main{flex-direction:column'), true);

  const answeredPerspective = await app.inject({
    method: 'POST',
    url: resume,
    payload: { optionId: 'engineering' },
  });
  assert.equal(answeredPerspective.statusCode, 302);
  const contextStep = await app.inject({ method: 'GET', url: resume });
  assert.equal(contextStep.body.includes('Senioridade na profissão'), true);
  assert.equal(contextStep.body.includes('Tempo na empresa'), true);
  await app.close();
});

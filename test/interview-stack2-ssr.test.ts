import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app/create-app.js';
import { InvitationService } from '../src/modules/assessments/invitation-service.js';
import { ParticipationService } from '../src/modules/assessments/participation-service.js';
import {
  CompanyTenure,
  ProfessionalSeniority,
} from '../src/modules/assessments/domain/respondent-seniority-tenure.js';
import { CatalogService } from '../src/modules/catalog/catalog-service.js';
import { ProjectService } from '../src/modules/projects/project-service.js';
import { createDatabase } from '../src/shared/database.js';
import { layout } from '../src/shared/html.js';

const CONTEXT_KICKER = 'Sobre você · 2 de 2';

const professionalSeniorityCases = [
  ['up-to-2-years', 'Até 2 anos de experiência'],
  ['2-to-5-years', 'De 2 a 5 anos'],
  ['5-to-10-years', 'De 5 a 10 anos'],
  ['over-10-years', 'Mais de 10 anos'],
] as const;

const companyTenureCases = [
  ['under-6-months', 'Menos de 6 meses'],
  ['6-to-24-months', 'De 6 a 24 meses'],
  ['over-2-years', 'Mais de 2 anos'],
] as const;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function fieldsetWithLegend(html: string, legend: string): string {
  const match = html.match(
    new RegExp(
      `<fieldset[^>]*>[\\s\\S]*?<legend[^>]*>\\s*${escapeRegExp(legend)}\\s*<\\/legend>[\\s\\S]*?<\\/fieldset>`,
      'i',
    ),
  );
  assert.ok(match, `fieldset com legend "${legend}" ausente`);
  return match[0]!;
}

function assertStack2Html(html: string): void {
  const seniority = fieldsetWithLegend(html, 'Senioridade na profissão');
  const tenure = fieldsetWithLegend(html, 'Tempo na empresa');

  for (const [id, label] of professionalSeniorityCases) {
    assert.match(
      seniority,
      new RegExp(
        `<input[^>]*type="radio"[^>]*name="professionalSeniority"[^>]*value="${escapeRegExp(id)}"[^>]*>`,
        'i',
      ),
    );
    assert.match(seniority, new RegExp(escapeRegExp(label)));
    assert.equal(ProfessionalSeniority.create(id).label, label);
  }
  for (const [id, label] of companyTenureCases) {
    assert.match(
      tenure,
      new RegExp(
        `<input[^>]*type="radio"[^>]*name="companyTenure"[^>]*value="${escapeRegExp(id)}"[^>]*>`,
        'i',
      ),
    );
    assert.match(tenure, new RegExp(escapeRegExp(label)));
    assert.equal(CompanyTenure.create(id).label, label);
  }

  assert.doesNotMatch(seniority + tenure, /<textarea\b|type="text"/i);
  assert.doesNotMatch(html, /\bvalue="s1"|\bvalue="t1"|\bvalue="junior"|\bOrbital\b/);
}

function assertStack2Layout(html: string): void {
  const kicker = html.match(/class="interview-kicker">\s*([^<]+?)\s*</)?.[1] ?? '';
  assert.equal(kicker, CONTEXT_KICKER, `kicker atual="${kicker}"`);
  assert.notEqual(kicker, 'Contexto');
  assert.doesNotMatch(html, /\bOrbital\b/);

  const wrapper = html.match(
    /<div[^>]*class="[^"]*\binterview-stack2\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
  );
  assert.ok(wrapper, 'wrapper .interview-stack2 ausente');
  const inner = wrapper![1]!;
  assert.match(inner, /<fieldset[\s\S]*?<legend[^>]*>\s*Senioridade na profissão\s*<\/legend>/i);
  assert.match(inner, /<fieldset[\s\S]*?<legend[^>]*>\s*Tempo na empresa\s*<\/legend>/i);

  const served = layout('Contexto', '');
  const stackRule = [...served.matchAll(/\.interview-stack2\s*\{([^}]+)\}/g)]
    .map((match) => match[1]!.replace(/\s+/g, ' '))
    .join(' ');
  assert.ok(stackRule.length > 0, 'regra CSS .interview-stack2 ausente');
  assert.match(stackRule, /display:\s*flex/);
  assert.match(stackRule, /flex-wrap:\s*wrap/);
  assert.match(stackRule, /gap:\s*24px/);

  const fieldsetRule = [
    ...served.matchAll(/\.interview-stack2(?:\s*>\s*fieldset|\s+fieldset)\s*\{([^}]+)\}/g),
  ]
    .map((match) => match[1]!.replace(/\s+/g, ' '))
    .join(' ');
  assert.ok(fieldsetRule.length > 0, 'regra CSS fieldset dentro de .interview-stack2 ausente');
  assert.match(fieldsetRule, /flex:\s*1\s+1\s+260px/);
}

function resumeTokenFrom(resumePath: string): string {
  return resumePath.split('/').at(-1)!;
}

async function openInterview() {
  const db = createDatabase(':memory:');
  new CatalogService(db);
  const app = await createApp(db);
  const projects = new ProjectService(db);
  const participations = new ParticipationService(db);
  const created = projects.create(
    'Stack2 SSR',
    'Empresa/Time A',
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
  const perspective = await app.inject({ method: 'GET', url: resume });
  assert.equal(perspective.body.includes('Senioridade na profissão'), false);
  assert.equal(perspective.body.includes('Tempo na empresa'), false);
  const answered = await app.inject({
    method: 'POST',
    url: resume,
    payload: { optionId: 'engineering' },
  });
  assert.equal(answered.statusCode, 302);
  return { db, app, projects, participations, created, resume };
}

test('render do passo Contexto publica Stack2 canônico com 4+3 opções do domínio', async () => {
  const { renderInterviewStack2 } = await import('../src/modules/assessments/interview-view.js');
  assert.equal(typeof renderInterviewStack2, 'function');
  const html = renderInterviewStack2({ action: '/respond/token/context' });
  assertStack2Html(html);
  assert.match(html, /method="post"/i);
  assert.match(html, /action="\/respond\/token\/context"/);
});

test('layout Contexto: kicker CapsBold e wrapper Stack2 flex lado a lado ~260px', async () => {
  const { renderInterviewStack2 } = await import('../src/modules/assessments/interview-view.js');
  const html = renderInterviewStack2({ action: '/respond/token/context' });
  assertStack2Html(html);
  assertStack2Layout(html);
});

test('GET Contexto após perspectiva serve Stack2; POST válido grava via recordSeniorityTenure', async () => {
  const { db, app, participations, resume } = await openInterview();
  const token = resumeTokenFrom(resume);
  const contextPage = await app.inject({ method: 'GET', url: resume });
  assert.equal(contextPage.statusCode, 200);
  assert.equal(contextPage.body.includes('Senioridade na profissão'), true, 'SSR Stack2 ausente no Contexto');
  assert.equal(contextPage.body.includes('Tempo na empresa'), true);
  assertStack2Html(contextPage.body);
  assertStack2Layout(contextPage.body);

  const before = participations.find(token)!;
  assert.equal(before.professionalSeniority, undefined);
  assert.equal(before.companyTenure, undefined);

  const posted = await app.inject({
    method: 'POST',
    url: `${resume}/context`,
    payload: {
      professionalSeniority: '5-to-10-years',
      companyTenure: '6-to-24-months',
    },
  });
  assert.equal(posted.statusCode, 302);

  const stored = participations.find(token)!;
  assert.equal(stored.professionalSeniority?.id, '5-to-10-years');
  assert.equal(stored.companyTenure?.id, '6-to-24-months');

  await app.close();
  db.close();
});

test('POST Contexto inválido não grava faixas', async () => {
  const { db, app, participations, resume } = await openInterview();
  const token = resumeTokenFrom(resume);

  for (const payload of [
    { professionalSeniority: '', companyTenure: 'under-6-months' },
    { professionalSeniority: 'over-10-years', companyTenure: 'junior' },
    { professionalSeniority: 's1', companyTenure: 't1' },
    { professionalSeniority: '5-to-10-years' },
  ] as const) {
    const response = await app.inject({
      method: 'POST',
      url: `${resume}/context`,
      payload,
    });
    assert.ok(response.statusCode === 400 || response.statusCode === 302, `status=${response.statusCode}`);
    const stored = participations.find(token)!;
    assert.equal(stored.professionalSeniority, undefined);
    assert.equal(stored.companyTenure, undefined);
  }

  await app.close();
  db.close();
});

test('após gravar Stack2 por HTTP o admin não expõe faixas individuais nem Orbital', async () => {
  const { db, app, created, resume } = await openInterview();
  const signalsBefore = Number(
    (db.prepare('SELECT COUNT(*) total FROM assessment_signals').get() as { total: number }).total,
  );

  const posted = await app.inject({
    method: 'POST',
    url: `${resume}/context`,
    payload: {
      professionalSeniority: '2-to-5-years',
      companyTenure: 'over-2-years',
    },
  });
  assert.equal(posted.statusCode, 302);

  const manageUrl = `/projects/${created.publicId}/manage/${created.adminSecret}`;
  const manage = await app.inject({ method: 'GET', url: manageUrl });
  assert.equal(manage.statusCode, 200);
  const unit = db.prepare("SELECT id FROM organization_units WHERE path = 'Empresa/Time A'").get() as {
    id: string;
  };
  const invitationsPage = await app.inject({
    method: 'POST',
    url: `${manageUrl}/invitations`,
    payload: { unitId: unit.id, count: '1' },
  });
  assert.equal(invitationsPage.statusCode, 200);
  const report = await app.inject({ method: 'GET', url: manageUrl });
  const visible = [manage.body, invitationsPage.body, report.body]
    .join('\n')
    .replace(/<style>[\s\S]*?<\/style>/g, '');

  assert.doesNotMatch(visible, /De 2 a 5 anos|Mais de 2 anos/);
  assert.doesNotMatch(visible, /2-to-5-years|over-2-years/);
  assert.doesNotMatch(visible, /\bOrbital\b|mailto:|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|e-mail|nome completo/i);

  const signalsAfter = Number(
    (db.prepare('SELECT COUNT(*) total FROM assessment_signals').get() as { total: number }).total,
  );
  assert.equal(signalsAfter, signalsBefore);

  await app.close();
  db.close();
});

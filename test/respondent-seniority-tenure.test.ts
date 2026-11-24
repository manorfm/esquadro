import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app/create-app.js';
import {
  CompanyTenure,
  ProfessionalSeniority,
} from '../src/modules/assessments/domain/respondent-seniority-tenure.js';
import { InvitationService } from '../src/modules/assessments/invitation-service.js';
import { ParticipationService } from '../src/modules/assessments/participation-service.js';
import { InferenceService } from '../src/modules/inference/inference-service.js';
import { ProjectService } from '../src/modules/projects/project-service.js';
import { createDatabase } from '../src/shared/database.js';
import { DomainValidationError } from '../src/shared/errors.js';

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

const allBandIds = [
  ...professionalSeniorityCases.map(([id]) => id),
  ...companyTenureCases.map(([id]) => id),
] as const;

const allBandLabels = [
  ...professionalSeniorityCases.map(([, label]) => label),
  ...companyTenureCases.map(([, label]) => label),
] as const;

function seedParticipation(db = createDatabase(':memory:')) {
  const projects = new ProjectService(db);
  const invitations = new InvitationService(db);
  const participations = new ParticipationService(db);
  const created = projects.create(
    'Senioridade tenure',
    'Empresa/Time A',
    'Motivo de fixture para o diagnóstico.',
    '51-200',
    'yes',
    'digital',
  );
  const project = projects.authorize(created.publicId, created.adminSecret)!;
  const unit = projects.listUnits(String(project.id)).at(-1)!;
  const [token] = invitations.createBatch(String(project.id), unit.id, 1).tokens;
  const claimed = invitations.claim(token!) as { resumeToken: string };
  return {
    db,
    projects,
    invitations,
    participations,
    created,
    project,
    unit,
    resumeToken: claimed.resumeToken,
  };
}

test('ProfessionalSeniority e CompanyTenure rejeitam inválido e publicam labels estáveis do Stack2', () => {
  for (const invalid of ['', 'unknown', 'junior', 'sênior', 'inicio', 's1', 't1', 'início'] as const) {
    assert.throws(() => ProfessionalSeniority.create(invalid), DomainValidationError);
    assert.throws(() => CompanyTenure.create(invalid), DomainValidationError);
  }

  for (const [id, label] of professionalSeniorityCases) {
    const value = ProfessionalSeniority.create(id);
    assert.equal(value.id, id);
    assert.equal(value.label, label);
  }
  for (const [id, label] of companyTenureCases) {
    const value = CompanyTenure.create(id);
    assert.equal(value.id, id);
    assert.equal(value.label, label);
  }
});

test('participação persiste o par senioridade+tempo em round-trip sem misturar com RespondentWorkContext', () => {
  const { db, participations, resumeToken } = seedParticipation();

  const before = participations.find(resumeToken)!;
  assert.equal(before.professionalSeniority, undefined);
  assert.equal(before.companyTenure, undefined);

  assert.throws(
    () => participations.recordSeniorityTenure(resumeToken, '', 'under-6-months'),
    DomainValidationError,
  );
  assert.throws(
    () => participations.recordSeniorityTenure(resumeToken, 'over-10-years', 'junior'),
    DomainValidationError,
  );
  assert.throws(
    () => participations.recordSeniorityTenure(resumeToken, 'sênior', 'over-2-years'),
    DomainValidationError,
  );

  participations.answer(resumeToken, 'engineering');
  participations.answer(resumeToken, 'build-and-operate');
  participations.recordSeniorityTenure(resumeToken, '5-to-10-years', '6-to-24-months');

  const stored = participations.find(resumeToken)!;
  assert.equal(stored.professionalSeniority?.id, '5-to-10-years');
  assert.equal(stored.professionalSeniority?.label, 'De 5 a 10 anos');
  assert.equal(stored.companyTenure?.id, '6-to-24-months');
  assert.equal(stored.companyTenure?.label, 'De 6 a 24 meses');
  assert.ok(stored.workContext?.responsibilities.includes('operate'));
  assert.equal(stored.workContext?.interviewTrack, 'full-cycle');

  const row = db.prepare('SELECT work_context_json FROM participations WHERE id = ?').get(stored.id) as {
    work_context_json: string;
  };
  assert.doesNotMatch(row.work_context_json, /5-to-10-years|6-to-24-months|De 5 a 10 anos|De 6 a 24 meses|seniority|tenure/i);

  db.close();
});

test('faixas persistidas não geram assessment_signals nem alteram índice, prontidão ou alvo', () => {
  const { db, participations, resumeToken, project } = seedParticipation();
  const inference = new InferenceService(db);
  const projectId = String(project.id);

  const before = inference.report(projectId, 5);
  const signalsBefore = Number(
    (db.prepare('SELECT COUNT(*) total FROM assessment_signals').get() as { total: number }).total,
  );

  participations.recordSeniorityTenure(resumeToken, 'over-10-years', 'under-6-months');

  for (const bandId of allBandIds) {
    const byOption = db
      .prepare('SELECT COUNT(*) total FROM assessment_signals WHERE option_key = ?')
      .get(bandId) as { total: number };
    const byNode = db
      .prepare('SELECT COUNT(*) total FROM assessment_signals WHERE node_key = ?')
      .get(bandId) as { total: number };
    assert.equal(Number(byOption.total), 0, `sinal por option_key=${bandId}`);
    assert.equal(Number(byNode.total), 0, `sinal por node_key=${bandId}`);
  }
  for (const label of allBandLabels) {
    const byPattern = db
      .prepare('SELECT COUNT(*) total FROM assessment_signals WHERE pattern = ? OR capability = ?')
      .get(label, label) as { total: number };
    assert.equal(Number(byPattern.total), 0, `sinal por label=${label}`);
  }

  const signalsAfter = Number(
    (db.prepare('SELECT COUNT(*) total FROM assessment_signals').get() as { total: number }).total,
  );
  assert.equal(signalsAfter, signalsBefore);

  const after = inference.report(projectId, 5);
  assert.deepEqual(after.index, before.index);
  assert.equal(after.index?.published ?? false, false);
  const beforeTarget = before.index?.published ? before.index.target : undefined;
  const afterTarget = after.index?.published ? after.index.target : undefined;
  assert.equal(afterTarget, beforeTarget);
  assert.deepEqual(
    after.findings.map((finding) => finding.solutionReadiness),
    before.findings.map((finding) => finding.solutionReadiness),
  );
  assert.doesNotMatch(JSON.stringify(after), /over-10-years|under-6-months|Mais de 10 anos|Menos de 6 meses/);

  db.close();
});

test('superfícies admin/gestor não listam valor individual das faixas', async () => {
  const { db, participations, resumeToken, created } = seedParticipation();
  const seniority = ProfessionalSeniority.create('2-to-5-years');
  const tenure = CompanyTenure.create('over-2-years');
  participations.recordSeniorityTenure(resumeToken, seniority.id, tenure.id);

  const app = await createApp(db);
  const manageUrl = `/projects/${created.publicId}/manage/${created.adminSecret}`;
  const manage = await app.inject({ method: 'GET', url: manageUrl });
  assert.equal(manage.statusCode, 200);

  const unit = db.prepare("SELECT id FROM organization_units WHERE path = 'Empresa/Time A'").get() as { id: string };
  const invitationsPage = await app.inject({
    method: 'POST',
    url: `${manageUrl}/invitations`,
    payload: { unitId: unit.id, count: '1' },
  });
  assert.equal(invitationsPage.statusCode, 200);

  const report = await app.inject({ method: 'GET', url: manageUrl });
  const surfaces = [manage.body, invitationsPage.body, report.body].join('\n');
  const visible = surfaces.replace(/<style>[\s\S]*?<\/style>/g, '');
  assert.doesNotMatch(visible, new RegExp(seniority.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(visible, new RegExp(tenure.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(visible, /2-to-5-years|over-2-years/);
  assert.doesNotMatch(visible, /mailto:|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|e-mail|nome completo/i);

  await app.close();
  db.close();
});

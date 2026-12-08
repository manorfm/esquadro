import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app/create-app.js';
import { projectDiagnosticLaudo } from '../src/modules/inference/domain/diagnostic-report.js';
import { OrganizationalAreaProjector } from '../src/modules/inference/domain/organizational-areas.js';
import {
  AssessmentReason,
  ProjectDraft,
  laudoComplaintFromAssessmentReason,
} from '../src/modules/projects/domain/project.js';
import { ProjectService } from '../src/modules/projects/project-service.js';
import { createDatabase } from '../src/shared/database.js';
import { DomainValidationError } from '../src/shared/errors.js';

const emptyLaudoInput = {
  outcome: {
    kind: 'correct' as const,
    kindLabel: 'Precisa de correção',
    limiterLabel: 'Aprovação',
    reading: '',
    nextStepTitle: '',
    nextStepBody: '',
  },
  findings: [],
  organizationalAreas: OrganizationalAreaProjector.empty(),
};

test('AssessmentReason rejeita vazio e acima de 1000 caracteres', () => {
  assert.throws(() => AssessmentReason.create(''), DomainValidationError);
  assert.throws(() => AssessmentReason.create('   '), DomainValidationError);
  assert.throws(() => AssessmentReason.create('x'.repeat(1001)), DomainValidationError);
  assert.equal(AssessmentReason.create('a').value, 'a');
  assert.equal(AssessmentReason.create(`  ${'y'.repeat(1000)}  `).value, 'y'.repeat(1000));
  assert.equal(AssessmentReason.create('  Entregamos devagar  ').value, 'Entregamos devagar');
});

test('ProjectDraft.create exige motivo válido', () => {
  assert.throws(() => ProjectDraft.create('Piloto', 'Empresa/Time', '', '51-200', 'yes', 'digital'), DomainValidationError);
  assert.throws(() => ProjectDraft.create('Piloto', 'Empresa/Time', '   ', '51-200', 'yes', 'digital'), DomainValidationError);
  assert.throws(() => ProjectDraft.create('Piloto', 'Empresa/Time', 'z'.repeat(1001), '51-200', 'yes', 'digital'), DomainValidationError);
  const draft = ProjectDraft.create('  Piloto  ', 'Empresa/Time', '  Entregamos sem saber por quê.  ', '51-200', 'yes', 'digital');
  assert.equal(draft.name.value, 'Piloto');
  assert.equal(draft.assessmentReason.value, 'Entregamos sem saber por quê.');
});

test('ProjectService.create persiste e devolve o motivo', () => {
  const db = createDatabase(':memory:');
  const projects = new ProjectService(db);
  const reason = 'Queremos entender por que o ciclo de entrega alongou.';
  const created = projects.create('Motivo persistido', 'Empresa/Time A', reason, '51-200', 'yes', 'digital');
  const project = projects.authorize(created.publicId, created.adminSecret)!;
  assert.equal(projects.assessmentReason(String(project.id)), reason);
  db.close();
});

test('projeto com motivo alimenta complaint do laudo sem persona de mock', () => {
  const db = createDatabase(':memory:');
  const projects = new ProjectService(db);
  const reason = 'Entregamos devagar e não sabemos por quê.';
  const created = projects.create('Laudo com motivo', 'Empresa/Time A', reason, '51-200', 'yes', 'digital');
  const project = projects.authorize(created.publicId, created.adminSecret)!;
  const stored = projects.assessmentReason(String(project.id));
  const complaint = laudoComplaintFromAssessmentReason(stored);
  assert.ok(complaint);
  const laudo = projectDiagnosticLaudo({ ...emptyLaudoInput, complaint });
  assert.ok('quote' in laudo.complaint);
  assert.equal(laudo.complaint.quote, reason);
  assert.equal(laudo.complaint.author, 'Na abertura do projeto');
  const serialized = JSON.stringify(laudo);
  assert.doesNotMatch(serialized, /CTO|Orbital|13%|24%/);
  assert.doesNotMatch(serialized, /O motivo da avaliação ainda não foi registrado no projeto/);
  assert.equal(laudo.unknowns.includes('O motivo da avaliação ainda não foi registrado no projeto.'), false);
  db.close();
});

test('projeto sem motivo (null ou vazio) mantém a lacuna vigente', () => {
  for (const missing of [null, '', '   '] as const) {
    const complaint = laudoComplaintFromAssessmentReason(missing);
    assert.equal(complaint, undefined);
    const laudo = projectDiagnosticLaudo(emptyLaudoInput);
    assert.ok('gap' in laudo.complaint);
    assert.match(laudo.complaint.gap, /ainda não registrou o motivo/);
    assert.ok(laudo.unknowns.includes('O motivo da avaliação ainda não foi registrado no projeto.'));
  }
});

test('schema vigente inclui assessment_reason anulável', () => {
  const db = createDatabase(':memory:');
  const columns = [...db.prepare('PRAGMA table_info(projects)').all()] as Array<{ name: string; notnull: number }>;
  const reason = columns.find((column) => column.name === 'assessment_reason');
  assert.ok(reason, 'coluna assessment_reason ausente');
  assert.equal(reason.notnull, 0);
  db.close();
});

test('POST /projects aceita reason e rejeita ausência', async () => {
  const db = createDatabase(':memory:');
  const app = await createApp(db);
  const projects = new ProjectService(db);
  const reason = 'Ciclo alongou e queremos um diagnóstico.';

  const accepted = await app.inject({
    method: 'POST',
    url: '/projects',
    payload: { name: 'HTTP motivo', hierarchy: 'Empresa/Time A', reason, technologySize: '51-200', regulatedSector: 'yes', organizationStage: 'digital', reportingLine: 'cfo', quoteAuthor: 'Direção de engenharia', regulatedRule: 'Regra do setor' },
  });
  assert.equal(accepted.statusCode, 302);
  const manageUrl = String(accepted.headers.location);
  assert.match(manageUrl, /^\/projects\/[^/]+\/manage\//);
  const [, , publicId, , adminSecret] = manageUrl.split('/');
  const project = projects.authorize(publicId!, adminSecret!)!;
  assert.equal(projects.assessmentReason(String(project.id)), reason);

  const missing = await app.inject({
    method: 'POST',
    url: '/projects',
    payload: { name: 'Sem motivo', hierarchy: 'Empresa/Time B' , technologySize: '51-200', regulatedSector: 'yes', organizationStage: 'digital', reportingLine: 'cfo', quoteAuthor: 'Direção de engenharia', regulatedRule: 'Regra do setor' },
  });
  assert.equal(missing.statusCode, 422);
  assert.match(missing.body, /Não foi possível validar os dados/);
  const visible = missing.body.replace(/<style>[\s\S]*?<\/style>/g, '');
  assert.doesNotMatch(visible, /SQL|stack|DomainValidationError/);

  const invalid = await app.inject({
    method: 'POST',
    url: '/projects',
    payload: { name: 'Motivo inválido', hierarchy: 'Empresa/Time C', reason: '   ' , technologySize: '51-200', regulatedSector: 'yes', organizationStage: 'digital', reportingLine: 'cfo', quoteAuthor: 'Direção de engenharia', regulatedRule: 'Regra do setor' },
  });
  assert.equal(invalid.statusCode, 422);
  assert.notEqual(invalid.statusCode, 500);

  await app.close();
});

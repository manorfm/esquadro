import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app/create-app.js';
import { projectDiagnosticLaudo } from '../src/modules/inference/domain/diagnostic-report.js';
import { OrganizationalAreaProjector } from '../src/modules/inference/domain/organizational-areas.js';
import {
  OrganizationStage,
  ProjectDraft,
  RegulatedSector,
  TechnologySize,
  laudoComplaintFromAssessmentReason,
  laudoContextFromOrgProfile,
  QuoteAuthor,
  RegulatedRule,
  ReportingLine,
} from '../src/modules/projects/domain/project.js';
import { ProjectService } from '../src/modules/projects/project-service.js';
import { createDatabase } from '../src/shared/database.js';
import { DomainValidationError } from '../src/shared/errors.js';
import { layout } from '../src/shared/html.js';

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

const validOrg = {
  technologySize: '51-200',
  regulatedSector: 'yes',
  organizationStage: 'digital',
} as const;

const technologySizeCases = [
  ['up-to-50', 'Até 50 pessoas'],
  ['51-200', '51 a 200'],
  ['201-1000', '201 a 1.000'],
  ['over-1000', 'Mais de 1.000'],
] as const;

const regulatedSectorCases = [
  ['yes', 'Sim'],
  ['no', 'Não'],
] as const;

const organizationStageCases = [
  ['traditional', 'Tradicional'],
  ['digital', 'Digital'],
  ['ai-oriented', 'Orientada por IA'],
] as const;

test('TechnologySize, RegulatedSector e OrganizationStage rejeitam inválido e publicam labels estáveis', () => {
  for (const invalid of ['', 'unknown', '50', 'maybe', 'ai'] as const) {
    assert.throws(() => TechnologySize.create(invalid), DomainValidationError);
    assert.throws(() => RegulatedSector.create(invalid), DomainValidationError);
    assert.throws(() => OrganizationStage.create(invalid), DomainValidationError);
  }

  for (const [id, label] of technologySizeCases) {
    const value = TechnologySize.create(id);
    assert.equal(value.id, id);
    assert.equal(value.label, label);
  }
  for (const [id, label] of regulatedSectorCases) {
    const value = RegulatedSector.create(id);
    assert.equal(value.id, id);
    assert.equal(value.label, label);
  }
  for (const [id, label] of organizationStageCases) {
    const value = OrganizationStage.create(id);
    assert.equal(value.id, id);
    assert.equal(value.label, label);
  }
});

test('ProjectDraft.create exige os três enums além do motivo', () => {
  const reason = 'Entregamos sem saber por quê.';
  assert.throws(
    () => ProjectDraft.create('Piloto', 'Empresa/Time', reason, '', validOrg.regulatedSector, validOrg.organizationStage),
    DomainValidationError,
  );
  assert.throws(
    () => ProjectDraft.create('Piloto', 'Empresa/Time', reason, validOrg.technologySize, '', validOrg.organizationStage),
    DomainValidationError,
  );
  assert.throws(
    () => ProjectDraft.create('Piloto', 'Empresa/Time', reason, validOrg.technologySize, validOrg.regulatedSector, ''),
    DomainValidationError,
  );
  assert.throws(
    () => ProjectDraft.create('Piloto', 'Empresa/Time', reason, 'gigante', validOrg.regulatedSector, validOrg.organizationStage),
    DomainValidationError,
  );

  const draft = ProjectDraft.create(
    '  Piloto  ',
    'Empresa/Time',
    `  ${reason}  `,
    validOrg.technologySize,
    validOrg.regulatedSector,
    validOrg.organizationStage,
  );
  assert.equal(draft.name.value, 'Piloto');
  assert.equal(draft.assessmentReason.value, reason);
  assert.equal(draft.technologySize.id, validOrg.technologySize);
  assert.equal(draft.regulatedSector.id, validOrg.regulatedSector);
  assert.equal(draft.organizationStage.id, validOrg.organizationStage);
});

test('ProjectService persiste e lê de volta os três', () => {
  const db = createDatabase(':memory:');
  const projects = new ProjectService(db);
  const created = projects.create(
    'Contexto persistido',
    'Empresa/Time A',
    'Queremos entender o ciclo.',
    validOrg.technologySize,
    validOrg.regulatedSector,
    validOrg.organizationStage,
  );
  const project = projects.authorize(created.publicId, created.adminSecret)!;
  assert.equal(projects.technologySize(String(project.id)), validOrg.technologySize);
  assert.equal(projects.regulatedSector(String(project.id)), validOrg.regulatedSector);
  assert.equal(projects.organizationStage(String(project.id)), validOrg.organizationStage);
  db.close();
});

test('laudoContextFromOrgProfile com os três gera prosa sem mock; null não empurra gaps vazios', () => {
  const context = laudoContextFromOrgProfile({
    technologySize: validOrg.technologySize,
    regulatedSector: validOrg.regulatedSector,
    organizationStage: validOrg.organizationStage,
  });
  assert.ok(context);
  assert.match(context, /51 a 200/);
  assert.match(context, /Sim/);
  assert.match(context, /Digital/);
  assert.doesNotMatch(context, /A quem tecnologia se reporta|CEO|CFO/);

  const laudo = projectDiagnosticLaudo({ ...emptyLaudoInput, context });
  assert.equal(laudo.context, context);
  const serialized = JSON.stringify(laudo);
  assert.doesNotMatch(serialized, /CTO|Orbital|13%|24%/);

  const missing = laudoContextFromOrgProfile({
    technologySize: null,
    regulatedSector: null,
    organizationStage: null,
  });
  assert.equal(missing, 'O contexto do projeto ainda não foi registrado.');
  const emptyLaudo = projectDiagnosticLaudo({ ...emptyLaudoInput, context: missing });
  assert.equal(emptyLaudo.context, 'O contexto do projeto ainda não foi registrado.');
  assert.equal(emptyLaudo.unknowns.some((item) => /porte|regula|estágio da organização/i.test(item)), false);
});

test('schema 29 inclui as três colunas anuláveis com CHECK', () => {
  const db = createDatabase(':memory:');
  const version = (db.prepare('SELECT MAX(version) version FROM schema_migrations').get() as { version: number }).version;
  assert.equal(version, 31);

  const columns = [...db.prepare('PRAGMA table_info(projects)').all()] as Array<{ name: string; notnull: number }>;
  for (const name of ['technology_size', 'regulated_sector', 'organization_stage', 'reporting_line', 'quote_author', 'regulated_rule'] as const) {
    const column = columns.find((entry) => entry.name === name);
    assert.ok(column, `coluna ${name} ausente`);
    assert.equal(column.notnull, 0);
  }

  const tableSql = String(
    (db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'projects'").get() as { sql: string }).sql,
  );
  assert.match(tableSql, /technology_size[\s\S]*CHECK/i);
  assert.match(tableSql, /regulated_sector[\s\S]*CHECK/i);
  assert.match(tableSql, /organization_stage[\s\S]*CHECK/i);
  assert.match(tableSql, /reporting_line TEXT CHECK\(reporting_line IS NULL OR reporting_line IN \('ceo','cfo','coo','other'\)\)/);

  assert.throws(() => {
    db.prepare(
      `INSERT INTO projects (id, public_id, name, admin_secret_hash, technology_size, created_at)
       VALUES ('bad', 'bad', 'Bad', 'hash', 'gigante', datetime('now'))`,
    ).run();
  });
  db.close();
});

test('POST /projects aceita os três e responde 422 se faltar qualquer um', async () => {
  const db = createDatabase(':memory:');
  const app = await createApp(db);
  const projects = new ProjectService(db);
  const reason = 'Ciclo alongou e queremos um diagnóstico.';

  const accepted = await app.inject({
    method: 'POST',
    url: '/projects',
    payload: {
      name: 'HTTP contexto',
      hierarchy: 'Empresa/Time A',
      reason, technologySize: validOrg.technologySize,
      regulatedSector: validOrg.regulatedSector,
      organizationStage: validOrg.organizationStage,
      reportingLine: 'cfo',
      quoteAuthor: 'Direção de engenharia',
      regulatedRule: 'Pagamentos, sob regras do Banco Central',
    },
  });
  assert.equal(accepted.statusCode, 302);
  const manageUrl = String(accepted.headers.location);
  assert.match(manageUrl, /^\/projects\/[^/]+\/manage\//);
  const [, , publicId, , adminSecret] = manageUrl.split('/');
  const project = projects.authorize(publicId!, adminSecret!)!;
  assert.equal(projects.technologySize(String(project.id)), validOrg.technologySize);
  assert.equal(projects.regulatedSector(String(project.id)), validOrg.regulatedSector);
  assert.equal(projects.organizationStage(String(project.id)), validOrg.organizationStage);
  assert.equal(projects.reportingLine(String(project.id)), 'cfo');
  assert.equal(projects.quoteAuthor(String(project.id)), 'Direção de engenharia');
  assert.equal(projects.regulatedRule(String(project.id)), 'Pagamentos, sob regras do Banco Central');

  for (const missing of [
    { technologySize: validOrg.technologySize, regulatedSector: validOrg.regulatedSector },
    { technologySize: validOrg.technologySize, organizationStage: validOrg.organizationStage },
    { regulatedSector: validOrg.regulatedSector, organizationStage: validOrg.organizationStage },
  ] as const) {
    const rejected = await app.inject({
      method: 'POST',
      url: '/projects',
      payload: { name: 'Sem contexto', hierarchy: 'Empresa/Time B', reason, ...missing },
    });
    assert.equal(rejected.statusCode, 422);
    assert.match(rejected.body, /Não foi possível validar os dados/);
    const visible = rejected.body.replace(/<style>[\s\S]*?<\/style>/g, '');
    assert.doesNotMatch(visible, /SQL|stack|DomainValidationError/);
  }

  await app.close();
});

test('GET /projects/new pede linha de reporte, autor e regra, sem rascunho nem mock', async () => {
  const db = createDatabase(':memory:');
  const app = await createApp(db);
  const page = await app.inject({ method: 'GET', url: '/projects/new' });
  assert.equal(page.statusCode, 200);
  assert.match(page.body, /A quem tecnologia se reporta/);
  assert.match(page.body, /Autor da citação/);
  assert.match(page.body, /Qual regra vale neste setor/);
  assert.match(page.body, /Ajuda a interpretar achados de direção e investimento/);
  assert.doesNotMatch(page.body, /Salvar rascunho|Aceitar e liberar|Orbital|CTO/);
  await app.close();
});

test('linha de reporte, autor e regra do setor entram no rascunho e na citação', () => {
  assert.equal(ReportingLine.create('cfo').phrase(), 'tecnologia sob o CFO');
  assert.equal(ReportingLine.create('other').phrase(), 'tecnologia sob outra linha');
  assert.throws(() => ReportingLine.create('cdo'), DomainValidationError);
  assert.throws(() => QuoteAuthor.create(''), DomainValidationError);
  assert.throws(() => QuoteAuthor.create('x'.repeat(81)), DomainValidationError);
  assert.equal(QuoteAuthor.create('  Direção de engenharia  ').value, 'Direção de engenharia');
  assert.throws(() => RegulatedRule.create('   '), DomainValidationError);

  const reason = 'Entregamos sem saber por quê.';
  assert.throws(
    () => ProjectDraft.create('Piloto', 'Empresa/Time', reason, validOrg.technologySize, validOrg.regulatedSector, validOrg.organizationStage, 'holding', 'Direção', 'regra'),
    DomainValidationError,
  );
  assert.throws(
    () => ProjectDraft.create('Piloto', 'Empresa/Time', reason, validOrg.technologySize, 'yes', validOrg.organizationStage, 'cfo', 'Direção', ''),
    DomainValidationError,
  );
  const draft = ProjectDraft.create(
    'Piloto',
    'Empresa/Time',
    reason,
    validOrg.technologySize,
    'yes',
    validOrg.organizationStage,
    'coo',
    ' Direção de engenharia ',
    '  regra do Banco Central  ',
  );
  assert.equal(draft.reportingLine?.id, 'coo');
  assert.equal(draft.quoteAuthor?.value, 'Direção de engenharia');
  assert.equal(draft.regulatedRule?.value, 'regra do Banco Central');
  const unregulated = ProjectDraft.create(
    'Piloto',
    'Empresa/Time',
    reason,
    validOrg.technologySize,
    'no',
    validOrg.organizationStage,
    'other',
    'Direção',
    'não deve persistir',
  );
  assert.equal(unregulated.regulatedRule, null);

  const complaint = laudoComplaintFromAssessmentReason(reason, 'Direção de engenharia');
  assert.equal(complaint?.quote, reason);
  assert.equal(complaint?.author, 'Direção de engenharia, na abertura do projeto');
  assert.equal(laudoComplaintFromAssessmentReason(reason, null)?.author, 'Na abertura do projeto');
});

test('contexto do laudo nomeia a linha de reporte, a regra e os times', () => {
  const context = laudoContextFromOrgProfile({
    projectName: 'Pagamentos',
    ...validOrg,
    reportingLine: 'cfo',
    regulatedRule: 'Pagamentos, sob regras do Banco Central',
    teamCount: 12,
  });
  assert.match(context, /Pagamentos/);
  assert.match(context, /51 a 200/);
  assert.match(context, /Contexto digital/);
  assert.match(context, /Tecnologia sob o CFO/);
  assert.match(context, /Setor regulado: Pagamentos, sob regras do Banco Central/);
  assert.match(context, /12 times/);
  assert.doesNotMatch(context, /Orbital|CTO|13%/);
});

test('CSS do admin impede radio full-width via layout()', () => {
  const served = layout('Novo projeto', '');
  const adminRadioRule = [
    ...served.matchAll(/\.admin-form\s+input\[type=radio\]\s*\{([^}]+)\}/g),
  ][0]?.[1]?.replace(/\s+/g, ' ') ?? '';
  assert.match(adminRadioRule, /width:\s*auto/);
  const choiceRadioRule = [
    ...served.matchAll(/\.choice\s+input\s*\{([^}]+)\}/g),
  ].map((match) => match[1]!.replace(/\s+/g, ' '));
  assert.ok(choiceRadioRule.some((rule) => /width:\s*auto/.test(rule)));
});

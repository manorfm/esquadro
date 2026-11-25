import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app/create-app.js';
import { createDatabase } from '../src/shared/database.js';
import { projectAreaWalkthrough } from '../src/modules/inference/domain/area-walkthrough.js';
import {
  projectAudienceReadings,
  projectCatalogReadiness,
  projectDiagnosticLaudo,
  projectTreatmentPlan,
} from '../src/modules/inference/domain/diagnostic-report.js';
import {
  leafStageDistribution,
  projectFichaClose,
  projectHowItIs,
  projectNodeDefinition,
  projectPreserve,
  projectReportedReadings,
} from '../src/modules/inference/domain/ficha-node.js';
import { frontierLeaves, projectFrontierBrief } from '../src/modules/inference/domain/learning-frontier.js';
import { projectHistoryComparison } from '../src/modules/inference/domain/reading-history.js';
import { runOrganizationalSynthetic } from '../src/modules/inference/domain/organizational-synthetic.js';
import { OrganizationalAreaProjector, projectFichaTrail } from '../src/modules/inference/domain/organizational-areas.js';
import { projectEngineeringDomains, projectMapRadars, type MapOverview } from '../src/modules/inference/domain/map-matrix.js';
import { InferenceService } from '../src/modules/inference/inference-service.js';
import { ProjectService } from '../src/modules/projects/project-service.js';
import {
  renderAudiencePage,
  renderFrontierPage,
  renderHistoryPage,
  renderMapPage,
  renderNodeCard,
  renderReadinessPage,
  renderTreatmentPage,
  renderWalkthrough,
} from '../src/modules/projects/diagnostic-report-view.js';

const gapOverview: MapOverview = {
  lead: 'Ainda não há achado publicado para localizar o problema no mapa.',
  technology: { published: false, gap: 'Menos de 5 respondentes neste recorte.' },
  systems: [
    { id: 'product', label: 'Produto', status: 'entrevista não atravessou', gap: 'Sem índice publicado neste sistema.' },
    { id: 'engineering', label: 'Engenharia', status: 'entrevista não atravessou', gap: 'Sem índice publicado neste sistema.' },
    { id: 'operations', label: 'Operação', status: 'entrevista não atravessou', gap: 'Sem índice publicado neste sistema.' },
    { id: 'organization', label: 'Organização', status: 'entrevista não atravessou', gap: 'Sem índice publicado neste sistema.' },
  ],
  method: 'Sistemas na ordem do modelo, não por resultado.',
  notice: 'Este diagnóstico descreve o sistema de trabalho. Não use para avaliar pessoas.',
};
import {
  renderCapabilityRadar,
  renderFirstScreen,
} from '../src/modules/projects/project-routes.js';
import type { StageDistribution } from '../src/modules/measurement/domain/measurement-params.js';
import type { SophisticationDistribution } from '../src/modules/inference/domain/sophistication-matrix.js';
import type { OutcomeFinding } from '../src/modules/inference/domain/report-outcome.js';
import type { IndexPublication } from '../src/modules/inference/domain/stage-posterior.js';

const peaked = (stage: 0 | 1 | 2 | 3 | 4): StageDistribution => (
  [0, 1, 2, 3, 4].map((item) => (item === stage ? 1 : 0)) as unknown as StageDistribution
);
const phasePeaked = (phase: 0 | 1 | 2 | 3 | 4 | 5): SophisticationDistribution => (
  [0, 1, 2, 3, 4, 5].map((item) => (item === phase ? 1 : 0)) as unknown as SophisticationDistribution
);

const finding: OutcomeFinding = {
  kind: 'correction',
  pattern: 'integracao-tardia',
  detailCapability: 'continuous-integration',
  title: 'Integrar o trabalho no mesmo dia',
  cause: 'Mudanças se encontram tarde',
  intervention: 'Integrar o trabalho no mesmo dia',
  confidence: 0.9,
  priority: 0.8,
  prescription: { status: 'ready', reason: 'ok' },
  experiment: {
    action: 'Integrar o trabalho no mesmo dia',
    owner: 'Time',
    metric: 'espera',
    reviewHorizon: '30 dias',
    successCriterion: 'A espera cai.',
  },
};

const publishedIndex: Extract<IndexPublication, { published: true }> = {
  published: true,
  index: 40,
  band: [30, 50],
  coverage: 0.8,
  distribution: peaked(2),
  leaves: [
    { id: 'continuous-integration', distribution: peaked(2) },
    { id: 'observability-practice', distribution: peaked(1) },
  ],
};

function places(brief: ReturnType<typeof projectFrontierBrief>) {
  return [...brief.mastered, ...brief.learnable, ...brief.blocked];
}

function assertNoForbidden(html: string, page: string) {
  assert.equal(html.includes('de 4'), false, `${page}: fingerprint "de 4"`);
  assert.equal(html.includes('Estimativa ordinal interna'), false, `${page}: fingerprint "Estimativa ordinal interna"`);
  assert.equal(html.includes('modelo m1'), false, `${page}: fingerprint "modelo m1" em projeto m2`);
  assert.equal(
    html.includes('<summary>Leituras por público</summary>'),
    false,
    `${page}: audienceArchive legado no manage`,
  );
  assert.doesNotMatch(
    html,
    /class="classification-level">\s*\d+\s*·/,
    `${page}: .classification-level ordinal no laudo`,
  );
}

test('travessia das nove páginas só encontra número emitido pela publicação da página', async () => {
  const db = createDatabase(':memory:');
  const { created, projectId } = runOrganizationalSynthetic(db, { band: 'medium' });
  new ProjectService(db).setMeasurementModel(projectId, 'm2');
  const inference = new InferenceService(db);
  const live = inference.report(projectId, 5);
  assert.equal(live.measurementModel, 'm2');

  const publishedLeaves = {
    'observability-practice': { distribution: peaked(1), phaseDistribution: phasePeaked(1) },
    'incident-management': { distribution: peaked(3), phaseDistribution: phasePeaked(2) },
    'release-feedback': { distribution: peaked(2), phaseDistribution: phasePeaked(2) },
    'continuous-integration': { distribution: peaked(2) },
    'reliability-practice': { distribution: peaked(1) },
    'organizational-learning': { distribution: peaked(2) },
  };
  const levelOnlyLeaves = {
    'work-management': { level: 4, coverage: 1 },
    'leadership-management': { level: 4, coverage: 1 },
    'sdlc-automation': { level: 4, coverage: 1 },
    'planning-refinement': { level: 4, coverage: 1 },
    'cloud-security': { level: 4, coverage: 1 },
    'platform-autonomy': { level: 4, coverage: 1 },
  };
  const mixedLeaves = { ...publishedLeaves, ...levelOnlyLeaves };

  const map = OrganizationalAreaProjector.project({
    capabilities: [
      { id: 'continuous-integration', label: 'Integração', level: 2, confidence: 0.8, evidence: 4, hasContradiction: false, coverage: 1 },
      { id: 'work-management', label: 'Fluxo', level: 4, confidence: 0.8, evidence: 4, hasContradiction: false, coverage: 1 },
      { id: 'incident-management', label: 'Incidentes', level: 1, confidence: 0.8, evidence: 4, hasContradiction: false, coverage: 1 },
    ],
    findings: [finding],
  });
  const outcome = {
    kind: 'correct' as const,
    kindLabel: 'Precisa de correção',
    limiterLabel: 'Integração',
    reading: finding.title,
    nextStepTitle: finding.title,
    nextStepBody: finding.intervention,
    finding,
  };

  const laudo = projectDiagnosticLaudo({
    outcome,
    findings: [finding],
    organizationalAreas: map,
    index: publishedIndex,
    instrument: 'Instrumento vigente · modelo m2',
  });
  const laudoHtml = renderFirstScreen({
    outcome,
    classification: { level: 2, label: 'Repetível', limitingCapabilities: ['Integração contínua'] },
    organizationalAreas: map,
    findings: [finding],
    scopes: [],
    areaBase: '/areas',
    capabilityBase: '/capabilities',
    index: publishedIndex,
    instrument: 'Instrumento vigente · modelo m2',
    projectName: 'Fixture m2',
  });

  const mapaHtml = renderMapPage({
    map,
    cut: 'cap',
    areaBase: '/areas',
    capabilityBase: '/capabilities',
    overview: gapOverview,
    engineeringDomains: projectEngineeringDomains({ map }),
    mapRadars: projectMapRadars({ map }),
  });

  const leafDist = leafStageDistribution(publishedIndex, 'continuous-integration');
  const how = projectHowItIs({
    ...(leafDist ? { stageDistribution: leafDist } : {}),
  });
  const radar = renderCapabilityRadar([{
    id: 'continuous-integration',
    label: 'Integração',
    level: 2,
    confidence: 0.8,
    evidence: 4,
    hasContradiction: false,
    assessed: true,
    coverage: 1,
  }], '/capabilities');
  const fichaHtml = renderNodeCard({
    title: 'Integração',
    trail: projectFichaTrail({
      map,
      capabilityId: 'continuous-integration',
      capabilityLabel: 'Integração',
      mapHref: '/report/map',
      areaBase: '/areas',
    }),
    definition: projectNodeDefinition('continuous-integration'),
    how,
    reported: projectReportedReadings({
      capabilityIds: ['continuous-integration'],
      minimum: 5,
      samples: [],
      units: [],
    }),
    detail: `<div class="report-home">${radar}</div>`,
    preserve: projectPreserve('correct'),
    close: projectFichaClose({ nodeId: 'continuous-integration' }),
  });

  const readiness = projectCatalogReadiness(mixedLeaves);
  const prontidaoHtml = renderReadinessPage(readiness);

  const frontierBrief = projectFrontierBrief(frontierLeaves({
    stages: [
      { id: 'continuous-integration', respondents: 6, distribution: peaked(2) },
      { id: 'observability-practice', respondents: 6, distribution: peaked(1) },
      { id: 'incident-management', respondents: 6, distribution: peaked(3) },
      { id: 'release-feedback', respondents: 6, distribution: peaked(2) },
      { id: 'work-management', respondents: 6, distribution: peaked(1) },
      { id: 'leadership-management', respondents: 6, distribution: peaked(1) },
    ],
    phases: new Map([
      ['observability-practice', { distribution: phasePeaked(1), phase: 1 }],
      ['incident-management', { distribution: phasePeaked(2), phase: 2 }],
      ['release-feedback', { distribution: phasePeaked(2), phase: 2 }],
    ]),
  }));
  const levelOnlyFrontier = projectFrontierBrief(levelOnlyLeaves);
  const fronteiraHtml = renderFrontierPage({ ...frontierBrief, readinessHref: '/report/readiness' });

  const plan = projectTreatmentPlan([finding]);
  const planoHtml = renderTreatmentPage(plan);
  assert.match(planoHtml, /class="[^"]*\btreatment-matrix\b/);
  assert.doesNotMatch(planoHtml, /class="[^"]*\btreatment-horizons\b/);

  const operations = map.systems.find((system) => system.id === 'operations')
    ?? map.systems.find((system) => system.id === 'engineering')!;
  const walk = projectAreaWalkthrough({
    area: operations,
    findings: [finding],
    capabilities: [
      { id: 'continuous-integration', label: 'Integração', level: 2 },
      { id: 'work-management', label: 'Fluxo', level: 4 },
    ],
    organizationalAreas: map,
    outcomeKind: 'correct',
    conducts: [{
      action: finding.experiment!.action,
      owner: finding.experiment!.owner,
      success: finding.experiment!.successCriterion,
      horizon: '0-30',
      authority: 'team',
    }],
    pulse: [],
    leaves: mixedLeaves,
  });
  const walkthroughHtml = renderWalkthrough(walk);

  const history = projectHistoryComparison({
    readings: [
      { id: 'a', label: 'Março', index: 20, band: [10, 30], distribution: peaked(1) },
      { id: 'b', label: 'Outubro', index: 40, band: [30, 50], distribution: peaked(2) },
    ],
  });
  const historicoHtml = renderHistoryPage(history);
  assert.match(historicoHtml, /class="[^"]*\bhistory-compare\b/);
  assert.match(historicoHtml, /Comparação/);
  assert.equal(historicoHtml.includes('Orbital'), false);
  assert.equal(historicoHtml.includes('13%'), false);
  assert.equal(historicoHtml.includes('24%'), false);
  assert.equal(historicoHtml.includes('45%'), false);
  assert.doesNotMatch(historicoHtml, /0 a 60%/);

  const audiences = projectAudienceReadings({ findings: [finding], map });
  const audienciasHtml = renderAudiencePage(audiences);

  const app = await createApp(db);
  const base = `/projects/${created.publicId}/manage/${created.adminSecret}`;
  const manage = await app.inject({ method: 'GET', url: base });
  assert.equal(manage.statusCode, 200);
  const capabilityId = live.capabilities.find((capability) => (capability.coverage ?? 0) >= 1)?.id
    ?? live.findings[0]?.detailCapability
    ?? 'continuous-integration';
  const fichaRoute = await app.inject({ method: 'GET', url: `${base}/capabilities/${capabilityId}` });
  assert.equal(fichaRoute.statusCode, 200);
  await app.close();

  const pages: Record<string, string> = {
    laudo: laudoHtml,
    mapa: mapaHtml,
    ficha: `${fichaHtml}\n${fichaRoute.body}`,
    prontidao: prontidaoHtml,
    fronteira: fronteiraHtml,
    plano: planoHtml,
    walkthrough: walkthroughHtml,
    historico: historicoHtml,
    audiencias: audienciasHtml,
    manage: manage.body,
  };

  for (const [page, html] of Object.entries(pages)) {
    assertNoForbidden(html, page);
  }

  // Laudo m2: divergências e rodapé não repetem o rótulo m1.
  assert.equal(JSON.stringify(laudo).includes('modelo m1'), false);
  assert.equal(laudo.footer.instrument.includes('m2'), true);

  // Ficha: distribuição publicada como nuvem/colunas, sem barras nem ordinal de 4.
  assert.equal(how.stage.published, true);
  assert.doesNotMatch(fichaHtml, /class="stage-distribution"/);
  assert.match(fichaHtml, /class="ficha-stage-cloud"/);
  assert.match(fichaHtml, /class="ficha-perspective-columns"/);
  assert.doesNotMatch(fichaHtml, /de 4|Estimativa ordinal interna|formatMaturityLevel/);
  assert.doesNotMatch(fichaRoute.body, /de 4|Estimativa ordinal interna/);

  // Prontidão: folhas só com level não geram % inventado; só entram folhas com distribution.
  const levelOnlyReadiness = projectCatalogReadiness(levelOnlyLeaves);
  assert.ok(levelOnlyReadiness.every((item) => item.gap && !item.assessment));
  const levelOnlyHtml = renderReadinessPage(levelOnlyReadiness);
  assert.equal(/p_k \d/.test(levelOnlyHtml), false);
  assert.equal(levelOnlyHtml.includes('readiness-prereq-grid'), false);
  assert.equal(levelOnlyHtml.includes('readiness-probability'), false);
  for (const item of readiness) {
    if (!item.assessment) continue;
    assert.equal(prontidaoHtml.includes(item.conduct!), true);
    assert.equal(prontidaoHtml.includes('readiness-prereq-grid'), true);
    for (const row of item.assessment.checklist) {
      assert.equal(prontidaoHtml.includes(`${Math.round(row.probability * 100)}%`), true);
      assert.equal(prontidaoHtml.includes(`p_k ${row.probability.toFixed(2)}`), false);
    }
  }

  // Fronteira: folhas só com level não inventam faixa/F via peakedDistribution(level).
  assert.equal(places(levelOnlyFrontier).length, 0, 'folha só com level não entra na fronteira');
  const frontierMarks = places(frontierBrief).flatMap((item) => (item.mark ? [item.mark] : []));
  assert.ok(frontierMarks.length > 0, 'fixture de travessia publica marks F0–F5');
  assert.match(fronteiraHtml, /class="[^"]*\bfrontier-ladder\b/);
  assert.doesNotMatch(fronteiraHtml, /<h2>Dominado<\/h2>/);
  for (const token of ['F0', 'F1', 'F2', 'F3', 'F4', 'F5'] as const) {
    assert.equal(
      fronteiraHtml.includes(token),
      places(frontierBrief).some((item) => item.mark === token),
      `marca ${token} só se a publicação da fronteira a emitiu`,
    );
  }

  // Walkthrough: folhas sem distribution não desenham faixa/estágio inventados por level.
  const levelOnlyWalk = projectAreaWalkthrough({
    area: operations,
    findings: [],
    capabilities: [
      { id: 'work-management', label: 'Fluxo', level: 4 },
    ],
    organizationalAreas: map,
    outcomeKind: 'correct',
    conducts: [],
    pulse: [],
    leaves: { 'work-management': { level: 4, coverage: 1 } },
  });
  const levelOnlyWalkHtml = renderWalkthrough(levelOnlyWalk);
  assert.doesNotMatch(levelOnlyWalkHtml, /Adaptativo|estágio 4|Estágio 4/);
  assert.match(levelOnlyWalkHtml, /report-gap|quando o modelo publicar|ainda não/);
});

/** HTML vivo sem CSS embutido — anti-mock e marcadores tipados olham o conteúdo, não o style. */
function stripInlineStyle(html: string): string {
  return html.replace(/<style[\s\S]*?<\/style>/gi, '');
}

/**
 * Fixture HTTP da travessia §14.
 * `report()` grava a 1ª fotografia; a 2ª entra via `captureIndexReading` com
 * `completed` distinto (mesma amostra continua no-op — honestidade do capture intacta).
 */
function seedHttpTraversalFixture() {
  const db = createDatabase(':memory:');
  const { created, projectId } = runOrganizationalSynthetic(db, { band: 'medium' });
  new ProjectService(db).setMeasurementModel(projectId, 'm2');
  const inference = new InferenceService(db);
  const live = inference.report(projectId, 5);
  assert.equal(live.measurementModel, 'm2');
  assert.ok(live.index?.published, 'fixture medium m2 precisa de índice publicado');

  const first = inference.listIndexReadings(projectId, 1)[0];
  assert.ok(first, 'report() deveria gravar a primeira index_reading');
  const prior = db.prepare(`
    SELECT completed, instrument_version, model_version
    FROM index_readings WHERE project_id = ? AND unit_id IS NULL
    ORDER BY captured_at DESC, rowid DESC LIMIT 1
  `).get(projectId) as { completed: number; instrument_version: string; model_version: string };
  const nextCompleted = Number(prior.completed) + 6;
  const nextIndex = Math.min(100, first.index + 15);
  const halfSpan = Math.max(5, Math.round((first.band[1] - first.band[0]) / 2));
  inference.captureIndexReading(projectId, {
    label: `Leitura · ${nextCompleted} pessoas`,
    index: nextIndex,
    band: [Math.max(0, nextIndex - halfSpan), Math.min(100, nextIndex + halfSpan)],
    ...(first.distribution ? { distribution: first.distribution } : {}),
    ...(first.context ? { context: first.context } : {}),
    ...(first.target !== undefined ? { target: first.target } : {}),
    instrumentVersion: prior.instrument_version,
    modelVersion: prior.model_version,
    completed: nextCompleted,
  });

  const capabilityId = live.capabilities.find((capability) => (capability.coverage ?? 0) >= 1)?.id
    ?? live.findings[0]?.detailCapability
    ?? 'continuous-integration';
  const base = `/projects/${created.publicId}/manage/${created.adminSecret}`;
  return { db, created, projectId, inference, live, capabilityId, base };
}

test('fixture transversal grava duas leituras de índice', () => {
  const { db, projectId, inference } = seedHttpTraversalFixture();
  // Mesma amostra: capture continua no-op; o seed já forçou completed distinto.
  inference.report(projectId, 5);

  const readings = inference.listIndexReadings(projectId, 12);
  assert.ok(readings.length >= 2, `esperado ≥2 index_readings, veio ${readings.length}`);

  const completed = (db.prepare(`
    SELECT completed FROM index_readings WHERE project_id = ? AND unit_id IS NULL
    ORDER BY captured_at ASC, rowid ASC
  `).all(projectId) as Array<{ completed: number }>).map((row) => Number(row.completed));
  assert.ok(completed.length >= 2);
  assert.notEqual(completed[0], completed[1], 'leituras precisam de completed distintos');
});

test('GET history com fixture → history-compare', async () => {
  const { db, projectId, inference, base } = seedHttpTraversalFixture();
  const readings = inference.listIndexReadings(projectId, 12);

  const app = await createApp(db);
  const response = await app.inject({ method: 'GET', url: `${base}/report/history` });
  await app.close();

  assert.equal(response.statusCode, 200);
  const visible = stripInlineStyle(String(response.body));
  assert.match(visible, /class="[^"]*\bhistory-compare\b/);
  assert.doesNotMatch(visible, /\bOrbital\b/);
  // Dois % publicados pelas fotografias — sem banir 13%/24%/45% do HTML vivo.
  assert.ok(readings.length >= 2, `histórico HTTP exige ≥2 leituras; veio ${readings.length}`);
  for (const reading of readings.slice(-2)) {
    assert.equal(visible.includes(`${reading.index}%`), true, `faltou índice publicado ${reading.index}%`);
  }
});

test('travessia HTTP 9 rotas: blocos tipados + anti-Orbital', async () => {
  const { db, capabilityId, base } = seedHttpTraversalFixture();

  const app = await createApp(db);
  const routes: Array<{ page: string; url: string; marker?: RegExp }> = [
    { page: 'laudo', url: base },
    { page: 'mapa', url: `${base}/report/map` },
    { page: 'ficha', url: `${base}/capabilities/${capabilityId}` },
    { page: 'prontidao', url: `${base}/report/readiness`, marker: /class="[^"]*\breadiness-card\b/ },
    { page: 'fronteira', url: `${base}/report/frontier`, marker: /class="[^"]*\bfrontier-ladder\b/ },
    { page: 'plano', url: `${base}/report/treatment`, marker: /class="[^"]*\btreatment-matrix\b/ },
    { page: 'walkthrough', url: `${base}/report/walkthrough/operations`, marker: /class="[^"]*\bcaminho-stack\b/ },
    { page: 'historico', url: `${base}/report/history`, marker: /class="[^"]*\bhistory-compare\b/ },
    { page: 'audiencias', url: `${base}/report/audiences`, marker: /class="[^"]*\baudience-decision-grid\b/ },
  ];

  for (const route of routes) {
    const response = await app.inject({ method: 'GET', url: route.url });
    assert.equal(response.statusCode, 200, `${route.page}: status`);
    const visible = stripInlineStyle(String(response.body));
    assert.doesNotMatch(visible, /\bOrbital\b/, `${route.page}: anti-Orbital`);
    if (route.marker) {
      assert.match(visible, route.marker, `${route.page}: marcador tipado`);
    }
    if (route.page === 'walkthrough') {
      assert.match(visible, /class="[^"]*\breport-section-num\b/, 'walkthrough: report-section-num');
    }
  }
  await app.close();
});

test('assertNoForbidden na travessia HTTP', async () => {
  const { db, capabilityId, base } = seedHttpTraversalFixture();

  const app = await createApp(db);
  const urls = [
    ['laudo', base],
    ['mapa', `${base}/report/map`],
    ['ficha', `${base}/capabilities/${capabilityId}`],
    ['prontidao', `${base}/report/readiness`],
    ['fronteira', `${base}/report/frontier`],
    ['plano', `${base}/report/treatment`],
    ['walkthrough', `${base}/report/walkthrough/operations`],
    ['historico', `${base}/report/history`],
    ['audiencias', `${base}/report/audiences`],
  ] as const;

  for (const [page, url] of urls) {
    const response = await app.inject({ method: 'GET', url });
    assert.equal(response.statusCode, 200, `${page}: status`);
    assertNoForbidden(stripInlineStyle(String(response.body)), page);
  }
  await app.close();
});

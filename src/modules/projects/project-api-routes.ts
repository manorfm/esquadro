import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Database } from '../../shared/database.js';
import { ResourceNotFoundError } from '../../shared/errors.js';
import { InvitationService } from '../assessments/invitation-service.js';
import { InferenceService } from '../inference/inference-service.js';
import { ProjectService } from './project-service.js';

type ProjectParams = { publicId: string };
type BatchParams = ProjectParams & { batchId: string };

export function registerProjectApiRoutes(app: FastifyInstance, db: Database): void {
  const projects = new ProjectService(db);
  const invitations = new InvitationService(db);
  const inference = new InferenceService(db);

  app.post('/api/projects', async (request, reply) => {
    const body = (request.body ?? {}) as {
      name?: string;
      hierarchy?: unknown;
      reason?: string;
      technologySize?: string;
      regulatedSector?: string;
      organizationStage?: string;
      reportingLine?: string;
      quoteAuthor?: string;
      regulatedRule?: string;
    };
    const hierarchy = Array.isArray(body.hierarchy) && body.hierarchy.every((path) => typeof path === 'string')
      ? body.hierarchy.join('\n')
      : '';
    const created = projects.create(
      body.name ?? '',
      hierarchy,
      body.reason ?? '',
      body.technologySize ?? '',
      body.regulatedSector ?? '',
      body.organizationStage ?? '',
      body.reportingLine,
      body.quoteAuthor,
      body.regulatedRule,
    );
    return reply.code(201).send({ publicId: created.publicId, adminToken: created.adminSecret, publicUrl: absoluteUrl(request, `/p/${created.publicId}`) });
  });

  app.get('/api/projects/:publicId', async (request) => {
    const context = authorize(request, projects);
    const projectId = String(context.project.id);
    const report = inference.report(projectId, Number(context.project.minimum_group_size));
    return {
      project: { publicId: context.params.publicId, name: context.project.name, minimumGroupSize: context.project.minimum_group_size },
      units: projects.listUnits(projectId),
      invitationBatches: invitations.listBatches(projectId),
      report: sanitizeReport(report),
    };
  });

  app.post('/api/projects/:publicId/invitation-batches', async (request, reply) => {
    const context = authorize(request, projects);
    const body = (request.body ?? {}) as { unitId?: string; quantity?: number };
    const batch = invitations.createBatch(String(context.project.id), body.unitId ?? '', Number(body.quantity));
    return reply.code(201).send({
      batchId: batch.batchId,
      invitationLinks: batch.tokens.map((token) => absoluteUrl(request, `/invite/${token}`)),
    });
  });

  app.post('/api/projects/:publicId/invitation-batches/:batchId/revoke', async (request) => {
    const context = authorize(request, projects);
    const { batchId } = request.params as BatchParams;
    return { revoked: invitations.revokeBatch(String(context.project.id), batchId) };
  });

  app.post('/api/projects/:publicId/invitation-batches/:batchId/reissue', async (request, reply) => {
    const context = authorize(request, projects);
    const { batchId } = request.params as BatchParams;
    const batch = invitations.reissueBatch(String(context.project.id), batchId);
    return reply.code(201).send({ batchId: batch.batchId, invitationLinks: batch.tokens.map((token) => absoluteUrl(request, `/invite/${token}`)) });
  });
}

function authorize(request: FastifyRequest, projects: ProjectService) {
  const params = request.params as ProjectParams;
  const authorization = request.headers.authorization;
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
  const project = projects.authorize(params.publicId, token);
  if (!project) throw new ResourceNotFoundError();
  return { params, project };
}

function absoluteUrl(request: FastifyRequest, path: string): string {
  return `${request.protocol}://${request.host}${path}`;
}

function sanitizeReport(report: ReturnType<InferenceService['report']>) {
  const finding = (item: ReturnType<InferenceService['report']>['findings'][number]) => ({
    kind: item.kind, capability: item.capability, detailCapability: item.detailCapability, pattern: item.pattern,
    title: item.title, cause: item.cause, intervention: item.intervention, confidence: item.confidence, priority: item.priority,
    priorityFactors: item.priorityFactors,
    constraint: item.constraint, reasons: item.reasons, recommendationEvidence: item.recommendationEvidence, experiment: item.experiment,
    foundation: item.foundation, affectedCapabilities: item.affectedCapabilities, mechanism: item.mechanism, containment: item.containment,
    missingEvidence: item.missingEvidence, impacts: item.impacts, severity: item.severity,
    decisionAuthority: item.decisionAuthority, prescription: item.prescription,
  });
  return {
    completed: report.completed,
    minimum: report.minimum,
    modelVersion: report.modelVersion,
    hypotheses: report.hypotheses.map(sanitizePosterior),
    classification: report.classification,
    findings: report.findings.map(finding),
    areas: report.areas,
    capabilities: report.capabilities,
    capabilityGroups: report.capabilityGroups,
    organizationalAreas: report.organizationalAreas,
    perspectiveGaps: report.perspectiveGaps,
    visibilityGaps: report.visibilityGaps,
    previousMeasurement: report.previousMeasurement,
    calibration: report.calibration,
    scopes: report.scopes.map((scope) => ({ path: scope.path, classification: scope.classification, hypotheses: scope.hypotheses.map(sanitizePosterior), findings: scope.findings.map(finding), areas: scope.areas, capabilities: scope.capabilities, capabilityGroups: scope.capabilityGroups, organizationalAreas: scope.organizationalAreas, perspectiveGaps: scope.perspectiveGaps })),
  };
}

function sanitizePosterior(item: ReturnType<InferenceService['report']>['hypotheses'][number]) {
  return { familyId: item.familyId, capability: item.capability, modelVersion: item.modelVersion, uncertainty: item.entropy, observability: item.observability, population: item.population, hypotheses: item.hypotheses.slice(0, 3), evidenceUsed: item.evidenceUsed, nextQuestion: item.nextQuestionKey ? { key: item.nextQuestionKey, label: item.nextQuestionLabel } : null, missingEvidence: item.hypotheses[0]?.id === 'unknown' ? [item.nextQuestionKey ? 'Aprofundamento causal disponível' : 'Sem discriminador elegível no instrumento vigente'] : [] };
}

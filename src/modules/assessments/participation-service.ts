import { inTransaction, type Database } from '../../shared/database.js';
import { DomainValidationError } from '../../shared/errors.js';
import { hashSecret, id } from '../../shared/ids.js';
import { CatalogService } from '../catalog/catalog-service.js';
import { freeTextStrategy, groupErrorReferent } from '../catalog/item-catalog.js';
import { AssessmentProfile } from './domain/invitation.js';
import { AdaptiveJourneyService } from './adaptive-journey-service.js';
import { CompanyTenure, ProfessionalSeniority } from './domain/respondent-seniority-tenure.js';
import { RespondentWorkContext } from './domain/respondent-work-context.js';
import { FreeTextReviewService } from '../inference/domain/free-text-review.js';

type Participation = {
  id: string;
  profile: string;
  status: string;
  current_node: string;
  graph_version: string;
  workContext: RespondentWorkContext | undefined;
  professionalSeniority: ProfessionalSeniority | undefined;
  companyTenure: CompanyTenure | undefined;
};

export class ParticipationService {
  private readonly catalog: CatalogService;
  private readonly adaptiveJourney: AdaptiveJourneyService;
  private readonly freeTextReviews: FreeTextReviewService;
  constructor(private readonly db: Database) {
    this.catalog = new CatalogService(db);
    this.adaptiveJourney = new AdaptiveJourneyService(db);
    this.freeTextReviews = new FreeTextReviewService(db);
  }

  find(resumeToken: string): Participation | undefined {
    const row = this.db.prepare(
      `SELECT id, profile, status, current_node, graph_version, work_context_json,
              professional_seniority, company_tenure
       FROM participations WHERE resume_hash = ?`,
    ).get(hashSecret(resumeToken)) as unknown as (
      Omit<Participation, 'workContext' | 'professionalSeniority' | 'companyTenure'> & {
        work_context_json: string;
        professional_seniority: string | null;
        company_tenure: string | null;
      }
    ) | undefined;
    if (!row) return undefined;
    return {
      id: row.id,
      profile: row.profile,
      status: row.status,
      current_node: row.current_node,
      graph_version: row.graph_version,
      workContext: RespondentWorkContext.fromJSON(row.work_context_json),
      professionalSeniority: row.professional_seniority
        ? ProfessionalSeniority.create(row.professional_seniority)
        : undefined,
      companyTenure: row.company_tenure ? CompanyTenure.create(row.company_tenure) : undefined,
    };
  }

  recordSeniorityTenure(resumeToken: string, seniorityRaw: string, tenureRaw: string): void {
    const participation = this.find(resumeToken);
    if (!participation || participation.status !== 'in_progress') {
      throw new DomainValidationError();
    }
    const seniority = ProfessionalSeniority.create(seniorityRaw);
    const tenure = CompanyTenure.create(tenureRaw);
    this.db.prepare(
      'UPDATE participations SET professional_seniority = ?, company_tenure = ? WHERE id = ?',
    ).run(seniority.id, tenure.id, participation.id);
  }

  answeredCount(participationId: string): number {
    return Number((this.db.prepare('SELECT COUNT(*) total FROM responses WHERE participation_id = ?').get(participationId) as { total: number }).total);
  }

  introPending(participationId: string): boolean {
    const rows = this.db.prepare('SELECT node_id FROM responses WHERE participation_id = ?').all(participationId) as unknown as Array<{ node_id: string }>;
    if (rows.some((row) => row.node_id === 'interview-welcome')) return false;
    return rows.length === 0;
  }

  acknowledgeIntro(resumeToken: string): void {
    const participation = this.find(resumeToken);
    if (!participation || participation.status !== 'in_progress') return;
    if (!this.introPending(participation.id)) return;
    this.db.prepare('INSERT INTO responses (id, participation_id, node_id, option_id, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(id(), participation.id, 'interview-welcome', 'start', new Date().toISOString());
  }

  seniorityTenurePending(participation: Participation): boolean {
    if (participation.status !== 'in_progress') return false;
    if (participation.professionalSeniority && participation.companyTenure) return false;
    if (participation.current_node !== 'work-context') return false;
    return this.hasAnswered(participation.id, 'respondent-context');
  }

  answer(resumeToken: string, optionId: string, extras?: { freeText?: string }): 'next' | 'complete' | 'invalid' {
    const participation = this.find(resumeToken);
    if (!participation || participation.status !== 'in_progress') return 'invalid';
    const node = this.catalog.getNode(participation.graph_version, participation.current_node, participation.profile);
    const option = node?.options.find((item) => item.id === optionId);
    if (!node || !option) return 'invalid';
    if (node.id === freeTextStrategy.id && optionId === 'submitted') {
      const text = extras?.freeText?.trim() ?? '';
      if (text.length < 8) return 'invalid';
    }
    const now = new Date().toISOString();
    return inTransaction(this.db, () => {
      this.db.prepare('INSERT INTO responses (id, participation_id, node_id, option_id, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(id(), participation.id, node.id, option.id, now);
      if (node.id === freeTextStrategy.id && optionId === 'submitted' && extras?.freeText) {
        const row = this.db.prepare('SELECT project_id, unit_id FROM participations WHERE id = ?')
          .get(participation.id) as { project_id: string; unit_id: string };
        this.freeTextReviews.enqueue({
          projectId: String(row.project_id),
          unitId: row.unit_id,
          nodeId: freeTextStrategy.id,
          rawText: extras.freeText,
        });
      }
      if (node.id === 'respondent-context') {
        const profile = AssessmentProfile.create(option.id);
        this.db.prepare('UPDATE participations SET profile = ? WHERE id = ?').run(profile.value, participation.id);
      }
      if (node.id === 'work-context' && option.id !== 'cannot-observe') {
        const workContext = RespondentWorkContext.fromOption(option.id);
        this.db.prepare('UPDATE participations SET work_context_json = ? WHERE id = ?').run(JSON.stringify(workContext), participation.id);
      }
      const effectiveProfile = node.id === 'respondent-context' ? option.id : participation.profile;
      const effectiveContext = node.id === 'work-context' && option.id !== 'cannot-observe' ? RespondentWorkContext.fromOption(option.id) : participation.workContext;
      const declarativeNext = this.catalog.nextNode(participation.graph_version, node.id, option.id, effectiveProfile, effectiveContext);
      const rotatedVignette = node.id === 'work-context'
        ? this.adaptiveJourney.selectVignette(participation.id)
        : undefined;
      const listArm = node.id === groupErrorReferent.id
        ? this.adaptiveJourney.selectListTechnique(participation.id)
        : undefined;
      const afterListFreeText = node.id.startsWith('list-')
        ? this.adaptiveJourney.selectFreeText(participation.id)
        : undefined;
      const preferredNext = (listArm && !this.hasAnswered(participation.id, listArm))
        ? listArm
        : (afterListFreeText && !this.hasAnswered(participation.id, afterListFreeText)
          ? afterListFreeText
          : (rotatedVignette && !this.hasAnswered(participation.id, rotatedVignette)
            ? rotatedVignette
            : declarativeNext));
      const next = preferredNext && !this.hasAnswered(participation.id, preferredNext)
        ? preferredNext
        : this.adaptiveJourney.selectAfterTerminal(participation.id, effectiveProfile, participation.graph_version);
      if (next) {
        this.db.prepare('UPDATE participations SET current_node = ? WHERE id = ?').run(next, participation.id);
      } else {
        this.db.prepare("UPDATE participations SET status = 'completed', completed_at = ? WHERE id = ?").run(now, participation.id);
      }
      return next ? 'next' : 'complete';
    }, 'IMMEDIATE');
  }

  private hasAnswered(participationId: string, nodeId: string): boolean {
    return Boolean(this.db.prepare('SELECT 1 FROM responses WHERE participation_id = ? AND node_id = ?').get(participationId, nodeId));
  }
}

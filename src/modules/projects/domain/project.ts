import { DomainValidationError } from '../../../shared/errors.js';

export class ProjectName {
  private constructor(public readonly value: string) {}

  static create(raw: string): ProjectName {
    const value = raw.trim();
    if (!value || value.length > 100) throw new DomainValidationError();
    return new ProjectName(value);
  }
}

export class OrganizationPath {
  private constructor(public readonly segments: readonly string[]) {}

  static create(raw: string): OrganizationPath {
    const rawSegments = raw.split('/');
    if (rawSegments.some((segment) => !segment.trim())) throw new DomainValidationError();
    const segments = rawSegments.map((segment) => segment.trim());
    if (segments.length < 1 || segments.length > 12 || segments.some((segment) => segment.length > 80)) throw new DomainValidationError();
    return new OrganizationPath(segments);
  }

  get value(): string { return this.segments.join('/'); }
}

export class AssessmentReason {
  private constructor(public readonly value: string) {}

  static create(raw: string): AssessmentReason {
    const value = raw.trim();
    if (!value || value.length > 1000) throw new DomainValidationError();
    return new AssessmentReason(value);
  }
}

const technologySizeLabels = {
  'up-to-50': 'Até 50 pessoas',
  '51-200': '51 a 200',
  '201-1000': '201 a 1.000',
  'over-1000': 'Mais de 1.000',
} as const;

export type TechnologySizeId = keyof typeof technologySizeLabels;

export class TechnologySize {
  private constructor(public readonly id: TechnologySizeId, public readonly label: string) {}

  static create(raw: string): TechnologySize {
    if (!Object.hasOwn(technologySizeLabels, raw)) throw new DomainValidationError();
    const id = raw as TechnologySizeId;
    return new TechnologySize(id, technologySizeLabels[id]);
  }
}

const regulatedSectorLabels = {
  yes: 'Sim',
  no: 'Não',
} as const;

export type RegulatedSectorId = keyof typeof regulatedSectorLabels;

export class RegulatedSector {
  private constructor(public readonly id: RegulatedSectorId, public readonly label: string) {}

  static create(raw: string): RegulatedSector {
    if (!Object.hasOwn(regulatedSectorLabels, raw)) throw new DomainValidationError();
    const id = raw as RegulatedSectorId;
    return new RegulatedSector(id, regulatedSectorLabels[id]);
  }
}

const organizationStageLabels = {
  traditional: 'Tradicional',
  digital: 'Digital',
  'ai-oriented': 'Orientada por IA',
} as const;

export type OrganizationStageId = keyof typeof organizationStageLabels;

export class OrganizationStage {
  private constructor(public readonly id: OrganizationStageId, public readonly label: string) {}

  static create(raw: string): OrganizationStage {
    if (!Object.hasOwn(organizationStageLabels, raw)) throw new DomainValidationError();
    const id = raw as OrganizationStageId;
    return new OrganizationStage(id, organizationStageLabels[id]);
  }
}

const reportingLineLabels = {
  ceo: 'CEO',
  cfo: 'CFO',
  coo: 'COO',
  other: 'Outro',
} as const;

export type ReportingLineId = keyof typeof reportingLineLabels;

export class ReportingLine {
  private constructor(public readonly id: ReportingLineId, public readonly label: string) {}

  static create(raw: string): ReportingLine {
    if (!Object.hasOwn(reportingLineLabels, raw)) throw new DomainValidationError();
    const id = raw as ReportingLineId;
    return new ReportingLine(id, reportingLineLabels[id]);
  }

  phrase(): string {
    return this.id === 'other' ? 'tecnologia sob outra linha' : `tecnologia sob o ${this.label}`;
  }
}

export class QuoteAuthor {
  private constructor(public readonly value: string) {}

  static create(raw: string): QuoteAuthor {
    const value = raw.trim();
    if (!value || value.length > 80) throw new DomainValidationError();
    return new QuoteAuthor(value);
  }
}

export class RegulatedRule {
  private constructor(public readonly value: string) {}

  static create(raw: string): RegulatedRule {
    const value = raw.trim();
    if (!value || value.length > 500) throw new DomainValidationError();
    return new RegulatedRule(value);
  }
}

export function laudoComplaintFromAssessmentReason(
  reason: string | null | undefined,
  author?: string | null,
): { quote: string; author: string } | undefined {
  const quote = reason?.trim() ?? '';
  if (!quote) return undefined;
  const who = author?.trim() ?? '';
  return { quote, author: who ? `${who}, na abertura do projeto` : 'Na abertura do projeto' };
}

function stageContextLine(stage: OrganizationStage): string {
  if (stage.id === 'digital') return 'Contexto digital.';
  if (stage.id === 'traditional') return 'Contexto tradicional.';
  return 'Contexto orientada por IA.';
}

export function laudoContextFromOrgProfile(profile: {
  technologySize: string | null | undefined;
  regulatedSector: string | null | undefined;
  organizationStage: string | null | undefined;
  projectName?: string | null | undefined;
  reportingLine?: string | null | undefined;
  regulatedRule?: string | null | undefined;
  teamCount?: number | null | undefined;
}): string {
  const size = profile.technologySize?.trim() ?? '';
  const sector = profile.regulatedSector?.trim() ?? '';
  const stage = profile.organizationStage?.trim() ?? '';
  if (!size || !sector || !stage) return 'O contexto do projeto ainda não foi registrado.';
  let sizeLabel: string;
  let sectorLabel: string;
  let stageValue: OrganizationStage;
  let reporting: ReportingLine | null = null;
  try {
    sizeLabel = TechnologySize.create(size).label;
    const sectorValue = RegulatedSector.create(sector);
    sectorLabel = sectorValue.label;
    stageValue = OrganizationStage.create(stage);
    const reportingRaw = profile.reportingLine?.trim() ?? '';
    if (reportingRaw) reporting = ReportingLine.create(reportingRaw);
  } catch {
    return 'O contexto do projeto ainda não foi registrado.';
  }
  const rule = profile.regulatedRule?.trim() ?? '';
  const sectorLine = sector === 'yes' && rule
    ? `Setor regulado: ${rule}.`
    : `Setor regulado: ${sectorLabel}.`;
  const reportingLine = reporting
    ? `${reporting.phrase().charAt(0).toUpperCase()}${reporting.phrase().slice(1)}.`
    : '';
  const teams = typeof profile.teamCount === 'number' && profile.teamCount >= 0
    ? (profile.teamCount === 1 ? '1 time.' : `${profile.teamCount} times.`)
    : '';
  const prose = [
    `Porte da área de tecnologia: ${sizeLabel}.`,
    stageContextLine(stageValue),
    `Estágio da organização: ${stageValue.label}.`,
    reportingLine,
    sectorLine,
    teams,
  ].filter(Boolean).join(' ');
  const name = profile.projectName?.trim() ?? '';
  return name ? `${name}. ${prose}` : prose;
}

export class ProjectDraft {
  private constructor(
    public readonly name: ProjectName,
    public readonly organizationPaths: readonly OrganizationPath[],
    public readonly assessmentReason: AssessmentReason,
    public readonly technologySize: TechnologySize,
    public readonly regulatedSector: RegulatedSector,
    public readonly organizationStage: OrganizationStage,
    public readonly reportingLine: ReportingLine | null,
    public readonly quoteAuthor: QuoteAuthor | null,
    public readonly regulatedRule: RegulatedRule | null,
  ) {}

  static create(
    rawName: string,
    rawHierarchy: string,
    rawReason: string,
    rawTechnologySize: string,
    rawRegulatedSector: string,
    rawOrganizationStage: string,
    rawReportingLine?: string,
    rawQuoteAuthor?: string,
    rawRegulatedRule?: string,
  ): ProjectDraft {
    const paths = rawHierarchy.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map(OrganizationPath.create);
    if (!paths.length || paths.length > 200) throw new DomainValidationError();
    const unique = new Map(paths.map((path) => [path.value, path]));
    const regulatedSector = RegulatedSector.create(rawRegulatedSector);
    const reportingLine = rawReportingLine === undefined ? null : ReportingLine.create(rawReportingLine);
    const quoteAuthor = rawQuoteAuthor === undefined ? null : QuoteAuthor.create(rawQuoteAuthor);
    const regulatedRule = regulatedSector.id === 'yes' && rawRegulatedRule !== undefined
      ? RegulatedRule.create(rawRegulatedRule)
      : null;
    return new ProjectDraft(
      ProjectName.create(rawName),
      [...unique.values()],
      AssessmentReason.create(rawReason),
      TechnologySize.create(rawTechnologySize),
      regulatedSector,
      OrganizationStage.create(rawOrganizationStage),
      reportingLine,
      quoteAuthor,
      regulatedRule,
    );
  }
}

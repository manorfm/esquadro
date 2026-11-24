import { DomainValidationError } from '../../../shared/errors.js';

const professionalSeniorityLabels = {
  'up-to-2-years': 'Até 2 anos de experiência',
  '2-to-5-years': 'De 2 a 5 anos',
  '5-to-10-years': 'De 5 a 10 anos',
  'over-10-years': 'Mais de 10 anos',
} as const;

export type ProfessionalSeniorityId = keyof typeof professionalSeniorityLabels;

export class ProfessionalSeniority {
  private constructor(public readonly id: ProfessionalSeniorityId, public readonly label: string) {}

  static create(raw: string): ProfessionalSeniority {
    if (!Object.hasOwn(professionalSeniorityLabels, raw)) throw new DomainValidationError();
    const id = raw as ProfessionalSeniorityId;
    return new ProfessionalSeniority(id, professionalSeniorityLabels[id]);
  }

  static options(): ReadonlyArray<{ id: ProfessionalSeniorityId; label: string }> {
    return (Object.keys(professionalSeniorityLabels) as ProfessionalSeniorityId[]).map((id) => ({
      id,
      label: professionalSeniorityLabels[id],
    }));
  }
}

const companyTenureLabels = {
  'under-6-months': 'Menos de 6 meses',
  '6-to-24-months': 'De 6 a 24 meses',
  'over-2-years': 'Mais de 2 anos',
} as const;

export type CompanyTenureId = keyof typeof companyTenureLabels;

export class CompanyTenure {
  private constructor(public readonly id: CompanyTenureId, public readonly label: string) {}

  static create(raw: string): CompanyTenure {
    if (!Object.hasOwn(companyTenureLabels, raw)) throw new DomainValidationError();
    const id = raw as CompanyTenureId;
    return new CompanyTenure(id, companyTenureLabels[id]);
  }

  static options(): ReadonlyArray<{ id: CompanyTenureId; label: string }> {
    return (Object.keys(companyTenureLabels) as CompanyTenureId[]).map((id) => ({
      id,
      label: companyTenureLabels[id],
    }));
  }
}

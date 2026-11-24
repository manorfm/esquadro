import { DomainValidationError } from '../../../shared/errors.js';

export type DataHandlingPolicySection = {
  heading: string;
  body: string;
};

export type DataHandlingPolicyInput = {
  version: string;
  title: string;
  sections: readonly DataHandlingPolicySection[];
};

export class DataHandlingPolicy {
  readonly publicPath = '/dados' as const;

  private constructor(
    readonly version: string,
    readonly title: string,
    readonly sections: readonly DataHandlingPolicySection[],
  ) {}

  static create(input: DataHandlingPolicyInput): DataHandlingPolicy {
    const version = input.version.trim();
    const title = input.title.trim();
    if (!version || !title || input.sections.length === 0) throw new DomainValidationError();
    const sections = input.sections.map((section) => {
      const heading = section.heading.trim();
      const body = section.body.trim();
      if (!heading || !body) throw new DomainValidationError();
      return { heading, body };
    });
    return new DataHandlingPolicy(version, title, sections);
  }
}

const PUBLISHED = DataHandlingPolicy.create({
  version: 'data-handling-v1',
  title: 'Como tratamos os dados',
  sections: [
    {
      heading: 'Anonimato',
      body: 'Suas respostas são anônimas. Ninguém da sua empresa vê o que você escreveu.',
    },
    {
      heading: 'Limiar de agregação',
      body: 'Resultados só aparecem com 5 ou mais pessoas, de forma agregada.',
    },
    {
      heading: 'Sem uso individual',
      body: 'Os resultados descrevem o sistema de trabalho. Não serão usados para avaliar, promover, desligar ou comparar pessoas. Não há acesso a respostas individuais.',
    },
  ],
});

export function publishedDataHandlingPolicy(): DataHandlingPolicy {
  return PUBLISHED;
}

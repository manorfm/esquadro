import { CapabilityTaxonomy, capabilityPillarIds } from './capability-taxonomy.js';
import { publishDomainSlices, publishPillarSlices, publishSystemSlices } from './diagnostic-report.js';
import type { IndexPublication, MaturitySlice } from './stage-posterior.js';
import { projectSystemTiles, type OrganizationalAreaMap, type OrganizationalAreaNode } from './organizational-areas.js';

export type MapColumn = { id: string; label: string; leafIds: string[] };

export type MapCell =
  | { kind: 'uncovered' }
  | { kind: 'unpublished' }
  | { kind: 'estimate'; index: number; band?: [number, number]; coverage?: number }
  | { kind: 'divergence'; left: string; right: string; distancePoints?: number; interpretation?: string };

export type RolledUpUnit = { label: string; parent: string; completed: number };

export const STRUCTURE_ROLLUP_HEADING = 'O que subiu de nível';
export const STRUCTURE_ROLLUP_NOTICE = 'As respostas entram no índice da área e não ganham linha.';

export type StructureMatrix = {
  columns: MapColumn[];
  rows: Array<{ label: string; completed: number; cells: MapCell[] }>;
  rolledUp?: RolledUpUnit[];
  withheld?: string | null;
};

export type PerspectiveRadarAxis = {
  id: string;
  label: string;
  state: 'published' | 'unevaluated';
  index?: number;
};

export type PerspectiveRadar = {
  label: string;
  completed: number;
  axes: PerspectiveRadarAxis[];
};

export type PerspectiveOverlay = {
  higher: { label: string; completed: number };
  lower: { label: string; completed: number };
  distancePoints: number;
  columnLabel: string;
};

export type PerspectivePairSide = {
  label: string;
  completed: number;
  index?: number;
  band?: [number, number];
};

export type PerspectivePairCard = {
  columnId: string;
  columnLabel: string;
  capabilityId?: string;
  left: string;
  right: string;
  phrase?: string;
  looser: PerspectivePairSide[];
  tighter: PerspectivePairSide[];
};

export type PerspectiveMatrix = {
  columns: MapColumn[];
  rows: Array<{ label: string; completed: number; cells: MapCell[] }>;
  withoutOwnRow: Array<{ label: string; completed: number }>;
  withheld: string | null;
  notice: string;
  radars?: PerspectiveRadar[];
  overlay?: PerspectiveOverlay;
  pairs?: PerspectivePairCard[];
};

export type PerspectiveSample = {
  label: string;
  completed: number;
  readings: Array<{ capabilityId: string; signals: number; mean: number; index?: number; band?: [number, number] }>;
};

export type MapLegendMark = { id: 'estimate' | 'band' | 'target'; label: string; value: string };

export type MapLegend = { marks: MapLegendMark[]; gap: string | null };

export function projectMapLegend(index?: IndexPublication): MapLegend {
  if (!index?.published) return { marks: [], gap: mapCopy.estimateGap };
  const marks: MapLegendMark[] = [
    { id: 'estimate', label: 'estimativa', value: `${index.index}%` },
    { id: 'band', label: 'faixa', value: `${index.band[0]}–${index.band[1]}%` },
  ];
  if (index.target !== undefined) marks.push({ id: 'target', label: 'alvo', value: `${index.target}%` });
  return { marks, gap: null };
}

export type MapOverview = {
  lead: string;
  technology:
    | { published: true; index: number; band: [number, number]; coverage: number; target?: number }
    | { published: false; gap: string };
  systems: Array<{
    id: string;
    label: string;
    status: string;
    reading?: MaturitySlice;
    gap?: string;
  }>;
  method: string;
  notice: string;
  openSystem?: { id: string; label: string };
};

const SYSTEM_GAP = 'Sem índice publicado neste sistema.';
const OVERVIEW_METHOD = 'Sistemas na ordem do modelo, não por resultado.';
const OVERVIEW_NOTICE = 'Este diagnóstico descreve o sistema de trabalho. Não use para avaliar pessoas.';
const OVERVIEW_LEAD_GAP = 'Ainda não há achado publicado para localizar o problema no mapa.';

export function projectMapOverview(input: {
  map: OrganizationalAreaMap;
  findings?: Array<{ path: string; title?: string; mechanism?: string }>;
  index?: IndexPublication;
}): MapOverview {
  const path = input.findings?.find((finding) => finding.path.trim())?.path.trim();
  const lead = path ? overviewLeadFromPath(path) : OVERVIEW_LEAD_GAP;
  const openSystem = openSystemFromPath(input.map, path);
  const technology = overviewTechnology(input.index);
  const slices = input.index?.published && input.index.leaves
    ? publishSystemSlices(input.index.leaves, input.map)
    : {};
  const systems = projectSystemTiles(input.map).map((tile) => {
    const reading = slices[tile.id as keyof typeof slices];
    return reading
      ? { id: tile.id, label: tile.label, status: tile.status, reading }
      : { id: tile.id, label: tile.label, status: tile.status, gap: SYSTEM_GAP };
  });
  return {
    lead,
    technology,
    systems,
    method: OVERVIEW_METHOD,
    notice: OVERVIEW_NOTICE,
    ...(openSystem ? { openSystem } : {}),
  };
}

function openSystemFromPath(map: OrganizationalAreaMap, path: string | undefined): { id: string; label: string } | undefined {
  const first = path?.split('›').map((part) => part.trim()).filter(Boolean)[0];
  if (!first) return undefined;
  const system = map.systems.find((item) => item.label === first || item.id === first);
  if (!system) return undefined;
  return { id: system.id, label: system.label };
}

function overviewLeadFromPath(path: string): string {
  const segments = path.split('›').map((part) => part.trim()).filter(Boolean);
  const place = segments.slice(0, 2).join(' › ');
  return `O problema se concentra em ${place}. Abra um bloco para descer até a capacidade.`;
}

function overviewTechnology(index?: IndexPublication): MapOverview['technology'] {
  if (!index) return { published: false, gap: mapCopy.estimateGap };
  if (!index.published) return { published: false, gap: index.reason };
  return {
    published: true,
    index: index.index,
    band: index.band,
    coverage: index.coverage,
    ...(index.target !== undefined ? { target: index.target } : {}),
  };
}

export type EngineeringDomain = {
  id: string;
  label: string;
  reading?: MaturitySlice;
  state: 'published' | 'unevaluated';
  note?: string;
};

export type EngineeringDomains = {
  title: string;
  method: string;
  legend: string;
  domains: EngineeringDomain[];
};

const DOMAINS_TITLE = 'Engenharia por domínio';
const DOMAINS_METHOD = 'Domínios na ordem do modelo, não por resultado.';
const DOMAINS_LEGEND = 'losango = estimativa · traço = faixa · linha vertical = alvo';
const DOMAIN_UNEVALUATED = 'Não avaliado';

export function projectEngineeringDomains(input: {
  map: OrganizationalAreaMap;
  index?: IndexPublication;
}): EngineeringDomains {
  const engineering = input.map.systems.find((system) => system.id === 'engineering');
  const groups = (engineering?.children ?? []).filter((child) => child.kind === 'group');
  const slices = input.index?.published && input.index.leaves
    ? publishDomainSlices(input.index.leaves, input.map)
    : {};
  const domains = groups.map((group) => {
    const reading = slices[group.id as keyof typeof slices];
    return reading
      ? { id: group.id, label: group.label, state: 'published' as const, reading }
      : { id: group.id, label: group.label, state: 'unevaluated' as const, note: DOMAIN_UNEVALUATED };
  });
  return { title: DOMAINS_TITLE, method: DOMAINS_METHOD, legend: DOMAINS_LEGEND, domains };
}

export type MapRadarAxis = {
  id: string;
  label: string;
  state: 'published' | 'unevaluated';
  reading?: MaturitySlice;
  note?: string;
};

export type MapRadarPanel = {
  title: string;
  notice: string;
  axes: MapRadarAxis[];
};

export type MapRadars = {
  domains: MapRadarPanel;
  capabilities: MapRadarPanel;
};

const RADARS_NOTICE = 'Eixo não avaliado fica fora do polígono e não vale zero.';

export { RADAR_COMPRESSED_SCALE, RADAR_DISPLAY_CEILING, radarDisplayScale } from './radar-scale.js';
const DOMAINS_RADAR_TITLE = 'Engenharia: perfil dos domínios';
const CAPABILITIES_RADAR_TITLE = 'Tecnologia: perfil das capacidades';

export function projectMapRadars(input: {
  map: OrganizationalAreaMap;
  index?: IndexPublication;
}): MapRadars {
  const engineering = input.map.systems.find((system) => system.id === 'engineering');
  const groups = (engineering?.children ?? []).filter((child) => child.kind === 'group');
  const domainSlices = input.index?.published && input.index.leaves
    ? publishDomainSlices(input.index.leaves, input.map)
    : {};
  const pillarSlices = input.index?.published && input.index.leaves
    ? publishPillarSlices(input.index.leaves)
    : {};
  return {
    domains: {
      title: DOMAINS_RADAR_TITLE,
      notice: RADARS_NOTICE,
      axes: groups.map((group) => {
        const reading = domainSlices[group.id as keyof typeof domainSlices];
        return reading
          ? { id: group.id, label: group.label, state: 'published' as const, reading }
          : { id: group.id, label: group.label, state: 'unevaluated' as const, note: DOMAIN_UNEVALUATED };
      }),
    },
    capabilities: {
      title: CAPABILITIES_RADAR_TITLE,
      notice: RADARS_NOTICE,
      axes: capabilityPillarIds.map((id) => {
        const reading = pillarSlices[id];
        return reading
          ? { id, label: CapabilityTaxonomy.labelFor(id), state: 'published' as const, reading }
          : { id, label: CapabilityTaxonomy.labelFor(id), state: 'unevaluated' as const, note: DOMAIN_UNEVALUATED };
      }),
    },
  };
}

export type StructureHeatBand = '0-20' | '20-40' | '40-60' | '60-plus';

/** Calor da célula estrutural. 60% ou mais é o teto visível da escala. */
export function structureHeatBand(index: number): StructureHeatBand {
  if (!Number.isFinite(index) || index < 20) return '0-20';
  if (index < 40) return '20-40';
  if (index < 60) return '40-60';
  return '60-plus';
}

export const mapCopy = {
  uncovered: 'sem cobertura',
  unpublished: 'índice não publicado',
  heatScale: 'Calor de 0% a 60% ou mais.',
  structureLead: 'Times × capacidades, na ordem da estrutura, não por resultado. Passe o mouse para ver faixa e cobertura.',
  estimateGap: 'Estimativa, faixa e alvo só entram quando o modelo publicar a célula.',
  perspectiveLead: 'Perspectivas × capacidades. A célula com os dois relatos marca divergência. Não mostra quem está certo.',
  noOwnRow: 'Sem linha própria',
  noDivergence: 'Nenhuma divergência de perspectiva publicada acima do limiar.',
};

type StructureCapability = { id: string; coverage: number; index?: number; band?: [number, number] };

const leafIdsOf = (node: OrganizationalAreaNode): string[] => {
  const own = node.leafId ? [node.leafId] : [];
  return [...own, ...node.children.flatMap(leafIdsOf)];
};

export function disciplineColumns(map: OrganizationalAreaMap): MapColumn[] {
  return map.systems.flatMap((system) => system.children.map((child) => ({
    id: child.id,
    label: child.label,
    leafIds: leafIdsOf(child),
  })));
}

function unitParts(path: string): { label: string; parent?: string } {
  const parts = path.split('/').map((part) => part.trim()).filter(Boolean);
  const label = parts.at(-1) ?? path;
  const parent = parts.length >= 2 ? parts.at(-2) : undefined;
  return parent ? { label, parent } : { label };
}

export function projectStructureMatrix(input: {
  minimum: number;
  columns: MapColumn[];
  units: Array<{ path: string; completed: number; capabilities: StructureCapability[] }>;
}): StructureMatrix {
  const rolledUp: RolledUpUnit[] = [];
  const rows = input.units.flatMap((unit) => {
    const { label, parent } = unitParts(unit.path);
    if (unit.completed < input.minimum) {
      if (parent && unit.completed > 0) rolledUp.push({ label, parent, completed: unit.completed });
      return [];
    }
    return [{
      label,
      completed: unit.completed,
      cells: input.columns.map((column) => structureCell(unit, column, input.minimum)),
    }];
  });
  return {
    columns: input.columns,
    rows,
    rolledUp,
    withheld: rolledUp.length ? STRUCTURE_ROLLUP_NOTICE : null,
  };
}

function structureCell(
  unit: { completed: number; capabilities: StructureCapability[] },
  column: MapColumn,
  minimum: number,
): MapCell {
  if (unit.completed < minimum) return { kind: 'uncovered' };
  const published = column.leafIds
    .map((leafId) => unit.capabilities.find((capability) => capability.id === leafId && capability.coverage >= 1 && typeof capability.index === 'number'))
    .find((capability): capability is StructureCapability & { index: number } => capability !== undefined && typeof capability.index === 'number');
  if (published) {
    return {
      kind: 'estimate',
      index: published.index,
      ...(published.band ? { band: published.band } : {}),
      ...(published.coverage !== undefined ? { coverage: published.coverage } : {}),
    };
  }
  const covered = unit.capabilities.some((capability) => column.leafIds.includes(capability.id) && capability.coverage >= 1);
  return covered ? { kind: 'unpublished' } : { kind: 'uncovered' };
}

export function projectPerspectiveMatrix(input: {
  minimum: number;
  columns: MapColumn[];
  samples: PerspectiveSample[];
}): PerspectiveMatrix {
  const eligible = input.samples.filter((sample) => sample.completed >= input.minimum);
  const withoutOwnRow = input.samples
    .filter((sample) => sample.completed > 0 && sample.completed < input.minimum)
    .map((sample) => ({ label: sample.label, completed: sample.completed }));
  const overlay = perspectiveOverlay(eligible, input.columns);
  const pairs = perspectivePairs(eligible, input.columns);
  return {
    columns: input.columns,
    rows: eligible.map((sample) => ({
      label: sample.label,
      completed: sample.completed,
      cells: input.columns.map((column) => perspectiveCell(sample, column, eligible)),
    })),
    withoutOwnRow,
    withheld: withheldNote(withoutOwnRow, input.minimum),
    notice: mapCopy.perspectiveLead,
    radars: eligible.map((sample) => perspectiveRadar(sample, input.columns)),
    ...(overlay ? { overlay } : {}),
    ...(pairs.length ? { pairs } : {}),
  };
}

function publishedIndex(sample: PerspectiveSample, column: MapColumn): number | undefined {
  const reading = readingOf(sample, column);
  if (!reading || typeof reading.index !== 'number') return undefined;
  return reading.index;
}

function perspectiveRadar(sample: PerspectiveSample, columns: MapColumn[]): PerspectiveRadar {
  return {
    label: sample.label,
    completed: sample.completed,
    axes: columns.map((column) => {
      const index = publishedIndex(sample, column);
      return index === undefined
        ? { id: column.id, label: column.label, state: 'unevaluated' as const }
        : { id: column.id, label: column.label, state: 'published' as const, index };
    }),
  };
}

function perspectiveOverlay(samples: PerspectiveSample[], columns: MapColumn[]): PerspectiveOverlay | undefined {
  let best: PerspectiveOverlay | undefined;
  for (let i = 0; i < samples.length; i += 1) {
    for (let j = i + 1; j < samples.length; j += 1) {
      const left = samples[i];
      const right = samples[j];
      if (!left || !right) continue;
      for (const column of columns) {
        const leftIndex = publishedIndex(left, column);
        const rightIndex = publishedIndex(right, column);
        if (leftIndex === undefined || rightIndex === undefined) continue;
        const distancePoints = Math.round(Math.abs(leftIndex - rightIndex));
        if (best && distancePoints <= best.distancePoints) continue;
        const higher = leftIndex >= rightIndex ? left : right;
        const lower = higher === left ? right : left;
        best = {
          higher: { label: higher.label, completed: higher.completed },
          lower: { label: lower.label, completed: lower.completed },
          distancePoints,
          columnLabel: column.label,
        };
      }
    }
  }
  return best;
}

function withheldNote(rows: Array<{ label: string }>, minimum: number): string | null {
  if (!rows.length) return null;
  const names = rows.map((row) => row.label).join(', ');
  const verb = rows.length === 1 ? 'teve' : 'tiveram';
  return `${names} ${verb} menos de ${minimum} pessoas. As respostas entram só no total.`;
}

function side(mean: number): 'looser' | 'tighter' | 'none' {
  if (mean >= 1) return 'looser';
  if (mean <= -1) return 'tighter';
  return 'none';
}

function readingOf(sample: PerspectiveSample, column: MapColumn) {
  return sample.readings.find((reading) => column.leafIds.includes(reading.capabilityId) && reading.signals > 0);
}

function divergenceCopy(looser: string[], tighter: string[]): { left: string; right: string; phrase: string } {
  return {
    left: `${looser.join(', ')} descreve um sistema mais folgado.`,
    right: `${tighter.join(', ')} descreve a restrição no mesmo recorte.`,
    phrase: `${looser.join(', ')} vê mais folga; ${tighter.join(', ')} vê a restrição no mesmo recorte.`,
  };
}

function pairSide(sample: PerspectiveSample, reading: PerspectiveSample['readings'][number]): PerspectivePairSide {
  return {
    label: sample.label,
    completed: sample.completed,
    ...(typeof reading.index === 'number' ? { index: reading.index } : {}),
    ...(reading.band ? { band: reading.band } : {}),
  };
}

function perspectivePairs(samples: PerspectiveSample[], columns: MapColumn[]): PerspectivePairCard[] {
  return columns.flatMap((column) => {
    const placed = samples.flatMap((sample) => {
      const reading = readingOf(sample, column);
      if (!reading) return [];
      const which = side(reading.mean);
      if (which === 'none') return [];
      return [{ sample, reading, which }];
    });
    const looser = placed.filter((item) => item.which === 'looser');
    const tighter = placed.filter((item) => item.which === 'tighter');
    if (!looser.length || !tighter.length) return [];
    const capabilityIds = [...new Set(placed.map((item) => item.reading.capabilityId))];
    const copy = divergenceCopy(
      looser.map((item) => item.sample.label),
      tighter.map((item) => item.sample.label),
    );
    const bothPublished = placed.every((item) => typeof item.reading.index === 'number');
    return [{
      columnId: column.id,
      columnLabel: column.label,
      ...(capabilityIds.length === 1 && capabilityIds[0] ? { capabilityId: capabilityIds[0] } : {}),
      left: copy.left,
      right: copy.right,
      ...(bothPublished ? { phrase: copy.phrase } : {}),
      looser: looser.map((item) => pairSide(item.sample, item.reading)),
      tighter: tighter.map((item) => pairSide(item.sample, item.reading)),
    }];
  });
}

function perspectiveCell(sample: PerspectiveSample, column: MapColumn, eligible: PerspectiveSample[]): MapCell {
  const own = readingOf(sample, column);
  if (!own) return { kind: 'uncovered' };
  const ownSide = side(own.mean);
  const onSide = (wanted: 'looser' | 'tighter') => eligible
    .filter((candidate) => side(readingOf(candidate, column)?.mean ?? 0) === wanted);
  const leftSamples = onSide('looser');
  const rightSamples = onSide('tighter');
  const left = leftSamples.map((candidate) => candidate.label);
  const right = rightSamples.map((candidate) => candidate.label);
  if (ownSide === 'none' || !left.length || !right.length) return { kind: 'unpublished' };
  const copy = divergenceCopy(left, right);
  const cell: MapCell = {
    kind: 'divergence',
    left: copy.left,
    right: copy.right,
  };
  const leftIndexes = leftSamples.map((candidate) => readingOf(candidate, column)?.index);
  const rightIndexes = rightSamples.map((candidate) => readingOf(candidate, column)?.index);
  const bothPublished = leftIndexes.length > 0
    && rightIndexes.length > 0
    && leftIndexes.every((value) => typeof value === 'number')
    && rightIndexes.every((value) => typeof value === 'number');
  if (!bothPublished) return cell;
  const leftIndex = leftIndexes[0] as number;
  const rightIndex = rightIndexes[0] as number;
  return {
    ...cell,
    distancePoints: Math.round(Math.abs(leftIndex - rightIndex)),
    interpretation: copy.phrase,
  };
}

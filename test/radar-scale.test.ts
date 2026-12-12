import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  projectEngineeringDomains,
  radarDisplayScale,
  RADAR_COMPRESSED_SCALE,
  type MapOverview,
  type MapRadars,
} from '../src/modules/inference/domain/map-matrix.js';
import { OrganizationalAreaProjector } from '../src/modules/inference/domain/organizational-areas.js';
import { renderMapPage } from '../src/modules/projects/diagnostic-report-view.js';

const reading = { index: 30, band: [20, 40] as [number, number] };

const radars: MapRadars = {
  domains: {
    title: 'Engenharia: perfil dos domínios',
    notice: 'Eixo não avaliado fica fora do polígono e não vale zero.',
    axes: [
      { id: 'delivery', label: 'Entrega', state: 'published', reading },
      { id: 'flow', label: 'Fluxo', state: 'published', reading },
      { id: 'ops', label: 'Operação', state: 'published', reading },
    ],
  },
  capabilities: {
    title: 'Tecnologia: perfil das capacidades',
    notice: 'Eixo não avaliado fica fora do polígono e não vale zero.',
    axes: [
      { id: 'delivery', label: 'Entrega', state: 'published', reading },
      { id: 'flow', label: 'Fluxo', state: 'published', reading },
      { id: 'ops', label: 'Operação', state: 'published', reading },
    ],
  },
};

const overview: MapOverview = {
  lead: 'Ainda não há achado publicado para localizar o problema no mapa.',
  technology: { published: false, gap: 'Menos de 5 respondentes neste recorte.' },
  systems: [],
  method: 'Sistemas na ordem do modelo, não por resultado.',
  notice: 'Este diagnóstico descreve o sistema de trabalho. Não use para avaliar pessoas.',
};

test('anel externo do radar é 60% e o que passa disso fica no anel', () => {
  assert.equal(radarDisplayScale(0), 0);
  assert.equal(radarDisplayScale(30), 0.5);
  assert.equal(radarDisplayScale(60), 1);
  assert.equal(radarDisplayScale(80), 1);
  assert.equal(radarDisplayScale(Number.NaN), 0);
  assert.match(RADAR_COMPRESSED_SCALE, /anel externo é 60%/);
  assert.match(RADAR_COMPRESSED_SCALE, /formato/);
});

test('radar do mapa declara a escala comprimida e desenha 30% na metade do raio', () => {
  const map = OrganizationalAreaProjector.empty();
  const html = renderMapPage({
    map,
    cut: 'cap',
    areaBase: '/areas',
    capabilityBase: '/capabilities',
    overview,
    engineeringDomains: projectEngineeringDomains({ map }),
    mapRadars: radars,
  });
  const block = html.match(/class="map-radars"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.match(block, /Escala comprimida: o anel externo é 60%/);
  assert.match(block, /Quem compara valores vai ao mapa/);
  assert.match(block, /210\.0,145\.0/);
  assert.doesNotMatch(block, /210\.0,171\.0/);
  assert.match(block, /30%/);
  assert.doesNotMatch(html, /Orbital|\b13%\b|\b24%/);
});

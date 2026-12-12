export const RADAR_DISPLAY_CEILING = 60;

export const RADAR_COMPRESSED_SCALE = 'Escala comprimida: o anel externo é 60%. Acima de 60% fica no anel. O radar mostra o formato. Quem compara valores vai ao mapa.';

export function radarDisplayScale(index: number): number {
  if (!Number.isFinite(index) || index <= 0) return 0;
  return Math.min(1, index / RADAR_DISPLAY_CEILING);
}

export const palettes = [
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    colors: [
      [1.0, 0.08, 0.72],
      [0.1, 0.92, 1.0],
      [0.45, 0.12, 1.0],
      [0.05, 0.1, 0.45],
    ],
  },
  {
    id: 'acid',
    name: 'Ácido / Neón',
    colors: [
      [0.84, 1.0, 0.05],
      [1.0, 0.15, 0.85],
      [0.15, 1.0, 0.55],
      [1.0, 0.95, 0.25],
    ],
  },
  {
    id: 'fire',
    name: 'Fuego',
    colors: [
      [0.08, 0.01, 0.0],
      [1.0, 0.12, 0.0],
      [1.0, 0.48, 0.02],
      [1.0, 0.86, 0.35],
    ],
  },
  {
    id: 'vaporwave',
    name: 'Vaporwave',
    colors: [
      [1.0, 0.44, 0.78],
      [0.0, 0.8, 1.0],
      [0.72, 0.4, 1.0],
      [1.0, 0.96, 0.55],
    ],
  },
  {
    id: 'contrast',
    name: 'B&N Alto Contraste',
    colors: [
      [0.02, 0.02, 0.02],
      [0.82, 0.82, 0.82],
      [1.0, 1.0, 1.0],
      [0.22, 0.22, 0.22],
    ],
  },
];

export function paletteCss(palette) {
  const stops = palette.colors
    .map(([r, g, b]) => `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`)
    .join(', ');
  return `linear-gradient(90deg, ${stops})`;
}

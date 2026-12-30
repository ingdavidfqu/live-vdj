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
  {
    id: 'basicos',
    name: 'Básicos',
    colors: [
      [1.0, 0.08, 0.05],
      [0.1, 0.95, 0.16],
      [1.0, 0.45, 0.02],
      [1.0, 0.9, 0.08],
    ],
  },
  {
    id: 'rojo',
    name: 'Rojo',
    colors: [
      [0.16, 0.0, 0.02],
      [1.0, 0.06, 0.05],
      [0.72, 0.0, 0.08],
      [1.0, 0.32, 0.18],
    ],
  },
  {
    id: 'verde',
    name: 'Verde',
    colors: [
      [0.0, 0.12, 0.03],
      [0.08, 0.95, 0.18],
      [0.0, 0.55, 0.1],
      [0.5, 1.0, 0.35],
    ],
  },
  {
    id: 'naranja',
    name: 'Naranja',
    colors: [
      [0.16, 0.04, 0.0],
      [1.0, 0.42, 0.02],
      [0.82, 0.22, 0.0],
      [1.0, 0.7, 0.22],
    ],
  },
  {
    id: 'amarillo',
    name: 'Amarillo',
    colors: [
      [0.14, 0.1, 0.0],
      [1.0, 0.88, 0.05],
      [0.72, 0.58, 0.0],
      [1.0, 0.96, 0.42],
    ],
  },
  {
    id: 'cian',
    name: 'Cian',
    colors: [
      [0.0, 0.08, 0.12],
      [0.05, 0.86, 1.0],
      [0.0, 0.42, 0.68],
      [0.5, 1.0, 1.0],
    ],
  },
  {
    id: 'magenta',
    name: 'Magenta',
    colors: [
      [0.14, 0.0, 0.1],
      [1.0, 0.08, 0.7],
      [0.62, 0.0, 0.5],
      [1.0, 0.42, 0.82],
    ],
  },
  {
    id: 'violeta',
    name: 'Violeta',
    colors: [
      [0.08, 0.0, 0.16],
      [0.52, 0.12, 1.0],
      [0.28, 0.0, 0.72],
      [0.78, 0.5, 1.0],
    ],
  },
];

function hue(color) {
  const [r, g, b] = color;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta < 0.08 || max < 0.5) return null;
  let sector;
  if (max === r) sector = ((g - b) / delta) % 6;
  else if (max === g) sector = (b - r) / delta + 2;
  else sector = (r - g) / delta + 4;
  return {
    h: (sector + 6) % 6,
    score: (delta / max) * max,
  };
}

// Colores vivos de la paleta. Si son el mismo tono, uno solo; si no, todos para ciclar.
export function trailColors(colors) {
  const vivid = (colors || [])
    .map((color) => ({ color, tone: hue(color) }))
    .filter((item) => item.tone);
  if (!vivid.length) return [colors?.[1] || colors?.[0] || [1, 1, 1]];

  let spread = 0;
  for (let i = 0; i < vivid.length; i += 1) {
    for (let j = i + 1; j < vivid.length; j += 1) {
      const diff = Math.abs(vivid[i].tone.h - vivid[j].tone.h);
      spread = Math.max(spread, Math.min(diff, 6 - diff));
    }
  }
  if (spread < 0.5) {
    vivid.sort((a, b) => b.tone.score - a.tone.score);
    return [vivid[0].color];
  }
  return vivid.map((item) => item.color);
}

export function paletteCss(palette) {
  const stops = palette.colors
    .map(([r, g, b]) => `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`)
    .join(', ');
  return `linear-gradient(90deg, ${stops})`;
}

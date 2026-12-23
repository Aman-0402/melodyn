// Colours that follow the album art. Pure functions: `pixels` is the flat RGBA array of a small canvas.

export function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

/** The colour that stands out most: pixels count more the more colourful they are and the nearer mid-brightness. */
export function dominantColour(pixels) {
  let r = 0, g = 0, b = 0, total = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const [, s, l] = rgbToHsl(pixels[i], pixels[i + 1], pixels[i + 2]);
    const weight = 0.05 + s * s * (1 - Math.abs(l - 0.5) * 1.6 > 0 ? 1 - Math.abs(l - 0.5) * 1.6 : 0);
    r += pixels[i] * weight; g += pixels[i + 1] * weight; b += pixels[i + 2] * weight; total += weight;
  }
  return total ? [Math.round(r / total), Math.round(g / total), Math.round(b / total)] : [124, 92, 255];
}

/** Two accent colours for the dark theme, from one colour: bright enough to read on near-black. */
export function themeFrom([r, g, b]) {
  const [h, s] = rgbToHsl(r, g, b);
  const sat = Math.min(0.9, Math.max(0.55, s));
  return { accent: `hsl(${Math.round(h)} ${Math.round(sat * 100)}% 62%)`, accent2: `hsl(${Math.round((h + 46) % 360)} ${Math.round(sat * 100)}% 52%)`, hue: Math.round(h) };
}

/** The theme for a hue picked from a name, for songs with no cover to read. */
export const themeFromHue = (hue) => themeFrom(hslToRgb(hue, 0.75, 0.55));

export function hslToRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

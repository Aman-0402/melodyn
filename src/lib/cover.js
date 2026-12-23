// Album art: reading the colour from it, and drawing a cover for songs that have none.
import { dominantColour, themeFrom, themeFromHue } from "./colour.js";
import { hueOf } from "./library.js";

/** The theme for a cover picture (a Blob or an address), or for a name when there is no picture. */
export async function themeOfCover(source, fallbackName) {
  if (!source) return themeFromHue(hueOf(fallbackName));
  try {
    const url = typeof source === "string" ? source : URL.createObjectURL(source);
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 24;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, 24, 24);
    if (typeof source !== "string") URL.revokeObjectURL(url);
    return themeFrom(dominantColour(g.getImageData(0, 0, 24, 24).data));
  } catch {
    return themeFromHue(hueOf(fallbackName));
  }
}

/** A square cover drawn from a name: a gradient, a ring and a few arcs. Always the same for the same name. */
export function drawCover(name, size = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  const h = hueOf(name);
  const grad = g.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, `hsl(${h} 78% 58%)`);
  grad.addColorStop(1, `hsl(${(h + 70) % 360} 70% 30%)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  g.globalAlpha = 0.18;
  g.lineWidth = size * 0.035;
  g.strokeStyle = "#fff";
  for (let i = 1; i <= 5; i++) {
    g.beginPath();
    g.arc(size * 0.7, size * 0.3, size * 0.14 * i, 0, Math.PI * 2);
    g.stroke();
  }
  g.globalAlpha = 0.28;
  g.fillStyle = `hsl(${(h + 200) % 360} 90% 70%)`;
  g.beginPath();
  g.arc(size * 0.22, size * 0.78, size * 0.2, 0, Math.PI * 2);
  g.fill();
  return new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
}

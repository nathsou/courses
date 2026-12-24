/**
 * The glyph atlas for digit and letter decals, drawn once per page with Canvas 2D in the course's display
 * face (falling back to a serif). Cells follow GLYPHS in ./mesh.ts.
 */
import { ATLAS, GLYPHS } from './mesh.ts';

const FONT = '700 102px "Playfair Display Variable"';
let atlas: HTMLCanvasElement | null = null;
/** Whether the cached atlas was drawn with the web font rather than a fallback. */
let final = false;

const fontReady = () => {
  try {
    return document.fonts.check(FONT);
  } catch {
    return true;
  }
};

/** Resolves when the web font is loaded, if the atlas had to be drawn without it; otherwise null. */
export function atlasPending(): Promise<unknown> | null {
  return final ? null : document.fonts.load(FONT).catch(() => null);
}

export function drawAtlas(): HTMLCanvasElement {
  if (atlas && (final || !fontReady())) return atlas;
  final = fontReady();
  const cell = 128;
  const c = document.createElement('canvas');
  c.width = c.height = cell * ATLAS;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${cell * 0.8}px "Playfair Display Variable", Didot, Georgia, serif`;
  // Didone hairlines vanish at the size of a dial figure: engrave them a little heavier.
  g.strokeStyle = '#fff';
  g.lineWidth = cell * 0.035;
  g.lineJoin = 'round';
  [...GLYPHS].forEach((ch, i) => {
    const x = (i % ATLAS) * cell + cell / 2, y = Math.floor(i / ATLAS) * cell + cell / 2 + cell * 0.04;
    g.fillText(ch, x, y);
    g.strokeText(ch, x, y);
  });
  atlas = c;
  return c;
}

/** The reader's choice of phase colour wheel, shared by every figure (remembered in this browser). */
import { browser } from '$app/environment';
import type { Scheme } from '$lib/plane/colour';

const KEY = 'complex-analysis:scheme';

class ColourScheme {
  scheme: Scheme = $state('perceptual');
  private loaded = false;
  load(): void {
    if (this.loaded || !browser) return;
    this.loaded = true;
    try {
      const v = localStorage.getItem(KEY);
      if (v === 'classic' || v === 'perceptual') this.scheme = v;
    } catch {
      /* no storage */
    }
  }
  toggle(): void {
    this.scheme = this.scheme === 'perceptual' ? 'classic' : 'perceptual';
    try {
      localStorage.setItem(KEY, this.scheme);
    } catch {
      /* no storage */
    }
  }
}

export const colour = new ColourScheme();

// Babar's cap says ZUP, even when he is drawn mirrored.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { showsBackwards } from '../src/marathon/art.js';

const plain = { a: 2, b: 0, c: 0, d: 2 };
const flipped = { a: -2, b: 0, c: 0, d: 2 };
const flippedAndTurned = { a: -1.8, b: 0.5, c: 0.5, d: 1.8 };
const turned = { a: 1.8, b: 0.5, c: -0.5, d: 1.8 };
const cast = (f) => fileURLToPath(new URL(`../public/cast/${f}`, import.meta.url));

describe('writing on a head', () => {
  it('is backwards only when Babar is mirrored', () => {
    expect(showsBackwards('babar', plain)).toBe(false);
    expect(showsBackwards('babar', turned)).toBe(false);
    expect(showsBackwards('babar', flipped)).toBe(true);
    expect(showsBackwards('babar', flippedAndTurned)).toBe(true);
  });

  it('leaves the others alone', () => {
    expect(showsBackwards('panda', flipped)).toBe(false);
  });

  it('has his mirrored picture: the same head, only the letters turned round', () => {
    expect(existsSync(cast('babar-mirror.svg'))).toBe(true);
    const normal = readFileSync(cast('babar.svg'), 'utf8');
    const mirror = readFileSync(cast('babar-mirror.svg'), 'utf8');
    expect(mirror.replace(' transform="translate(400 0) scale(-1 1)"', '').length).toBe(normal.length);
    expect(mirror).toContain('<text transform="translate(400 0) scale(-1 1)"');
  });
});

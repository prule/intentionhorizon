import { describe, it, expect } from 'vitest';
import { formatVersion } from './version';

describe('formatVersion', () => {
  it('joins the version and commit', () => {
    expect(formatVersion('1.118.0', 'a1b2c3d')).toBe('1.118.0 · a1b2c3d');
  });

  it('shows just the version when the hash is empty (git-unavailable fallback)', () => {
    expect(formatVersion('1.118.0', '')).toBe('1.118.0');
  });
});

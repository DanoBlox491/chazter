import { describe, expect, it } from 'vitest';
import { FALLBACK_EMOJI, searchEmoji } from '../lib/utils/emoji.js';

describe('emoji shortcode lookup', () => {
  it('maps skull to the skull emoji, not an unrelated result', () => {
    const results = searchEmoji(FALLBACK_EMOJI, 'skull');
    expect(results[0].emoji).toBe('💀');
    expect(results[0].name).toBe('skull');
  });

  it('finds basketball only for basketball', () => {
    expect(searchEmoji(FALLBACK_EMOJI, 'basketball')[0].emoji).toBe('🏀');
  });

  it('supports aliases and descriptive keyword search', () => {
    expect(searchEmoji(FALLBACK_EMOJI, 'heart')[0].emoji).toBe('😍');
  });
});

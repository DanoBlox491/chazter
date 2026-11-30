import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { motionSafe } from '../hooks/useMisc.js';
import { resetPreferences, setPreferences } from '../lib/preferences.js';

/**
 * "Reduce motion" used to be a CSS-only promise. Every rule in
 * performance.css sets `transition` / `animation` durations, and none of those
 * affect a scripted scroll: `scrollTo({ behavior: 'smooth' })` is an animation
 * the browser runs from JS.
 *
 * So the app still glided the whole message list on every send, with the
 * switch on. These tests pin the behaviour that CSS cannot reach.
 */
describe('motionSafe', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    localStorage.clear();
    resetPreferences();
    // Default the OS to "no preference" so each test controls one variable.
    window.matchMedia = (query) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    });
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    resetPreferences();
  });

  it('leaves smooth scrolling alone when motion is welcome', () => {
    expect(motionSafe('smooth')).toBe('smooth');
  });

  it('downgrades to an instant jump when the app setting is on', () => {
    setPreferences({ reduceMotion: true });
    expect(motionSafe('smooth')).toBe('auto');
  });

  it('also honours the operating system setting', () => {
    window.matchMedia = (query) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    });
    expect(motionSafe('smooth')).toBe('auto');
  });

  it('never rewrites a non-smooth behaviour', () => {
    setPreferences({ reduceMotion: true });
    // 'instant' and 'auto' are already safe; silently changing them would be
    // surprising for any caller that depends on them.
    expect(motionSafe('auto')).toBe('auto');
    expect(motionSafe('instant')).toBe('instant');
  });
});

import { useCallback, useEffect, useState } from 'react';
import { prefersReducedMotion } from '../lib/preferences.js';


/** Media query hook (SSR-safe). */
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false,
  );

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const media = window.matchMedia(query);
    const onChange = (event) => setMatches(event.matches);
    setMatches(media.matches);
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, [query]);

  return matches;
}

/** Debounced mirror of a value — used for search inputs. */
export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** Run a handler on Escape and/or outside clicks of a ref'd element. */
export function useDismiss(ref, handler, { escape = true, outside = true, enabled = true } = {}) {
  useEffect(() => {
    if (!enabled) return undefined;
    const onKey = (event) => {
      if (escape && event.key === 'Escape') handler(event);
    };
    const onPointer = (event) => {
      if (outside && ref.current && !ref.current.contains(event.target)) handler(event);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
    };
  }, [ref, handler, escape, outside, enabled]);
}

/**
 * Track element scroll for "jump to latest" affordances and auto-scroll
 * pinning in the message list.
 */
/**
 * Downgrade a scripted scroll animation when the person has asked for less
 * motion — either through the app setting or their operating system.
 */
export function motionSafe(behavior = 'smooth') {
  if (behavior !== 'smooth') return behavior;
  return prefersReducedMotion() ? 'auto' : behavior;
}

export function useScrollAnchor(ref, deps = []) {
  const [isPinnedToBottom, setPinned] = useState(true);
  const [showJumpButton, setShowJumpButton] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const onScroll = () => {
      const distance = node.scrollHeight - node.scrollTop - node.clientHeight;
      setPinned(distance < 90);
      setShowJumpButton(distance > 320);
    };
    node.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => node.removeEventListener('scroll', onScroll);
  }, [ref]);

  const scrollToBottom = useCallback(
    (behavior = 'smooth') => {
      const node = ref.current;
      if (!node) return;
      // Smooth scrolling is motion, and it is the one kind CSS cannot switch
      // off: `scrollTo({ behavior })` is a scripted animation, not a
      // transition. Without this check "Reduce motion" still produced a long
      // glide down the message list.
      node.scrollTo({ top: node.scrollHeight, behavior: motionSafe(behavior) });
    },
    [ref],
  );

  // Auto-follow new messages only when the reader is already at the bottom.
  useEffect(() => {
    if (!isPinnedToBottom) return;
    const node = ref.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { isPinnedToBottom, showJumpButton, scrollToBottom };
}


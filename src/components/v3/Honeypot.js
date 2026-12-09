'use client';
import { useRef } from 'react';

/**
 * A spam trap. People never see this field, but form-filling bots fill in every box they find.
 * `isBot()` is true when it has been filled, and the form then pretends to succeed without saving.
 */
export function useHoneypot() {
  const ref = useRef(null);
  const field = (
    <input ref={ref} type="text" name="hp_x9" tabIndex={-1} autoComplete="off" aria-hidden="true"
      style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, opacity: 0 }} />
  );
  return { field, isBot: () => Boolean(ref.current?.value) };
}

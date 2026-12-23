import { useState } from 'react';

/**
 * Runs `reset` (state setters of the calling component) when a sheet opens.
 * Uses the "adjust state while rendering" pattern instead of an effect.
 */
export default function useResetOnOpen(isOpen: boolean, reset: () => void) {
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) reset();
  }
}

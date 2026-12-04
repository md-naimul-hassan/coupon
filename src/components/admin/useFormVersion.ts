"use client";

import { useState } from "react";

/**
 * React resets a form after its action runs, and selects snap back to their first defaultValue.
 * Keying the form's fields with this version remounts them with the submitted values instead.
 */
export function useFormVersion(state: unknown) {
  const [seen, setSeen] = useState(state);
  const [version, setVersion] = useState(0);
  if (seen !== state) {
    setSeen(state);
    setVersion((v) => v + 1);
  }
  return version;
}

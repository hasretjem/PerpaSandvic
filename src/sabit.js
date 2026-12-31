import { useCallback, useLayoutEffect, useRef } from 'react';

// Kimliği hiç değişmeyen, her zaman son hali çalışan işlev: değişmeyen malzeme kartları yeniden çizilmesin
export function useSabit(f) {
  const r = useRef(f);
  useLayoutEffect(() => { r.current = f; });
  return useCallback((...a) => r.current(...a), []);
}

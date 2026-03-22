// src/hooks/useSkillsViewport.js
import { useState, useLayoutEffect, useRef } from "react";

export function useSkillsViewport() {
  const ref = useRef(null);

  // Init to window.innerWidth so it's never zero
  const [width, setWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1
  );

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    // 1) Measure right now
    setWidth(el.getBoundingClientRect().width);

    // 2) Observe future changes
    const ro = new ResizeObserver(([entry]) => {
      // throttle into next frame
      requestAnimationFrame(() =>
        setWidth(entry.contentRect.width)
      );
    });
    ro.observe(el);

    return () => ro.disconnect();
  }, []); // run once, but useLayoutEffect guarantees ref is filled

  return [ref, width];
}
